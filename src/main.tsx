import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import { I18nProvider } from "./contexts/I18nContext";
import "./index.css";

const windowType = new URLSearchParams(window.location.search).get("windowType") || "";
if (
	windowType === "hud-overlay" ||
	windowType === "source-selector" ||
	windowType === "countdown-overlay"
) {
	document.body.style.background = "transparent";
	document.documentElement.style.background = "transparent";
	document.getElementById("root")?.style.setProperty("background", "transparent");
}

async function render() {
	let Root = App;
	if (import.meta.env.MODE === "web") {
		const [{ installWebApi }, { WebApp }] = await Promise.all([
			import("./web/webApi"),
			import("./web/WebApp"),
		]);
		installWebApi();
		Root = WebApp;
		document.title = "OpenScreen Web";
	}

	ReactDOM.createRoot(document.getElementById("root")!).render(
		<React.StrictMode>
			<I18nProvider>
				<Root />
			</I18nProvider>
		</React.StrictMode>,
	);
}

void render();
