import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Http, TokenData } from "@/lib/http";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
	AlertTriangle,
	Ban,
	SquareArrowOutDownRight,
	Timer,
	DoorOpen,
	FileText,
	IdCard,
	LogOut,
	Cpu,
	Users,
	UsersRound,
} from "lucide-react";

interface StatsData {
	emp_count: number;
	visitor_count: number;
	pending_entry: number;
	waiting_leave: number;
	total_visitors: number;
	pending_audit: number;
	overdue_no_entry: number;
	overdue_no_exit: number;
}

const ZERO: StatsData = {
	emp_count: 0,
	visitor_count: 0,
	pending_entry: 0,
	waiting_leave: 0,
	total_visitors: 0,
	pending_audit: 0,
	overdue_no_entry: 0,
	overdue_no_exit: 0,
};

export default function DashboardHomePage() {
	const [stats, setStats] = useState<StatsData>(ZERO);
	const [loading, setLoading] = useState(true);

	const load = async () => {
		setLoading(true);
		try {
			const res = await Http.Post<{ code: number; data?: StatsData }>(
				"/admin/dashboard_stats",
				TokenData(),
			);
			if (res.code === 1 && res.data) setStats({ ...ZERO, ...res.data });
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
	}, []);

	const items: {
		label: string;
		value: number;
		icon: React.ReactNode;
		tone: string;
		overdue?: boolean;
	}[] = [
		{ label: "访客总数", value: stats.total_visitors, icon: <Users />, tone: "bg-purple-500/10 text-purple-600" },
		{ label: "今日预约", value: stats.visitor_count, icon: <IdCard />, tone: "bg-blue-500/10 text-blue-500" },
		{ label: "待进入", value: stats.pending_entry, icon: <DoorOpen />, tone: "bg-green-500/10 text-green-600" },
		{ label: "待离开", value: stats.waiting_leave, icon: <Timer />, tone: "bg-amber-500/10 text-amber-600" },
		{ label: "总员工数", value: stats.emp_count, icon: <UsersRound />, tone: "bg-sky-500/10 text-sky-600" },
		{ label: "待审核预约", value: stats.pending_audit, icon: <FileText />, tone: "bg-orange-500/10 text-orange-500" },
		{ label: "超时未进", value: stats.overdue_no_entry, icon: <AlertTriangle />, tone: "bg-red-500/10 text-red-500", overdue: true },
		{ label: "超时未出", value: stats.overdue_no_exit, icon: <Ban />, tone: "bg-red-500/10 text-red-500", overdue: true },
	];

	return (
		<div className="flex min-w-0 flex-col gap-4">
			<div className="flex min-w-0 flex-col gap-4 lg:flex-row">
				{ }
				<Card className="min-w-0 flex-1 justify-center py-5">
					<CardContent className="grid grid-cols-2 gap-x-3 gap-y-5 px-5 lg:grid-cols-4">
						{items.map((it) => (
							<div key={it.label} className="flex items-center gap-3">
								<div
									className={`flex size-10 shrink-0 items-center justify-center rounded-full [&_svg]:size-5 ${it.tone}`}
								>
									{it.icon}
								</div>
								<div className="min-w-0">
									<div className="flex items-center gap-1.5">
										<span className="text-base font-bold">
											{loading ? (
												<Skeleton className="h-5 w-10" />
											) : (
												it.value.toLocaleString()
											)}
										</span>
										{it.overdue && it.value > 0 && (
											<Badge variant="destructive" className="px-1 py-0 text-xs">
												超时
											</Badge>
										)}
									</div>
									<div className="text-sm text-muted-foreground">{it.label}</div>
								</div>
							</div>
						))}
					</CardContent>
				</Card>

				{ }
				<Card className="w-full shrink-0 justify-center gap-3 py-4 lg:w-80">
					<CardContent className="flex flex-col justify-center gap-3 px-4">
						<Button asChild variant="outline" className="h-auto justify-start p-3 text-left">
							<Link to="/main/visitor-records">
								<span className="flex size-9 items-center justify-center rounded-lg bg-green-500 text-white">
									<SquareArrowOutDownRight />
								</span>
								<span className="flex flex-col items-start">
									<span className="text-sm font-bold">访客签到</span>
									<span className="text-xs text-muted-foreground">办理访客进场</span>
								</span>
							</Link>
						</Button>
						<Button asChild variant="outline" className="h-auto justify-start p-3 text-left">
							<Link to="/main/visitor-records">
								<span className="flex size-9 items-center justify-center rounded-lg bg-orange-500 text-white">
									<LogOut />
								</span>
								<span className="flex flex-col items-start">
									<span className="text-sm font-bold">访客签离</span>
									<span className="text-xs text-muted-foreground">办理访客离场</span>
								</span>
							</Link>
						</Button>
					</CardContent>
				</Card>
			</div>

			{ }
			<div className="grid gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-base">
							<Cpu className="size-4 text-muted-foreground" />
							设备心跳
						</CardTitle>
						<CardDescription>闸机 / 门禁设备在线状态（待接入心跳数据）</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="flex h-40 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
							设备心跳列表占位
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-base">
							<Users className="size-4 text-muted-foreground" />
							最新来访
						</CardTitle>
						<CardDescription>最近签到 / 预约到访记录（待接入实时数据）</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="flex h-40 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
							最新来访列表占位
						</div>
					</CardContent>
				</Card>
			</div>


		</div>
	);
}
