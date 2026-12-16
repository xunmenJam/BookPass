import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { CreditCard, Keyboard, LogIn, LogOut, ScanFace, ScanLine, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeading } from "@/components/page-heading";
import { VerifyResultDialog } from "@/components/verify-result";
import { IdentityVerifyDialog, type IdentityMode } from "@/components/identity-verify";
import { useToast } from "@/components/toast";
import { checkin, checkout, post } from "@/lib/http";
import { useDevice, useFeatures } from "@/store/device";
import type { VerifyResult } from "@/types/gate";

type Direction = "in" | "out";

export default function CheckPage() {
  const { sn } = useDevice();
  const features = useFeatures();
  const toast = useToast();
  const [direction, setDirection] = useState<Direction>("in");
  const [manual, setManual] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [identityMode, setIdentityMode] = useState<IdentityMode | null>(null);
  const [identityNote, setIdentityNote] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [busy, setBusy] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const stopScan = async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (scanner) {
      try {
        await scanner.stop();
        scanner.clear();
      } catch {
        toast("摄像头已关闭", "info");
      }
    }
    setScanning(false);
  };

  useEffect(() => () => { void stopScan(); }, []);

  const verify = async (code: string) => {
    const value = code.trim();
    if (!value) {
      toast("请输入或扫描放行单号", "warning");
      return;
    }
    const res = await post<VerifyResult>("/api/qrcode_verify", { code: value }, sn);
    if (!res?.data) return;
    setIdentityNote("");
    setResult(res.data);
    setManualOpen(false);
  };

  const onIdentityVerified = (data: VerifyResult, mode: IdentityMode, identity: string) => {
    setIdentityMode(null);
    const label = mode === "face" ? "人脸核验" : "身份证核验";
    setIdentityNote(`${label}：${identity}`);
    setResult(data);
  };

  const startScan = async () => {
    if (scanning) {
      await stopScan();
      return;
    }
    setScanning(true);
    try {
      const scanner = new Html5Qrcode("gate-qr-reader", { formatsToSupport: [], verbose: false });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 8, qrbox: { width: 240, height: 240 } },
        (text) => { void stopScan(); void verify(text); },
        () => {},
      );
    } catch {
      await stopScan();
      toast("无法启动摄像头，请使用手动输入", "failure");
    }
  };

  const confirm = async (id: string | number) => {
    setBusy(true);
    const res = direction === "in"
      ? await checkin(sn, id, identityNote)
      : await checkout(sn, id);
    setBusy(false);
    if (!res) return;
    toast(res.msg ?? (direction === "in" ? "签到成功" : "签离成功"), "success");
    setResult(null);
    setIdentityNote("");
  };

  return (
    <div className="animate-enter space-y-6">
      <PageHeading title="核销通行" subtitle="扫描放行单二维码或手动输入单号" icon={ScanLine} />

      <Card>
        <CardHeader>
          <CardTitle>核销方向</CardTitle>
          <CardDescription>签到进场或签离出场，核验时以放行单状态为准</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button variant={direction === "in" ? "default" : "outline"} className="min-h-11 flex-1" aria-pressed={direction === "in"} onClick={() => setDirection("in")}>
            <LogIn className="size-4" strokeWidth={1.6} aria-hidden="true" />签到进场
          </Button>
          <Button variant={direction === "out" ? "default" : "outline"} className="min-h-11 flex-1" aria-pressed={direction === "out"} onClick={() => setDirection("out")}>
            <LogOut className="size-4" strokeWidth={1.6} aria-hidden="true" />签离出场
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>身份核验</CardTitle>
          <CardDescription>选择已启用的方式核验访客身份，核验通过后执行签到或签离</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {features.qrcode && (
            <>
              <div className="relative min-h-64 overflow-hidden rounded-[var(--radius-control)] bg-muted/40">
                <div id="gate-qr-reader" className="min-h-64 w-full" />
                {!scanning && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                    <ScanLine className="size-10" strokeWidth={1.4} aria-hidden="true" />
                    摄像头未开启
                  </div>
                )}
              </div>
            </>
          )}
          <div className="flex flex-wrap gap-3">
            {features.qrcode && (
              <>
                <Button onClick={() => void startScan()}>
                  {scanning ? <X className="size-4" strokeWidth={1.6} aria-hidden="true" /> : <ScanLine className="size-4" strokeWidth={1.6} aria-hidden="true" />}
                  {scanning ? "关闭摄像头" : "扫码核验"}
                </Button>
                <Button variant="outline" onClick={() => setManualOpen(true)}><Keyboard className="size-4" strokeWidth={1.6} aria-hidden="true" />手动输入单号</Button>
              </>
            )}
            {features.face && (
              <Button variant="outline" onClick={() => setIdentityMode("face")}><ScanFace className="size-4" strokeWidth={1.6} aria-hidden="true" />人脸核验</Button>
            )}
            {features.idcard && (
              <Button variant="outline" onClick={() => setIdentityMode("idcard")}><CreditCard className="size-4" strokeWidth={1.6} aria-hidden="true" />身份证核验</Button>
            )}
            {!features.qrcode && !features.face && !features.idcard && (
              <p className="text-sm text-muted-foreground">当前设备未启用任何核验方式，请联系管理员在后台开启。</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>手动输入放行单号</DialogTitle>
            <DialogDescription>输入访客放行单上的订单号进行核验</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="gate-order-no">放行单号</Label>
            <Input id="gate-order-no" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="例如 SO202612140001" onKeyDown={(e) => e.key === "Enter" && void verify(manual)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setManualOpen(false)}>取消</Button>
            <Button onClick={() => void verify(manual)}>核验</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <IdentityVerifyDialog
        open={identityMode !== null}
        mode={identityMode}
        sn={sn}
        onOpenChange={(open) => { if (!open) setIdentityMode(null); }}
        onVerified={onIdentityVerified}
      />

      <VerifyResultDialog result={result} direction={direction} busy={busy} onClose={() => { setResult(null); setIdentityNote(""); }} onConfirm={(id) => void confirm(id)} />
    </div>
  );
}
