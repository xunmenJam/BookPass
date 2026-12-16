import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CircleCheck,
  ClipboardCheck,
  Clock3,
  FileText,
  PlayCircle,
  Plus,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ComboInput, type ComboItem } from "@/components/combo-input";
import { DynamicField } from "@/components/dynamic-field";
import { PageHeading } from "@/components/page-heading";
import { useToast } from "@/components/toast";
import { post } from "@/lib/http";
import { parseTs } from "@/lib/format";
import { useUser } from "@/store/user";
import type { FieldDef, HostEmp, RegionDetail } from "@/types/client";

const ID_TYPES = ["身份证", "护照", "港澳通行证", "其他"];

type FormState = {
  name: string;
  phone: string;
  idType: string;
  idNumber: string;
  visitorType: string;
  visitReason: string;
  visitLabel: string;
  departLabel: string;
};

export default function ReserveFormPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { profile, setProfile } = useUser();
  const [params] = useSearchParams();
  const regionId = params.get("id") ?? "";
  const regionName = params.get("name") ?? "";

  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<RegionDetail | null>(null);
  const [hosts, setHosts] = useState<HostEmp[]>([]);
  const [step, setStep] = useState("form");
  const [agreed, setAgreed] = useState<number[]>([]);
  const [watched, setWatched] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<FormState>({
    name: "", phone: "", idType: "", idNumber: "", visitorType: "", visitReason: "", visitLabel: "", departLabel: "",
  });
  const [hostId, setHostId] = useState("");
  const [hostLabel, setHostLabel] = useState("");
  const [values, setValues] = useState<Record<string, string | boolean | string[]>>({});
  const [companions, setCompanions] = useState<Record<string, string>[]>([]);
  const [expandedComp, setExpandedComp] = useState(-1);

  const agreements = detail?.agreements ?? [];
  const videos = detail?.videos ?? [];
  const companionEnabled = String(detail?.companion_enabled) === "2";
  const hostEnabled = String(detail?.host_enabled) === "1";
  const customFields = detail?.custom_fields ?? [];
  const companionFields = detail?.companion_fields ?? [];

  const steps = useMemo(() => {
    const list: string[] = [];
    if (agreements.length) list.push("agreement");
    if (videos.length) list.push("video");
    list.push("form");
    return list;
  }, [agreements.length, videos.length]);

  const allAgreed = agreements.length > 0 && agreed.length >= agreements.length;
  const allWatched = videos.length > 0 && watched.length >= videos.length;

  const load = useCallback(async () => {
    if (!regionId) { setLoading(false); return; }
    setLoading(true);
    const [detailRes, hostRes] = await Promise.all([
      post<RegionDetail>("/client/region_detail", { id: regionId }),
      post<{ emps: HostEmp[] }>("/client/host_options"),
    ]);
    const d = detailRes?.data ?? null;
    setDetail(d);
    setHosts(hostRes?.data?.emps ?? []);
    setForm((f) => ({
      ...f,
      name: f.name || profile.name,
      phone: f.phone || profile.phone,
      idType: f.idType || profile.idType,
      idNumber: f.idNumber || profile.idNumber,
    }));
    const initial: Record<string, string | boolean | string[]> = {};
    (d?.custom_fields ?? []).forEach((f) => {
      if (f.default_value !== undefined && f.default_value !== "") initial[f.key] = f.default_value;
    });
    setValues(initial);
    setStep(d?.agreements?.length ? "agreement" : d?.videos?.length ? "video" : "form");
    setLoading(false);
  }, [regionId]);

  useEffect(() => { load(); }, [load]);

  const hostItems: ComboItem[] = useMemo(
    () => hosts.map((h) => ({ text: h.org_name ? `${h.name}（${h.org_name}）` : h.name, search: `${h.name} ${h.mobile}` })),
    [hosts],
  );

  function onHostChange(label: string) {
    setHostLabel(label);
    const emp = hosts.find((h) => (h.org_name ? `${h.name}（${h.org_name}）` : h.name) === label);
    setHostId(emp?.id ?? "");
  }

  function nextStep() {
    const i = steps.indexOf(step);
    if (i >= 0 && i < steps.length - 1) setStep(steps[i + 1]);
  }

  function toggleAgree(i: number) {
    setAgreed((list) => (list.includes(i) ? list.filter((x) => x !== i) : [...list, i]));
  }

  function markWatched(i: number) {
    setWatched((list) => (list.includes(i) ? list : [...list, i]));
  }

  function addCompanion() {
    if (companions.length >= 20) { toast("最多添加 20 位随行人员", "warning"); return; }
    setCompanions((list) => [...list, {}]);
    setExpandedComp(companions.length);
  }

  function updateCompanion(i: number, key: string, value: string) {
    setCompanions((list) => list.map((c, idx) => (idx === i ? { ...c, [key]: value } : c)));
  }

  function fieldValue(key: string): string | boolean | string[] {
    return values[key] ?? "";
  }

  async function submit() {
    if (submitting) return;
    if (hostEnabled && !hostId) { toast("请选择被访人", "failure"); return; }
    if (!form.name) { toast("请填写姓名", "failure"); return; }
    if (!/^1\d{10}$/.test(form.phone)) { toast("请填写正确的手机号", "failure"); return; }
    const visitTs = parseTs(form.visitLabel);
    const departTs = form.departLabel ? parseTs(form.departLabel) : 0;
    if (!visitTs) { toast("请选择来访时间", "failure"); return; }
    if (departTs && departTs <= visitTs) { toast("离开时间需晚于来访时间", "failure"); return; }

    const formData: Record<string, unknown> = {};
    for (const f of customFields) {
      const v = values[f.key];
      if (f.required && (v === "" || v === undefined || v === false || (Array.isArray(v) && !v.length))) {
        toast(`请填写「${f.label}」`, "failure");
        return;
      }
      formData[f.key] = v ?? "";
    }
    if (companionEnabled) {
      for (let i = 0; i < companions.length; i++) {
        if (!/^1\d{10}$/.test(companions[i].phone ?? "")) {
          toast(`随行人员第 ${i + 1} 人手机号必填且需为 11 位`, "failure");
          return;
        }
      }
    }

    setSubmitting(true);
    const body: Record<string, unknown> = {
      region_id: regionId,
      host_emp_id: hostId,
      visitor_name: form.name,
      visitor_phone: form.phone,
      id_type: form.idType,
      id_number: form.idNumber,
      visitor_type: form.visitorType,
      visit_reason: form.visitReason,
      resv_visit_ts: visitTs,
      resv_depart_ts: departTs,
      companion_count: companionEnabled ? companions.length : 0,
      form_data: formData,
      agreement_agreed: allAgreed ? 1 : 0,
      video_watched: allWatched ? 1 : 0,
    };
    if (companionEnabled) body.companion_data = companions;
    const res = await post<{ need_audit: number }>("/client/reserve_submit", body);
    setSubmitting(false);
    if (!res) return;
    setProfile({ name: form.name, phone: form.phone, idType: form.idType, idNumber: form.idNumber });
    toast(res.data?.need_audit === 1 ? "已提交，等待审核" : "预约成功", "success");
    setTimeout(() => navigate(-1), 1200);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-[var(--radius-control)]" />
      </div>
    );
  }

  if (!detail) {
    return <Card className="rounded-[var(--radius-control)] py-16 text-center text-sm text-muted-foreground">区域不存在</Card>;
  }

  const stepIndex = steps.indexOf(step);

  return (
    <div className="space-y-5">
      <PageHeading title="预约登记" subtitle={regionName || detail.region_name} back icon={ClipboardCheck} />

      {steps.length > 1 && (
        <div className="flex gap-1.5">
          {steps.map((s, i) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-[var(--radius-control)] transition-colors duration-500 ${i <= stepIndex ? "bg-primary" : "bg-muted"}`}
              aria-hidden="true"
            />
          ))}
        </div>
      )}

      {step === "agreement" && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold tracking-[-0.02em]">第 {stepIndex + 1} 步 · 阅读并同意来访协议</h2>
          {agreements.map((a, i) => (
            <Card key={a.id ?? i} className="rounded-[var(--radius-control)]">
              <CardHeader className="space-y-0 pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" />
                  {a.description || `协议 ${i + 1}`}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{a.content}</p>
                <div className="mt-4 flex items-center gap-2">
                  <Checkbox id={`agree-${i}`} checked={agreed.includes(i)} onCheckedChange={() => toggleAgree(i)} />
                  <Label htmlFor={`agree-${i}`} className="text-sm font-normal">我已阅读并同意</Label>
                </div>
              </CardContent>
            </Card>
          ))}
          <Button className="w-full" disabled={!allAgreed} onClick={nextStep}>
            下一步 <ArrowRight className="size-4" strokeWidth={1.6} aria-hidden="true" />
          </Button>
        </div>
      )}

      {step === "video" && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold tracking-[-0.02em]">第 {stepIndex + 1} 步 · 观看安全视频</h2>
          {videos.map((v, i) => (
            <Card key={v.id ?? i} className="rounded-[var(--radius-control)]">
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <PlayCircle className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" />
                  {v.description || `安全视频 ${i + 1}`}
                </CardTitle>
                {watched.includes(i) && (
                  <Badge variant="success" className="rounded-[var(--radius-control)]">
                    <CircleCheck className="size-3" strokeWidth={1.6} aria-hidden="true" />已完成
                  </Badge>
                )}
              </CardHeader>
              <CardContent className="pt-0">
                <video
                  src={v.content}
                  controls
                  playsInline
                  className="aspect-video w-full rounded-[var(--radius-control)] bg-black"
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (el.duration > 0 && el.currentTime / el.duration >= 0.9) markWatched(i);
                  }}
                  onEnded={() => markWatched(i)}
                  onError={() => { toast("视频加载失败，已跳过观看", "warning"); markWatched(i); }}
                />
                <p className="mt-2 text-xs text-muted-foreground">需完整观看（进度 ≥ 90%）才能进入下一步</p>
              </CardContent>
            </Card>
          ))}
          <Button className="w-full" disabled={!allWatched} onClick={nextStep}>
            下一步 <ArrowRight className="size-4" strokeWidth={1.6} aria-hidden="true" />
          </Button>
        </div>
      )}

      {step === "form" && (
        <div className="space-y-5">
          <h2 className="text-lg font-semibold tracking-[-0.02em]">
            {steps.length === 1 ? "填写预约信息" : `第 ${stepIndex + 1} 步 · 填写预约信息`}
          </h2>

          <Card className="rounded-[var(--radius-control)]">
            <CardHeader className="space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <UserRound className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" /> 访客信息
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="form-stack space-y-2">
                  <Label htmlFor="vf-name">姓名 *</Label>
                  <Input id="vf-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="请输入姓名" />
                </div>
                <div className="form-stack space-y-2">
                  <Label htmlFor="vf-phone">手机号 *</Label>
                  <Input id="vf-phone" inputMode="numeric" maxLength={11} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="11 位手机号" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="form-stack space-y-2">
                  <Label>证件类型</Label>
                  <Select value={form.idType} onValueChange={(v) => setForm({ ...form, idType: v })}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="请选择" /></SelectTrigger>
                    <SelectContent>{ID_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="form-stack space-y-2">
                  <Label htmlFor="vf-id">证件号码</Label>
                  <Input id="vf-id" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} />
                </div>
              </div>
              {detail.visitor_types.length > 0 && (
                <div className="form-stack space-y-2">
                  <Label>来访类型</Label>
                  <Select value={form.visitorType} onValueChange={(v) => setForm({ ...form, visitorType: v })}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="请选择来访类型" /></SelectTrigger>
                    <SelectContent>{detail.visitor_types.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[var(--radius-control)]">
            <CardHeader className="space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock3 className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" /> 来访安排
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              {detail.visit_reasons.length > 0 && (
                <div className="form-stack space-y-2">
                  <Label>来访事由</Label>
                  <Select value={form.visitReason} onValueChange={(v) => setForm({ ...form, visitReason: v })}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="请选择来访事由" /></SelectTrigger>
                    <SelectContent>{detail.visit_reasons.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="form-stack space-y-2">
                  <Label htmlFor="vf-visit">来访时间 *</Label>
                  <Input
                    id="vf-visit"
                    type="datetime-local"
                    value={form.visitLabel.replace(" ", "T")}
                    onChange={(e) => setForm({ ...form, visitLabel: e.target.value.replace("T", " ") })}
                  />
                </div>
                <div className="form-stack space-y-2">
                  <Label htmlFor="vf-depart">离开时间</Label>
                  <Input
                    id="vf-depart"
                    type="datetime-local"
                    value={form.departLabel.replace(" ", "T")}
                    onChange={(e) => setForm({ ...form, departLabel: e.target.value.replace("T", " ") })}
                  />
                </div>
              </div>
              {hostEnabled && (
                <div className="form-stack space-y-2">
                  <Label>被访人 *</Label>
                  <ComboInput value={hostLabel} onChange={onHostChange} items={hostItems} placeholder="搜索被访人姓名或手机号" />
                  {hostId && <p className="text-xs text-success">已选择被访人</p>}
                </div>
              )}
            </CardContent>
          </Card>

          {customFields.length > 0 && (
            <Card className="rounded-[var(--radius-control)]">
              <CardHeader className="space-y-0 pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ClipboardCheck className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" /> 补充信息
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 pt-0">
                {customFields.map((f: FieldDef) => (
                  <DynamicField
                    key={f.key}
                    field={f}
                    value={fieldValue(f.key)}
                    onChange={(v) => setValues((prev) => ({ ...prev, [f.key]: v }))}
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {companionEnabled && (
            <Card className="rounded-[var(--radius-control)]">
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="size-4 text-primary" strokeWidth={1.6} aria-hidden="true" /> 随行人员
                </CardTitle>
                <Button variant="outline" size="sm"  onClick={addCompanion}>
                  <Plus className="size-4" strokeWidth={1.6} aria-hidden="true" /> 添加
                </Button>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                {companions.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">暂无随行人员</p>}
                {companions.map((c, i) => (
                  <div key={i} className="rounded-[var(--radius-control)] bg-muted/40">
                    <div className="flex items-center gap-2 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setExpandedComp(expandedComp === i ? -1 : i)}
                        className="rounded-[var(--radius-control)] min-w-0 flex-1 text-left text-sm font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {c.name || `随行 ${i + 1}`}
                      </button>
                      <button
                        type="button"
                        aria-label={`删除随行 ${i + 1}`}
                        onClick={() => {
                          setCompanions((list) => list.filter((_, idx) => idx !== i));
                          setExpandedComp(-1);
                        }}
                        className="rounded-[var(--radius-control)] p-1 text-destructive outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <Trash2 className="size-4" strokeWidth={1.6} aria-hidden="true" />
                      </button>
                    </div>
                    {expandedComp === i && (
                      <div className="space-y-4 border-t border-border/50 px-4 py-4">
                        {companionFields.map((f) => (
                          <DynamicField
                            key={f.key}
                            field={f}
                            value={c[f.key] ?? ""}
                            onChange={(v) => updateCompanion(i, f.key, String(v))}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Button className="w-full" disabled={submitting} onClick={submit}>
            {submitting ? "提交中…" : <><Check className="size-4" strokeWidth={1.6} aria-hidden="true" />提交预约</>}
          </Button>
        </div>
      )}
    </div>
  );
}
