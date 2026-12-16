import { CircleCheck, CircleX, LogIn, LogOut, LoaderCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtTs } from "@/lib/format";
import type { VerifyResult as VerifyResultType } from "@/types/gate";

export function VerifyResultDialog({
  result,
  direction,
  busy,
  onClose,
  onConfirm,
}: {
  result: VerifyResultType | null;
  direction: "in" | "out";
  busy: boolean;
  onClose: () => void;
  onConfirm: (id: string | number) => void;
}) {
  const valid = result?.valid === "1";
  const status = result?.status;
  const canCheckin = valid && (status === "1" || status === "2");
  const canCheckout = valid && status === "8";
  const canConfirm = direction === "in" ? canCheckin : canCheckout;

  return (
    <Dialog open={result !== null} onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {result && (valid ? <CircleCheck className="size-5 text-success" strokeWidth={1.6} aria-hidden="true" /> : <CircleX className="size-5 text-destructive" strokeWidth={1.6} aria-hidden="true" />)}
            {valid ? "放行单有效" : "验证未通过"}
          </DialogTitle>
          <DialogDescription>{result?.reason || (valid ? "请核对访客信息后执行核销" : "该放行单当前不可通行")}</DialogDescription>
        </DialogHeader>
        {result && (
          <div className="form-stack space-y-2 text-sm">
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">姓名</span><span className="font-medium">{result.visitor_name || "—"}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">放行单号</span><span className="tnum font-medium">{result.order_no}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">访问区域</span><span className="font-medium">{result.region_name || "—"}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">到访时间</span><span className="tnum font-medium">{fmtTs(result.resv_visit_ts)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">事由</span><span className="font-medium">{result.visit_reason || "—"}</span></div>
            {result.kind === "vehicle" && (
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">车牌</span><span className="font-medium">{result.plate_no || "—"}</span></div>
            )}
            <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">通行状态</span><Badge variant={valid ? "success" : "failure"}>{valid ? "有效" : "无效"}</Badge></div>
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>关闭</Button>
          <Button onClick={() => result && onConfirm(result.id)} disabled={!canConfirm || busy} aria-label={direction === "in" ? "确认签到" : "确认签离"}>
            {busy ? <LoaderCircle className="size-4 animate-spin" strokeWidth={1.6} aria-hidden="true" /> : direction === "in" ? <LogIn className="size-4" strokeWidth={1.6} aria-hidden="true" /> : <LogOut className="size-4" strokeWidth={1.6} aria-hidden="true" />}
            {direction === "in" ? "确认签到" : "确认签离"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
