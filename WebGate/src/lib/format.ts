export function fmtTs(ts: string | number): string {
  const n = typeof ts === "number" ? ts : parseInt(ts);
  if (!n || n <= 0) return "—";
  const d = new Date(n * 1000);
  const p = (v: number) => (v < 10 ? "0" + v : "" + v);
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fmtRange(start: string | number, end: string | number | null): string {
  const s = fmtTs(start);
  if (end === null || end === 0 || end === "0" || end === "") return s;
  const e = fmtTs(end);
  return e === "—" ? s : `${s} ~ ${e}`;
}

export function parseTs(value: string): number {
  const parts = value.trim().split(/\s+/);
  const date = parts[0]?.split("-") ?? [];
  const time = (parts[1] ?? "00:00").split(":");
  if (date.length < 3) return 0;
  const [y, m, d] = date.map(Number);
  const [h, min] = [Number(time[0] ?? 0), Number(time[1] ?? 0)];
  return Math.floor(new Date(y, m - 1, d, h, min, 0).getTime() / 1000);
}

export function maskMobile(m: string): string {
  if (m.length < 7) return m;
  return m.slice(0, 3) + "****" + m.slice(-4);
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    "1": "待审核",
    "2": "已通过",
    "4": "已驳回",
    "8": "已进场",
    "16": "已离场",
  };
  return map[status] ?? "未知";
}

export type GateTicketState = {
  label: string;
  variant: "warning" | "success" | "failure" | "normal";
  canCheckin: boolean;
  canCheckout: boolean;
};

export type GateTicketSource = {
  raw_status?: string;
  status?: string;
  resv_depart_ts?: string;
  pass_status?: string;
  pass_valid_start_ts?: string;
  pass_valid_end_ts?: string;
};

export function gateTicketState(row: GateTicketSource, now: number = Math.floor(Date.now() / 1000)): GateTicketState {
  const raw = String(row.raw_status ?? row.status ?? "");
  const depart = Number(row.resv_depart_ts) || 0;
  if (raw === "16") return { label: "已离场", variant: "normal", canCheckin: false, canCheckout: false };
  if (raw === "8") return depart > 0 && now > depart
    ? { label: "超时未离", variant: "failure", canCheckin: false, canCheckout: true }
    : { label: "已进场", variant: "success", canCheckin: false, canCheckout: true };
  if (raw === "4") return { label: "已驳回", variant: "failure", canCheckin: false, canCheckout: false };
  if (raw === "1") return { label: "待审核", variant: "warning", canCheckin: false, canCheckout: false };
  if (raw === "2") {
    const passStatus = String(row.pass_status ?? "");
    const start = Number(row.pass_valid_start_ts) || 0;
    const end = Number(row.pass_valid_end_ts) || 0;
    if (passStatus === "" || passStatus === "0") return { label: "无效", variant: "failure", canCheckin: false, canCheckout: false };
    if (passStatus === "1") return { label: "已失效", variant: "failure", canCheckin: false, canCheckout: false };
    if (start > 0 && now < start) return { label: "未生效", variant: "warning", canCheckin: false, canCheckout: false };
    if (end > 0 && now > end) return { label: "已过期", variant: "failure", canCheckin: false, canCheckout: false };
    return { label: "待签到", variant: "success", canCheckin: true, canCheckout: false };
  }
  return { label: "无效", variant: "failure", canCheckin: false, canCheckout: false };
}

export function statusVariant(status: string): "warning" | "success" | "failure" | "normal" {
  if (status === "1") return "warning";
  if (status === "2" || status === "8") return "success";
  if (status === "4") return "failure";
  return "normal";
}
