import { useCallback, useEffect, useState } from "react";
import type {
	ColumnDef,
	ColumnFiltersState,
	SortingState,
} from "@tanstack/react-table";
import {
	flexRender,
	getCoreRowModel,
	useReactTable,
} from "@tanstack/react-table";

import { Http, TokenData } from "@/lib/http";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
	assembleSearch,
	multiFilter,
	TableColumnFilter,
	TableColumnFilterGroup,
} from "@/components/table-column-filter";
import {
	ChevronLeft,
	ChevronRight,
	Cpu,
	Pencil,
	Plus,
	Settings2,
	Trash2,
} from "lucide-react";

type DeviceRow = {
	id: number;
	device_sn: string;
	device_name: string;
	device_type: string;
	serial_number?: string;
	os_version?: string;
	status: number;
	bound_areas?: string;
	last_heartbeat: number;
	created_ts: number;
};

type RegionRow = { id: number; region_name: string };

type ListResponse = {
	code: number;
	msg?: string;
	list?: DeviceRow[];
	page?: { pageSize: number; total: number };
};

type SimpleResponse = { code: number; msg?: string };

type ConfigResponse = { code: number; msg?: string; data?: Record<string, string> };

const PAGE_SIZE = 30;

const DEVICE_TYPES: { value: string; label: string }[] = [
	{ value: "PHONE", label: "手机" },
	{ value: "PDA", label: "手持机" },
	{ value: "ANDROID_PC", label: "安卓一体机" },
	{ value: "TABLET", label: "平板" },
];

const deviceTypeLabel = (v: string) =>
	DEVICE_TYPES.find((t) => t.value === v)?.label ?? v;

const VERIFY_KEYS = {
	qrcode: "verify_qrcode_enabled",
	idcard: "verify_idcard_enabled",
	face: "verify_face_enabled",
	method: "verify_method",
} as const;

