import { MoreHorizontal, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/contexts/I18nContext";
import { useMember } from "./AuthGate";
import { Avatar } from "./Avatar";
import type { Member, MemberChanges } from "./api";
import { formatDate } from "./format";
import { useWebStrings } from "./strings";
import { focusRing, secondaryButton } from "./styles";
import type { useMembers } from "./useMembers";

const STATUS_STYLE: Record<Member["status"], string> = {
	pending: "bg-amber-400/15 text-amber-200",
	active: "bg-[#34B27B]/15 text-[#7CC6AA]",
	blocked: "bg-red-400/15 text-red-300",
};

export function MembersPage({ members, failed, reload, change }: ReturnType<typeof useMembers>) {
	const s = useWebStrings();
	const { locale } = useI18n();
	const me = useMember();
	const [query, setQuery] = useState("");
	const [busyId, setBusyId] = useState<string | null>(null);

	// New sign-ups may have arrived since the home page loaded the list.
	useEffect(() => {
		void reload();
	}, [reload]);

	const statusLabel = {
		pending: s.statusPending,
		active: s.statusActive,
		blocked: s.statusBlocked,
	};
	const search = query.trim().toLocaleLowerCase(locale);
	const visible = (members ?? []).filter((item) =>
		`${item.name ?? ""} ${item.email}`.toLocaleLowerCase(locale).includes(search),
	);
	const waiting = (members ?? []).filter((item) => item.status === "pending").length;

	const apply = async (id: string, changes: MemberChanges) => {
		setBusyId(id);
		try {
			await change(id, changes);
		} catch (error) {
			console.error("Could not change the user:", error);
			toast.error(s.membersChangeFailed);
		} finally {
			setBusyId(null);
		}
	};

	const menuFor = (item: Member): { label: string; changes: MemberChanges }[] => {
		if (item.status === "blocked") return [{ label: s.unblock, changes: { status: "active" } }];
		const block = { label: s.block, changes: { status: "blocked" as const } };
		if (item.status === "pending") return [block];
		return [
			item.role === "admin"
				? { label: s.removeAdmin, changes: { role: "member" } }
				: { label: s.makeAdmin, changes: { role: "admin" } },
			block,
		];
	};

	return (
		<div className="mx-auto max-w-[1180px]">
			<div className="mb-7 flex flex-wrap items-end gap-4">
				<div className="mr-auto">
					<h1 className="text-2xl font-semibold tracking-tight">{s.members}</h1>
					<p className="mt-1 text-sm text-white/65">
						{waiting > 0 ? `${waiting} ${s.membersWaiting}` : s.membersText}
					</p>
				</div>
				<label className="flex h-10 w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 focus-within:ring-2 focus-within:ring-[#4fd39a] sm:w-72">
					<Search size={15} className="text-white/55" aria-hidden />
					<input
						type="search"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						placeholder={s.searchMembers}
						aria-label={s.searchMembers}
						className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/55"
					/>
				</label>
			</div>

			{failed && (
				<p role="alert" className="mb-4 flex items-center gap-3 text-sm text-red-300">
					{s.membersLoadFailed}
					<button type="button" onClick={() => void reload()} className={secondaryButton}>
						{s.tryAgain}
					</button>
				</p>
			)}
			{members && visible.length === 0 && <p className="text-sm text-white/60">{s.noMembers}</p>}
			{visible.length > 0 && (
				<table className="w-full text-left text-sm">
					<thead className="text-xs text-white/55">
						<tr className="border-b border-white/10">
							<th className="pb-2.5 font-medium">{s.member}</th>
							<th className="hidden pb-2.5 font-medium md:table-cell">{s.role}</th>
							<th className="hidden pb-2.5 font-medium sm:table-cell">{s.status}</th>
							<th className="hidden pb-2.5 font-medium lg:table-cell">{s.lastSeen}</th>
							<th className="pb-2.5">
								<span className="sr-only">{s.actions}</span>
							</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-white/[0.07]">
						{visible.map((item) => {
							const name = item.name ?? item.email;
							const status = (
								<span
									className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[item.status]}`}
								>
									{statusLabel[item.status]}
								</span>
							);
							return (
								<tr key={item.id}>
									<td className="w-full max-w-0 py-3 pr-4 md:w-[45%]">
										<div className="flex items-center gap-3">
											<Avatar member={item} />
											<div className="min-w-0">
												<p className="truncate font-medium text-white/90">
													{name}
													{item.id === me?.id && (
														<span className="font-normal text-white/55"> ({s.you})</span>
													)}
												</p>
												<p className="truncate text-xs text-white/55">{item.email}</p>
												<div className="mt-1.5 sm:hidden">{status}</div>
											</div>
										</div>
									</td>
									<td className="hidden whitespace-nowrap py-3 pr-4 text-white/75 md:table-cell">
										{item.role === "admin" ? s.roleAdmin : s.roleMember}
									</td>
									<td className="hidden py-3 pr-4 sm:table-cell">{status}</td>
									<td className="hidden whitespace-nowrap py-3 pr-4 text-white/65 lg:table-cell">
										{formatDate(new Date(item.lastSeenAt).getTime(), locale)}
									</td>
									<td className="py-3">
										{!item.isOwner && item.id !== me?.id && (
											<div className="flex items-center justify-end gap-1.5">
												{item.status === "pending" && (
													<button
														type="button"
														disabled={busyId === item.id}
														aria-label={`${s.approve}: ${name}`}
														onClick={() => void apply(item.id, { status: "active" })}
														className={`h-8 rounded-lg bg-[#34B27B] px-3 text-xs font-semibold text-[#04130c] hover:bg-[#45c98e] disabled:opacity-40 ${focusRing}`}
													>
														{s.approve}
													</button>
												)}
												<DropdownMenu>
													<DropdownMenuTrigger
														disabled={busyId === item.id}
														aria-label={`${s.moreActions}: ${name}`}
														className={`flex size-8 items-center justify-center rounded-lg text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-40 ${focusRing}`}
													>
														<MoreHorizontal size={17} aria-hidden />
													</DropdownMenuTrigger>
													<DropdownMenuContent
														align="end"
														className="border-white/10 bg-[#15171b] text-white"
													>
														{menuFor(item).map(({ label, changes }) => (
															<DropdownMenuItem
																key={label}
																onSelect={() => void apply(item.id, changes)}
															>
																{label}
															</DropdownMenuItem>
														))}
													</DropdownMenuContent>
												</DropdownMenu>
											</div>
										)}
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			)}
		</div>
	);
}
