import { getDatabase } from "@netlify/database";
import type { Config, Context } from "@netlify/functions";
import { getUser, verifyRequestOrigin } from "@netlify/identity";
import { ownerEmails, respond } from "../lib/http";
import { HttpError, listMembers, requireAdmin, updateMember } from "../lib/members";

export default (request: Request, context: Context) =>
	respond(async () => {
		const { sql } = getDatabase();
		const owners = ownerEmails();
		if (request.method === "PATCH") verifyRequestOrigin(request);
		const admin = await requireAdmin(sql, await getUser(), owners);
		const { id } = context.params;

		if (request.method === "GET" && !id) return { members: await listMembers(sql, owners) };
		if (request.method === "PATCH" && id) {
			const changes = await request.json().catch(() => null);
			return { member: await updateMember(sql, admin, id, changes, owners) };
		}
		throw new HttpError(405, "Method not allowed");
	});

export const config: Config = {
	path: ["/api/members", "/api/members/:id"],
	method: ["GET", "PATCH"],
};
