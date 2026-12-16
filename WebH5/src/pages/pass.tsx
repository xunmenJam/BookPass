import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CarFront, Clock3, PersonWalking, QrCode, Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { post } from "@/lib/http";
import { fmtRange, fmtTs } from "@/lib/format";
import type { PassItem } from "@/types/client";
import { PageHeading } from "@/components/page-heading";

const TABS = [
  { label: "全部", status: "" },
  { label: "有效", status: "2" },
  { label: "已失效", status: "1" },
];
const PAGE_SIZE = 20;

export default function PassPage() {
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [items, setItems] = useState<PassItem[]>([]);
  const [currentPass, setCurrentPass] = useState<PassItem | null>(null);
  const current = useRef(1);
  const allLoaded = useRef(false);

  const load = useCallback(async (page: number) => {
    const body: Record<string, unknown> = { page: { current: page, pageSize: PAGE_SIZE } };
    const status = TABS[tab].status;
    if (status) body.status = status;
    const res = await post<{ list: PassItem[] }>("/client/my_passes", body);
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
      <PageHeading title="我的放行单" subtitle="出示通行码供核验通行" icon={Ticket} />

      <div className="mb-5 flex gap-1.5">
        {TABS.map((t, i) => (
          <button
            key={t.label}
            type="button"
            onClick={() => switchTab(i)}
            aria-current={i === tab ? "page" : undefined}
            className={`rounded-[var(--radius-control)] px-4 py-2 text-sm font-medium outline-none transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              i === tab ? "bg-primary text-primary-foreground" : "bg-muted/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 rounded-[var(--radius-control)]" />
          <Skeleton className="h-32 rounded-[var(--radius-control)]" />
        </div>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 rounded-[var(--radius-control)] py-16 text-muted-foreground">
          <Ticket className="size-12" strokeWidth={1.4} aria-hidden="true" />
          <p className="text-sm">暂无放行单</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const valid = item.valid === "1";
            const vehicle = item.kind === "vehicle";
            return (
              <Card key={`${item.kind}-${item.id}`} className="rounded-[var(--radius-control)] p-5">
                <div className="flex items-start gap-3">
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] ${valid ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                    {vehicle ? <CarFront className="size-5" strokeWidth={1.6} aria-hidden="true" /> : <PersonWalking className="size-5" strokeWidth={1.6} aria-hidden="true" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-semibold tracking-[-0.02em]">
                        {vehicle ? item.plate_no || item.driver_name : item.person_name || "行人放行"}
                      </h3>
                      <Badge variant={valid ? "success" : "normal"} className="rounded-[var(--radius-control)]">
                        {valid ? "有效" : item.reason || "已失效"}
                      </Badge>
                    </div>
                    <p className="mt-1 truncate text-sm text-muted-foreground">{item.region_name}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-foreground/80">
                      <Clock3 className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
                      <span className="tnum">{fmtRange(item.valid_start_ts, item.valid_end_ts)}</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground tnum">单号 {item.order_no}</p>
                  </div>
                  {valid && (
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label="出示通行码"
                      className="shrink-0"
                      onClick={() => setCurrentPass(item)}
                    >
                      <QrCode className="size-5" strokeWidth={1.6} aria-hidden="true" />
                    </Button>
                  )}
                </div>
                <p className="mt-3 border-t border-border/50 pt-3 text-xs text-muted-foreground tnum">生成于 {fmtTs(item.created_ts)}</p>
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

      <Dialog open={currentPass !== null} onOpenChange={(open) => !open && setCurrentPass(null)}>
        <DialogContent className="rounded-[var(--radius-control)] sm:max-w-xs">
          <DialogHeader className="items-center text-center">
            <DialogTitle className="text-lg tracking-[-0.02em]">通行码</DialogTitle>
            <DialogDescription className="text-balance">请向核验人员出示此二维码</DialogDescription>
          </DialogHeader>
          {currentPass && (
            <div className="flex flex-col items-center gap-4 py-2">
              <div className="rounded-[var(--radius-control)] bg-white p-4">
                <QRCodeSVG value={currentPass.order_no} size={200} level="M" />
              </div>
              <p className="text-sm text-muted-foreground tnum">单号 {currentPass.order_no}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
