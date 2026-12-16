import { useEffect, useState } from "react";

import { Http, TokenData } from "@/lib/http";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Building2, ExternalLink, GitBranch, Globe, Info, MessagesSquare } from "lucide-react";

interface SysInfo {
	product: string;
	code: string;
	version: string;
	php_version: string;
	mysql_version: string;
	server_time: number;
	company_name: string;
}

const BUILD_TIME = __BUILD_TIME__;

export function AboutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
	const [info, setInfo] = useState<SysInfo | null>(null);
	const [error, setError] = useState("");

	useEffect(() => {
		if (!open) return;
		setInfo(null);
		setError("");
		Http.Post<{ code: number; data?: SysInfo; msg?: string }>("/admin/sys_info", TokenData())
			.then((res) => {
				if (res.code === 1 && res.data) setInfo(res.data);
				else setError(res.msg ?? "加载失败");
			})
			.catch(() => setError("网络异常，请稍后重试"));
	}, [open]);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-sm">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Info className="size-4" /> 关于系统
					</DialogTitle>
					<DialogDescription>版本与运行环境信息</DialogDescription>
				</DialogHeader>
				{error ? (
					<p className="text-sm text-destructive">{error}</p>
				) : !info ? (
					<div className="py-6 text-center text-sm text-muted-foreground">加载中…</div>
				) : (
					<div className="space-y-4">
						<div className="flex items-center gap-3">
							<div className="flex size-12 items-center justify-center rounded-lg bg-primary/10">
								<Building2 className="size-6" />
							</div>
							<div>
								<div className="flex items-center gap-2">
									<span className="text-base font-bold">{info.product}</span>
									<Badge variant="secondary">v{info.version}</Badge>
								</div>
								<div className="text-xs text-muted-foreground">
									代号 {info.code} · {info.company_name || "智能访客预约通行管理系统"}
								</div>
							</div>
						</div>
						<Separator />
						<div className="grid grid-cols-[96px_1fr] gap-y-2 text-sm">
							<span className="text-muted-foreground">前端构建</span>
							<span className="tabular-nums">{BUILD_TIME}</span>
							<span className="text-muted-foreground">PHP 版本</span>
							<span>{info.php_version}</span>
							<span className="text-muted-foreground">MySQL 版本</span>
							<span>{info.mysql_version || "-"}</span>
							<span className="text-muted-foreground">服务器时间</span>
							<span className="tabular-nums">
								{new Date(info.server_time * 1000).toLocaleString("zh-CN")}
							</span>
						</div>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

export function CommunityDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
	const [links, setLinks] = useState<{ gitee: string; github: string; official: string } | null>(null);

	useEffect(() => {
		if (!open) return;
		Http.Post<{ code: number; data?: Record<string, string> }>("/admin/system_config_get", TokenData())
			.then((res) => {
				if (res.code === 1 && res.data) {
					setLinks({
						gitee: res.data.community_gitee ?? "",
						github: res.data.community_github ?? "",
						official: res.data.community_official ?? "",
					});
				}
			})
			.catch(() => setLinks({ gitee: "", github: "", official: "" }));
	}, [open]);

	const items = [
		{ icon: <Globe className="size-4" />, label: "国内开源地址", url: links?.gitee },
		{ icon: <GitBranch className="size-4" />, label: "国外开源地址", url: links?.github },
	];

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-sm">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<MessagesSquare className="size-4" /> 社区
					</DialogTitle>
					<DialogDescription>开源仓库与官方社群</DialogDescription>
				</DialogHeader>
				<div className="space-y-2">
					{items.map((it) => (
						<div key={it.label} className="flex items-center justify-between rounded border px-3 py-2.5">
							<div className="flex items-center gap-2 text-sm">
								{it.icon}
								{it.label}
							</div>
							{it.url ? (
								<a
									href={it.url}
									target="_blank"
									rel="noreferrer"
									className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
								>
									打开 <ExternalLink className="size-3" />
								</a>
							) : (
								<span className="text-xs text-muted-foreground">未配置</span>
							)}
						</div>
					))}
					<div className="rounded border px-3 py-2.5">
						<div className="flex items-center gap-2 text-sm">
							<MessagesSquare className="size-4" />
							官方社群
						</div>
						<p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
							{links?.official || "未配置（可在 系统设置 → 社区链接 中填写）"}
						</p>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
