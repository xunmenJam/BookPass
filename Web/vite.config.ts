import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react(), tailwindcss()],
	define: {
		__BUILD_TIME__: JSON.stringify(
			new Date().toLocaleString("zh-CN", { hour12: false }) + " (dev)",
		),
	},
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
	server: {
		host: true,
		port: 5199,
		strictPort: true,
		proxy: {
			"/proxy": {
				target: "http://127.0.0.39:80", 				changeOrigin: true,
				rewrite: (path) => path.replace(/^\/proxy/, ""),
			},
		},
	},
});
