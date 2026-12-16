export const Http = {
			baseUrl: import.meta.env.MODE === "development" ? "/proxy" : "http://bookpass.2chigua.cn",

	async Post<T = Record<string, unknown>>(url: string, body: unknown): Promise<T> {
				const debugQs =
			import.meta.env.MODE === "development" ? (url.includes("?") ? "&test=true" : "?test=true") : "";
		const res = await fetch(`${this.baseUrl}${url}${debugQs}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const data = (await res.json()) as T & { code?: number };
				if (data && data.code === -234) {
			TokenStore.Clear();
			location.hash = "#/";
		}
		return data;
	},
};

export const TokenStore = {
	KEY: "bookpass_token",
	USER_KEY: "bookpass_user",
	Get() {
		return {
			token: localStorage.getItem(TokenStore.KEY) ?? "",
			data: JSON.parse(localStorage.getItem(TokenStore.USER_KEY) ?? "{}") as {
				id?: number;
				loginid?: string;
				[k: string]: unknown;
			},
		};
	},
	Set(token: string, data: unknown) {
		localStorage.setItem(TokenStore.KEY, token);
		localStorage.setItem(TokenStore.USER_KEY, JSON.stringify(data ?? {}));
	},
	Clear() {
		localStorage.removeItem(TokenStore.KEY);
		localStorage.removeItem(TokenStore.USER_KEY);
	},
};

export function TokenData<T extends Record<string, unknown>>(body?: T) {
	const { token, data } = TokenStore.Get();
	return { token, uid: data.id, ...body };
}
