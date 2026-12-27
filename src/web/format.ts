export function formatDuration(totalSeconds: number): string {
	const seconds = Math.max(0, Math.round(totalSeconds));
	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	const rest = String(seconds % 60).padStart(2, "0");
	return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

export function formatSize(bytes: number, locale: string): string {
	const megabytes = bytes / 1_000_000;
	const [value, unit] = megabytes >= 1000 ? [megabytes / 1000, "GB"] : [megabytes, "MB"];
	const digits = value < 10 ? 1 : 0;
	return `${value.toLocaleString(locale, { maximumFractionDigits: digits })} ${unit}`;
}

export function formatDate(timestamp: number, locale: string): string {
	return new Date(timestamp).toLocaleString(locale, {
		day: "numeric",
		month: "short",
		year: new Date(timestamp).getFullYear() === new Date().getFullYear() ? undefined : "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}
