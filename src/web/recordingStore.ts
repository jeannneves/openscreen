// Keeps the last recording in IndexedDB so a page reload does not lose it.
const DB_NAME = "openscreen-web";
const STORE = "recordings";
const KEY = "last";

export interface StoredRecording {
	screen: Blob;
	webcam?: Blob;
	createdAt: number;
}

function open(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, 1);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

export async function saveLastRecording(recording: StoredRecording): Promise<void> {
	const db = await open();
	try {
		await new Promise<void>((resolve, reject) => {
			const tx = db.transaction(STORE, "readwrite");
			tx.objectStore(STORE).put(recording, KEY);
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
			tx.onabort = () => reject(tx.error);
		});
	} finally {
		db.close();
	}
}

export async function loadLastRecording(): Promise<StoredRecording | null> {
	const db = await open();
	try {
		return await new Promise((resolve, reject) => {
			const request = db.transaction(STORE).objectStore(STORE).get(KEY);
			request.onsuccess = () => resolve((request.result as StoredRecording) ?? null);
			request.onerror = () => reject(request.error);
		});
	} finally {
		db.close();
	}
}
