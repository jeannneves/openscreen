// @vitest-environment node
import { getDatabase } from "@netlify/database";
import { NetlifyDB } from "@netlify/database-dev";
import type { User } from "@netlify/identity";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { listMembers, requireAdmin, signInMember, updateMember } from "./members";

const OWNERS = "other@example.com, Owner@example.com";
const user = (id: string, provider: User["provider"] = "google"): User => ({
	id,
	email: `${id}@example.com`,
	name: id,
	provider,
});

const server = new NetlifyDB();
let db: ReturnType<typeof getDatabase>;

beforeAll(async () => {
	const connectionString = await server.start();
	await server.applyMigrations("./netlify/database/migrations");
	db = getDatabase({ connectionString });
}, 30_000);
afterAll(async () => {
	await db.pool.end();
	await server.stop();
});
beforeEach(async () => {
	await db.sql`DELETE FROM members`;
});

const signIn = (id: string) => signInMember(db.sql, user(id), OWNERS);

describe("members", () => {
	it("makes the owner an active admin and everyone else pending", async () => {
		expect(await signIn("owner")).toMatchObject({ role: "admin", status: "active", isOwner: true });
		expect(await signIn("ana")).toMatchObject({ role: "member", status: "pending" });
	});

	it("refuses visitors without a Google login, even with the owner's address", async () => {
		await expect(signInMember(db.sql, null, OWNERS)).rejects.toMatchObject({ status: 401 });
		await expect(signInMember(db.sql, user("owner", "email"), OWNERS)).rejects.toMatchObject({
			status: 403,
		});
		await expect(
			signInMember(db.sql, { ...user("owner"), provider: undefined }, OWNERS),
		).rejects.toMatchObject({
			status: 403,
		});
		expect(await listMembers(db.sql, OWNERS)).toEqual([]);
	});

	it("keeps an approval across visits and applies a block at once", async () => {
		const owner = await signIn("owner");
		await signIn("ana");
		await updateMember(db.sql, owner, "ana", { status: "active", role: "admin" }, OWNERS);
		expect(await signIn("ana")).toMatchObject({ role: "admin", status: "active" });
		await requireAdmin(db.sql, user("ana"), OWNERS);

		await updateMember(db.sql, owner, "ana", { status: "blocked" }, OWNERS);
		await expect(requireAdmin(db.sql, user("ana"), OWNERS)).rejects.toMatchObject({ status: 403 });
	});

	it("lets only admins manage members", async () => {
		await signIn("ana");
		await expect(requireAdmin(db.sql, user("ana"), OWNERS)).rejects.toMatchObject({ status: 403 });
	});

	it("protects the owner, the admin's own access and invalid values", async () => {
		const owner = await signIn("owner");
		await signIn("ana");
		const ana = await updateMember(
			db.sql,
			owner,
			"ana",
			{ status: "active", role: "admin" },
			OWNERS,
		);
		const change = (by: typeof ana, id: string, changes: unknown) =>
			updateMember(db.sql, by, id, changes, OWNERS);
		await expect(change(ana, "owner", { status: "blocked" })).rejects.toMatchObject({
			status: 403,
		});
		await expect(change(ana, "ana", { role: "member" })).rejects.toMatchObject({ status: 400 });
		await expect(change(owner, "ana", { role: "root" })).rejects.toMatchObject({ status: 400 });
		await expect(change(owner, "ana", null)).rejects.toMatchObject({ status: 400 });
		await expect(change(owner, "nobody", { role: "admin" })).rejects.toMatchObject({ status: 404 });
	});

	it("lists people waiting for approval first", async () => {
		await signIn("ana");
		await signIn("owner");
		expect((await listMembers(db.sql, OWNERS)).map((member) => member.id)).toEqual([
			"ana",
			"owner",
		]);
	});
});
