import { useEffect, useRef, useState } from "react";
import { Camera, CreditCard, Keyboard, ScanFace, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { post } from "@/lib/http";
import type { VerifyResult } from "@/types/gate";

export type IdentityMode = "face" | "idcard";

export function IdentityVerifyDialog({
  open,
  mode,
  sn,
  onOpenChange,
  onVerified,
}: {
  open: boolean;
  mode: IdentityMode | null;
  sn: string;
  onOpenChange: (open: boolean) => void;
  onVerified: (result: VerifyResult, mode: IdentityMode, identity: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [shot, setShot] = useState<string>("");
  const [manual, setManual] = useState(false);
  const [idName, setIdName] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [orderNo, setOrderNo] = useState("");
  const [busy, setBusy] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    if (!open || mode === null) return;
    setShot("");
    setManual(false);
    setIdName("");
    setIdNumber("");
    setOrderNo("");
    setCameraError(false);
    let cancelled = false;
    const facing = mode === "face" ? "user" : "environment";
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: facing }, audio: false })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      })
      .catch(() => { if (!cancelled) setCameraError(true); });
    return () => { cancelled = true; stopCamera(); };
  }, [open, mode]);

  const capture = () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    setShot(canvas.toDataURL("image/jpeg", 0.6));
    stopCamera();
  };

  const onFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setShot(String(reader.result ?? "")); stopCamera(); };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const identityLabel = () => {
    if (mode === "face") return "人脸采集成功";
    if (idNumber.trim()) return `${idName.trim() || "身份证"}（${idNumber.trim()}）`;
    return "身份证信息已采集";
  };

  const confirm = async () => {
    const code = orderNo.trim();
    if (!code) return;
    if (mode === "idcard" && manual) {
      if (!idName.trim() || idNumber.trim().length !== 18) return;
      if (!shot) setShot("idcard-manual");
    }
    if (!shot) return;
    setBusy(true);
    const res = await post<VerifyResult>("/api/qrcode_verify", { code }, sn);
    setBusy(false);
    const data = res?.data;
    if (!data) return;
    onVerified(data, mode as IdentityMode, identityLabel());
    onOpenChange(false);
  };

  const captured = Boolean(shot);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) stopCamera(); onOpenChange(next); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {mode === "face" ? <ScanFace className="size-5 text-primary" strokeWidth={1.6} aria-hidden="true" /> : <CreditCard className="size-5 text-primary" strokeWidth={1.6} aria-hidden="true" />}
            {mode === "face" ? "人脸核验" : "身份证核验"}
          </DialogTitle>
          <DialogDescription>{mode === "face" ? "采集访客人脸后输入放行单号核验" : "采集或输入身份证信息后输入放行单号核验"}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative min-h-56 overflow-hidden rounded-[var(--radius-control)] bg-muted/40">
            {!captured ? (
              <>
                <video ref={videoRef} muted playsInline className="min-h-56 w-full object-cover" aria-label={mode === "face" ? "人脸取景" : "身份证取景"} />
                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                    <Camera className="size-9" strokeWidth={1.4} aria-hidden="true" />
                    摄像头不可用，可改用手动采集
                  </div>
                )}
              </>
            ) : (
              <div className="flex min-h-56 items-center justify-center">
                {shot === "idcard-manual" ? (
                  <CreditCard className="size-16 text-success" strokeWidth={1.4} aria-hidden="true" />
                ) : (
                  <img src={shot} alt="已采集影像" className="max-h-56 w-auto object-contain" />
                )}
              </div>
            )}
          </div>

          {!captured && (
            <div className="flex flex-wrap gap-2">
              <Button onClick={capture} disabled={cameraError}><Camera className="size-4" strokeWidth={1.6} aria-hidden="true" />拍照采集</Button>
              {mode === "idcard" && <Button variant="outline" onClick={() => setManual(true)}><Keyboard className="size-4" strokeWidth={1.6} aria-hidden="true" />手动录入</Button>}
              <Button variant="ghost" onClick={() => fileRef.current?.click()}><CreditCard className="size-4" strokeWidth={1.6} aria-hidden="true" />上传图片</Button>
              <input ref={fileRef} type="file" accept="image/*" capture={mode === "face" ? "user" : "environment"} className="hidden" onChange={onFile} />
            </div>
          )}

          {mode === "idcard" && manual && !captured && (
            <div className="form-stack grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="identity-name">姓名</Label>
                <Input id="identity-name" value={idName} onChange={(e) => setIdName(e.target.value)} placeholder="访客姓名" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="identity-number">身份证号</Label>
                <Input id="identity-number" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} placeholder="18 位身份证号" maxLength={18} />
              </div>
              <Button className="sm:col-span-2" variant="outline" onClick={() => {
                if (!idName.trim() || idNumber.trim().length !== 18) return;
                setShot("idcard-manual");
                stopCamera();
              }}>确认录入</Button>
            </div>
          )}

          {captured && (
            <>
              <div className="field-surface flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <span className="text-muted-foreground">{identityLabel()}</span>
                <button type="button" onClick={() => { setShot(""); setManual(false); }} aria-label="重新采集" className="flex size-8 items-center justify-center rounded-[var(--radius-control)] text-muted-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  <X className="size-4" strokeWidth={1.6} aria-hidden="true" />
                </button>
              </div>
              <div className="space-y-1">
                <Label htmlFor="identity-order">放行单号</Label>
                <Input id="identity-order" value={orderNo} onChange={(e) => setOrderNo(e.target.value)} placeholder="输入访客放行单号" onKeyDown={(e) => e.key === "Enter" && void confirm()} />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>取消</Button>
          <Button onClick={() => void confirm()} disabled={!captured || !orderNo.trim() || busy}>核验并继续</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
