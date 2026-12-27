import { getSettings, getUser, handleAuthCallback, logout, oauthLogin } from "@netlify/identity";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import { getAssetPath } from "@/lib/assetPath";
import { fetchSession, type Member } from "./api";
import { LanguageSelect } from "./LanguageSelect";
import { STAGE_WALLPAPER } from "./RecorderStage";
import { useWebStrings } from "./strings";
import { focusRing, primaryButton, secondaryButton } from "./styles";

type Session =
	| { state: "loading" }
	| { state: "signedOut"; failed: boolean }
	| { state: "error" }
	| { state: "member"; member: Member };

const MemberContext = createContext<Member | null>(null);

/** The signed-in member, or null in local development, where Netlify Identity does not run. */
export const useMember = () => useContext(MemberContext);

export async function signOut() {
	await logout().catch((error) => console.error("Could not end the session cleanly:", error));
	window.location.reload();
}

async function readSession(): Promise<Session> {
	let failed = new URLSearchParams(window.location.hash.slice(1)).has("error");
	try {
		await handleAuthCallback();
	} catch (error) {
		console.error("Sign-in failed:", error);
		failed = true;
	}
	if (failed) window.history.replaceState(null, "", window.location.pathname);
	if (!(await getUser())) return { state: "signedOut", failed };
	return { state: "member", member: await fetchSession() };
}

function GoogleMark() {
	return (
		<svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden="true">
			<path
				fill="#EA4335"
				d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
			/>
			<path
				fill="#4285F4"
				d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
			/>
			<path
				fill="#FBBC05"
				d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
			/>
			<path
				fill="#34A853"
				d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
			/>
		</svg>
	);
}

/** Same composition as the recorder: a window over a wallpaper. */
function AccessScreen({
	title,
	text,
	children,
}: {
	title: string;
	text: string;
	children: ReactNode;
}) {
	return (
		<main
			className="flex min-h-screen items-center justify-center bg-[#1d1a6b] bg-cover bg-center p-4 text-white"
			style={{ backgroundImage: `url("${STAGE_WALLPAPER}")` }}
		>
			<div className="w-full max-w-[420px] rounded-2xl bg-[#0d0e11] p-7 shadow-[0_30px_80px_-12px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.09)] sm:p-9">
				<img src={getAssetPath("screenly-logo.svg")} alt="Screenly" className="-ml-1.5 h-11" />
				<h1 className="mt-7 text-balance text-2xl font-semibold tracking-tight">{title}</h1>
				<p className="mt-2 text-pretty text-sm leading-relaxed text-white/65">{text}</p>
				<div className="mt-7">{children}</div>
				<div className="mt-6 border-t border-white/[0.07] pt-3">
					<LanguageSelect className="-mx-2.5 flex" />
				</div>
			</div>
		</main>
	);
}

function LoginScreen({ failed }: { failed: boolean }) {
	const s = useWebStrings();
	const [ready, setReady] = useState<boolean | null>(null);

	useEffect(() => {
		getSettings()
			.then((settings) => setReady(settings.providers.google))
			.catch(() => setReady(false));
	}, []);

	return (
		<AccessScreen title={s.loginTitle} text={s.loginText}>
			<button
				type="button"
				disabled={!ready}
				onClick={() => oauthLogin("google")}
				className={`flex h-11 w-full items-center justify-center gap-3 rounded-lg bg-white text-sm font-semibold text-[#1f1f1f] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
			>
				<GoogleMark />
				{s.loginGoogle}
			</button>
			{(failed || ready === false) && (
				<p role="alert" className="mt-3 text-sm text-red-300">
					{ready === false ? s.loginNotReady : s.loginFailed}
				</p>
			)}
		</AccessScreen>
	);
}

export function AuthGate({ children }: { children: ReactNode }) {
	const s = useWebStrings();
	const [session, setSession] = useState<Session>({ state: "loading" });
	const started = useRef(false);

	const load = useCallback(async () => {
		try {
			setSession(await readSession());
		} catch (error) {
			console.error("Could not read the session:", error);
			setSession({ state: "error" });
		}
	}, []);

	useEffect(() => {
		// The sign-in callback can only be used once, and StrictMode runs effects twice.
		if (started.current || import.meta.env.DEV) return;
		started.current = true;
		void load();
	}, [load]);

	if (import.meta.env.DEV) return children;
	if (session.state === "loading") return <div className="min-h-screen bg-[#0a0b0d]" />;
	if (session.state === "signedOut") return <LoginScreen failed={session.failed} />;

	const leave = (
		<button type="button" onClick={() => void signOut()} className={secondaryButton}>
			{s.signOut}
		</button>
	);
	if (session.state === "error") {
		return (
			<AccessScreen title={s.sessionFailedTitle} text={s.sessionFailedText}>
				<div className="flex gap-2.5">
					<button type="button" onClick={() => void load()} className={primaryButton}>
						{s.tryAgain}
					</button>
					{leave}
				</div>
			</AccessScreen>
		);
	}

	const { member } = session;
	if (member.status !== "active") {
		const blocked = member.status === "blocked";
		return (
			<AccessScreen
				title={blocked ? s.blockedTitle : s.pendingTitle}
				text={blocked ? s.blockedText : s.pendingText}
			>
				<p className="mb-5 break-words text-sm text-white/65">
					{s.signedInAs} <span className="font-medium text-white">{member.email}</span>
				</p>
				<div className="flex gap-2.5">
					{!blocked && (
						<button type="button" onClick={() => void load()} className={primaryButton}>
							{s.checkAgain}
						</button>
					)}
					{leave}
				</div>
			</AccessScreen>
		);
	}
	return <MemberContext.Provider value={member}>{children}</MemberContext.Provider>;
}
