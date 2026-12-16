import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleAlert, CircleCheck, Clipboard, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/toast";
import { post } from "@/lib/http";
import { initialSn, useDevice, type DeviceConfig } from "@/store/device";

type AuthStatus = "authorizing" | "authorized" | "unauthorized" | "offline";

export default function LoginPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { sn, setSn, setConfig } = useDevice();
  const [status, setStatus] = useState<AuthStatus>("authorizing");
  const [deviceName, setDeviceName] = useState("");

  const authorize = useCallback(async () => {
    const current = sn || initialSn();
    if (!sn) setSn(current);
    setStatus("authorizing");
    const res = await post<DeviceConfig>("/api/device_check", {}, current);
    if (res?.data) {
      setConfig(res.data);
      setDeviceName(res.data.device_name || "已授权设备");
      setStatus("authorized");
    } else {
      setConfig(null);
      setStatus(navigator.onLine ? "unauthorized" : "offline");
    }
  }, [sn, setSn, setConfig]);

  useEffect(() => {
    void authorize();
  }, []);

  const copySn = async () => {
    try {
      await navigator.clipboard.writeText(sn || initialSn());
      toast("SN 已复制", "success");
    } catch {
      toast("复制失败，请手动选择 SN", "failure");
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 px-4 py-10">
      <div className="text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-[var(--radius-control)] bg-primary text-primary-foreground shadow-[0_10px_24px_-10px_var(--primary)]">
          <ShieldCheck className="size-8" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.025em]">门岗核销终端</h1>
        <p className="mt-1 text-sm text-muted-foreground">设备凭 SN 授权，无需账号登录</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>设备授权</CardTitle>
          <CardDescription>后台「设备管理」添加此 SN 后即可核销</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className={`flex items-center gap-2 rounded-[var(--radius-control)] bg-muted/50 px-3 py-2.5 text-sm ${
            status === "authorized" ? "text-success" : status === "authorizing" ? "text-muted-foreground" : "text-destructive"
          }`}>
            {status === "authorizing" && <LoaderCircle className="size-4 animate-spin" strokeWidth={1.6} aria-hidden="true" />}
            {status === "authorized" && <CircleCheck className="size-4" strokeWidth={1.6} aria-hidden="true" />}
            {(status === "unauthorized" || status === "offline") && <CircleAlert className="size-4" strokeWidth={1.6} aria-hidden="true" />}
            {status === "authorizing" && "设备授权验证中…"}
            {status === "authorized" && `已授权：${deviceName}`}
            {status === "unauthorized" && "设备未授权，请联系管理员添加"}
            {status === "offline" && "无法连接服务器，请检查网络"}
          </div>

          <div className="field-surface flex items-center gap-2 px-3 py-2.5">
            <span className="shrink-0 text-xs text-muted-foreground">设备 SN</span>
            <span className="tnum min-w-0 flex-1 break-all font-mono text-sm font-semibold">{sn || initialSn()}</span>
            <button type="button" onClick={() => void copySn()} aria-label="复制设备 SN" className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-muted-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <Clipboard className="size-4" strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
          <p className="text-center text-xs text-muted-foreground">点击复制图标可复制 SN</p>

          {status === "authorized" ? (
            <Button className="w-full" size="lg" onClick={() => navigate("/", { replace: true })}>进入工作台</Button>
          ) : (
            <Button variant="outline" className="w-full" size="lg" onClick={() => void authorize()} disabled={status === "authorizing"}>
              {status === "authorizing" ? <LoaderCircle className="size-4 animate-spin" strokeWidth={1.6} aria-hidden="true" /> : <RefreshCw className="size-4" strokeWidth={1.6} aria-hidden="true" />}
              重新验证授权
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
