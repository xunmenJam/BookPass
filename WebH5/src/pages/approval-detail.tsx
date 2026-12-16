import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CircleCheck, ClipboardList, Clock3, UserRound, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { post } from "@/lib/http";
import { fmtRange, fmtTs, maskMobile, statusLabel, statusVariant } from "@/lib/format";
import type { ApprovalDetail } from "@/types/client";
import { PageHeading } from "@/components/page-heading";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-4 py-2 text-sm">
      <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 break-words">{value || "—"}</span>
    </div>
  );
}

export default function ApprovalDetailPage() {
  const [params] = useSearchParams();
  const id = params.get("id") ?? "";
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<ApprovalDetail | null>(null);

  const load = useCallback(async () => {
    if (!id) { setLoading(false); return; }
    const res = await post<ApprovalDetail>("/client/my_approval_detail", { id });
    setDetail(res?.data ?? null);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 rounded-[var(--radius-control)]" />
      </div>
    );
  }

  if (!detail) {
    return <Card className="rounded-[var(--radius-control)] py-16 text-center text-sm text-muted-foreground">未找到审批记录</Card>;
  }

  const companions = detail.companions ?? [];

  return (
    <div className="space-y-5">
      <PageHeading title="审批单明细" subtitle={detail.region_name} back icon={ClipboardList} />

      <Card className="rounded-[var(--radius-control)]">
        <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
          <CardTitle className="text-lg tracking-[-0.02em]">预约信息</CardTitle>
          <Badge variant={statusVariant(String(detail.status))} className="rounded-[var(--radius-control)]">
            <CircleCheck className="size-3" strokeWidth={1.6} aria-hidden="true" />
            {statusLabel(String(detail.status))}
          </Badge>
        </CardHeader>
        <CardContent className="divide-y divide-border/50 pt-0">
          <div className="py-1">
            <Row label="来访事由" value={detail.visit_reason} />
            <Row label="来访时间" value={fmtRange(detail.resv_visit_ts, detail.resv_depart_ts)} />
            <Row label="进场时间" value={fmtTs(detail.entry_ts ?? 0)} />
            <Row label="离场时间" value={fmtTs(detail.exit_ts ?? 0)} />
            <Row label="提交时间" value={fmtTs(detail.created_ts)} />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[var(--radius-control)]">
        <CardHeader className="space-y-0 pb-3">
          <CardTitle className="flex items-center gap-2 text-lg tracking-[-0.02em]">
            <UserRound className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" /> 访客信息
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/50 pt-0">
          <Row label="姓名" value={detail.visitor_name} />
          <Row label="手机号" value={maskMobile(detail.visitor_phone)} />
          <Row label="证件类型" value={detail.id_type ?? ""} />
          <Row label="证件号码" value={detail.id_number ? maskMobile(detail.id_number) : ""} />
          <Row label="被访人" value={detail.host_name || "—"} />
          <Row label="被访部门" value={detail.host_org_name || "—"} />
          <Row label="被访手机" value={detail.host_mobile ? maskMobile(detail.host_mobile) : ""} />
        </CardContent>
      </Card>

      {detail.form_items.length > 0 && (
        <Card className="rounded-[var(--radius-control)]">
          <CardHeader className="space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-lg tracking-[-0.02em]">
              <ClipboardList className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" /> 补充信息
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border/50 pt-0">
            {detail.form_items.map((f, i) => <Row key={i} label={f.label} value={String(f.value ?? "")} />)}
          </CardContent>
        </Card>
      )}

      {companions.length > 0 && (
        <Card className="rounded-[var(--radius-control)]">
          <CardHeader className="space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-lg tracking-[-0.02em]">
              <Users className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" /> 随行人员（{companions.length}）
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {companions.map((c, i) => (
              <div key={i} className="rounded-[var(--radius-control)] bg-muted/40 px-4 py-3">
                <p className="mb-1 text-sm font-medium">{String(c.name ?? `随行 ${i + 1}`)}</p>
                <p className="text-sm text-muted-foreground tnum">{maskMobile(String(c.phone ?? ""))}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {(detail.logs ?? []).length > 0 && (
        <Card className="rounded-[var(--radius-control)]">
          <CardHeader className="space-y-0 pb-4">
            <CardTitle className="flex items-center gap-2 text-lg tracking-[-0.02em]">
              <Clock3 className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" /> 审批流水
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="relative space-y-5 border-l border-border pl-5">
              {detail.logs.map((log, i) => (
                <div key={i} className="relative">
                  <span className="absolute -left-[26px] top-1.5 size-2.5 rounded-[var(--radius-control)] bg-primary ring-4 ring-card" aria-hidden="true" />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{log.auditor_name}</span>
                    <span className="text-xs text-muted-foreground tnum">{fmtTs(log.created_ts)}</span>
                  </div>
                  {log.remark && <p className="mt-1 text-sm text-muted-foreground">{log.remark}</p>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
