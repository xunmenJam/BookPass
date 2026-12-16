import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardCheck, LogIn, LogOut, ScanLine, Timer, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RecordDetailDialog } from "@/components/record-detail";
import { PageHeading } from "@/components/page-heading";
import { useToast } from "@/components/toast";
import { post } from "@/lib/http";
import { fmtTs } from "@/lib/format";
import { useCheckList } from "@/lib/use-check-list";
import { useDevice } from "@/store/device";
import { checkin, checkout } from "@/lib/http";
import type { CheckListRow, VisitorRecord } from "@/types/gate";

type Stats = { visitor_count: string; pending_entry: string; waiting_leave: string; overdue_no_exit: string };

export default function HomePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { sn, config } = useDevice();
  const [stats, setStats] = useState<Stats | null>(null);
  const [tab, setTab] = useState<"checkin" | "checkout">("checkin");
  const [detail, setDetail] = useState<CheckListRow | null>(null);
  const [detailData, setDetailData] = useState<VisitorRecord | null>(null);
  const [busy, setBusy] = useState<string | number>(0);
  const list = useCheckList(tab);

  useEffect(() => {
    const load = async () => {
      const res = await post<{ stats: Stats }>("/client/home_data", {}, sn);
      if (res?.data?.stats) setStats(res.data.stats);
    };
    void load();
    const timer = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(timer);
  }, [sn]);

  const openDetail = async (row: CheckListRow) => {
    setDetail(row);
    setDetailData(null);
    const res = await post<VisitorRecord[]>("/api/visitor_list", { keyword: row.visitor_name, page: { current: 1, pageSize: 30 } }, sn);
    const found = res?.data?.find((item) => String(item.id) === String(row.id));
    setDetailData(found ?? null);
  };

  const doCheck = async (row: CheckListRow, direction: "in" | "out") => {
    setBusy(row.id);
    const res = direction === "in" ? await checkin(sn, row.id) : await checkout(sn, row.id);
    setBusy(0);
    if (!res) return;
    toast(res.msg ?? (direction === "in" ? "签到成功" : "签离成功"), "success");
    await list.reload();
  };

  const statsCards = [
    { label: "今日预约", value: stats?.visitor_count ?? "—", icon: UsersRound },
    { label: "待核验", value: stats?.pending_entry ?? "—", icon: ClipboardCheck },
    { label: "待签离", value: stats?.waiting_leave ?? "—", icon: LogOut },
    { label: "超时未离", value: stats?.overdue_no_exit ?? "—", icon: Timer },
  ];

  return (
    <div className="animate-enter space-y-6">
      <PageHeading title="门岗工作台" subtitle={`${config?.device_name || "核销终端"} · 实时核验状态`} icon={ClipboardCheck} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statsCards.map((item) => (
          <Card key={item.label}>
            <CardContent className="flex items-center gap-3 py-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary/12 text-primary">
                <item.icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="tnum text-2xl font-semibold tracking-[-0.02em]">{item.value}</p>
                <p className="truncate text-xs text-muted-foreground">{item.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>快速核销</CardTitle>
          <CardDescription>扫码录入放行单，或有手动输入的通行记录</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => navigate("/check")}><ScanLine className="size-4" strokeWidth={1.6} aria-hidden="true" />扫码核销</Button>
          <Button variant="outline" onClick={() => navigate("/records")}>查看全部记录</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>待处理记录</CardTitle>
          <CardDescription>点击详情查看访客信息，可直接签到或签离</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-1 rounded-[var(--radius-control)] bg-muted/50 p-1">
            <button type="button" aria-pressed={tab === "checkin"} onClick={() => setTab("checkin")} className={`min-h-10 flex-1 rounded-[var(--radius-control)] px-3 text-sm font-medium ${tab === "checkin" ? "surface bg-card text-primary" : "text-muted-foreground"}`}>待签到</button>
            <button type="button" aria-pressed={tab === "checkout"} onClick={() => setTab("checkout")} className={`min-h-10 flex-1 rounded-[var(--radius-control)] px-3 text-sm font-medium ${tab === "checkout" ? "surface bg-card text-primary" : "text-muted-foreground"}`}>待签离</button>
          </div>
          {list.rows.length === 0 && !list.loading && <p className="py-8 text-center text-sm text-muted-foreground">暂无待处理记录</p>}
          <div className="space-y-2">
            {list.rows.map((row) => (
              <div key={row.id} className="surface flex flex-wrap items-center gap-3 rounded-[var(--radius-control)] px-3 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary/12 text-primary">
                  {tab === "checkin" ? <LogIn className="size-4" strokeWidth={1.6} aria-hidden="true" /> : <LogOut className="size-4" strokeWidth={1.6} aria-hidden="true" />}
                </span>
                <button type="button" onClick={() => void openDetail(row)} className="min-w-0 flex-1 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  <p className="truncate text-sm font-medium">{row.visitor_name || "访客"} · {row.visit_reason || "来访"}</p>
                  <p className="tnum truncate text-xs text-muted-foreground">{fmtTs(row.resv_visit_ts)} · {row.region_name || "未指定区域"}</p>
                </button>
                {Number(row.companion_count) > 0 && <Badge variant="warning">随行 {row.companion_count}</Badge>}
                <Button size="sm" variant={tab === "checkin" ? "default" : "outline"} onClick={() => void doCheck(row, tab === "checkin" ? "in" : "out")} disabled={busy === row.id}>
                  {tab === "checkin" ? "签到" : "签离"}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <RecordDetailDialog row={detail} detail={detailData} onClose={() => setDetail(null)} />
    </div>
  );
}