export default function DevicesPage() {
	const [rows, setRows] = useState<DeviceRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [loading, setLoading] = useState(false);
	const [selected, setSelected] = useState<Set<number>>(new Set());
		const [activeRowId, setActiveRowId] = useState<number | null>(null);
	const [sorting, setSorting] = useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
		const [regions, setRegions] = useState<RegionRow[]>([]);

		const [editor, setEditor] = useState(false);
	const [editing, setEditing] = useState<DeviceRow | null>(null);
	const [form, setForm] = useState({
		device_sn: "",
		device_name: "",
		device_type: "PHONE",
		serial_number: "",
		os_version: "",
		status: 1,
		bound_areas: [] as number[],
	});
	const [formError, setFormError] = useState("");
	const [confirmDel, setConfirmDel] = useState<{ open: boolean; ids: number[] }>({
		open: false,
		ids: [],
	});

		const [cfgOpen, setCfgOpen] = useState(false);
	const [cfgDevice, setCfgDevice] = useState<DeviceRow | null>(null);
	const [cfgMerged, setCfgMerged] = useState<Record<string, string>>({});
	const [cfgForm, setCfgForm] = useState({
		qrcode: true,
		idcard: false,
		face: false,
		method: "any",
	});
	const [cfgSaving, setCfgSaving] = useState(false);

		const loadRegions = useCallback(async () => {
		const res = await Http.Post<ListResponse>("/admin/region_list", TokenData({
			page: { current: 1, pageSize: 9999 },
		}));
		if (res.code === 1) {
						setRegions((res.list ?? []).map((r: any) => ({ id: Number(r.id), region_name: String(r.region_name ?? "") })));
		}
	}, []);

	useEffect(() => {
		loadRegions();
	}, [loadRegions]);

	const load = useCallback(async (page: number) => {
		setLoading(true);
		try {
			const res = await Http.Post<ListResponse>("/admin/device_list", TokenData({
				page: { current: page, pageSize: PAGE_SIZE },
				filter: assembleSearch(columnFilters, sorting),
			}));
			if (res.code === 1) {
				setRows(res.list ?? []);
				setTotal(res.page?.total ?? 0);
				setCurrent(page);
				setSelected(new Set()); 
			}
		} finally {
			setLoading(false);
		}
	}, [columnFilters, sorting]);

		useEffect(() => {
		load(1);
	}, [load]);

	const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

	function toggleAll(checked: boolean) {
		setSelected(checked ? new Set(rows.map((r) => r.id)) : new Set());
	}
	function toggleOne(id: number, checked: boolean) {
		setSelected((prev) => {
			const next = new Set(prev);
			if (checked) next.add(id);
			else next.delete(id);
			return next;
		});
	}
	function toggleArea(id: number, checked: boolean) {
		setForm((prev) => ({
			...prev,
			bound_areas: checked
				? [...prev.bound_areas, id]
				: prev.bound_areas.filter((v) => v !== id),
		}));
	}

	function openAdd() {
		setEditing(null);
		setForm({
			device_sn: "",
			device_name: "",
			device_type: "PHONE",
			serial_number: "",
			os_version: "",
			status: 1,
			bound_areas: [],
		});
		setFormError("");
		setEditor(true);
	}
	function openEdit(row: DeviceRow) {
		setEditing(row);
		setForm({
			device_sn: row.device_sn,
			device_name: row.device_name,
			device_type: row.device_type,
			serial_number: row.serial_number ?? "",
			os_version: row.os_version ?? "",
			status: row.status,
						bound_areas: (row.bound_areas ?? "")
				.split(",")
				.map((s) => Number(s.trim()))
				.filter((n) => n > 0),
		});
		setFormError("");
		setEditor(true);
}

async function handleSubmit() {
		if (!form.device_sn.trim()) return setFormError("请输入设备SN（安卓核销端设置页可查看）");
		if (!form.device_name.trim()) return setFormError("请输入设备名称");
		try {
			const payload = editing
				? {
						device: {
							id: editing.id,
							device_name: form.device_name,
							device_type: form.device_type,
							serial_number: form.serial_number,
							os_version: form.os_version,
							status: form.status,
							bound_areas: form.bound_areas.join(","),
						},
					}
				: {
						device: {
							device_sn: form.device_sn,
							device_name: form.device_name,
							device_type: form.device_type,
							serial_number: form.serial_number,
							os_version: form.os_version,
							status: form.status,
							bound_areas: form.bound_areas.join(","),
						},
					};
			const res = await Http.Post<SimpleResponse>(
				editing ? "/admin/device_edit" : "/admin/device_add",
				TokenData(payload),
			);
			if (res.code === 1) {
				setEditor(false);
				load(editing ? current : 1);
			} else {
				setFormError(res.msg ?? "保存失败");
			}
		} catch {
			setFormError("网络错误，请稍后重试");
		}
	}

	async function handleDelete(ids: number[]) {
		const res = await Http.Post<SimpleResponse>("/admin/device_del", TokenData({
			device: { id: ids.join(",") },
		}));
		if (res.code === 1) {
						const leftOnPage = rows.filter((r) => !ids.includes(r.id)).length;
			load(leftOnPage === 0 && current > 1 ? current - 1 : current);
		}
	}

		async function openConfig(row: DeviceRow) {
		setCfgDevice(row);
		setCfgOpen(true);
		setCfgMerged({});
		const res = await Http.Post<ConfigResponse>("/admin/device_config_get", TokenData({
			device_id: row.id,
		}));
		if (res.code === 1 && res.data) {
			const d = res.data;
			setCfgMerged(d);
			setCfgForm({
				qrcode: d[VERIFY_KEYS.qrcode] === "1",
				idcard: d[VERIFY_KEYS.idcard] === "1",
				face: d[VERIFY_KEYS.face] === "1",
				method: d[VERIFY_KEYS.method] === "all" ? "all" : "any",
			});
		}
	}

		async function handleConfigSave() {
		if (!cfgDevice) return;
		setCfgSaving(true);
		try {
			const config = {
				...cfgMerged,
				[VERIFY_KEYS.qrcode]: cfgForm.qrcode ? "1" : "0",
				[VERIFY_KEYS.idcard]: cfgForm.idcard ? "1" : "0",
				[VERIFY_KEYS.face]: cfgForm.face ? "1" : "0",
				[VERIFY_KEYS.method]: cfgForm.method,
			};
			const res = await Http.Post<SimpleResponse>("/admin/device_config_save", TokenData({
				device_id: cfgDevice.id,
				config,
			}));
			if (res.code === 1) setCfgOpen(false);
		} finally {
			setCfgSaving(false);
		}
	}

	const allChecked = rows.length > 0 && selected.size === rows.length;

		const heartbeatCell = (ts: number) => {
		if (!ts) return <span className="text-muted-foreground">从未上报</span>;
		const online = Date.now() / 1000 - ts < 300;
		const time = new Date(ts * 1000).toLocaleString("zh-CN", { hour12: false });
		return (
			<span className={online ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
				{online ? "在线 · " : ""}
				{time}
			</span>
		);
	};

	const columns: ColumnDef<DeviceRow, any>[] = [
		{
			id: "select",
			header: () => (
				<Checkbox
					checked={allChecked}
					onCheckedChange={(v) => toggleAll(v === true)}
					aria-label="全选"
				/>
			),
			cell: ({ row }) => (
				<Checkbox
					checked={selected.has(row.original.id)}
					onCheckedChange={(v) => toggleOne(row.original.id, v === true)}
					aria-label={`选择 ${row.original.device_sn}`}
				/>
			),
		},
		{
			accessorKey: "id",
			header: "ID",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: (info) => (
				<span className="text-muted-foreground">{info.getValue<number>()}</span>
			),
		},
		{
			accessorKey: "device_sn",
			header: "设备SN",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => (
				<span className="font-mono font-medium">{info.getValue<string>()}</span>
			),
		},
		{
			accessorKey: "device_name",
			header: "设备名称",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => (
				<span className="font-medium">{info.getValue<string>()}</span>
			),
		},
		{
			accessorKey: "device_type",
			header: "设备类型",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => <Badge variant="outline">{deviceTypeLabel(info.getValue<string>())}</Badge>,
		},
		{
			accessorKey: "status",
			header: "状态",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) =>
				info.getValue<number>() === 1 ? (
					<Badge>启用</Badge>
				) : (
					<Badge variant="destructive">停用</Badge>
				),
		},
		{
			accessorKey: "bound_areas",
			header: "绑定区域",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => {
				const ids = (info.getValue<string>() ?? "")
					.split(",")
					.map((s) => Number(s.trim()))
					.filter((n) => n > 0);
				if (ids.length === 0) return <span className="text-muted-foreground">不限区域</span>;
				const names = ids
					.map((id) => regions.find((r) => r.id === id)?.region_name ?? `#${id}`)
					.join("、");
				return <span className="text-muted-foreground">{names}</span>;
			},
		},
		{
			accessorKey: "last_heartbeat",
			header: "最近心跳",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: (info) => heartbeatCell(info.getValue<number>()),
		},
		{
			accessorKey: "created_ts",
			header: "创建时间",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: (info) => (
				<span className="text-muted-foreground">
					{new Date(info.getValue<number>() * 1000).toLocaleDateString("zh-CN")}
				</span>
			),
		},
		{
			id: "actions",
			header: "",
			cell: ({ row }) => (
				<div
					className="ml-auto flex w-fit gap-1 rounded-lg bg-card p-0.5 shadow-sm ring-1 ring-black/5 opacity-0 pointer-events-none transition-opacity duration-150 group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto data-[active=true]:opacity-100 data-[active=true]:pointer-events-auto"
					data-active={row.original.id === activeRowId}
					onClick={(e) => e.stopPropagation()}
				>
					<Button
						variant="ghost"
						size="icon"
						className="size-7"
						title="编辑"
						onClick={() => openEdit(row.original)}
					>
						<Pencil />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						className="size-7"
						title="硬件配置"
						onClick={() => openConfig(row.original)}
					>
						<Settings2 />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						className="size-7 text-destructive"
						title="删除"
						onClick={() => setConfirmDel({ open: true, ids: [row.original.id] })}
					>
						<Trash2 />
					</Button>
				</div>
			),
		},
	];

	const table = useReactTable({
		data: rows,
		columns,
				state: { sorting, columnFilters },
		onSortingChange: setSorting,
		onColumnFiltersChange: setColumnFilters,
		getCoreRowModel: getCoreRowModel(),
		filterFns: { multiFilter },
	});

	const thWidth = (id: string) =>
		id === "select" ? "w-12" : id === "id" ? "w-16" : id === "actions" ? "w-32" : "";
	const tdAlign = (id: string) =>
		id === "select" ? "" : id === "actions" ? "text-right" : "text-left";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>设备列表</CardTitle>
					<div className="flex gap-2">
						<Button
							variant="outline"
							size="icon"
							className="size-8"
							disabled={selected.size === 0 || loading}
							title="删除选中"
							onClick={() => setConfirmDel({ open: true, ids: [...selected] })}
						>
							<Trash2 />
							<span className="sr-only">删除选中</span>
						</Button>
						<Button size="icon" className="size-8" title="新增设备" onClick={openAdd}>
							<Plus />
							<span className="sr-only">新增设备</span>
						</Button>
					</div>
				</div>
			</CardHeader>
			<CardContent className="min-w-0 p-0">
				{ }
				<TableColumnFilterGroup>
					<div className="max-h-[60vh] overflow-auto">
						<table className="w-full caption-bottom text-xs">
							<thead className="sticky top-0 z-10">
								{table.getHeaderGroups().map((hg) => (
									<tr key={hg.id} className="border-b">
										{hg.headers.map((header) => (
											<th
												key={header.id}
												className={`bg-primary-tint sticky top-0 z-10 h-10 px-3 text-left font-medium ${thWidth(header.column.id)}`}
											>
												<div className="flex items-center gap-1">
													{header.isPlaceholder
														? null
														: flexRender(
																header.column.columnDef.header,
																header.getContext(),
															)}
													{header.column.columnDef.meta?.filterProp && (
														<TableColumnFilter
															column={header.column}
															filterProp={header.column.columnDef.meta?.filterProp}
															checkboxOptions={header.column.columnDef.meta?.checkboxOptions}
															radioOptions={header.column.columnDef.meta?.radioOptions}
														/>
													)}
												</div>
											</th>
										))}
									</tr>
								))}
							</thead>
							<tbody>
								{table.getRowModel().rows.length === 0 && !loading && (
									<tr>
										<td colSpan={10} className="h-24 text-center text-muted-foreground">
											暂无数据
										</td>
									</tr>
								)}
								{table.getRowModel().rows.map((row) => (
									<tr
										key={row.id}
										className="group cursor-pointer border-b transition-colors hover:bg-muted/40"
										onClick={() =>
											setActiveRowId((prev) => (prev === row.original.id ? null : row.original.id))
										}
									>
										{row.getVisibleCells().map((cell) => (
											<td
												key={cell.id}
												className={`p-2 px-3 ${tdAlign(cell.column.id)} ${cell.column.id === "actions" ? "sticky right-0" : ""}`}
											>
												{flexRender(cell.column.columnDef.cell, cell.getContext())}
											</td>
										))}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</TableColumnFilterGroup>
				{ }
				<div className="flex items-center justify-end gap-2 border-t px-3 py-2 text-sm text-muted-foreground">
					共 {total} 条 · 第 {current}/{pageCount} 页
					<Button
						variant="outline"
						size="icon"
						className="size-7"
						disabled={current <= 1 || loading}
						onClick={() => load(current - 1)}
					>
						<ChevronLeft />
					</Button>
					<Button
						variant="outline"
						size="icon"
						className="size-7"
						disabled={current >= pageCount || loading}
						onClick={() => load(current + 1)}
					>
						<ChevronRight />
					</Button>
				</div>
			</CardContent>

			{ }
			<Sheet
				open={editor}
				onOpenChange={(open) => {
					if (!open) setEditor(false);
				}}
			>
				<SheetContent side="right" className="gap-0">
					<SheetHeader className="border-b bg-primary/8 px-5 py-4">
						<SheetTitle>
							{editing ? `编辑设备（ID:${editing.id}）` : "新增设备"}
						</SheetTitle>
						<SheetDescription>
							{editing ? "修改该设备的信息（SN 为授权标识不可改）" : "登记一台核销终端，凭 SN 授权"}
						</SheetDescription>
					</SheetHeader>
					<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
						<div className="space-y-2">
							<Label htmlFor="dev-sn">设备SN（安卓核销端设置页可查看）</Label>
							<Input
								id="dev-sn"
								value={form.device_sn}
								disabled={!!editing}
								onChange={(e) => setForm({ ...form, device_sn: e.target.value })}
								placeholder="如 FP2C078C2C"
								className="h-10 rounded-lg bg-background font-mono"
							/>
							{editing && (
								<p className="text-xs text-muted-foreground">SN 是核销端授权标识，不可修改</p>
							)}
						</div>
						<div className="space-y-2">
							<Label htmlFor="dev-name">设备名称</Label>
							<Input
								id="dev-name"
								value={form.device_name}
								onChange={(e) => setForm({ ...form, device_name: e.target.value })}
								placeholder="如 北门岗亭核销机"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label>设备类型</Label>
							<div className="grid grid-cols-2 gap-2">
								{DEVICE_TYPES.map((t) => (
									<label
										key={t.value}
										className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm transition-colors ${
											form.device_type === t.value
												? "border-primary bg-primary/10 font-medium"
												: "hover:bg-muted/50"
										}`}
									>
										<input
											type="radio"
											name="dev-type"
											className="sr-only"
											checked={form.device_type === t.value}
											onChange={() => setForm({ ...form, device_type: t.value })}
										/>
										{t.label}
									</label>
								))}
							</div>
						</div>
						<div className="space-y-2">
							<Label htmlFor="dev-serial">产品序列号（选填）</Label>
							<Input
								id="dev-serial"
								value={form.serial_number}
								onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
								placeholder="厂商序列号（选填）"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="dev-os">系统版本（选填）</Label>
							<Input
								id="dev-os"
								value={form.os_version}
								onChange={(e) => setForm({ ...form, os_version: e.target.value })}
								placeholder="如 Android 13（选填）"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label>状态</Label>
							<div className="flex items-center gap-2">
								<Switch
									checked={form.status === 1}
									onCheckedChange={(v) => setForm({ ...form, status: v ? 1 : 0 })}
								/>
								<span className="text-sm">{form.status === 1 ? "启用" : "停用"}</span>
							</div>
						</div>
						<div className="space-y-2">
							<Label>绑定区域（不选 = 不限区域）</Label>
							{regions.length === 0 && (
								<p className="text-xs text-muted-foreground">暂无来访区域，留空即不限区域</p>
							)}
							<div className="grid gap-2">
								{regions.map((r) => (
									<label key={r.id} className="flex cursor-pointer items-center gap-2 text-sm">
										<Checkbox
											checked={form.bound_areas.includes(r.id)}
											onCheckedChange={(v) => toggleArea(r.id, v === true)}
										/>
										{r.region_name}
									</label>
								))}
							</div>
							<p className="text-xs text-muted-foreground">
								绑定后该设备仅可核销所绑区域的放行单；不选则全部区域可用
							</p>
						</div>
						{formError && (
							<p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
								{formError}
							</p>
						)}
					</div>
					<div className="mt-auto flex gap-2 border-t px-5 py-4">
						<Button className="flex-1" onClick={handleSubmit}>
							保存
						</Button>
						<SheetClose asChild>
							<Button variant="outline" className="flex-1">
								取消
							</Button>
						</SheetClose>
					</div>
				</SheetContent>
			</Sheet>

			{ }
			<Sheet
				open={cfgOpen}
				onOpenChange={(open) => {
					if (!open) setCfgOpen(false);
				}}
			>
				<SheetContent side="right" className="gap-0">
					<SheetHeader className="border-b bg-primary/8 px-5 py-4">
						<SheetTitle>硬件配置（{cfgDevice?.device_name}）</SheetTitle>
						<SheetDescription>
							设备独立配置，默认继承系统全局设置；修改后以本设备为准
						</SheetDescription>
					</SheetHeader>
					<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
						<div className="flex items-center gap-2 text-sm text-muted-foreground">
							<Cpu className="size-4" />
							核验项开关（至少启用一项）
						</div>
						{(
							[
								{ key: "qrcode" as const, label: "扫码核验", desc: "扫描放行单二维码" },
								{ key: "idcard" as const, label: "身份证核验", desc: "刷身份证件比对" },
								{ key: "face" as const, label: "人脸核验", desc: "人脸识别比对" },
							]
						).map((it) => (
							<div key={it.key} className="flex items-center justify-between rounded-lg border p-3">
								<div>
									<div className="text-sm font-medium">{it.label}</div>
									<div className="text-xs text-muted-foreground">{it.desc}</div>
								</div>
								<Switch
									checked={cfgForm[it.key]}
									onCheckedChange={(v) => setCfgForm({ ...cfgForm, [it.key]: v })}
								/>
							</div>
						))}
						<div className="space-y-2">
							<Label>核验方式</Label>
							<div className="grid grid-cols-2 gap-2">
								<label
									className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm transition-colors ${
										cfgForm.method === "any"
											? "border-primary bg-primary/10 font-medium"
											: "hover:bg-muted/50"
									}`}
								>
									<input
										type="radio"
										name="verify-method"
										className="sr-only"
										checked={cfgForm.method === "any"}
										onChange={() => setCfgForm({ ...cfgForm, method: "any" })}
									/>
									任意成功
								</label>
								<label
									className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm transition-colors ${
										cfgForm.method === "all"
											? "border-primary bg-primary/10 font-medium"
											: "hover:bg-muted/50"
									}`}
								>
									<input
										type="radio"
										name="verify-method"
										className="sr-only"
										checked={cfgForm.method === "all"}
										onChange={() => setCfgForm({ ...cfgForm, method: "all" })}
									/>
									全部成功
								</label>
							</div>
							<p className="text-xs text-muted-foreground">
								任意成功：启用的核验项通过其一即可；全部成功：须全部通过
							</p>
						</div>
					</div>
					<div className="mt-auto flex gap-2 border-t px-5 py-4">
						<Button className="flex-1" disabled={cfgSaving} onClick={handleConfigSave}>
							{cfgSaving ? "保存中…" : "保存配置"}
						</Button>
						<SheetClose asChild>
							<Button variant="outline" className="flex-1">
								取消
							</Button>
						</SheetClose>
					</div>
				</SheetContent>
			</Sheet>

			{ }
			<ConfirmDeleteDialog
				state={confirmDel}
				onClose={() => setConfirmDel({ open: false, ids: [] })}
				onConfirm={async (ids) => {
					setConfirmDel({ open: false, ids: [] });
					await handleDelete(ids);
				}}
			/>
		</Card>
	);
}

function ConfirmDeleteDialog({
	state,
	onClose,
	onConfirm,
}: {
	state: { open: boolean; ids: number[] };
	onClose: () => void;
	onConfirm: (ids: number[]) => void;
}) {
	return (
		<AlertDialog open={state.open} onOpenChange={(open) => !open && onClose()}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>确认删除</AlertDialogTitle>
					<AlertDialogDescription>
						确定要删除选中的 {state.ids.length} 台设备吗？删除后对应 SN 的核销端将立即失去授权，删除将无法恢复。
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>取消</AlertDialogCancel>
					<AlertDialogAction onClick={() => onConfirm(state.ids)}>删除</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
