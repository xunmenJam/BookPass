import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, ChevronRight, Info, MapPin, ShieldCheck } from "lucide-react";import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { post } from "@/lib/http";
import type { RegionItem } from "@/types/client";
import { useUser } from "@/store/user";

export default function AppointmentPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState<RegionItem[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await post<{ list: RegionItem[] }>("/client/region_list");
    setList(res?.data?.list ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[var(--radius-control)] bg-[linear-gradient(160deg,#0066FF_0%,#3D8BFF_55%,#6FB2FF_100%)] px-5 py-8 text-white md:px-8 md:py-10">
        <div className="pointer-events-none absolute -right-12 -top-16 size-44 rounded-[var(--radius-control)] bg-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-10 left-10 size-24 rounded-[var(--radius-control)] bg-white/10" aria-hidden="true" />
        <div className="relative">
          <p className="text-sm text-white/80">你好，{user.name || "访客"}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.025em] md:text-4xl">访客预约</h1>
          <p className="mt-2 text-sm text-white/85">选择来访区域，快速预约通行</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <CalendarDays className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" />
        <h2 className="text-sm font-medium tracking-[0.16em] text-muted-foreground uppercase">可预约区域</h2>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 rounded-[var(--radius-control)]" />
          <Skeleton className="h-32 rounded-[var(--radius-control)]" />
        </div>
      ) : list.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 rounded-[var(--radius-control)] py-16 text-muted-foreground">
          <MapPin className="size-12" strokeWidth={1.4} aria-hidden="true" />
          <p className="text-sm">暂无可预约区域</p>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((item) => {
            const needAudit = String(item.need_audit) === "1";
            return (
              <Card
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/reserve/form?id=${item.id}&name=${encodeURIComponent(item.region_name)}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/reserve/form?id=${item.id}&name=${encodeURIComponent(item.region_name)}`);
                  }
                }}
                className="group relative cursor-pointer overflow-hidden rounded-[var(--radius-control)] p-5 outline-none transition-shadow duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="absolute inset-y-4 left-0 w-1 rounded-[var(--radius-control)] bg-primary" aria-hidden="true" />
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary/10">
                    <MapPin className="size-5 text-primary" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-lg font-semibold tracking-[-0.02em]">{item.region_name}</h3>
                      {item.region_code && (
                        <span className="rounded-[var(--radius-control)] bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                          {item.region_code}
                        </span>
                      )}
                    </div>
                    {item.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>}
                    {item.position && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3" strokeWidth={1.6} aria-hidden="true" /> {item.position}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" strokeWidth={1.6} aria-hidden="true" />
                </div>
                {item.visitor_types.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {item.visitor_types.map((t) => (
                      <span key={t} className="rounded-[var(--radius-control)] bg-primary/10 px-2 py-0.5 text-[11px] text-primary">
                        {t}
                      </span>
                    ))}
                    <Badge variant={needAudit ? "warning" : "success"} className="ml-auto rounded-[var(--radius-control)]">
                      {needAudit ? <ShieldCheck className="size-3" strokeWidth={1.6} aria-hidden="true" /> : <ArrowRight className="size-3" strokeWidth={1.6} aria-hidden="true" />}
                      {needAudit ? "需审批" : "免审批"}
                    </Badge>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {!loading && list.length > 0 && (
        <div className="flex items-start gap-2 rounded-[var(--radius-control)] bg-warning/8 px-4 py-3 text-sm text-warning">
          <Info className="mt-0.5 size-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
          <span className="text-balance leading-relaxed">需审批区域提交预约后，请等待管理员审核通过</span>
        </div>
      )}
    </div>
  );
}
