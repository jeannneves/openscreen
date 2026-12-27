import { afterEach, describe, expect, it } from "vitest";
import {
	deleteRecording,
	listRecordings,
	loadRecording,
	saveRecording,
	updateRecordingMeta,
} from "./recordingStore";

const video = (text: string) => new Blob([text], { type: "video/webm" });

function request<T>(req: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

afterEach(() => request(indexedDB.deleteDatabase("openscreen-web")));

describe("recordingStore", () => {
	it("keeps every recording, newest first", async () => {
		await saveRecording({ screen: video("one"), createdAt: 1 }, 5000);
		await saveRecording({ screen: video("two!"), webcam: video("cam"), createdAt: 2 });

		expect(await listRecordings()).toEqual([
			{ id: 2, createdAt: 2, size: 7 },
			{ id: 1, createdAt: 1, size: 3, durationMs: 5000 },
		]);
		expect(await (await loadRecording(1))?.screen.text()).toBe("one");
	});

	it("keeps the recording saved by the previous version", async () => {
		const open = indexedDB.open("openscreen-web", 1);
		open.onupgradeneeded = () => open.result.createObjectStore("recordings");
		const db = await request(open);
		const tx = db.transaction("recordings", "readwrite");
		await request(tx.objectStore("recordings").put({ screen: video("old"), createdAt: 7 }, "last"));
		db.close();

		expect(await listRecordings()).toEqual([{ id: 7, createdAt: 7, size: 3 }]);
		expect(await (await loadRecording(7))?.screen.text()).toBe("old");
	});

	it("renames and deletes, and does not revive a deleted recording", async () => {
		await saveRecording({ screen: video("one"), createdAt: 1 });
		await updateRecordingMeta(1, { name: "Demo" });
		expect((await listRecordings())[0].name).toBe("Demo");

		await deleteRecording(1);
		await updateRecordingMeta(1, { name: "Ghost" });
		expect(await listRecordings()).toEqual([]);
		expect(await loadRecording(1)).toBeNull();
	});
});
