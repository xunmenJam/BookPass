import { type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ClipboardCheck, LayoutDashboard, ListChecks, ScanLine, Settings2 } from "lucide-react";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { useDevice } from "@/store/device";

const TABS = [
  { to: "/", label: "工作台", icon: LayoutDashboard, end: true },
  { to: "/check", label: "核销", icon: ScanLine, end: false },
  { to: "/records", label: "记录", icon: ListChecks, end: false },
  { to: "/settings", label: "设置", icon: Settings2, end: false },
] as const;

export function AppLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { sn, config } = useDevice();
  const showTabs = TABS.some((t) => (t.end ? location.pathname === t.to : location.pathname.startsWith(t.to)));

  return (
    <div className="min-h-dvh text-foreground">
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-5 md:px-8 md:pt-8">
        <header className="surface flex h-16 items-center gap-3 rounded-[var(--radius-control)] px-4 md:px-5">
          <div className="flex size-10 items-center justify-center rounded-[var(--radius-control)] bg-primary text-primary-foreground shadow-[0_6px_16px_-6px_var(--primary)]">
            <ClipboardCheck className="size-5" strokeWidth={1.6} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold tracking-[-0.02em]">{config?.device_name || "预约通 · 门岗核销"}</p>
            <p className="truncate text-xs text-muted-foreground">门岗核销终端 · {sn.slice(0, 12)}</p>
          </div>
          <ThemeSwitcher />
        </header>

        <div className="flex gap-8 py-6 md:py-10">
          {showTabs && (
            <aside className="hidden w-44 shrink-0 md:block">
              <nav aria-label="主导航" className="sticky top-10 flex flex-col gap-1.5">
                <span className="mb-3 px-3 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">导航</span>
                {TABS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `group relative flex h-12 items-center gap-3 rounded-[var(--radius-control)] px-2.5 text-sm font-medium outline-none transition-[background-color,color] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                        isActive ? "surface bg-primary/8 text-primary" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-[var(--radius-control)] bg-primary" aria-hidden="true" />
                        )}
                        <span
                          className={`flex size-8 items-center justify-center rounded-[var(--radius-control)] transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                            isActive ? "bg-primary/12" : "bg-muted/50 group-hover:bg-muted"
                          }`}
                        >
                          <item.icon className="size-[18px]" strokeWidth={isActive ? 1.9 : 1.6} aria-hidden="true" />
                        </span>
                        {item.label}
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>
            </aside>
          )}

          <main className={`min-w-0 flex-1 ${showTabs ? "pb-28 md:pb-16" : ""}`}>{children}</main>
        </div>
      </div>

      {showTabs && (
        <nav aria-label="主导航" className="safe-bottom surface-raised fixed inset-x-3 bottom-3 z-20 flex gap-1 rounded-[var(--radius-control)] bg-card/92 backdrop-blur-xl md:hidden">
          {TABS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs outline-none transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`flex size-8 items-center justify-center rounded-[var(--radius-control)] transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${isActive ? "bg-primary/12" : ""}`}>
                    <item.icon className="size-5" strokeWidth={isActive ? 1.9 : 1.6} aria-hidden="true" />
                  </span>
                  <span className={isActive ? "font-semibold" : ""}>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
