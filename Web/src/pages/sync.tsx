import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { CloudDownload, Link2, RefreshCw, Users } from "lucide-react";

const PLATFORMS = [
	{
		name: "钉钉",
		desc: "对接钉钉开放平台通讯录 API",
		features: ["组织架构（部门树）同步", "员工档案同步（姓名/手机号/工号）", "入职建档 / 离职停用", "增量定时同步"],
	},
	{
		name: "飞书",
		desc: "对接飞书开放平台通讯录 API",
		features: ["组织架构（部门树）同步", "员工档案同步（姓名/手机号/工号）", "入职建档 / 离职停用", "增量定时同步"],
	},
	{
		name: "企业微信",
		desc: "对接企业微信通讯录管理 API",
		features: ["组织架构（部门树）同步", "员工档案同步（姓名/手机号/工号）", "入职建档 / 离职停用", "增量定时同步"],
	},
];

const CAPABILITIES = [
	{
		icon: <CloudDownload />,
		title: "全量拉取",
		desc: "一键拉取第三方通讯录组织与人员，按映射规则写入本系统组织架构与人员信息",
	},
	{
		icon: <RefreshCw />,
		title: "定时增量同步",
		desc: "后台定时任务自动比对变更：新增建档、资料更新、离职自动停用",
	},
	{
		icon: <Link2 />,
		title: "组织映射",
		desc: "第三方部门与本地组织的映射配置，支持只同步指定部门范围",
	},
	{
		icon: <Users />,
		title: "冲突策略",
		desc: "本地已有同名/同手机号人员时的合并与跳过策略，可查看同步日志",
	},
];

export default function SyncPage() {
	return (
		<div className="space-y-4">
			<Card className="gap-0">
				<CardHeader>
					<div className="flex flex-wrap items-center gap-2">
						<CardTitle>三方同步</CardTitle>
						<Badge variant="secondary" className="bg-amber-500/15 text-amber-700 dark:text-amber-400">
							开发中
						</Badge>
					</div>
					<CardDescription>
						将钉钉、飞书、企业微信等第三方的组织架构与人员数据同步到本系统，避免重复维护人事档案。
					</CardDescription>
				</CardHeader>
				<CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{PLATFORMS.map((p) => (
						<div key={p.name} className="space-y-3 rounded-lg border p-4">
							<div className="flex items-center justify-between gap-2">
								<div className="flex items-center gap-2">
									<span className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-sm font-medium text-primary">
										{p.name.slice(0, 1)}
									</span>
									<span className="font-medium">{p.name}</span>
								</div>
								<Badge variant="outline">规划中</Badge>
							</div>
							<p className="text-xs text-muted-foreground">{p.desc}</p>
							<ul className="space-y-1.5 text-xs">
								{p.features.map((f) => (
									<li key={f} className="flex items-center gap-1.5">
										<span className="size-1 rounded-full bg-primary/50" />
										{f}
									</li>
								))}
							</ul>
						</div>
					))}
				</CardContent>
			</Card>

			<Card className="gap-0">
				<CardHeader>
					<CardTitle>整体能力规划</CardTitle>
					<CardDescription>以下能力将随版本逐步开放，具体以正式上线为准</CardDescription>
				</CardHeader>
				<CardContent className="grid gap-3 sm:grid-cols-2">
					{CAPABILITIES.map((c) => (
						<div key={c.title} className="flex gap-3 rounded-lg border p-4">
							<span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary [&_svg]:size-4.5">
								{c.icon}
							</span>
							<div className="min-w-0 space-y-1">
								<p className="text-sm font-medium">{c.title}</p>
								<p className="text-xs text-muted-foreground">{c.desc}</p>
							</div>
						</div>
					))}
				</CardContent>
			</Card>
		</div>
	);
}
