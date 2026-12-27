import { lazy, Suspense, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ShortcutsProvider } from "@/contexts/ShortcutsContext";
import { loadAllCustomFonts } from "@/lib/customFonts";
import { RecordPage } from "./RecordPage";
import { WEB_VIEW_EVENT, type WebView } from "./webApi";

const VideoEditor = lazy(() => import("@/components/video-editor/VideoEditor"));
const ShortcutsConfigDialog = lazy(() =>
	import("@/components/video-editor/ShortcutsConfigDialog").then((module) => ({
		default: module.ShortcutsConfigDialog,
	})),
);

export function WebApp() {
	const [view, setView] = useState<WebView>("record");

	useEffect(() => {
		const onView = (event: Event) => setView((event as CustomEvent<WebView>).detail);
		window.addEventListener(WEB_VIEW_EVENT, onView);
		loadAllCustomFonts().catch((error) => console.error("Failed to load custom fonts:", error));
		return () => window.removeEventListener(WEB_VIEW_EVENT, onView);
	}, []);

	return (
		<TooltipProvider>
			{view === "record" ? (
				<RecordPage />
			) : (
				<ShortcutsProvider>
					<Suspense fallback={<div className="h-screen bg-[#09090b]" />}>
						<VideoEditor />
						<ShortcutsConfigDialog />
					</Suspense>
				</ShortcutsProvider>
			)}
			<Toaster theme="dark" />
		</TooltipProvider>
	);
}
