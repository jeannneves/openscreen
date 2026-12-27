const THUMBNAIL_WIDTH = 640;
const TIMEOUT_MS = 15_000;

function once(video: HTMLVideoElement, event: string): Promise<void> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error(`Timed out: ${event}`)), TIMEOUT_MS);
		const finish = (action: () => void) => () => {
			clearTimeout(timer);
			action();
		};
		video.addEventListener(event, finish(resolve), { once: true });
		video.addEventListener(
			"error",
			finish(() => reject(video.error ?? new Error("Could not read the video"))),
			{ once: true },
		);
	});
}

/** Reads a still frame and the length from a recorded video. */
export async function createPreview(
	blob: Blob,
): Promise<{ thumbnail?: string; durationMs?: number }> {
	const video = document.createElement("video");
	const url = URL.createObjectURL(blob);
	try {
		video.muted = true;
		video.preload = "auto";
		const loaded = once(video, "loadeddata");
		video.src = url;
		await loaded;

		const duration = Number.isFinite(video.duration) ? video.duration : 0;
		// Skip the first moments: they often still show the browser's share dialog.
		const seeked = once(video, "seeked");
		video.currentTime = duration ? Math.min(1, duration / 2) : 0.001;
		await seeked;

		const canvas = document.createElement("canvas");
		canvas.width = THUMBNAIL_WIDTH;
		canvas.height = Math.round((THUMBNAIL_WIDTH * video.videoHeight) / video.videoWidth);
		canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
		return {
			thumbnail: canvas.toDataURL("image/jpeg", 0.8),
			...(duration ? { durationMs: duration * 1000 } : {}),
		};
	} finally {
		video.removeAttribute("src");
		video.load();
		URL.revokeObjectURL(url);
	}
}
