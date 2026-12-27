export const focusRing =
	"outline-none focus-visible:ring-2 focus-visible:ring-[#4fd39a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0b0d]";

const button = `inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${focusRing}`;

export const primaryButton = `${button} bg-[#34B27B] text-[#04130c] hover:bg-[#45c98e] disabled:cursor-not-allowed disabled:opacity-40`;

export const secondaryButton = `${button} border border-white/10 bg-white/[0.06] text-white/90 hover:bg-white/[0.12]`;
