import { lazy, Suspense, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ShortcutsProvider } from "@/contexts/ShortcutsContext";
import { loadAllCustomFonts } from "@/lib/customFonts";
import { AuthGate } from "./AuthGate";
import { HomePage } from "./HomePage";
import { WEB_VIEW_EVENT, type WebView } from "./webApi";

const VideoEditor = lazy(() => import("@/components/video-editor/VideoEditor"));
const ShortcutsConfigDialog = lazy(() =>
	import("@/components/video-editor/ShortcutsConfigDialog").then((module) => ({
		default: module.ShortcutsConfigDialog,
	})),
);

export function WebApp() {
	const [view, setView] = useState<WebView>("home");

	useEffect(() => {
		const onView = (event: Event) => setView((event as CustomEvent<WebView>).detail);
		window.addEventListener(WEB_VIEW_EVENT, onView);
		loadAllCustomFonts().catch((error) => console.error("Failed to load custom fonts:", error));
		return () => window.removeEventListener(WEB_VIEW_EVENT, onView);
	}, []);

	return (
		<TooltipProvider>
			<AuthGate>
				{view === "home" ? (
					<HomePage />
				) : (
					<ShortcutsProvider>
						<Suspense fallback={<div className="h-screen bg-[#09090b]" />}>
							<VideoEditor />
							<ShortcutsConfigDialog />
						</Suspense>
					</ShortcutsProvider>
				)}
			</AuthGate>
			<Toaster theme="dark" />
		</TooltipProvider>
	);
}
