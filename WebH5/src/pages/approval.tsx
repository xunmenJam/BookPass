import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, ClipboardCheck, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { post } from "@/lib/http";
import { fmtRange, fmtTs, statusLabel, statusVariant } from "@/lib/format";
import type { ApprovalItem } from "@/types/client";
import { PageHeading } from "@/components/page-heading";

const TABS = [
  { label: "全部", status: "" },
  { label: "待审核", status: "1" },
  { label: "已通过", status: "2" },
  { label: "已驳回", status: "4" },
  { label: "已进场", status: "8" },
];

const PAGE_SIZE = 20;

export default function ApprovalPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const current = useRef(1);
  const allLoaded = useRef(false);

  const load = useCallback(async (page: number) => {
    const body: Record<string, unknown> = { page: { current: page, pageSize: PAGE_SIZE } };
    const status = TABS[tab].status;
    if (status) body.status = status;
    const res = await post<{ list: ApprovalItem[] }>("/client/my_approvals", body);
    const rows = res?.data?.list ?? [];
    setItems((prev) => (page === 1 ? rows : [...prev, ...rows]));
    if (rows.length < PAGE_SIZE) allLoaded.current = true;
    setLoading(false);
    setMore(false);
  }, [tab]);

  useEffect(() => {
    current.current = 1;
    allLoaded.current = false;
    setLoading(true);
    setItems([]);
    load(1);
  }, [load]);

  function switchTab(i: number) {
    if (i === tab) return;
    setTab(i);
  }

  function loadMore() {
    if (loading || more || allLoaded.current) return;
    current.current += 1;
    setMore(true);
    load(current.current);
  }

  return (
    <div>
      <PageHeading title="我的审批" subtitle="查看预约审批进度与结果" icon={ClipboardCheck} />

      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t, i) => (
          <button
            key={t.label}
            type="button"
            onClick={() => switchTab(i)}
            aria-current={i === tab ? "page" : undefined}
            className={`shrink-0 rounded-[var(--radius-control)] px-4 py-2 text-sm font-medium outline-none transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              i === tab ? "bg-primary text-primary-foreground" : "bg-muted/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-[var(--radius-control)]" />
          <Skeleton className="h-28 rounded-[var(--radius-control)]" />
        </div>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 rounded-[var(--radius-control)] py-16 text-muted-foreground">
          <ClipboardCheck className="size-12" strokeWidth={1.4} aria-hidden="true" />
          <p className="text-sm">暂无审批记录</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const last = [...(item.logs ?? [])].reverse().find((l) => l.remark);
            return (
              <Card
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/approval/detail?id=${item.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/approval/detail?id=${item.id}`);
                  }
                }}
                className="group cursor-pointer rounded-[var(--radius-control)] p-5 outline-none transition-shadow duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-semibold tracking-[-0.02em]">{item.region_name}</h3>
                      <Badge variant={statusVariant(String(item.status))} className="rounded-[var(--radius-control)]">
                        {statusLabel(String(item.status))}
                      </Badge>
                    </div>
                    {item.visit_reason && <p className="mt-1 truncate text-sm text-muted-foreground">{item.visit_reason}</p>}
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-foreground/80">
                      <Clock3 className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
                      <span className="tnum">{fmtRange(item.resv_visit_ts, item.resv_depart_ts)}</span>
                    </p>
                    {last && <p className="mt-1 truncate text-xs text-muted-foreground">最近：{last.remark}</p>}
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" strokeWidth={1.6} aria-hidden="true" />
                </div>
                <p className="mt-3 border-t border-border/50 pt-3 text-xs text-muted-foreground tnum">提交于 {fmtTs(item.created_ts)}</p>
              </Card>
            );
          })}
          {!allLoaded.current && (
            <Button variant="outline" className="w-full" disabled={more} onClick={loadMore}>
              {more ? "加载中…" : "加载更多"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
