import { getDatabase } from "@netlify/database";
import type { Config } from "@netlify/functions";
import { getUser } from "@netlify/identity";
import { ownerEmails, respond } from "../lib/http";
import { signInMember } from "../lib/members";

export default () =>
	respond(async () => {
		const user = await getUser();
		return { member: await signInMember(getDatabase().sql, user, ownerEmails()) };
	});

export const config: Config = { path: "/api/session", method: "GET" };
