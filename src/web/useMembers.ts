import { useCallback, useEffect, useState } from "react";
import { changeMember, fetchMembers, type Member, type MemberChanges } from "./api";

export function useMembers(enabled: boolean) {
	/** null while loading. */
	const [members, setMembers] = useState<Member[] | null>(null);
	const [failed, setFailed] = useState(false);

	const reload = useCallback(async () => {
		try {
			setMembers(await fetchMembers());
			setFailed(false);
		} catch (error) {
			console.error("Could not load the users:", error);
			setFailed(true);
		}
	}, []);

	useEffect(() => {
		if (enabled) void reload();
	}, [enabled, reload]);

	const change = useCallback(async (id: string, changes: MemberChanges) => {
		const updated = await changeMember(id, changes);
		setMembers((current) => current?.map((item) => (item.id === id ? updated : item)) ?? null);
	}, []);

	return { members, failed, reload, change };
}
