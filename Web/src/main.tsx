import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Route, Routes } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";
import { RequireAuth } from "@/components/require-auth";
import DemoPage from "./pages/demo.tsx";
import MainLayout from "./pages/main.tsx";
import { initTheme } from "./components/theme-switcher";

initTheme();


createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<HashRouter>
			<Routes>
				<Route path="/" element={<App />} />
				<Route path="/demo" element={<DemoPage />} />
				<Route
					path="/main/:section?"
					element={
						<RequireAuth>
							<MainLayout />
						</RequireAuth>
					}
				/>
			</Routes>
		</HashRouter>
	</StrictMode>,
);
