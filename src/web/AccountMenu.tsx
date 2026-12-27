import { LogOut } from "lucide-react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut, useMember } from "./AuthGate";
import { Avatar } from "./Avatar";
import { useWebStrings } from "./strings";
import { focusRing } from "./styles";

export function AccountMenu() {
	const s = useWebStrings();
	const member = useMember();
	if (!member) return null;
	const name = member.name ?? member.email;
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label={name}
				className={`flex items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-white/[0.06] md:mt-2 md:w-full ${focusRing}`}
			>
				<Avatar member={member} />
				<span className="hidden min-w-0 flex-1 md:block">
					<span className="block truncate text-sm font-medium">{name}</span>
					<span className="block truncate text-xs text-white/55">
						{member.role === "admin" ? s.roleAdmin : s.roleMember}
					</span>
				</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="border-white/10 bg-[#15171b] text-white">
				<p className="max-w-[240px] truncate px-2 py-1.5 text-xs text-white/55">{member.email}</p>
				<DropdownMenuItem onSelect={() => void signOut()}>
					<LogOut size={14} aria-hidden />
					{s.signOut}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
