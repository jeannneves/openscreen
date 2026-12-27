import { Film, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/contexts/I18nContext";
import { formatDate, formatDuration, formatSize } from "./format";
import { loadRecording, type RecordingMeta } from "./recordingStore";
import { useWebStrings } from "./strings";
import { focusRing, primaryButton, secondaryButton } from "./styles";
import { setSession, showView, toSession } from "./webApi";

interface RecordingGridProps {
	recordings: RecordingMeta[];
	/** True while recording: leaving the page would end the recording. */
	disabled: boolean;
	onRename: (id: number, name: string) => Promise<void>;
	onDelete: (id: number) => Promise<void>;
}

export function RecordingGrid({ recordings, disabled, onRename, onDelete }: RecordingGridProps) {
	const s = useWebStrings();
	const { locale } = useI18n();
	const [dialog, setDialog] = useState<{ kind: "rename" | "delete"; item: RecordingMeta } | null>(
		null,
	);

	const openRecording = async (id: number) => {
		try {
			const stored = await loadRecording(id);
			if (!stored) throw new Error("Recording not found");
			setSession(toSession(stored.screen, stored.webcam, stored.createdAt));
			showView("editor");
		} catch (error) {
			console.error("Could not open the recording:", error);
			toast.error(s.openFailed);
		}
	};

	const apply = async (change: () => Promise<void>) => {
		try {
			await change();
			setDialog(null);
		} catch (error) {
			console.error("Could not change the recording:", error);
			toast.error(s.changeFailed);
		}
	};

	const submitRename = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!dialog) return;
		const name = String(new FormData(event.currentTarget).get("name") ?? "");
		void apply(() => onRename(dialog.item.id, name));
	};

	return (
		<>
			<ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-x-5 gap-y-7">
				{recordings.map((item) => {
					const date = formatDate(item.createdAt, locale);
					const title = item.name ?? date;
					const details = [item.name && date, formatSize(item.size, locale)].filter(Boolean);
					return (
						<li key={item.id} className="group relative">
							<button
								type="button"
								disabled={disabled}
								onClick={() => void openRecording(item.id)}
								aria-label={`${s.openInEditor}: ${title}`}
								className={`relative block aspect-video w-full overflow-hidden rounded-xl bg-[#15171b] ring-1 ring-white/[0.09] transition-shadow enabled:hover:ring-white/30 disabled:opacity-50 ${focusRing}`}
							>
								{item.thumbnail ? (
									<img src={item.thumbnail} alt="" className="size-full object-cover" />
								) : (
									<Film size={28} className="absolute inset-0 m-auto text-white/25" aria-hidden />
								)}
								<span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
									<span className="flex items-center gap-2 rounded-lg bg-[#0d0e11] px-3 py-2 text-xs font-semibold text-white">
										<Pencil size={13} aria-hidden />
										{s.openInEditor}
									</span>
								</span>
								{item.durationMs && (
									<span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-medium tabular-nums text-white">
										{formatDuration(item.durationMs / 1000)}
									</span>
								)}
							</button>
							<div className="mt-2.5 flex items-start gap-2">
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm font-medium text-white/90" title={title}>
										{title}
									</p>
									<p className="mt-0.5 text-xs text-white/55">{details.join(" · ")}</p>
								</div>
								<DropdownMenu>
									<DropdownMenuTrigger
										aria-label={`${s.moreActions}: ${title}`}
										className={`flex size-8 items-center justify-center rounded-lg text-white/55 hover:bg-white/10 hover:text-white ${focusRing}`}
									>
										<MoreHorizontal size={17} aria-hidden />
									</DropdownMenuTrigger>
									<DropdownMenuContent
										align="end"
										className="border-white/10 bg-[#15171b] text-white"
									>
										<DropdownMenuItem onSelect={() => setDialog({ kind: "rename", item })}>
											<Pencil size={14} aria-hidden />
											{s.rename}
										</DropdownMenuItem>
										<DropdownMenuItem
											onSelect={() => setDialog({ kind: "delete", item })}
											className="text-red-300 focus:text-red-200"
										>
											<Trash2 size={14} aria-hidden />
											{s.delete}
										</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
							</div>
						</li>
					);
				})}
			</ul>

			<Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
				<DialogContent
					className="border-white/10 bg-[#111215] text-white sm:max-w-[420px]"
					{...(dialog?.kind === "rename" ? { "aria-describedby": undefined } : {})}
				>
					{dialog?.kind === "rename" && (
						<form onSubmit={submitRename} className="grid gap-4">
							<DialogHeader>
								<DialogTitle>{s.rename}</DialogTitle>
							</DialogHeader>
							<input
								name="name"
								aria-label={s.name}
								maxLength={120}
								defaultValue={dialog.item.name ?? formatDate(dialog.item.createdAt, locale)}
								onFocus={(event) => event.target.select()}
								className={`h-10 rounded-lg border border-white/15 bg-white/[0.06] px-3 text-sm ${focusRing}`}
							/>
							<DialogFooter className="gap-2 sm:space-x-0">
								<button type="button" onClick={() => setDialog(null)} className={secondaryButton}>
									{s.cancel}
								</button>
								<button type="submit" className={primaryButton}>
									{s.save}
								</button>
							</DialogFooter>
						</form>
					)}
					{dialog?.kind === "delete" && (
						<>
							<DialogHeader>
								<DialogTitle>{s.deleteTitle}</DialogTitle>
								<DialogDescription className="text-white/65">
									{dialog.item.name ?? formatDate(dialog.item.createdAt, locale)}. {s.deleteText}
								</DialogDescription>
							</DialogHeader>
							<DialogFooter className="gap-2 sm:space-x-0">
								<button type="button" onClick={() => setDialog(null)} className={secondaryButton}>
									{s.cancel}
								</button>
								<button
									type="button"
									onClick={() => void apply(() => onDelete(dialog.item.id))}
									className={`inline-flex h-10 items-center justify-center rounded-lg bg-red-500 px-4 text-sm font-semibold text-[#1a0303] hover:bg-red-400 ${focusRing}`}
								>
									{s.delete}
								</button>
							</DialogFooter>
						</>
					)}
				</DialogContent>
			</Dialog>
		</>
	);
}
