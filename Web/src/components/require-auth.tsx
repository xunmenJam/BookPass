import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { TokenStore } from "@/lib/http";

export function RequireAuth({ children }: { children: ReactNode }) {
	const { token, data } = TokenStore.Get();
	if (!token || !data.id) {
		TokenStore.Clear();
		return <Navigate to="/" replace />;
	}
	return children;
}

export function RequireGuest({ children }: { children: ReactNode }) {
	const { token, data } = TokenStore.Get();
	if (token && data.id) {
		return <Navigate to="/main" replace />;
	}
	return children;
}
