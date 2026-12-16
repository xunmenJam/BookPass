import { useState } from "react";
import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

const STORAGE_KEY = "bookpass-gate-dark";

export function initTheme() {
	const dark = localStorage.getItem(STORAGE_KEY) === "1";
	document.documentElement.classList.toggle("dark", dark);
}

export function ThemeSwitcher() {
	const [dark, setDark] = useState<boolean>(() => document.documentElement.classList.contains("dark"));
	const toggle = () => {
		const next = !dark;
		document.documentElement.classList.toggle("dark", next);
		localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
		setDark(next);
	};
	return (
		<Button
			variant="ghost"
			size="icon"
			onClick={toggle}
			aria-label="切换主题"
			aria-pressed={dark}
			className="outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
		>
			{dark ? <Sun className="size-5" strokeWidth={1.6} aria-hidden="true" /> : <Moon className="size-5" strokeWidth={1.6} aria-hidden="true" />}
		</Button>
	);
}
