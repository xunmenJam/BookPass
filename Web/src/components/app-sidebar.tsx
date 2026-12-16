import * as React from "react"
import { Link, useLocation } from "react-router-dom"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import {
  Activity,
  Building2,
  Home,
  Info,
  MessagesSquare,
  ScanLine,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react"

import { AboutDialog, CommunityDialog } from "@/components/about-dialogs"

const data = {
  user: {
    name: "系统管理员",
    email: "admin@bookpass.local",
    avatar: "",
  },
  navMain: [
    { title: "首页", url: "/main", icon: <Home />, items: [] },
    {
      title: "人事",
      url: "/main/employees",
      icon: <Users />,
      items: [
        { title: "人员信息", url: "/main/employees" },
        { title: "组织架构", url: "/main/orgs" },
        { title: "三方同步", url: "/main/sync" },
      ],
    },
    {
      title: "通行审批",
      url: "/main/regions",
      icon: <ShieldCheck />,
      items: [
        { title: "审批单", url: "/main/approvals" },
        { title: "审批记录", url: "/main/approval-logs" },
        { title: "访客信息", url: "/main/visitor-records" },
        { title: "来访区域", url: "/main/regions" },
        { title: "审批流程", url: "/main/approval-flow" },
      ],
    },
    {
      title: "通行记录",
      url: "/main/passes",
      icon: <ScanLine />,
      items: [
        { title: "人员放行单", url: "/main/passes" },
        { title: "车辆放行单", url: "/main/vehicle-passes" },
        { title: "人员通行记录", url: "/main/access-logs" },
        { title: "车辆通行记录", url: "/main/vehicle-access-logs" },
      ],
    },
    {
      title: "事件",
      url: "/main/events",
      icon: <Activity />,
      items: [
        { title: "事件列表", url: "/main/events" },
        { title: "投递设置", url: "/main/event-push" },
      ],
    },
    {
      title: "系统",
      url: "/main/settings",
      icon: <Settings />,
      items: [
        { title: "系统设置", url: "/main/settings" },
        { title: "设备管理", url: "/main/devices" },
        { title: "管理员管理", url: "/main/users" },
        { title: "API 密钥", url: "/main/api-keys" },
        { title: "系统日志", url: "/main/logs" },
      ],
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const location = useLocation()
  const [aboutOpen, setAboutOpen] = React.useState(false)
  const [communityOpen, setCommunityOpen] = React.useState(false)

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/main">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <Building2 className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">BookPass</span>
                  <span className="text-xs text-sidebar-foreground/70">
                    访客管理后台
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
      <SidebarContent className="border-t border-sidebar-border">
        <NavMain
          items={data.navMain.map((item) => ({
            ...item,
            isActive:
              location.pathname === item.url ||
              (item.items?.some((s) => s.url === location.pathname) ?? false),
          }))}
        />
      </SidebarContent>
      <SidebarFooter>
        { }
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="sm" onClick={() => setAboutOpen(true)}>
              <Info />
              <span>关于</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton size="sm" onClick={() => setCommunityOpen(true)}>
              <MessagesSquare />
              <span>社区</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser user={data.user} />
      </SidebarFooter>

      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
      <CommunityDialog open={communityOpen} onOpenChange={setCommunityOpen} />
      <SidebarRail />
    </Sidebar>
  )
}
