import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

type Palette = {
	id: string;
	name: string;
	hint: string;
	primary: string;
	onPrimary: string;
	secondary: string;
	onSecondary: string;
	accent: string;
	onAccent: string;
	background: string;
	foreground: string;
	card: string;
	cardForeground: string;
	muted: string;
	mutedForeground: string;
	border: string;
	destructive: string;
	ring: string;
};

const PALETTES: Palette[] = [
	{
		id: "saas",
		name: "SaaS 信任蓝",
		hint: "#1 SaaS General · 蓝 + 橙 CTA",
		primary: "#2563EB",
		onPrimary: "#FFFFFF",
		secondary: "#3B82F6",
		onSecondary: "#000000",
		accent: "#EA580C",
		onAccent: "#000000",
		background: "#F8FAFC",
		foreground: "#1E293B",
		card: "#FFFFFF",
		cardForeground: "#1E293B",
		muted: "#E9EFF8",
		mutedForeground: "#475569",
		border: "#E2E8F0",
		destructive: "#DC2626",
		ring: "#2563EB",
	},
	{
		id: "analytics",
		name: "分析深蓝",
		hint: "#7 Analytics Dashboard · 深蓝 + 琥珀",
		primary: "#1E40AF",
		onPrimary: "#FFFFFF",
		secondary: "#3B82F6",
		onSecondary: "#000000",
		accent: "#D97706",
		onAccent: "#000000",
		background: "#F8FAFC",
		foreground: "#1E3A8A",
		card: "#FFFFFF",
		cardForeground: "#1E3A8A",
		muted: "#E9EEF6",
		mutedForeground: "#475569",
		border: "#DBEAFE",
		destructive: "#DC2626",
		ring: "#1E40AF",
	},
	{
		id: "esign",
		name: "签约海军蓝",
		hint: "#175 E-signature · 海军蓝 + 绿",
		primary: "#1E3A5F",
		onPrimary: "#FFFFFF",
		secondary: "#2563EB",
		onSecondary: "#FFFFFF",
		accent: "#16A34A",
		onAccent: "#000000",
		background: "#F8FAFC",
		foreground: "#0F172A",
		card: "#FFFFFF",
		cardForeground: "#0F172A",
		muted: "#E9EEF5",
		mutedForeground: "#475569",
		border: "#CBD5E1",
		destructive: "#DC2626",
		ring: "#1E3A5F",
	},
	{
		id: "coworking",
		name: "协作蓝",
		hint: "#150 Virtual Coworking · 蓝 + 绿",
		primary: "#2563EB",
		onPrimary: "#FFFFFF",
		secondary: "#3B82F6",
		onSecondary: "#000000",
		accent: "#059669",
		onAccent: "#000000",
		background: "#F8FAFC",
		foreground: "#0F172A",
		card: "#FFFFFF",
		cardForeground: "#0F172A",
		muted: "#F1F5FD",
		mutedForeground: "#475569",
		border: "#E4ECFC",
		destructive: "#DC2626",
		ring: "#2563EB",
	},
	{
		id: "micro",
		name: "靛蓝",
		hint: "#2 Micro SaaS · 靛蓝 + 翠绿",
		primary: "#6366F1",
		onPrimary: "#000000",
		secondary: "#818CF8",
		onSecondary: "#0F172A",
		accent: "#059669",
		onAccent: "#000000",
		background: "#F5F3FF",
		foreground: "#1E1B4B",
		card: "#FFFFFF",
		cardForeground: "#1E1B4B",
		muted: "#EBEFF9",
		mutedForeground: "#475569",
		border: "#E0E7FF",
		destructive: "#DC2626",
		ring: "#6366F1",
	},
	{
		id: "healthcare",
		name: "医疗青",
		hint: "#8 Healthcare App · 青 + 绿",
		primary: "#0891B2",
		onPrimary: "#000000",
		secondary: "#22D3EE",
		onSecondary: "#0F172A",
		accent: "#059669",
		onAccent: "#000000",
		background: "#ECFEFF",
		foreground: "#164E63",
		card: "#FFFFFF",
		cardForeground: "#164E63",
		muted: "#E8F1F6",
		mutedForeground: "#475569",
		border: "#A5F3FC",
		destructive: "#DC2626",
		ring: "#0891B2",
	},
	{
		id: "b2b",
		name: "专业深灰蓝",
		hint: "#5 B2B Service · 深灰蓝 + 蓝 CTA",
		primary: "#0F172A",
		onPrimary: "#FFFFFF",
		secondary: "#334155",
		onSecondary: "#FFFFFF",
		accent: "#0369A1",
		onAccent: "#FFFFFF",
		background: "#F8FAFC",
		foreground: "#020617",
		card: "#FFFFFF",
		cardForeground: "#020617",
		muted: "#E8ECF1",
		mutedForeground: "#475569",
		border: "#E2E8F0",
		destructive: "#DC2626",
		ring: "#0F172A",
	},
];

