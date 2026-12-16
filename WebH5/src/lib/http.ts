export const CODE_UNAUTHORIZED = -234;

export type ClientResponse<T = Record<string, unknown>> = {
  code: number;
  msg?: string;
  token?: string;
  data?: T;
  page?: { pageSize?: number; total?: number };
  uri?: string;
};

const baseUrl = import.meta.env.MODE === "development" ? "/proxy" : "";

function onUnauthorized() {
  UserStore.Clear();
  window.location.hash = "#/login";
}

export async function post<T = Record<string, unknown>>(
  path: string,
  body: Record<string, unknown> = {},
): Promise<ClientResponse<T> | null> {
  const payload = { ...UserStore.TokenData(), ...body };
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ClientResponse<T>;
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

export const UserStore = {
  TOKEN_KEY: "visitor_token",
  USER_KEY: "visitor_user",
  PROFILE_KEY: "visitor_profile",

  Get(): { token: string; data: VisitorUser } {
    const token = localStorage.getItem(UserStore.TOKEN_KEY) ?? "";
    let data: VisitorUser = { id: 0, name: "", phone: "", openid_type: 0 };
    try {
      data = JSON.parse(localStorage.getItem(UserStore.USER_KEY) ?? "{}") as VisitorUser;
    } catch {
      data = { id: 0, name: "", phone: "", openid_type: 0 };
    }
    return { token, data };
  },

  TokenData(): Record<string, unknown> {
    const { token } = UserStore.Get();
    return token ? { token } : {};
  },

  IsLogin(): boolean {
    return UserStore.Get().token !== "";
  },

  SetAuth(token: string, data: VisitorUser) {
    localStorage.setItem(UserStore.TOKEN_KEY, token);
    localStorage.setItem(UserStore.USER_KEY, JSON.stringify(data));
  },

  Clear() {
    localStorage.removeItem(UserStore.TOKEN_KEY);
    localStorage.removeItem(UserStore.USER_KEY);
  },

  GetProfile(): Profile {
    try {
      return JSON.parse(localStorage.getItem(UserStore.PROFILE_KEY) ?? "{}") as Profile;
    } catch {
      return { name: "", phone: "", idType: "", idNumber: "" };
    }
  },

  SetProfile(profile: Profile) {
    localStorage.setItem(UserStore.PROFILE_KEY, JSON.stringify(profile));
  },
};

export type VisitorUser = {
  id?: number;
  name?: string;
  phone?: string;
  openid_type?: number;
  has_password?: boolean;
};

export type Profile = {
  name: string;
  phone: string;
  idType: string;
  idNumber: string;
};
