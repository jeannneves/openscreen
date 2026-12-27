import { useState } from "react";
import type { Member } from "./api";

export function Avatar({ member }: { member: Member }) {
	const [broken, setBroken] = useState(false);
	if (member.avatarUrl && !broken) {
		return (
			<img
				src={member.avatarUrl}
				alt=""
				// Google refuses some avatar requests that carry a referrer.
				referrerPolicy="no-referrer"
				onError={() => setBroken(true)}
				className="size-8 shrink-0 rounded-full object-cover"
			/>
		);
	}
	return (
		<span
			aria-hidden
			className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#7CC6AA] text-sm font-semibold text-[#0D1414]"
		>
			{(member.name ?? member.email).charAt(0).toUpperCase()}
		</span>
	);
}
