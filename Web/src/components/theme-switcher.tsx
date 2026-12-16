import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
	CheckIcon,
	ChevronDownIcon,
	MoonIcon,
	PaletteIcon,
	SparklesIcon,
	SquareRoundCornerIcon,
	SunIcon,
} from "lucide-react"
import { cn } from "cn"

export const THEMES = [
	{ value: "default", label: "默认 · 近黑" },
	{ value: "blue", label: "iOS 蓝 #007AFF" },
	{ value: "green", label: "翠绿" },
	{ value: "violet", label: "紫罗兰" },
	{ value: "orange", label: "活力橙" },
	{ value: "rose", label: "玫瑰红" },
] as const;

export type ThemeValue = (typeof THEMES)[number]["value"];

export const RADIUS_LEVELS = [
	"0.1",
	"0.2",
	"0.3",
	"0.4",
	"0.5",
	"0.6",
	"0.7",
	"0.8",
	"0.9",
	"1.0",
] as const;
export const DEFAULT_RADIUS = "0.625";

const STORAGE_KEY = "app-theme";
const DARK_KEY = "app-dark";
const RADIUS_KEY = "app-radius";
const ANIM_KEY = "app-anim";

export function applyTheme(theme: string) {
	const el = document.documentElement;
	for (const t of THEMES) {
		if (t.value !== "default") el.classList.remove(`theme-${t.value}`);
	}
	if (theme !== "default") el.classList.add(`theme-${theme}`);
	localStorage.setItem(STORAGE_KEY, theme);
}

export function applyDark(dark: boolean) {
	document.documentElement.classList.toggle("dark", dark);
	localStorage.setItem(DARK_KEY, dark ? "1" : "0");
}

export function applyRadius(level: string) {
	document.documentElement.style.setProperty("--radius", `${level}rem`);
	localStorage.setItem(RADIUS_KEY, level);
}

export function applyAnim(enabled: boolean) {
	document.documentElement.classList.toggle("no-anim", !enabled);
	localStorage.setItem(ANIM_KEY, enabled ? "1" : "0");
}

export function initTheme() {
	applyTheme(localStorage.getItem(STORAGE_KEY) ?? "default");
	applyDark(localStorage.getItem(DARK_KEY) === "1");
	applyRadius(localStorage.getItem(RADIUS_KEY) ?? DEFAULT_RADIUS);
	applyAnim(localStorage.getItem(ANIM_KEY) === "1");
}

export function ThemeMenu({ className }: { className?: string }) {
	const [theme, setTheme] = useState<string>(
		() => localStorage.getItem(STORAGE_KEY) ?? "default",
	);
	const [dark, setDark] = useState(() =>
		document.documentElement.classList.contains("dark"),
	);
	const [radius, setRadius] = useState(
		() => localStorage.getItem(RADIUS_KEY) ?? DEFAULT_RADIUS,
	);
	const [anim, setAnim] = useState(
		() => localStorage.getItem(ANIM_KEY) === "1",
	);
	const current = THEMES.find((t) => t.value === theme);

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="ghost" size="sm" className={cn("gap-1.5", className)}>
					<PaletteIcon className="size-4" />
					<span className="hidden sm:inline">{current?.label ?? "主题"}</span>
					<ChevronDownIcon className="size-3.5 text-muted-foreground" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-44">
				{THEMES.map((t) => (
					<DropdownMenuItem
						key={t.value}
						onClick={() => {
							setTheme(t.value);
							applyTheme(t.value);
						}}
					>
						<span
							className="size-3 shrink-0 rounded-full border"
							style={{ background: THEME_SWATCH[t.value] }}
						/>
						{t.label}
						{t.value === theme && <CheckIcon className="ml-auto size-4" />}
					</DropdownMenuItem>
				))}
				<DropdownMenuSeparator />
				<DropdownMenuSub>
					<DropdownMenuSubTrigger>
						<SquareRoundCornerIcon />
						圆角
						<span className="pl-1 text-xs text-muted-foreground">
							{radius}rem
						</span>
					</DropdownMenuSubTrigger>
					<DropdownMenuSubContent className="max-h-72">
						{RADIUS_LEVELS.map((r) => (
							<DropdownMenuItem
								key={r}
								onClick={() => {
									setRadius(r);
									applyRadius(r);
								}}
							>
								{r} rem
								{r === radius && <CheckIcon className="ml-auto size-4" />}
							</DropdownMenuItem>
						))}
					</DropdownMenuSubContent>
				</DropdownMenuSub>
				<DropdownMenuCheckboxItem
					checked={anim}
					onCheckedChange={(v) => {
						setAnim(v === true);
						applyAnim(v === true);
					}}
				>
					<SparklesIcon />
					动画开启
				</DropdownMenuCheckboxItem>
				<DropdownMenuSeparator />
				<DropdownMenuCheckboxItem
					checked={dark}
					onCheckedChange={(v) => {
						setDark(v === true);
						applyDark(v === true);
					}}
				>
					{dark ? <SunIcon /> : <MoonIcon />}
					暗夜模式
				</DropdownMenuCheckboxItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const THEME_SWATCH: Record<ThemeValue, string> = {
	default: "oklch(0.205 0 0)",
	blue: "oklch(0.623 0.214 260)",
	green: "oklch(0.596 0.13 163)",
	violet: "oklch(0.541 0.247 293)",
	orange: "oklch(0.646 0.194 41)",
	rose: "oklch(0.586 0.253 17)",
};
