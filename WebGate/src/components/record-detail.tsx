import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtTs, gateTicketState } from "@/lib/format";
import type { CheckListRow, VisitorRecord } from "@/types/gate";

function decode(value: string): string {
  return value.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#34;/g, '"');
}

function customPairs(record: VisitorRecord | null): { label: string; value: string }[] {
  if (!record) return [];
  let fields: { key: string; label: string }[] = [];
  try {
    const parsed = JSON.parse(decode(record.custom_fields || "[]"));
    if (Array.isArray(parsed)) fields = parsed;
  } catch {
    fields = [];
  }
  let values: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(decode(record.form_data || "{}"));
    if (parsed && typeof parsed === "object") values = parsed as Record<string, unknown>;
  } catch {
    values = {};
  }
  return fields.map((field) => {
    const raw = values[field.key];
    return { label: field.label || field.key, value: Array.isArray(raw) ? raw.join("、") : String(raw ?? "—") };
  });
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3 border-b border-border/50 py-2 text-sm last:border-0">
      <span className="w-20 shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 break-words font-medium">{value || "—"}</span>
    </div>
  );
}

export function RecordDetailDialog({
  row,
  detail,
  onClose,
}: {
  row: CheckListRow | null;
  detail: VisitorRecord | null;
  onClose: () => void;
}) {
  const pairs = customPairs(detail);
  const state = gateTicketState(row ?? { status: detail?.status ?? "0", raw_status: detail?.status ?? "0", resv_depart_ts: detail?.resv_depart_ts ?? "0" });

  return (
    <Dialog open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>预约详情</DialogTitle>
          <DialogDescription>门岗核销记录详情与自定义信息</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="form-stack px-4">
            <Row label="姓名" value={detail?.visitor_name || row?.visitor_name || ""} />
            <Row label="手机号" value={detail?.visitor_phone || row?.visitor_phone || ""} />
            <Row label="证件类型" value={detail?.id_type || row?.visitor_type || ""} />
            <Row label="证件号码" value={detail?.id_number || "—"} />
            <Row label="来访事由" value={detail?.visit_reason || row?.visit_reason || ""} />
            <Row label="状态" value={state.label} />
            {Number(row?.pass_valid_end_ts ?? 0) > 0 && <Row label="放行有效期" value={`${fmtTs(row?.pass_valid_start_ts ?? 0)} ~ ${fmtTs(row?.pass_valid_end_ts ?? 0)}`} />}
          </div>
          <div className="form-stack px-4">
            <Row label="访问区域" value={detail?.region_name || row?.region_name || ""} />
            <Row label="接待人" value={detail?.host_name || row?.host_name || ""} />
            <Row label="所属单位" value={detail?.org_name || row?.host_department || ""} />
          </div>
          <div className="form-stack px-4">
            <Row label="预约到访" value={fmtTs(detail?.resv_visit_ts || row?.resv_visit_ts || "")} />
            <Row label="预约离场" value={fmtTs(detail?.resv_depart_ts || row?.resv_depart_ts || "")} />
            <Row label="实际签到" value={fmtTs(detail?.entry_ts || row?.entry_ts || "")} />
            <Row label="实际签离" value={fmtTs(detail?.exit_ts || row?.exit_ts || "")} />
          </div>
          {pairs.length > 0 && (
            <div className="form-stack px-4">
              {pairs.map((pair, index) => <Row key={`${pair.label}-${index}`} label={pair.label} value={pair.value} />)}
            </div>
          )}
        </div>
        <DialogFooter>
          <Badge variant="normal">记录编号 {row?.id ?? detail?.id ?? "—"}</Badge>
          <Button variant="outline" onClick={onClose}>关闭</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
