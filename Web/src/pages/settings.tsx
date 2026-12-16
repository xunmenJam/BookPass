import { useCallback, useEffect, useRef, useState } from "react";

import { Http, TokenData } from "@/lib/http";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save, Settings } from "lucide-react";

type ConfigMap = Record<string, string>;

const BLANK: ConfigMap = {
	company_name: "",
	company_logo: "",
	h5_bg_image: "",
	resource_domain: "",
	upload_method: "local",
	id_types: "[]",
	visit_reason_enabled: "0",
	verify_qrcode_enabled: "0",
	verify_idcard_enabled: "0",
	verify_face_enabled: "0",
	verify_method: "any",
	verify_repeat_entry: "1",
	community_gitee: "",
	community_github: "",
	community_official: "",
};

async function uploadImage(file: File): Promise<string | null> {
	const fd = new FormData();
	const { token, data } = JSON.parse(localStorage.getItem("bookpass_token") ?? "{}");
	fd.append("token", token ?? "");
	fd.append("uid", String(data?.id ?? ""));
	fd.append("file", file);
	try {
		const res = await fetch("/proxy/admin/upload_image", { method: "POST", body: fd });
		const json = await res.json();
		return json.code === 1 ? (json.url as string) : null;
	} catch {
		return null;
	}
}

function ImageField({
	value,
	onChange,
	label,
}: {
	value: string;
	onChange: (v: string) => void;
	label: string;
}) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [busy, setBusy] = useState(false);

	const pick = async (file?: File | null) => {
		if (!file) return;
		setBusy(true);
		const url = await uploadImage(file);
		setBusy(false);
		if (url) onChange(url);
	};

	return (
		<div className="space-y-1.5">
			<Label>{label}</Label>
			<div className="flex items-center gap-3">
				{value ? (
					<img
						src={value}
						alt={label}
						className="size-16 rounded border object-cover"
						onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0.2")}
					/>
				) : (
					<div className="flex size-16 items-center justify-center rounded border border-dashed text-xs text-muted-foreground">
						无图
					</div>
				)}
				<div className="flex flex-col gap-1.5">
					<input
						ref={inputRef}
						type="file"
						accept="image/*"
						className="hidden"
						onChange={(e) => {
							pick(e.target.files?.[0]);
							e.target.value = "";
						}}
					/>
					<Button variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
						{busy ? <Loader2 className="animate-spin" /> : null}
						{value ? "更换图片" : "上传图片"}
					</Button>
					{value && (
						<Button variant="ghost" size="sm" onClick={() => onChange("")}>
							移除
						</Button>
					)}
				</div>
			</div>
		</div>
	);
}

function IdTypesField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
	const [draft, setDraft] = useState("");
	const items: string[] = (() => {
		try {
			const arr = JSON.parse(value || "[]");
			return Array.isArray(arr) ? arr.map(String) : [];
		} catch {
			return [];
		}
	})();

	const commit = () => {
		const t = draft.trim();
		if (!t || items.includes(t)) {
			setDraft("");
			return;
		}
		onChange(JSON.stringify([...items, t]));
		setDraft("");
	};

	return (
		<div className="space-y-1.5">
			<Label>证件类型</Label>
			<div className="flex flex-wrap gap-1.5">
				{items.map((t) => (
					<span
						key={t}
						className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-xs"
					>
						{t}
						<button
							className="text-muted-foreground hover:text-foreground"
							onClick={() => onChange(JSON.stringify(items.filter((x) => x !== t)))}
						>
							×
						</button>
					</span>
				))}
			</div>
			<Input
				placeholder="输入后回车添加"
				value={draft}
				onChange={(e) => setDraft(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === "Enter") {
						e.preventDefault();
						commit();
					}
				}}
			/>
		</div>
	);
}

function SwitchRow({
	label,
	checked,
	onChange,
}: {
	label: string;
		checked: boolean;
	onChange: (v: string) => void;
}) {
	return (
		<div className="flex items-center justify-between rounded border px-3 py-2.5">
			<Label className="font-normal">{label}</Label>
			<Switch checked={checked} onCheckedChange={(v) => onChange(v ? "1" : "0")} />
		</div>
	);
}

