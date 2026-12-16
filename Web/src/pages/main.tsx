import { Link, useParams } from "react-router-dom";

import AccessLogsPage from "@/pages/access-logs";
import AdminUsersPage from "@/pages/admin-users";
import ApiKeysPage from "@/pages/api-keys";
import ApprovalFlowPage from "@/pages/approval-flow";
import ApprovalLogsPage from "@/pages/approval-logs";
import ApprovalsPage from "@/pages/approvals";
import DashboardHomePage from "@/pages/dashboard-home";
import DevicesPage from "@/pages/devices";
import EventListPage from "@/pages/event-list";
import EventPushPage from "@/pages/event-push";
import PassesPage from "@/pages/passes";
import RegionsPage from "@/pages/regions";
import SettingsPage from "@/pages/settings";
import EmployeesPage from "@/pages/employees";
import OrgsPage from "@/pages/orgs";
import SyncPage from "@/pages/sync";
import SystemLogsPage from "@/pages/system-logs";
import VehicleAccessLogsPage from "@/pages/vehicle-access-logs";
import VehiclePassesPage from "@/pages/vehicle-passes";
import VisitorRecordsPage from "@/pages/visitor-records";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeMenu } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@/components/ui/sidebar";
import { Hammer, Home, MapPin } from "lucide-react";

const SECTION_TITLES: Record<string, string> = {
	visitors: "访客管理",
	devices: "设备管理",
	employees: "人员信息",
	orgs: "组织架构",
	sync: "三方同步",
	events: "事件列表",
	"event-push": "投递设置",
	settings: "系统设置",
	users: "管理员管理",
	"api-keys": "API 密钥",
	logs: "系统日志",
	regions: "来访区域",
	approvals: "审批单",
	"approval-logs": "审批记录",
	"approval-flow": "审批流程",
	"visitor-records": "访客信息",
	passes: "人员放行单",
	"vehicle-passes": "车辆放行单",
	"access-logs": "人员通行记录",
	"vehicle-access-logs": "车辆通行记录",
};

const SECTION_PAGES: Record<string, React.ReactNode> = {
	users: <AdminUsersPage />,
	devices: <DevicesPage />,
	settings: <SettingsPage />,
	"api-keys": <ApiKeysPage />,
	events: <EventListPage />,
	"event-push": <EventPushPage />,
	employees: <EmployeesPage />,
	orgs: <OrgsPage />,
	sync: <SyncPage />,
	logs: <SystemLogsPage />,
	regions: <RegionsPage />,
	approvals: <ApprovalsPage />,
	"approval-logs": <ApprovalLogsPage />,
	"visitor-records": <VisitorRecordsPage />,
	"approval-flow": <ApprovalFlowPage />,
	passes: <PassesPage />,
	"vehicle-passes": <VehiclePassesPage />,
	"access-logs": <AccessLogsPage />,
	"vehicle-access-logs": <VehicleAccessLogsPage />,
};

export default function MainLayout() {
	const { section } = useParams();
	const title = section ? (SECTION_TITLES[section] ?? section) : "首页";

	return (
		<SidebarProvider>
			<AppSidebar />
			<SidebarInset className="min-w-0 overflow-x-clip">
				{ }
				<header className="sticky top-0 z-10 flex shrink-0 items-center gap-1 border-b bg-background px-2 py-1">
					<SidebarTrigger />
					<HeaderSep />
					<Button asChild variant="ghost" size="sm">
						<Link to="/main">
							<Home className="size-4" />
							首页
						</Link>
					</Button>
					{section && (
						<>
							<HeaderSep />
							<span className="flex items-center gap-1.5 px-2 text-sm text-muted-foreground">
								<MapPin className="size-4" />
								{title}
							</span>
						</>
					)}
					<div className="ml-auto flex items-center">
						<ThemeMenu />
					</div>
				</header>
				<main className="min-w-0 flex-1 p-4 md:p-6">
					{!section ? <HomePage /> : (SECTION_PAGES[section] ?? <PlaceholderPage title={title} />)}
				</main>
			</SidebarInset>
		</SidebarProvider>
	);
}

function HeaderSep() {
	return (
		<Separator orientation="vertical" className="mx-0.5" />
	);
}

function HomePage() {
	return <DashboardHomePage />;
}

function PlaceholderPage({ title }: { title: string }) {
	return (
		<Card className="mx-auto max-w-2xl">
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Hammer className="size-4 text-muted-foreground" />
					{title}
				</CardTitle>
				<CardDescription>
					页面建设中；表格/筛选/表单/选择器等基座能力已在组件 Demo 就绪，迁移时直接复用。
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Button asChild variant="outline">
					<Link to="/main">返回首页</Link>
				</Button>
			</CardContent>
		</Card>
	);
}
