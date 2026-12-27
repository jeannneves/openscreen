// Client for the Netlify functions. The login travels in the Identity cookie.
import { refreshSession } from "@netlify/identity";
import type { Member } from "../../netlify/lib/members";

export type { Member };
export type MemberChanges = Partial<Pick<Member, "role" | "status">>;

async function call<T>(path: string, init?: RequestInit): Promise<T> {
	await refreshSession();
	const response = await fetch(path, init);
	if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
	return response.json();
}

export async function fetchSession(): Promise<Member> {
	return (await call<{ member: Member }>("/api/session")).member;
}

export async function fetchMembers(): Promise<Member[]> {
	return (await call<{ members: Member[] }>("/api/members")).members;
}

export async function changeMember(id: string, changes: MemberChanges): Promise<Member> {
	const { member } = await call<{ member: Member }>(`/api/members/${encodeURIComponent(id)}`, {
		method: "PATCH",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(changes),
	});
	return member;
}
