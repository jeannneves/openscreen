import {
	Clapperboard,
	HardDrive,
	House,
	LibraryBig,
	type LucideIcon,
	MonitorUp,
	Search,
	Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/contexts/I18nContext";
import { useScreenRecorder } from "@/hooks/useScreenRecorder";
import { getAssetPath } from "@/lib/assetPath";
import { AccountMenu } from "./AccountMenu";
import { useMember } from "./AuthGate";
import { formatDate, formatSize } from "./format";
import { LanguageSelect } from "./LanguageSelect";
import { MembersPage } from "./MembersPage";
import { RecorderStage } from "./RecorderStage";
import { RecordingGrid } from "./RecordingGrid";
import { useWebStrings } from "./strings";
import { focusRing, primaryButton } from "./styles";
import { useMembers } from "./useMembers";
import { useRecordings } from "./useRecordings";

const RECENT_COUNT = 6;
const LOGO = getAssetPath("screenly-logo.svg");
const SYMBOL = getAssetPath("screenly-symbol.svg");

type Section = "home" | "library" | "members";

function NavItem({
	icon: Icon,
	label,
	count,
	active,
	onClick,
}: {
	icon: LucideIcon;
	label: string;
	count?: number;
	active: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-current={active ? "page" : undefined}
			className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors md:w-full ${focusRing} ${
				active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/[0.06] hover:text-white"
			}`}
		>
			<Icon size={17} aria-hidden />
			<span className="max-[519px]:sr-only">{label}</span>
			{Boolean(count) && (
				<span className="ml-auto text-xs tabular-nums text-white/55">{count}</span>
			)}
		</button>
	);
}

export function HomePage() {
	const s = useWebStrings();
	const { locale } = useI18n();
	const isAdmin = useMember()?.role === "admin";
	const members = useMembers(isAdmin);
	const recorder = useScreenRecorder();
	const { recordings, failed, rename, remove } = useRecordings();
	const [section, setSection] = useState<Section>("home");
	const [query, setQuery] = useState("");
	const { setCursorCaptureMode } = recorder;

	useEffect(() => {
		setCursorCaptureMode("system");
	}, [setCursorCaptureMode]);

	const all = recordings ?? [];
	// The recording controls live on the home section, so stay there while recording.
	const isHome = section === "home" || recorder.recording;
	const search = query.trim().toLocaleLowerCase(locale);
	const visible = isHome
		? all.slice(0, RECENT_COUNT)
		: all.filter((item) =>
				`${item.name ?? ""} ${formatDate(item.createdAt, locale)}`
					.toLocaleLowerCase(locale)
					.includes(search),
			);
	const totalSize = all.reduce((sum, item) => sum + item.size, 0);

	return (
		<div className="flex min-h-screen flex-col bg-[#0a0b0d] text-white md:flex-row">
			<aside className="flex shrink-0 items-center gap-2 border-b border-white/[0.07] bg-[#0e0f12] p-3 md:sticky md:top-0 md:h-screen md:w-60 md:flex-col md:flex-nowrap md:items-stretch md:gap-0 md:border-b-0 md:border-r md:p-4">
				<div className="flex items-center gap-2.5 md:px-1 md:pb-6 md:pt-1">
					<img src={LOGO} alt="Screenly" className="hidden h-10 min-[420px]:block" />
					<img src={SYMBOL} alt="Screenly" className="size-8 min-[420px]:hidden" />
				</div>
				<nav aria-label={s.mainMenu} className="ml-auto flex gap-1 md:ml-0 md:flex-col">
					<NavItem icon={House} label={s.home} active={isHome} onClick={() => setSection("home")} />
					<NavItem
						icon={LibraryBig}
						label={s.library}
						count={all.length}
						active={!isHome && section === "library"}
						onClick={() => !recorder.recording && setSection("library")}
					/>
					{isAdmin && (
						<NavItem
							icon={Users}
							label={s.members}
							count={members.members?.filter((item) => item.status === "pending").length}
							active={!isHome && section === "members"}
							onClick={() => !recorder.recording && setSection("members")}
						/>
					)}
				</nav>
				<div className="hidden md:mt-auto md:block">
					<div className="flex gap-2.5 px-2.5 pb-4 text-xs leading-relaxed">
						<HardDrive size={15} className="mt-0.5 shrink-0 text-white/55" aria-hidden />
						<div>
							<p className="font-medium text-white/85">
								{totalSize > 0 ? `${formatSize(totalSize, locale)} ${s.usedHere}` : s.storedHere}
							</p>
							<p className="mt-1 text-white/55">{s.storedHint}</p>
						</div>
					</div>
				</div>
				<LanguageSelect className="hidden md:flex" />
				<AccountMenu />
			</aside>

			<main className="min-w-0 flex-1 px-4 py-5 sm:px-8 sm:py-8">
				{!isHome && section === "members" ? (
					<MembersPage {...members} />
				) : (
					<div className="mx-auto max-w-[1180px]">
						{isHome ? (
							<>
								<RecorderStage recorder={recorder} />
								<div className="mb-4 mt-9 flex items-center justify-between">
									<h2 className="text-lg font-semibold tracking-tight">{s.recent}</h2>
									{all.length > RECENT_COUNT && !recorder.recording && (
										<button
											type="button"
											onClick={() => setSection("library")}
											className={`rounded-md px-2 py-1 text-sm font-medium text-[#4fd39a] hover:text-white ${focusRing}`}
										>
											{s.viewAll}
										</button>
									)}
								</div>
							</>
						) : (
							<div className="mb-7 flex flex-wrap items-center gap-3">
								<h1 className="mr-auto text-2xl font-semibold tracking-tight">{s.library}</h1>
								{all.length > 0 && (
									<label className="flex h-10 w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 focus-within:ring-2 focus-within:ring-[#4fd39a] sm:w-64">
										<Search size={15} className="text-white/55" aria-hidden />
										<input
											type="search"
											value={query}
											onChange={(event) => setQuery(event.target.value)}
											placeholder={s.search}
											aria-label={s.search}
											className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/55"
										/>
									</label>
								)}
								<button
									type="button"
									disabled={!navigator.mediaDevices?.getDisplayMedia}
									onClick={recorder.toggleRecording}
									className={primaryButton}
								>
									<MonitorUp size={17} aria-hidden />
									{s.record}
								</button>
							</div>
						)}

						{failed && <p className="text-sm text-red-300">{s.loadFailed}</p>}
						{recordings && all.length === 0 && (
							<div className="flex flex-col items-center rounded-2xl border border-dashed border-white/15 px-6 py-14 text-center">
								<Clapperboard size={30} strokeWidth={1.5} className="text-white/45" aria-hidden />
								<p className="mt-4 text-sm font-semibold">{s.emptyTitle}</p>
								<p className="mt-1 max-w-[40ch] text-balance text-sm text-white/60">
									{s.emptyText}
								</p>
							</div>
						)}
						{all.length > 0 && visible.length === 0 && (
							<p className="text-sm text-white/60">{s.noResults}</p>
						)}
						<RecordingGrid
							recordings={visible}
							disabled={recorder.recording}
							onRename={rename}
							onDelete={remove}
						/>
					</div>
				)}
			</main>
		</div>
	);
}
