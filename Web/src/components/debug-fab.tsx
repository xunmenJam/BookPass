import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, FlaskConical } from "lucide-react";

import { Button } from "@/components/ui/button";

export function DebugFab() {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const onDemo = pathname.startsWith("/demo");

	return (
		<Button
			size="icon"
			aria-label={onDemo ? "返回登录页" : "进入组件 Demo"}
			title={onDemo ? "返回登录页" : "组件 Demo（调试入口）"}
			onClick={() => navigate(onDemo ? "/" : "/demo")}
			className="fixed right-6 bottom-6 z-50 size-12 rounded-full shadow-lg"
		>
			{onDemo ? (
				<ArrowLeft className="size-5" />
			) : (
				<FlaskConical className="size-5" />
			)}
		</Button>
	);
}
