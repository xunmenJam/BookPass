import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { post } from "@/lib/http";
import { useUser } from "@/store/user";
import { useToast } from "@/components/toast";

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAuth, loggedIn } = useUser();
  const toast = useToast();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [quick, setQuick] = useState("");
  const tried = useRef(false);

  useEffect(() => {
    if (loggedIn) {
      navigate("/", { replace: true });
      return;
    }
    if (tried.current) return;
    tried.current = true;
    (async () => {
      const res = await post<{ env: string }>("/client/env_check");
      const env = res?.data?.env ?? "unknown";
      if (env === "wechat" || env === "alipay") {
        await openidLogin(env === "wechat" ? 1 : 2);
      }
    })();
  }, [loggedIn, navigate]);

  async function afterLogin(res: Awaited<ReturnType<typeof post>>, channel: string) {
    if (!res?.token || !res.data) return;
    setAuth(res.token, res.data as never);
    toast(channel ? `${channel}授权登录成功` : "登录成功", "success");
    navigate("/", { replace: true });
  }

  async function openidLogin(type: number) {
    if (submitting) return;
    setSubmitting(true);
    setQuick(type === 1 ? "微信" : "支付宝");
    const openid = type === 1 ? "test_wechat_0001" : "test_alipay_0001";
    const res = await post("/client/openid_login", { openid, openid_type: type });
    setSubmitting(false);
    await afterLogin(res, type === 1 ? "微信" : "支付宝");
  }

  async function doLogin() {
    if (submitting) return;
    if (!/^1\d{10}$/.test(phone)) {
      toast("请输入正确的手机号", "failure");
      return;
    }
    if (password.length < 6) {
      toast("密码至少 6 位", "failure");
      return;
    }
    setSubmitting(true);
    const res = await post("/client/login", { phone, password });
    setSubmitting(false);
    await afterLogin(res, "");
  }

  return (
    <div className="mx-auto max-w-md py-6 md:py-12">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-[var(--radius-control)] bg-primary text-primary-foreground shadow-[0_10px_28px_-10px_var(--primary)] md:size-20">
          <ShieldCheck className="size-8 md:size-10" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h1 className="text-3xl font-semibold tracking-[-0.025em]">登录访客端</h1>
        <p className="mt-2 text-sm text-muted-foreground">登录后即可预约通行、查看审批与放行单</p>
      </div>

      <Card className="rounded-[var(--radius-control)]">
        <CardContent className="space-y-5 p-6">
          <div className="form-stack space-y-2">
            <Label htmlFor="login-phone">手机号</Label>
            <Input
              id="login-phone"
              inputMode="numeric"
              maxLength={11}
              placeholder="请输入 11 位手机号"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="form-stack space-y-2">
            <Label htmlFor="login-password">密码</Label>
            <Input
              id="login-password"
              type="password"
              placeholder="至少 6 位"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && doLogin()}
            />
          </div>
          <Button className="w-full" disabled={submitting} onClick={doLogin}>
            {submitting ? quick || "登录中…" : "登录"}
          </Button>
          <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
            <span>还没有账号？</span>
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="rounded-[var(--radius-control)] font-semibold text-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              立即注册
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
