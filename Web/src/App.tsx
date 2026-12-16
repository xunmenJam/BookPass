import { GalleryVerticalEnd } from "lucide-react";
import { Navigate } from "react-router-dom";

import { LoginForm } from "@/components/login-form";
import { TokenStore } from "@/lib/http";
import { DebugFab } from "@/components/debug-fab";

export default function App() {
		const { token, data } = TokenStore.Get();
	if (token && data.id) {
		return <Navigate to="/main" replace />;
	}
	return (
		<div
			className="flex min-h-svh w-full items-center justify-center p-4 transition-colors duration-300
                 bg-gradient-to-br from-blue-100 via-white to-blue-50
                 dark:from-[#0F172A] dark:via-[#111827] dark:to-[#0B1120]"
		>
			{ }
			<div
				className="flex h-auto max-h-svh w-full max-w-[1000px] flex-col overflow-hidden rounded-2xl border
                   bg-background shadow-2xl transition-colors duration-300 md:h-[600px] md:flex-row"
			>
				{ }
				<div className="relative hidden items-center justify-center overflow-hidden bg-muted md:flex md:w-1/2">
					<img
						src="/placeholder.svg"
						alt="Image"
						className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
					/>
					<div className="absolute inset-0 bg-gradient-to-t from-blue-700/90 to-blue-400/40 mix-blend-multiply" />

					<div className="relative z-10 p-12 text-white">
						<div className="mb-6 flex size-12 items-center justify-center rounded-lg bg-white/20 backdrop-blur-md">
							<GalleryVerticalEnd className="size-6" />
						</div>
						<h2 className="text-3xl font-bold">预约通</h2>
						<p className="mt-4 text-lg leading-relaxed text-blue-100 opacity-90">
							新一代企业访客管理平台。
							<br />
							高效、安全、可视化的访客数据中心。
						</p>
					</div>
				</div>

				{ }
				<div className="flex w-full flex-col justify-center p-8 md:w-1/2 md:p-12 lg:p-16">
					<LoginForm />
				</div>
			</div>
			<DebugFab />
		</div>
	);
}
