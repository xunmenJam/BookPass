import { useState } from "react";
import { Clipboard, MapPin, RefreshCw, Settings2, ShieldCheck, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { PageHeading } from "@/components/page-heading";
import { useToast } from "@/components/toast";
import { post } from "@/lib/http";
import { useDevice, type DeviceConfig } from "@/store/device";
import { defaultFeatures, type AreaItem, type GateFeatures } from "@/types/gate";

export default function SettingsPage() {
  const { sn, config, setConfig, clear } = useDevice();
  const toast = useToast();
  const [areas, setAreas] = useState<AreaItem[]>([]);
  const features: GateFeatures = config?.features ?? defaultFeatures;

  const refresh = async () => {
    const [deviceRes, areasRes] = await Promise.all([
      post<DeviceConfig>("/api/device_check", {}, sn),
      post<AreaItem[]>("/system/areas", {}, sn),
    ]);
    if (deviceRes?.data) {
      setConfig(deviceRes.data);
      toast("设备信息已更新", "success");
    }
    if (Array.isArray(areasRes?.data)) setAreas(areasRes.data);
  };

  const copySn = async () => {
    try {
      await navigator.clipboard.writeText(sn);
      toast("SN 已复制", "success");
    } catch {
      toast("复制失败", "failure");
    }
  };

  return (
    <div className="animate-enter space-y-6">
      <PageHeading title="终端设置" subtitle="设备授权、通行区域与功能开关" icon={Settings2} />

      <Card>
        <CardHeader><CardTitle>设备信息</CardTitle><CardDescription>核销端凭设备 SN 授权。</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <div className="field-surface flex items-center gap-2 px-3 py-2.5">
            <span className="shrink-0 text-xs text-muted-foreground">设备 SN</span>
            <span className="tnum min-w-0 flex-1 break-all font-mono text-sm font-semibold">{sn}</span>
            <button type="button" onClick={() => void copySn()} aria-label="复制设备 SN" className="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-muted-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <Clipboard className="size-4" strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
          <div className="form-stack space-y-2 text-sm">
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">设备名称</span><span className="font-medium">{config?.device_name || "—"}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">设备类型</span><span className="font-medium">{config?.device_type || "—"}</span></div>
            <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">授权状态</span><Badge variant={config ? "success" : "failure"}><ShieldCheck className="size-3" strokeWidth={1.6} aria-hidden="true" />{config ? "已授权" : "未授权"}</Badge></div>
          </div>
          <Button variant="outline" onClick={() => void refresh()}><RefreshCw className="size-4" strokeWidth={1.6} aria-hidden="true" />刷新设备信息</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>通行区域</CardTitle><CardDescription>当前设备绑定的可通行区域</CardDescription></CardHeader>
        <CardContent className="space-y-2">
          {areas.length === 0 && <p className="py-2 text-sm text-muted-foreground">点击刷新设备信息加载区域</p>}
          {areas.map((area) => (
            <div key={area.id} className="flex items-center gap-3 rounded-[var(--radius-control)] bg-muted/40 px-3 py-2.5">
              <MapPin className="size-4 shrink-0 text-primary" strokeWidth={1.6} aria-hidden="true" />
              <span className="flex-1 text-sm font-medium">{area.region_name}</span>
              <span className="text-xs text-muted-foreground">#{area.id}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>功能开关</CardTitle><CardDescription>核验方式由设备配置管理，核销端仅可查看</CardDescription></CardHeader>
        <CardContent className="space-y-1">
          {([
            ["qrcode", "扫码核验", features.qrcode],
            ["idcard", "身份证核验", features.idcard],
            ["face", "人脸核验", features.face],
          ] as const).map(([key, label, checked]) => (
            <label key={key} className="flex min-h-12 items-center justify-between gap-3 text-sm">
              {label}
              <Switch checked={checked} disabled aria-label={label} aria-describedby="feature-readonly-hint" />
            </label>
          ))}
          <p id="feature-readonly-hint" className="pt-2 text-xs text-muted-foreground">校验方式：{features.method === "all" ? "全部方式" : "任一方式"}；如需调整请在管理后台的设备配置中修改。</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>本地数据</CardTitle><CardDescription>清除本机保存的设备 SN 与授权信息</CardDescription></CardHeader>
        <CardContent>
          <Button variant="failure" onClick={() => { clear(); window.location.hash = "#/login"; }}><Trash2 className="size-4" strokeWidth={1.6} aria-hidden="true" />清除设备授权</Button>
        </CardContent>
      </Card>
    </div>
  );
}
