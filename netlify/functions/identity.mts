import type { UserValidateEvent } from "@netlify/functions";

export default {
	/** Screenly only accepts Google, so refuse accounts created with an email and password. */
	userValidate(event: UserValidateEvent) {
		if (event.user.appMetadata?.provider === "email") return event.deny();
	},
};
