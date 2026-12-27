// Browser implementation of the `window.electronAPI` surface provided by the
// Electron preload. "File paths" on the web are blob: URLs; nothing is uploaded.

import { toast } from "sonner";
import type { RecordingSession, StoreRecordedSessionInput } from "@/lib/recordingSession";
import { NATIVE_BRIDGE_VERSION, type NativeBridgeRequest } from "@/native/contracts";
import { saveRecording } from "./recordingStore";
import { webStrings } from "./strings";

export const WEB_VIEW_EVENT = "openscreen:view";
export type WebView = "home" | "editor";

const SHORTCUTS_KEY = "openscreen-web-shortcuts";
const PROJECTS_UNSUPPORTED = "Project files are not available in the web version yet.";

const SCREEN_SOURCE: ProcessedDesktopSource = {
	id: "web:screen",
	name: "Screen",
	display_id: "",
	thumbnail: null,
	appIcon: null,
};

let currentSession: RecordingSession | null = null;
let currentVideoPath: string | null = null;

// Export targets chosen with the File System Access API, keyed by the fake path.
const saveHandles = new Map<string, FileSystemFileHandle>();

type SaveFilePicker = (options: { suggestedName: string }) => Promise<FileSystemFileHandle>;

export function showView(view: WebView) {
	window.dispatchEvent(new CustomEvent<WebView>(WEB_VIEW_EVENT, { detail: view }));
}

export function setSession(session: RecordingSession | null) {
	currentSession = session;
	currentVideoPath = session?.screenVideoPath ?? null;
}

export function toSession(screen: Blob, webcam: Blob | undefined, createdAt: number) {
	return {
		screenVideoPath: URL.createObjectURL(screen),
		...(webcam ? { webcamVideoPath: URL.createObjectURL(webcam) } : {}),
		// The browser bakes the cursor into the video; there is no cursor data to overlay.
		cursorCaptureMode: "system" as const,
		createdAt,
	} satisfies RecordingSession;
}

