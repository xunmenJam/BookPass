import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { post } from "@/lib/http";
import { useUser } from "@/store/user";
import { useToast } from "@/components/toast";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setAuth } = useUser();
  const toast = useToast();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearInterval(timer.current);
  }, []);

  async function sendSms() {
    if (countdown > 0 || sending) return;
    if (!/^1\d{10}$/.test(phone)) {
      toast("请输入正确的手机号", "failure");
      return;
    }
    setSending(true);
    const res = await post<{ test_code?: string }>("/client/sms_send", { phone });
    setSending(false);
    if (!res) return;
    const testCode = res.data?.test_code;
    toast(testCode ? `测试模式，验证码：${testCode}` : "验证码已发送", "info");
    setCountdown(60);
    timer.current = window.setInterval(() => {
      setCountdown((v) => {
        if (v <= 1) {
          if (timer.current !== null) window.clearInterval(timer.current);
          timer.current = null;
          return 0;
        }
        return v - 1;
      });
    }, 1000);
  }

  async function doRegister() {
    if (submitting) return;
    if (!/^1\d{10}$/.test(phone)) {
      toast("请输入正确的手机号", "failure");
      return;
    }
    if (code.length !== 6) {
      toast("请输入 6 位验证码", "failure");
      return;
    }
    if (password.length < 6) {
      toast("密码至少 6 位", "failure");
      return;
    }
    setSubmitting(true);
    const res = await post("/client/register", { phone, code, password });
    setSubmitting(false);
    if (res?.token && res.data) {
      setAuth(res.token, res.data as never);
      toast("注册成功", "success");
      navigate("/", { replace: true });
    }
  }

  return (
    <div className="mx-auto max-w-md py-6 md:py-12">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-[var(--radius-control)] bg-primary text-primary-foreground shadow-[0_10px_28px_-10px_var(--primary)] md:size-20">
          <UserPlus className="size-8 md:size-10" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h1 className="text-3xl font-semibold tracking-[-0.025em]">注册账号</h1>
        <p className="mt-2 text-sm text-muted-foreground">手机号验证码注册，快速开启访客服务</p>
      </div>

      <Card className="rounded-[var(--radius-control)]">
        <CardContent className="space-y-5 p-6">
          <div className="form-stack space-y-2">
            <Label htmlFor="reg-phone">手机号</Label>
            <Input
              id="reg-phone"
              inputMode="numeric"
              maxLength={11}
              placeholder="请输入 11 位手机号"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="form-stack space-y-2">
            <Label htmlFor="reg-code">验证码</Label>
            <div className="flex gap-2">
              <Input
                id="reg-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="6 位验证码"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="flex-1"
              />
              <Button
                variant="outline"
                className="shrink-0"
                disabled={sending || countdown > 0}
                onClick={sendSms}
              >
                {countdown > 0 ? `${countdown}s` : sending ? "发送中" : "获取验证码"}
              </Button>
            </div>
          </div>
          <div className="form-stack space-y-2">
            <Label htmlFor="reg-password">设置密码</Label>
            <Input
              id="reg-password"
              type="password"
              placeholder="至少 6 位"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && doRegister()}
            />
          </div>
          <Button className="w-full" disabled={submitting} onClick={doRegister}>
            {submitting ? "注册中…" : "注册并登录"}
          </Button>
          <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
            <span>已有账号？</span>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="rounded-[var(--radius-control)] font-semibold text-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              去登录
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
