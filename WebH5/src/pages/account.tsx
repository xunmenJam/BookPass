import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Save, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { post } from "@/lib/http";
import { useUser } from "@/store/user";
import { useToast } from "@/components/toast";
import { PageHeading } from "@/components/page-heading";
import type { Profile } from "@/lib/http";

const ID_TYPES = ["身份证", "护照", "港澳通行证", "其他"];

export default function AccountPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, profile, logout, setProfile } = useUser();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [draft, setDraft] = useState<Profile>({ name: "", phone: "", idType: "", idNumber: "" });

  function openEdit() {
    setDraft({
      name: profile.name,
      phone: profile.phone || user.phone || "",
      idType: profile.idType,
      idNumber: profile.idNumber,
    });
    setOpen(true);
  }

  function save() {
    const name = draft.name.trim();
    const phone = draft.phone.trim();
    if (!name) { toast("请填写姓名", "failure"); return; }
    if (!/^1\d{10}$/.test(phone)) { toast("请填写正确的手机号", "failure"); return; }
    setProfile({ ...draft, name, phone, idNumber: draft.idNumber.trim() });
    setOpen(false);
    toast("已保存", "success");
  }

  async function doLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await post("/client/logout");
    setLoggingOut(false);
    logout();
    toast("已退出登录", "info");
    navigate("/", { replace: true });
  }

  const openidLabel = user.openid_type === 1 ? "微信" : user.openid_type === 2 ? "支付宝" : "手机号";
  const initial = user.name?.slice(0, 1) || "访";

  return (
    <div className="space-y-5">
      <PageHeading title="我的帐户" subtitle="账号信息与常用访客资料" icon={UserRound} />

      <Card className="rounded-[var(--radius-control)]">
        <CardContent className="flex items-center gap-4 p-6">
          <span className="flex size-16 items-center justify-center rounded-[var(--radius-control)] bg-primary text-2xl font-semibold text-primary-foreground shadow-[0_8px_20px_-8px_var(--primary)]">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold tracking-[-0.02em]">{user.name || "访客"}</p>
            <p className="mt-1 text-sm text-muted-foreground tnum">{user.phone ? user.phone : openidLabel + "登录"}</p>
          </div>
          <Badge variant="normal" className="shrink-0 rounded-[var(--radius-control)]">{openidLabel}</Badge>
        </CardContent>
      </Card>

      <Card className="rounded-[var(--radius-control)]">
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-lg tracking-[-0.02em]">常用访客信息</CardTitle>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm"  onClick={openEdit}>编辑</Button>
            </DialogTrigger>
            <DialogContent className="rounded-[var(--radius-control)]">
              <DialogHeader>
                <DialogTitle className="text-lg tracking-[-0.02em]">编辑常用信息</DialogTitle>
                <DialogDescription className="text-balance leading-relaxed">预约时自动带入，仅保存在本机</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="form-stack space-y-2">
                  <Label htmlFor="pf-name">姓名</Label>
                  <Input id="pf-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </div>
                <div className="form-stack space-y-2">
                  <Label htmlFor="pf-phone">手机号</Label>
                  <Input id="pf-phone" inputMode="numeric" maxLength={11} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
                </div>
                <div className="form-stack space-y-2">
                  <Label>证件类型</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {ID_TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setDraft({ ...draft, idType: t })}
                        aria-pressed={draft.idType === t}
                        className={`rounded-[var(--radius-control)] px-3 py-1.5 text-sm outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                          draft.idType === t ? "bg-primary text-primary-foreground" : "bg-muted/60 text-muted-foreground"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-stack space-y-2">
                  <Label htmlFor="pf-id">证件号码</Label>
                  <Input id="pf-id" value={draft.idNumber} onChange={(e) => setDraft({ ...draft, idNumber: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="ghost" >取消</Button></DialogClose>
                <Button  onClick={save}><Save className="size-4" strokeWidth={1.6} aria-hidden="true" />保存</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent className="divide-y divide-border/50 pt-0 text-sm">
          <div className="flex gap-4 py-2.5"><span className="w-24 shrink-0 text-muted-foreground">姓名</span><span>{profile.name || "未填写"}</span></div>
          <div className="flex gap-4 py-2.5"><span className="w-24 shrink-0 text-muted-foreground">手机号</span><span className="tnum">{profile.phone || "未填写"}</span></div>
          <div className="flex gap-4 py-2.5"><span className="w-24 shrink-0 text-muted-foreground">证件类型</span><span>{profile.idType || "未填写"}</span></div>
          <div className="flex gap-4 py-2.5"><span className="w-24 shrink-0 text-muted-foreground">证件号码</span><span>{profile.idNumber || "未填写"}</span></div>
          <div className="flex gap-4 py-2.5"><span className="w-24 shrink-0 text-muted-foreground">用户编号</span><span className="tnum">{user.id || "-"}</span></div>
        </CardContent>
      </Card>

      <Button variant="outline" className="w-full text-destructive" disabled={loggingOut} onClick={doLogout}>
        <LogOut className="size-4" strokeWidth={1.6} aria-hidden="true" />
        {loggingOut ? "退出中…" : "退出登录"}
      </Button>
    </div>
  );
}
