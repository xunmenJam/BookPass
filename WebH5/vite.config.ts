import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react(), tailwindcss()],
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"),
		},
	},
	server: {
		host: true,
		port: 5200,
		strictPort: true,
		proxy: {
			"/proxy": {
				target: "http://127.0.0.39:80",
				changeOrigin: true,
				rewrite: (p) => p.replace(/^\/proxy/, ""),
			},
		},
	},
});
