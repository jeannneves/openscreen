import type { getDatabase } from "@netlify/database";
import type { User } from "@netlify/identity";

type Sql = ReturnType<typeof getDatabase>["sql"];

export type MemberRole = "member" | "admin";
export type MemberStatus = "pending" | "active" | "blocked";

export interface Member {
	id: string;
	email: string;
	name: string | null;
	avatarUrl: string | null;
	role: MemberRole;
	status: MemberStatus;
	createdAt: string;
	lastSeenAt: string;
	/** Listed in ADMIN_EMAILS: always an active admin, and nobody can change that in the app. */
	isOwner: boolean;
}

type MemberRow = Omit<Member, "isOwner">;

export class HttpError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

function isOwner(email: string, ownerEmails: string): boolean {
	return ownerEmails
		.split(",")
		.map((item) => item.trim().toLowerCase())
		.filter(Boolean)
		.includes(email.toLowerCase());
}

/**
 * Records a visit and returns the visitor's membership, creating it as pending the first time.
 * Role and status always come from the database, so a change applies on the next request instead
 * of waiting for the login token to refresh.
 */
export async function signInMember(
	sql: Sql,
	user: User | null,
	ownerEmails: string,
): Promise<Member> {
	if (!user) throw new HttpError(401, "Not signed in");
	// Only Google proves that the visitor owns the address, and owners are matched by address.
	if (user.provider !== "google" || !user.email) {
		throw new HttpError(403, "Sign in with Google");
	}
	const owner = isOwner(user.email, ownerEmails);
	const role = owner ? "admin" : "member";
	const status = owner ? "active" : "pending";
	const [row] = await sql<MemberRow>`
		INSERT INTO members (id, email, name, avatar_url, role, status)
		VALUES (${user.id}, ${user.email}, ${user.name ?? null}, ${user.pictureUrl ?? null}, ${role}, ${status})
		ON CONFLICT (id) DO UPDATE SET
			email = EXCLUDED.email,
			name = EXCLUDED.name,
			avatar_url = EXCLUDED.avatar_url,
			role = CASE WHEN ${owner}::boolean THEN 'admin' ELSE members.role END,
			status = CASE WHEN ${owner}::boolean THEN 'active' ELSE members.status END,
			last_seen_at = NOW()
		RETURNING id, email, name, avatar_url AS "avatarUrl", role, status,
			created_at AS "createdAt", last_seen_at AS "lastSeenAt"`;
	return { ...row, isOwner: owner };
}

export async function requireAdmin(
	sql: Sql,
	user: User | null,
	ownerEmails: string,
): Promise<Member> {
	const member = await signInMember(sql, user, ownerEmails);
	if (member.role !== "admin" || member.status !== "active") {
		throw new HttpError(403, "Admins only");
	}
	return member;
}

export async function listMembers(sql: Sql, ownerEmails: string): Promise<Member[]> {
	const rows = await sql<MemberRow>`
		SELECT id, email, name, avatar_url AS "avatarUrl", role, status,
			created_at AS "createdAt", last_seen_at AS "lastSeenAt"
		FROM members
		ORDER BY (status = 'pending') DESC, created_at DESC`;
	return rows.map((row) => ({ ...row, isOwner: isOwner(row.email, ownerEmails) }));
}

const ROLES: readonly unknown[] = ["member", "admin"];
const STATUSES: readonly unknown[] = ["active", "blocked"];

export async function updateMember(
	sql: Sql,
	admin: Member,
	id: string,
	changes: unknown,
	ownerEmails: string,
): Promise<Member> {
	const { role = null, status = null } = (changes ?? {}) as { role?: unknown; status?: unknown };
	if (
		(role === null && status === null) ||
		(role !== null && !ROLES.includes(role)) ||
		(status !== null && !STATUSES.includes(status))
	) {
		throw new HttpError(400, "Invalid change");
	}
	if (id === admin.id) throw new HttpError(400, "You cannot change your own access");

	const [target] = await sql<{ email: string }>`SELECT email FROM members WHERE id = ${id}`;
	if (!target) throw new HttpError(404, "Member not found");
	if (isOwner(target.email, ownerEmails)) throw new HttpError(403, "The owner cannot be changed");

	const [row] = await sql<MemberRow>`
		UPDATE members SET
			role = COALESCE(${role as string | null}::text, role),
			status = COALESCE(${status as string | null}::text, status)
		WHERE id = ${id}
		RETURNING id, email, name, avatar_url AS "avatarUrl", role, status,
			created_at AS "createdAt", last_seen_at AS "lastSeenAt"`;
	return { ...row, isOwner: false };
}
