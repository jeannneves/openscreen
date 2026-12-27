import { type LucideIcon, Mic, MonitorUp, Pause, Play, Square, Video, Volume2 } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Switch } from "@/components/ui/switch";
import { useCameraDevices } from "@/hooks/useCameraDevices";
import { useMicrophoneDevices } from "@/hooks/useMicrophoneDevices";
import type { useScreenRecorder } from "@/hooks/useScreenRecorder";
import { getAssetPath } from "@/lib/assetPath";
import { formatDuration } from "./format";
import { useWebStrings } from "./strings";
import { focusRing, primaryButton, secondaryButton } from "./styles";
import { showView } from "./webApi";

export const STAGE_WALLPAPER = getAssetPath("wallpapers/wallpaper12.jpg");

type Recorder = ReturnType<typeof useScreenRecorder>;

function InputRow({
	icon: Icon,
	label,
	checked,
	onChange,
	children,
}: {
	icon: LucideIcon;
	label: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
	children?: ReactNode;
}) {
	const id = useId();
	return (
		<div className="py-3">
			<div className="flex items-center gap-3">
				<Icon size={18} className={checked ? "text-[#4fd39a]" : "text-white/50"} aria-hidden />
				<label htmlFor={id} className="flex-1 cursor-pointer text-sm text-white/90">
					{label}
				</label>
				<Switch id={id} checked={checked} onCheckedChange={onChange} />
			</div>
			{checked && children && <div className="mt-2.5 pl-[30px]">{children}</div>}
		</div>
	);
}

function DeviceSelect({
	label,
	value,
	devices,
	onChange,
}: {
	label: string;
	value: string;
	devices: { deviceId: string; label: string }[];
	onChange: (deviceId: string) => void;
}) {
	return (
		<select
			aria-label={label}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			className={`w-full truncate rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-2 text-xs text-white/80 ${focusRing}`}
		>
			{devices.map((device) => (
				<option key={device.deviceId} value={device.deviceId} className="bg-[#141518]">
					{device.label}
				</option>
			))}
		</select>
	);
}

function Setup({ recorder }: { recorder: Recorder }) {
	const s = useWebStrings();
	const microphones = useMicrophoneDevices(recorder.microphoneEnabled);
	const cameras = useCameraDevices(recorder.webcamEnabled);
	const canRecord = Boolean(navigator.mediaDevices?.getDisplayMedia);

	return (
		<div className="grid md:grid-cols-[1.15fr_1fr]">
			<div className="flex flex-col justify-center p-6 sm:p-8">
				<h1 className="text-balance text-[28px] font-semibold leading-tight tracking-tight">
					{s.heroTitle}
				</h1>
				<p className="mt-2 max-w-[38ch] text-pretty text-sm leading-relaxed text-white/65">
					{s.heroText}
				</p>
				<div className="mt-6 flex flex-wrap gap-2.5">
					<button
						type="button"
						disabled={!canRecord}
						onClick={recorder.toggleRecording}
						className={primaryButton}
					>
						<MonitorUp size={17} aria-hidden />
						{s.record}
					</button>
					<button type="button" onClick={() => showView("editor")} className={secondaryButton}>
						{s.openEditor}
					</button>
				</div>
				{!canRecord && <p className="mt-4 text-sm text-red-300">{s.unsupported}</p>}
			</div>

			<div className="flex flex-col justify-center divide-y divide-white/[0.07] border-t border-white/[0.07] px-6 py-3 md:border-l md:border-t-0 md:py-5">
				<InputRow
					icon={Volume2}
					label={s.systemAudio}
					checked={recorder.systemAudioEnabled}
					onChange={recorder.setSystemAudioEnabled}
				>
					<p className="text-xs leading-relaxed text-white/60">{s.systemAudioHint}</p>
				</InputRow>
				<InputRow
					icon={Mic}
					label={s.microphone}
					checked={recorder.microphoneEnabled}
					onChange={recorder.setMicrophoneEnabled}
				>
					<DeviceSelect
						label={s.microphone}
						value={recorder.microphoneDeviceId ?? microphones.selectedDeviceId}
						devices={microphones.devices}
						onChange={(deviceId) => {
							microphones.setSelectedDeviceId(deviceId);
							recorder.setMicrophoneDeviceId(deviceId);
						}}
					/>
				</InputRow>
				<InputRow
					icon={Video}
					label={s.webcam}
					checked={recorder.webcamEnabled}
					onChange={(enabled) => void recorder.setWebcamEnabled(enabled)}
				>
					<DeviceSelect
						label={s.webcam}
						value={recorder.webcamDeviceId ?? cameras.selectedDeviceId}
						devices={cameras.devices}
						onChange={(deviceId) => {
							cameras.setSelectedDeviceId(deviceId);
							recorder.setWebcamDeviceId(deviceId);
						}}
					/>
				</InputRow>
			</div>
		</div>
	);
}

function InProgress({ recorder }: { recorder: Recorder }) {
	const s = useWebStrings();
	return (
		<div className="flex flex-col items-center px-6 py-10">
			<p className="flex items-center gap-2 text-sm text-white/70" role="status">
				<span
					className={`size-2.5 rounded-full ${recorder.paused ? "bg-white/40" : "bg-red-500 motion-safe:animate-pulse"}`}
				/>
				{recorder.paused ? s.paused : s.recording}
			</p>
			<p className="mt-2 text-6xl font-semibold tabular-nums tracking-tight">
				{formatDuration(recorder.elapsedSeconds)}
			</p>
			<div className="mt-7 flex flex-wrap justify-center gap-2.5">
				<button type="button" onClick={recorder.toggleRecording} className={primaryButton}>
					<Square size={14} fill="currentColor" aria-hidden />
					{s.stop}
				</button>
				<button type="button" onClick={recorder.togglePaused} className={secondaryButton}>
					{recorder.paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
					{recorder.paused ? s.resume : s.pause}
				</button>
				<button type="button" onClick={recorder.cancelRecording} className={secondaryButton}>
					{s.discard}
				</button>
			</div>
		</div>
	);
}

/** The recorder, framed the way the editor frames a video: a window over a wallpaper. */
export function RecorderStage({ recorder }: { recorder: Recorder }) {
	return (
		<section
			className="flex min-h-[380px] items-center justify-center rounded-2xl bg-[#1d1a6b] bg-cover bg-center p-4 sm:p-10"
			style={{ backgroundImage: `url("${STAGE_WALLPAPER}")` }}
		>
			<div className="w-full max-w-[760px] overflow-hidden rounded-xl bg-[#0d0e11] shadow-[0_30px_80px_-12px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.09)]">
				{recorder.recording ? <InProgress recorder={recorder} /> : <Setup recorder={recorder} />}
			</div>
		</section>
	);
}