const STYLE_ID = "bookpass-palette-preview";

function lightVars(p: Palette): string {
	return [
		"--primary:" + p.primary,
		"--primary-foreground:" + p.onPrimary,
		"--ring:" + p.ring,
		"--background:" + p.background,
		"--foreground:" + p.foreground,
		"--card:" + p.card,
		"--card-foreground:" + p.cardForeground,
		"--popover:" + p.card,
		"--popover-foreground:" + p.cardForeground,
		"--muted:" + p.muted,
		"--muted-foreground:" + p.mutedForeground,
		"--border:" + p.border,
		"--input:" + p.border,
		"--accent:" + p.accent,
		"--accent-foreground:" + p.onAccent,
		"--secondary:" + p.secondary,
		"--secondary-foreground:" + p.onSecondary,
		"--destructive:" + p.destructive,
		"--chart-1:" + p.primary,
		"--chart-2:" + p.accent,
		"--sidebar-primary:" + p.primary,
		"--sidebar-primary-foreground:" + p.onPrimary,
		"--sidebar-ring:" + p.ring,
		"--sidebar-accent:" + p.accent,
		"--sidebar-accent-foreground:" + p.onAccent,
	].join(";");
}

function darkVars(p: Palette): string {
	const lifted = "color-mix(in oklch," + p.primary + " 62%,white)";
	const liftedAccent = "color-mix(in oklch," + p.accent + " 60%,white)";
	const deepBg = "oklch(0.1448 0 89.9)";
	return [
		"--primary:" + lifted,
		"--ring:" + lifted,
		"--primary-foreground:" + deepBg,
		"--accent:" + liftedAccent,
		"--accent-foreground:" + deepBg,
		"--chart-1:" + lifted,
		"--chart-2:" + liftedAccent,
		"--sidebar-primary:" + lifted,
		"--sidebar-primary-foreground:" + deepBg,
		"--sidebar-ring:" + lifted,
		"--sidebar-accent:" + liftedAccent,
		"--sidebar-accent-foreground:" + deepBg,
	].join(";");
}

function apply(p: Palette | null): void {
	const old = document.getElementById(STYLE_ID);
	if (old) old.remove();
	if (!p) return;
	const style = document.createElement("style");
	style.id = STYLE_ID;
	style.textContent = ":root{" + lightVars(p) + "}.dark{" + darkVars(p) + "}";
	document.head.appendChild(style);
}

export function PalettePicker() {
	const [active, setActive] = useState<string>("default");
	const choose = (p: Palette | null, id: string) => {
		apply(p);
		setActive(id);
	};
	return (
		<div className="space-y-4">
			<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
				{PALETTES.map((p) => {
					const selected = active === p.id;
					return (
						<button
							type="button"
							key={p.id}
							aria-pressed={selected}
							onClick={() => choose(p, p.id)}
							className={`flex items-center gap-3 rounded-[var(--radius-control)] border-2 bg-card p-3 text-left outline-none transition-[box-shadow,transform,border-color] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${selected ? "border-primary surface-raised" : "border-transparent hover:border-border"}`}
						>
							<span className="flex shrink-0 gap-1">
								<span className="size-6 rounded-[var(--radius-control)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]" style={{ backgroundColor: p.primary }} />
								<span className="size-6 rounded-[var(--radius-control)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]" style={{ backgroundColor: p.accent }} />
								<span className="size-6 rounded-[var(--radius-control)] border border-border" style={{ backgroundColor: p.background }} />
							</span>
							<span className="min-w-0 flex-1">
								<span className="block truncate text-sm font-medium">{p.name}</span>
								<span className="block truncate text-xs text-muted-foreground">{p.hint}</span>
							</span>
							{selected && <Check className="size-4 shrink-0 text-primary" strokeWidth={1.9} aria-hidden="true" />}
						</button>
					);
				})}
			</div>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<p className="text-xs text-muted-foreground">临时预览，刷新即还原；确认后告诉我编号，我再写入配置</p>
				<Button variant="outline" size="sm" onClick={() => choose(null, "default")} className="gap-2">
					<RotateCcw className="size-4" strokeWidth={1.6} aria-hidden="true" />
					还原默认
				</Button>
			</div>
		</div>
	);
}
