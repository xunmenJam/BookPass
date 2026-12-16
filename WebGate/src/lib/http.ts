export const CODE_UNAUTHORIZED = -234;

export type ApiResponse<T = Record<string, unknown>> = {
  code: number;
  msg?: string;
  data?: T;
  page?: { pageSize?: number; total?: number };
  uri?: string;
};

const baseUrl = import.meta.env.MODE === "development" ? "/proxy" : "";

function onUnauthorized() {
  window.location.hash = "#/login";
}

export async function post<T = Record<string, unknown>>(
  path: string,
  body: Record<string, unknown> = {},
  sn = "",
): Promise<ApiResponse<T> | null> {
  const payload = { ...(sn ? { sn } : {}), ...body };
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<T>;
    if (json.code === CODE_UNAUTHORIZED) {
      onUnauthorized();
      return null;
    }
    if (json.code < 0) {
      reportError(json.msg ?? "请求失败");
      return null;
    }
    return json;
  } catch {
    reportError("网络请求失败");
    return null;
  }
}

let errorHandler: ((msg: string) => void) | null = null;
export function setErrorHandler(handler: (msg: string) => void) {
  errorHandler = handler;
}
function reportError(msg: string) {
  errorHandler?.(msg);
}

export async function checkin(sn: string, id: string | number, remark = ""): Promise<ApiResponse | null> {
  return post("/api/visitor_checkin", { id: String(id), remark }, sn);
}

export async function checkout(sn: string, id: string | number): Promise<ApiResponse | null> {
  return post("/api/visitor_checkout", { id: String(id) }, sn);
}
