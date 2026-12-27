import { AuthError } from "@netlify/identity";
import { HttpError } from "./members";

/** Emails (comma separated) that are always admins. Set in the Netlify project, not in code. */
export function ownerEmails(): string {
	return process.env.ADMIN_EMAILS ?? "";
}

/** Runs a handler and turns expected failures into JSON errors. */
export async function respond(work: () => Promise<unknown>): Promise<Response> {
	const headers = { "Cache-Control": "no-store" };
	try {
		return Response.json(await work(), { headers });
	} catch (error) {
		const known = error instanceof HttpError || error instanceof AuthError;
		if (!known) console.error(error);
		return Response.json(
			{ error: known ? error.message : "Something went wrong" },
			{ status: (known && error.status) || 500, headers },
		);
	}
}
