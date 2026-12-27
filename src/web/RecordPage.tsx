import { useEffect, useState } from "react";
import { useCameraDevices } from "@/hooks/useCameraDevices";
import { useMicrophoneDevices } from "@/hooks/useMicrophoneDevices";
import { useScreenRecorder } from "@/hooks/useScreenRecorder";
import { loadLastRecording, type StoredRecording } from "./recordingStore";
import { setSession, showView, toSession } from "./webApi";

const button =
	"rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10";

function formatTime(seconds: number) {
	const minutes = Math.floor(seconds / 60);
	return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export function RecordPage() {
	const recorder = useScreenRecorder();
	const [lastRecording, setLastRecording] = useState<StoredRecording | null>(null);
	const microphones = useMicrophoneDevices(recorder.microphoneEnabled);
	const cameras = useCameraDevices(recorder.webcamEnabled);
	const { setCursorCaptureMode } = recorder;

	useEffect(() => {
		setCursorCaptureMode("system");
		loadLastRecording()
			.then(setLastRecording)
			.catch((error) => console.warn("Could not read the last recording:", error));
	}, [setCursorCaptureMode]);

	const openLastRecording = () => {
		if (!lastRecording) return;
		setSession(toSession(lastRecording.screen, lastRecording.webcam, lastRecording.createdAt));
		showView("editor");
	};

	const canRecord = Boolean(navigator.mediaDevices?.getDisplayMedia);

	return (
		<main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#09090b] p-6 text-white">
			<h1 className="text-3xl font-semibold">OpenScreen Web</h1>
			<p className="max-w-md text-center text-sm text-white/60">
				Your recordings stay on this computer. Nothing is uploaded.
			</p>

			{!recorder.recording && (
				<div className="flex w-full max-w-sm flex-col gap-3 text-sm">
					<label className="flex items-center gap-2">
						<input
							type="checkbox"
							checked={recorder.systemAudioEnabled}
							onChange={(event) => recorder.setSystemAudioEnabled(event.target.checked)}
						/>
						System audio
					</label>
					<p className="text-xs text-white/40">
						Also tick "share audio" in the browser dialog. Availability depends on the browser and
						operating system; sharing a Chrome tab is the most reliable.
					</p>

					<label className="flex items-center gap-2">
						<input
							type="checkbox"
							checked={recorder.microphoneEnabled}
							onChange={(event) => recorder.setMicrophoneEnabled(event.target.checked)}
						/>
						Microphone
					</label>
					{recorder.microphoneEnabled && (
						<select
							aria-label="Microphone"
							className="rounded-lg bg-white/10 p-2"
							value={recorder.microphoneDeviceId ?? microphones.selectedDeviceId}
							onChange={(event) => {
								microphones.setSelectedDeviceId(event.target.value);
								recorder.setMicrophoneDeviceId(event.target.value);
							}}
						>
							{microphones.devices.map((device) => (
								<option key={device.deviceId} value={device.deviceId} className="bg-[#09090b]">
									{device.label}
								</option>
							))}
						</select>
					)}

					<label className="flex items-center gap-2">
						<input
							type="checkbox"
							checked={recorder.webcamEnabled}
							onChange={(event) => void recorder.setWebcamEnabled(event.target.checked)}
						/>
						Webcam
					</label>
					{recorder.webcamEnabled && (
						<select
							aria-label="Webcam"
							className="rounded-lg bg-white/10 p-2"
							value={recorder.webcamDeviceId ?? cameras.selectedDeviceId}
							onChange={(event) => {
								cameras.setSelectedDeviceId(event.target.value);
								recorder.setWebcamDeviceId(event.target.value);
							}}
						>
							{cameras.devices.map((device) => (
								<option key={device.deviceId} value={device.deviceId} className="bg-[#09090b]">
									{device.label}
								</option>
							))}
						</select>
					)}
				</div>
			)}

			<button
				type="button"
				disabled={!canRecord}
				onClick={recorder.toggleRecording}
				className="rounded-full bg-[#34B27B] px-8 py-3 font-semibold text-black disabled:opacity-40"
			>
				{recorder.recording ? `Stop (${formatTime(recorder.elapsedSeconds)})` : "Record screen"}
			</button>
			{!canRecord && (
				<p className="text-sm text-red-400">This browser does not support screen recording.</p>
			)}

			{recorder.recording ? (
				<div className="flex gap-3">
					<button type="button" className={button} onClick={recorder.togglePaused}>
						{recorder.paused ? "Resume" : "Pause"}
					</button>
					<button type="button" className={button} onClick={recorder.cancelRecording}>
						Discard
					</button>
				</div>
			) : (
				<div className="flex gap-3">
					<button type="button" className={button} onClick={() => showView("editor")}>
						Open editor
					</button>
					{lastRecording && (
						<button type="button" className={button} onClick={openLastRecording}>
							Open last recording
						</button>
					)}
				</div>
			)}
		</main>
	);
}