function download(blob: Blob, fileName: string) {
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = fileName;
	anchor.click();
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function pickVideoFile(): Promise<File | null> {
	return new Promise((resolve) => {
		const input = document.createElement("input");
		input.type = "file";
		input.accept = "video/*";
		input.onchange = () => resolve(input.files?.[0] ?? null);
		input.oncancel = () => resolve(null);
		input.click();
	});
}

function platform() {
	if (/Mac/.test(navigator.userAgent)) return "darwin";
	if (/Win/.test(navigator.userAgent)) return "win32";
	return "linux";
}

function bridgeData(request: NativeBridgeRequest): unknown {
	const cursor = { telemetry: false, systemAssets: false, provider: "none" };
	switch (request.action) {
		case "getPlatform":
			return platform();
		case "getAssetBasePath":
			return null;
		case "getCapabilities":
			return request.domain === "cursor"
				? cursor
				: {
						bridgeVersion: NATIVE_BRIDGE_VERSION,
						platform: platform(),
						cursor,
						project: { currentContext: false },
					};
		case "getCurrentContext":
			return { currentProjectPath: null, currentVideoPath };
		case "setCurrentVideoPath":
			currentVideoPath = request.payload.path;
			currentSession = null;
			return { success: true, path: currentVideoPath };
		case "getCurrentVideoPath":
			return currentVideoPath ? { success: true, path: currentVideoPath } : { success: false };
		case "clearCurrentVideoPath":
			setSession(null);
			return { success: true };
		case "saveProjectFile":
		case "loadProjectFile":
		case "loadProjectFileFromPath":
			return { success: false, message: PROJECTS_UNSUPPORTED };
		case "loadCurrentProjectFile":
			return { success: false };
		case "getTelemetry":
			return [];
		case "getRecordingData":
			return { version: 1, provider: "none", samples: [], assets: [] };
	}
}

const unsubscribe = () => () => undefined;
const granted = async () => ({ success: true, granted: true, status: "granted" });

const api = {
	isWeb: true,
	assetBaseUrl: new URL("./", window.location.href).href,

	invokeNativeBridge: async (request: NativeBridgeRequest) => ({
		ok: true,
		data: bridgeData(request),
		meta: {
			version: NATIVE_BRIDGE_VERSION,
			requestId: request.requestId ?? "",
			timestampMs: Date.now(),
		},
	}),

	getPlatform: async () => platform(),
	getSelectedSource: async () => SCREEN_SOURCE,
	requestCameraAccess: undefined,
	requestNativeMacCursorAccess: granted,
	isNativeWindowsCaptureAvailable: async () => ({ success: true, available: false }),
	isNativeMacCaptureAvailable: async () => ({
		success: true,
		available: false,
		reason: "unsupported-platform",
	}),

	setRecordingState: async () => undefined,
	discardCursorTelemetry: async () => undefined,
	showCountdownOverlay: async () => undefined,
	setCountdownOverlayValue: async () => undefined,
	hideCountdownOverlay: async () => undefined,

	storeRecordedSession: async ({
		screen,
		webcam,
		createdAt,
		durationMs,
	}: StoreRecordedSessionInput) => {
		const type = "video/webm";
		const stored = {
			screen: new Blob([screen.videoData], { type }),
			webcam: webcam ? new Blob([webcam.videoData], { type }) : undefined,
			createdAt: createdAt ?? Date.now(),
		};
		setSession(toSession(stored.screen, stored.webcam, stored.createdAt));
		try {
			await saveRecording(stored, durationMs);
			// Ask the browser not to evict the library when disk space runs low.
			void navigator.storage?.persist?.().catch(() => undefined);
		} catch (error) {
			console.error("Could not add the recording to the library:", error);
			toast.error(webStrings(document.documentElement.lang).saveFailed, { duration: 10_000 });
		}
		return { success: true, session: currentSession, path: currentSession?.screenVideoPath };
	},
	setCurrentRecordingSession: async (session: RecordingSession | null) => {
		setSession(session);
		return { success: true, session };
	},
	getCurrentRecordingSession: async () =>
		currentSession ? { success: true, session: currentSession } : { success: false },
	setCurrentVideoPath: async (path: string) => {
		currentVideoPath = path;
		return { success: true };
	},

	switchToEditor: async () => showView("editor"),
	startNewRecording: async () => {
		setSession(null);
		showView("home");
		return { success: true };
	},

	openVideoFilePicker: async () => {
		const file = await pickVideoFile();
		return file
			? { success: true, path: URL.createObjectURL(file) }
			: { success: false, canceled: true };
	},
	getPathForFile: () => "",
	loadProjectFileFromPath: async () => ({ success: false, message: PROJECTS_UNSUPPORTED }),

	readBinaryFile: async (filePath: string) => {
		try {
			const response = await fetch(filePath);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return { success: true, data: await response.arrayBuffer(), path: filePath };
		} catch (error) {
			return { success: false, error: String(error) };
		}
	},

	pickExportSavePath: async (fileName: string) => {
		const picker = (window as { showSaveFilePicker?: SaveFilePicker }).showSaveFilePicker;
		if (!picker) return { success: true, path: fileName };
		try {
			const handle = await picker.call(window, { suggestedName: fileName });
			saveHandles.set(handle.name, handle);
			return { success: true, path: handle.name };
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") {
				return { success: false, canceled: true };
			}
			return { success: true, path: fileName };
		}
	},
	writeExportToPath: async (videoData: ArrayBuffer, filePath: string) => {
		try {
			const handle = saveHandles.get(filePath);
			if (handle) {
				const writable = await handle.createWritable();
				await writable.write(videoData);
				await writable.close();
			} else {
				download(new Blob([videoData]), filePath);
			}
			return { success: true, path: filePath };
		} catch (error) {
			return { success: false, message: String(error) };
		}
	},
	revealInFolder: async () => ({
		success: false,
		message: "The browser cannot open folders. Check your downloads folder.",
	}),
	saveDiagnostic: async (payload: unknown) => {
		download(new Blob([JSON.stringify(payload, null, 2)]), "openscreen-diagnostic.json");
		return { success: true };
	},
	openExternalUrl: async (url: string) => {
		window.open(url, "_blank", "noopener,noreferrer");
		return { success: true };
	},

	getShortcuts: async () => JSON.parse(localStorage.getItem(SHORTCUTS_KEY) ?? "null"),
	saveShortcuts: async (shortcuts: unknown) => {
		localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcuts));
		return { success: true };
	},
	updateGlobalShortcut: async () => ({ success: false }),
	setLocale: async () => undefined,

	setHasUnsavedChanges: () => undefined,
	sendCloseConfirmResponse: () => undefined,
	onRequestSaveBeforeClose: unsubscribe,
	onRequestCloseConfirm: unsubscribe,
	onMenuNewProject: unsubscribe,
	onMenuImportVideo: unsubscribe,
	onMenuLoadProject: unsubscribe,
	onMenuSaveProject: unsubscribe,
	onMenuSaveProjectAs: unsubscribe,
	onStopRecordingFromTray: unsubscribe,
};

export function installWebApi() {
	window.electronAPI = api as unknown as Window["electronAPI"];
}
