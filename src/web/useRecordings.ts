import { useCallback, useEffect, useRef, useState } from "react";
import { createPreview } from "./recordingPreview";
import {
	deleteRecording,
	listRecordings,
	loadRecording,
	type RecordingMeta,
	updateRecordingMeta,
} from "./recordingStore";

export function useRecordings() {
	/** null while loading. */
	const [recordings, setRecordings] = useState<RecordingMeta[] | null>(null);
	const [failed, setFailed] = useState(false);
	const previewed = useRef(new Set<number>());

	const patch = useCallback((id: number, changes: Partial<RecordingMeta>) => {
		setRecordings(
			(current) =>
				current?.map((item) => (item.id === id ? { ...item, ...changes } : item)) ?? null,
		);
	}, []);

	useEffect(() => {
		let active = true;

		async function load() {
			const items = await listRecordings();
			if (!active) return;
			setRecordings(items);

			// One at a time: decoding several large videos at once can stall the page.
			for (const item of items) {
				if (!active) return;
				if (item.thumbnail || previewed.current.has(item.id)) continue;
				previewed.current.add(item.id);
				try {
					const stored = await loadRecording(item.id);
					if (!stored) continue;
					const { thumbnail, durationMs = item.durationMs } = await createPreview(stored.screen);
					const changes = { thumbnail, durationMs };
					await updateRecordingMeta(item.id, changes);
					patch(item.id, changes);
				} catch (error) {
					console.warn("Could not create a thumbnail:", error);
				}
			}
		}

		load().catch((error) => {
			console.error("Could not read the recordings:", error);
			if (active) setFailed(true);
		});
		return () => {
			active = false;
		};
	}, [patch]);

	const rename = useCallback(
		async (id: number, name: string) => {
			const changes = { name: name.trim() || undefined };
			await updateRecordingMeta(id, changes);
			patch(id, changes);
		},
		[patch],
	);

	const remove = useCallback(async (id: number) => {
		await deleteRecording(id);
		setRecordings((current) => current?.filter((item) => item.id !== id) ?? null);
	}, []);

	return { recordings, failed, rename, remove };
}
