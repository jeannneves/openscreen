// Keeps recordings in IndexedDB. Video blobs and their metadata live in separate
// stores so listing or renaming never rewrites the (large) videos.
const DB_NAME = "openscreen-web";
const DB_VERSION = 2;
const VIDEOS = "recordings";
const META = "meta";
/** Version 1 kept a single recording under this key. */
const LEGACY_KEY = "last";

export interface StoredRecording {
	screen: Blob;
	webcam?: Blob;
	createdAt: number;
}

export interface RecordingMeta {
	id: number;
	createdAt: number;
	size: number;
	name?: string;
	durationMs?: number;
	/** JPEG data URL. */
	thumbnail?: string;
}

function toMeta(recording: StoredRecording, durationMs?: number): RecordingMeta {
	return {
		id: recording.createdAt,
		createdAt: recording.createdAt,
		size: recording.screen.size + (recording.webcam?.size ?? 0),
		...(durationMs ? { durationMs } : {}),
	};
}

function open(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);
		request.onupgradeneeded = (event) => {
			const db = request.result;
			db.createObjectStore(META, { keyPath: "id" });
			if (event.oldVersion < 1) {
				db.createObjectStore(VIDEOS);
				return;
			}
			const tx = request.transaction;
			if (!tx) return;
			const videos = tx.objectStore(VIDEOS);
			const legacy = videos.get(LEGACY_KEY);
			legacy.onsuccess = () => {
				const recording = legacy.result as StoredRecording | undefined;
				if (!recording) return;
				videos.put(recording, recording.createdAt);
				tx.objectStore(META).put(toMeta(recording));
				videos.delete(LEGACY_KEY);
			};
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

/** Runs `work` in one transaction and resolves with its request's result once committed. */
async function run<T>(
	stores: string[],
	mode: IDBTransactionMode,
	work: (tx: IDBTransaction) => IDBRequest<T> | undefined,
): Promise<T | undefined> {
	const db = await open();
	try {
		return await new Promise((resolve, reject) => {
			const tx = db.transaction(stores, mode);
			const request = work(tx);
			tx.oncomplete = () => resolve(request?.result);
			tx.onerror = () => reject(tx.error);
			tx.onabort = () => reject(tx.error);
		});
	} finally {
		db.close();
	}
}

export async function saveRecording(
	recording: StoredRecording,
	durationMs?: number,
): Promise<void> {
	await run([VIDEOS, META], "readwrite", (tx) => {
		tx.objectStore(VIDEOS).put(recording, recording.createdAt);
		tx.objectStore(META).put(toMeta(recording, durationMs));
		return undefined;
	});
}

/** Newest first. */
export async function listRecordings(): Promise<RecordingMeta[]> {
	const all = await run<RecordingMeta[]>([META], "readonly", (tx) => tx.objectStore(META).getAll());
	return (all ?? []).sort((a, b) => b.createdAt - a.createdAt);
}

export async function loadRecording(id: number): Promise<StoredRecording | null> {
	const recording = await run<StoredRecording | undefined>([VIDEOS], "readonly", (tx) =>
		tx.objectStore(VIDEOS).get(id),
	);
	return recording ?? null;
}

export async function updateRecordingMeta(
	id: number,
	changes: Partial<Pick<RecordingMeta, "name" | "durationMs" | "thumbnail">>,
): Promise<void> {
	await run([META], "readwrite", (tx) => {
		const store = tx.objectStore(META);
		const current = store.get(id) as IDBRequest<RecordingMeta | undefined>;
		current.onsuccess = () => {
			// The recording may have been deleted in the meantime; do not bring it back.
			if (current.result) store.put({ ...current.result, ...changes });
		};
		return undefined;
	});
}

export async function deleteRecording(id: number): Promise<void> {
	await run([VIDEOS, META], "readwrite", (tx) => {
		tx.objectStore(VIDEOS).delete(id);
		tx.objectStore(META).delete(id);
		return undefined;
	});
}