export default function SettingsPage() {
	const [config, setConfig] = useState<ConfigMap>(BLANK);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [formError, setFormError] = useState("");
	const [savedTip, setSavedTip] = useState("");

	const set = (k: string, v: string) => setConfig((c) => ({ ...c, [k]: v }));

	const load = useCallback(async () => {
		setLoading(true);
		setFormError("");
		try {
			const res = await Http.Post<{ code: number; data?: ConfigMap }>(
				"/admin/system_config_get",
				TokenData(),
			);
			if (res.code === 1 && res.data) setConfig({ ...BLANK, ...res.data });
			else setFormError(res.data ? "" : "加载失败");
		} catch {
			setFormError("网络异常，请稍后重试");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const save = async () => {
		setSaving(true);
		setFormError("");
		setSavedTip("");
		try {
			const res = await Http.Post<{ code: number; msg?: string }>(
				"/admin/system_config_save",
				TokenData({ config: JSON.stringify(config) }),
			);
			if (res.code === 1) setSavedTip("已保存");
			else setFormError(res.msg ?? "保存失败");
		} catch {
			setFormError("网络异常，请稍后重试");
		} finally {
			setSaving(false);
		}
	};

	if (loading) {
		return (
			<Card className="mx-auto w-full max-w-3xl p-8">
				<div className="flex items-center justify-center gap-2 text-muted-foreground">
					<Loader2 className="size-4 animate-spin" /> 加载配置中…
				</div>
			</Card>
		);
	}

	return (
		<div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4">
			{ }
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Settings className="size-4" /> 基础设置
					</CardTitle>
					<CardDescription>企业信息、资源域名与上传方式</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="space-y-1.5">
						<Label>企业名称</Label>
						<Input value={config.company_name} onChange={(e) => set("company_name", e.target.value)} />
					</div>
					<ImageField label="企业 LOGO" value={config.company_logo} onChange={(v) => set("company_logo", v)} />
					<ImageField label="H5 背景图" value={config.h5_bg_image} onChange={(v) => set("h5_bg_image", v)} />
					<div className="space-y-1.5">
						<Label>资源域名</Label>
						<Input
							placeholder="如 http://127.0.0.1（图片 URL 前缀）"
							value={config.resource_domain}
							onChange={(e) => set("resource_domain", e.target.value)}
						/>
					</div>
					<div className="space-y-1.5">
						<Label>上传方式</Label>
						<Select value={config.upload_method || "local"} onValueChange={(v) => set("upload_method", v)}>
							<SelectTrigger className="w-48">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="local">本地存储</SelectItem>
								<SelectItem value="s3">外部 S3</SelectItem>
							</SelectContent>
						</Select>
					</div>
					<IdTypesField value={config.id_types} onChange={(v) => set("id_types", v)} />
					<SwitchRow
						label="启用来访事由输入框"
						checked={config.visit_reason_enabled === "1"}
						onChange={(v) => set("visit_reason_enabled", v)}
					/>
				</CardContent>
			</Card>

			{ }
			<Card>
				<CardHeader>
					<CardTitle>核验设置</CardTitle>
					<CardDescription>访客到场核验方式开关与策略</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<SwitchRow label="扫码核验" checked={config.verify_qrcode_enabled === "1"} onChange={(v) => set("verify_qrcode_enabled", v)} />
					<SwitchRow label="身份证核验" checked={config.verify_idcard_enabled === "1"} onChange={(v) => set("verify_idcard_enabled", v)} />
					<SwitchRow label="人脸核验" checked={config.verify_face_enabled === "1"} onChange={(v) => set("verify_face_enabled", v)} />
					<div className="space-y-1.5">
						<Label>核验方式</Label>
						<RadioGroup
							value={config.verify_method || "any"}
							onValueChange={(v) => set("verify_method", v)}
							className="flex gap-6"
						>
							<label className="flex cursor-pointer items-center gap-2 text-sm">
								<RadioGroupItem value="any" /> 任意一种通过
							</label>
							<label className="flex cursor-pointer items-center gap-2 text-sm">
								<RadioGroupItem value="all" /> 全部通过
							</label>
						</RadioGroup>
					</div>
					<SwitchRow
						label="允许预约时段内重复进出"
						checked={config.verify_repeat_entry === "1"}
						onChange={(v) => set("verify_repeat_entry", v)}
					/>
				</CardContent>
			</Card>

			{ }
			<Card>
				<CardHeader>
					<CardTitle>社区链接</CardTitle>
					<CardDescription>侧边栏「社区」弹窗展示的开源与社群地址</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="space-y-1.5">
						<Label>国内开源地址</Label>
						<Input value={config.community_gitee} onChange={(e) => set("community_gitee", e.target.value)} />
					</div>
					<div className="space-y-1.5">
						<Label>国外开源地址</Label>
						<Input value={config.community_github} onChange={(e) => set("community_github", e.target.value)} />
					</div>
					<div className="space-y-1.5">
						<Label>官方社群地址</Label>
						<Textarea
							rows={2}
							placeholder="微信群 / 公众号等说明或链接"
							value={config.community_official}
							onChange={(e) => set("community_official", e.target.value)}
						/>
					</div>
				</CardContent>
			</Card>

			{ }
			<div className="sticky bottom-2 flex items-center justify-between gap-3 rounded-lg border bg-background p-3 shadow-sm">
				<div className="min-w-0 text-sm">
					{formError && <span className="text-destructive">{formError}</span>}
					{savedTip && <span className="text-green-600">{savedTip}</span>}
				</div>
				<Button onClick={save} disabled={saving}>
					{saving ? <Loader2 className="animate-spin" /> : <Save />} 保存设置
				</Button>
			</div>
		</div>
	);
}
