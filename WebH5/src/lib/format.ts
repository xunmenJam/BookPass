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

export function statusVariant(status: string): "warning" | "success" | "failure" | "normal" {
  if (status === "1") return "warning";
  if (status === "2" || status === "8") return "success";
  if (status === "4") return "failure";
  return "normal";
}
