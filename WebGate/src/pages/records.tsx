import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RecordDetailDialog } from "@/components/record-detail";
import { PageHeading } from "@/components/page-heading";
import { useToast } from "@/components/toast";
import { checkin, checkout, post } from "@/lib/http";
import { fmtTs, gateTicketState } from "@/lib/format";
import { useDevice } from "@/store/device";
import type { CheckListRow, VisitorRecord } from "@/types/gate";

const STATUS_OPTIONS = [
  { value: "all", label: "全部状态" },
  { value: "1", label: "待审核" },
  { value: "2", label: "待签到" },
  { value: "4", label: "已驳回" },
  { value: "8", label: "已进场" },
  { value: "16", label: "已离场" },
];

export default function RecordsPage() {
  const { sn } = useDevice();
  const toast = useToast();
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const [rows, setRows] = useState<CheckListRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [detail, setDetail] = useState<CheckListRow | null>(null);
  const [detailData, setDetailData] = useState<VisitorRecord | null>(null);
  const [busy, setBusy] = useState<string | number>(0);

  const load = async () => {
    const payload: Record<string, unknown> = { keyword, sort_by: "check", page: { current: 1, pageSize: 20 } };
    if (status !== "all") payload.status = Number(status);
    const res = await post<CheckListRow[]>("/api/visitor_list", payload, sn);
    setRows(Array.isArray(res?.data) ? res.data : []);
    setLoaded(true);
  };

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
    await load();
  };

  return (
    <div className="animate-enter space-y-6">
      <PageHeading title="通行记录" subtitle="查询访客预约记录并补录核销" icon={SlidersHorizontal} />

      <Card>
        <CardContent className="flex flex-wrap gap-3 pt-5">
          <div className="relative min-w-52 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
            <Input className="pl-9" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="搜索姓名或手机号" onKeyDown={(e) => e.key === "Enter" && void load()} />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36" aria-label="状态筛选"><SelectValue /></SelectTrigger>
            <SelectContent>{STATUS_OPTIONS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
          </Select>
          <Button onClick={() => void load()}>查询</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>记录列表</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {loaded && rows.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">暂无记录</p>}
          {!loaded && <p className="py-8 text-center text-sm text-muted-foreground">点击「查询」加载记录</p>}
          {rows.map((row) => {
            const state = gateTicketState(row);
            return (
              <div key={row.id} className="surface flex flex-wrap items-center gap-3 rounded-[var(--radius-control)] px-3 py-3">
                <button type="button" onClick={() => void openDetail(row)} className="min-w-0 flex-1 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  <p className="truncate text-sm font-medium">{row.visitor_name || "访客"} <span className="ml-1 text-xs font-normal text-muted-foreground">{row.visitor_phone || ""}</span></p>
                  <p className="tnum truncate text-xs text-muted-foreground">
                    {Number(row.exit_ts) > 0 ? `离场 ${fmtTs(row.exit_ts)}` : Number(row.entry_ts) > 0 ? `进场 ${fmtTs(row.entry_ts)}` : `预约 ${fmtTs(row.resv_visit_ts)}`} · {row.region_name || "—"}
                  </p>
                </button>
                <Badge variant={state.variant}>{state.label}</Badge>
                {state.canCheckin && <Button size="sm" onClick={() => void doCheck(row, "in")} disabled={busy === row.id}>签到</Button>}
                {state.canCheckout && <Button size="sm" variant="outline" onClick={() => void doCheck(row, "out")} disabled={busy === row.id}>签离</Button>}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <RecordDetailDialog row={detail} detail={detailData} onClose={() => setDetail(null)} />
    </div>
  );
}
