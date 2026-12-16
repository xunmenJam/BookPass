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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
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
	Copy,
	KeyRound,
	Pencil,
	Plus,
	RefreshCw,
	Trash2,
} from "lucide-react";

interface ApiKeyRow {
	id: number;
	api_name: string;
	api_key: string;
	power: string;
	ip_whitelist: string;
	start_ts: number;
	end_ts: number;
	status: number;
	device_sn: string;
	created_ts: number;
}

interface ListResponse {
	code?: number;
	msg?: string;
	list?: ApiKeyRow[];
	page?: { pageSize?: number; total?: number };
}

const PAGE_SIZE = 30;

const fmtTime = (ts: number) => {
	if (!ts) return "-";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const genApiKey = () => {
	const bytes = new Uint8Array(16);
	crypto.getRandomValues(bytes);
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};

const emptyForm = {
	id: 0,
	api_name: "",
	api_key: genApiKey(),
	power: "",
	ip_whitelist: "",
	start_ts: "",
	end_ts: "",
	status: 1,
	device_sn: "",
};

export default function ApiKeysPage() {
	const [rows, setRows] = useState<ApiKeyRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [pageCount, setPageCount] = useState(1);
	const [loading, setLoading] = useState(false);
	const [sorting, setSorting] = useState<SortingState>([{ id: "id", desc: true }]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [selected, setSelected] = useState<Set<number>>(new Set());

	const [sheetOpen, setSheetOpen] = useState(false);
	const [form, setForm] = useState(emptyForm);
	const [formError, setFormError] = useState("");
	const [saving, setSaving] = useState(false);
	const [delIds, setDelIds] = useState<number[] | null>(null);
	const [delBusy, setDelBusy] = useState(false);
	const [copied, setCopied] = useState(0);

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
				const res = await Http.Post<ListResponse>("/admin/api_list", TokenData({
					page: { current: page, pageSize: PAGE_SIZE },
					filter: assembleSearch(columnFilters, sorting),
				}));
				if (res.code === 1) {
					setRows(res.list ?? []);
					const t = Number(res.page?.total ?? 0);
					setTotal(t);
					setCurrent(page);
					setPageCount(Math.max(1, Math.ceil(t / (res.page?.pageSize ?? PAGE_SIZE))));
					setSelected(new Set());
				}
			} finally {
				setLoading(false);
			}
		},
		[columnFilters, sorting],
	);

	useEffect(() => {
		load(1);
	}, [load]);

	const openAdd = () => {
		setForm({ ...emptyForm, api_key: genApiKey() });
		setFormError("");
		setSheetOpen(true);
	};

	const openEdit = (row: ApiKeyRow) => {
		setForm({
			id: row.id,
			api_name: row.api_name,
			api_key: row.api_key,
			power: row.power && row.power !== "[]" ? row.power : "",
			ip_whitelist: row.ip_whitelist ?? "",
			start_ts: row.start_ts ? String(row.start_ts) : "",
			end_ts: row.end_ts ? String(row.end_ts) : "",
			status: row.status,
			device_sn: row.device_sn ?? "",
		});
		setFormError("");
		setSheetOpen(true);
	};

	const save = async () => {
		if (!form.api_name.trim()) { setFormError("密钥名称不能为空"); return; }
		if (!form.api_key.trim()) { setFormError("API 密钥不能为空"); return; }
		setSaving(true);
		setFormError("");
		try {
			const payload: Record<string, unknown> = {
				id: form.id,
				api_name: form.api_name.trim(),
				api_key: form.api_key.trim(),
				power: form.power.trim() || "[]",
				ip_whitelist: form.ip_whitelist.trim(),
				start_ts: Number(form.start_ts) || 0,
				end_ts: Number(form.end_ts) || 0,
				status: form.status,
			};
			if (form.id) {
				payload.device_sn = form.device_sn.trim();
			}
			const url = form.id ? "/admin/api_edit" : "/admin/api_add";
			const res = await Http.Post<{ code: number; msg?: string }>(url, TokenData({ api_auth: payload }));
			if (res.code === 1) {
				setSheetOpen(false);
				load(current);
			} else {
				setFormError(res.msg ?? "保存失败");
			}
		} catch {
			setFormError("网络异常，请稍后重试");
		} finally {
			setSaving(false);
		}
	};

	const doDelete = async () => {
		if (!delIds?.length) return;
		setDelBusy(true);
		try {
			const res = await Http.Post<{ code: number; msg?: string }>(
				"/admin/api_del",
				TokenData({ ids: delIds.join(",") }),
			);
			if (res.code === 1) load(current);
		} finally {
			setDelBusy(false);
			setDelIds(null);
		}
	};

	const copyKey = (id: number, key: string) => {
		navigator.clipboard?.writeText(key);
		setCopied(id);
		setTimeout(() => setCopied(0), 1500);
	};

	const toggleAll = (checked: boolean) => {
		setSelected(checked ? new Set(rows.map((r) => r.id)) : new Set());
	};
	const toggleOne = (id: number, checked: boolean) => {
		const next = new Set(selected);
		if (checked) next.add(id);
		else next.delete(id);
		setSelected(next);
	};

	const columns: ColumnDef<ApiKeyRow, any>[] = [
		{
			id: "select",
			header: () => (
				<Checkbox
					checked={rows.length > 0 && selected.size === rows.length}
					onCheckedChange={(v) => toggleAll(!!v)}
				/>
			),
			cell: (info) => (
				<Checkbox
					checked={selected.has(info.row.original.id)}
					onCheckedChange={(v) => toggleOne(info.row.original.id, !!v)}
					onClick={(e) => e.stopPropagation()}
				/>
			),
		},
		{
			accessorKey: "id",
			header: "ID",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: (info) => <span className="text-muted-foreground">{info.getValue<number>()}</span>,
		},
		{
			accessorKey: "api_name",
			header: "名称",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => <span className="font-medium">{info.getValue<string>() || "-"}</span>,
		},
		{
			accessorKey: "api_key",
			header: "API 密钥",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => {
				const key = info.getValue<string>();
				return (
					<div className="flex items-center gap-1">
						<code className="max-w-[200px] truncate rounded bg-muted px-1.5 py-0.5">{key}</code>
						<Button
							variant="ghost"
							size="icon"
							className="size-6"
							title="复制"
							onClick={(e) => { e.stopPropagation(); copyKey(info.row.original.id, key); }}
						>
							{copied === info.row.original.id ? <span className="text-xs text-green-600">✓</span> : <Copy className="size-3" />}
						</Button>
					</div>
				);
			},
		},
		{
			accessorKey: "device_sn",
			header: "绑定设备",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">{info.getValue<string>() || "-"}</span>
			),
		},
		{
			accessorKey: "ip_whitelist",
			header: "IP 白名单",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">{info.getValue<string>() || "-"}</span>
			),
		},
		{
			id: "validity",
			header: "有效期",
			accessorFn: (row) => `${row.start_ts}-${row.end_ts}`,
			cell: (info) => {
				const row = info.row.original;
				if (!row.start_ts && !row.end_ts) return <span className="text-muted-foreground">永久</span>;
				return (
					<span className="text-muted-foreground tabular-nums">
						{fmtTime(row.start_ts)} ~ {fmtTime(row.end_ts)}
					</span>
				);
			},
		},
		{
			accessorKey: "status",
			header: "状态",
			filterFn: multiFilter,
			meta: {
				filterProp: "radio|",
				radioOptions: [{ value: "1", label: "启用" }, { value: "0", label: "停用" }],
			},
			cell: (info) =>
				info.getValue<number>() === 1 ? (
					<Badge className="text-xs">启用</Badge>
				) : (
					<Badge variant="secondary" className="text-xs">停用</Badge>
				),
		},
		{
			id: "actions",
			header: "操作",
			cell: (info) => (
				<div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
					<Button variant="ghost" size="icon" className="size-7" onClick={(e) => { e.stopPropagation(); openEdit(info.row.original); }}>
						<Pencil />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						className="size-7 text-destructive"
						onClick={(e) => { e.stopPropagation(); setDelIds([info.row.original.id]); }}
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
		id === "select" ? "w-10" : id === "id" ? "w-14" : id === "api_key" ? "w-64" : id === "status" ? "w-20" : id === "actions" ? "w-24" : "";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle className="flex items-center gap-2">
						<KeyRound className="size-4" /> API 密钥
					</CardTitle>
					<div className="flex gap-2">
						{selected.size > 0 && (
							<Button variant="destructive" size="sm" onClick={() => setDelIds([...selected])}>
								<Trash2 /> 删除（{selected.size}）
							</Button>
						)}
						<Button variant="outline" size="sm" disabled={loading} onClick={() => load(current)}>
							<RefreshCw /> 刷新
						</Button>
						<Button size="sm" onClick={openAdd}>
							<Plus /> 新增密钥
						</Button>
					</div>
				</div>
			</CardHeader>
			<CardContent className="min-w-0 p-0">
				<TableColumnFilterGroup>
					<div className="max-h-[62vh] overflow-auto">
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
														: flexRender(header.column.columnDef.header, header.getContext())}
													{header.column.columnDef.meta?.filterProp && (
														<TableColumnFilter
															column={header.column}
															filterProp={header.column.columnDef.meta?.filterProp}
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
										<td colSpan={9} className="h-24 text-center text-muted-foreground">
											暂无密钥，点击右上角「新增密钥」创建
										</td>
									</tr>
								)}
								{table.getRowModel().rows.map((row) => (
									<tr key={row.id} className="group border-b transition-colors hover:bg-muted/40">
										{row.getVisibleCells().map((cell) => (
											<td key={cell.id} className="p-2 px-3 align-top">
												{flexRender(cell.column.columnDef.cell, cell.getContext())}
											</td>
										))}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</TableColumnFilterGroup>

				<div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
					<span>共 {total} 条 · 第 {current}/{pageCount} 页</span>
					<div className="flex items-center gap-1">
						<Button variant="outline" size="sm" disabled={current <= 1 || loading} onClick={() => load(current - 1)}>
							<ChevronLeft /> 上一页
						</Button>
						<Button variant="outline" size="sm" disabled={current >= pageCount || loading} onClick={() => load(current + 1)}>
							下一页 <ChevronRight />
						</Button>
					</div>
				</div>
			</CardContent>

			{ }
			<Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
				<SheetContent className="sm:max-w-md">
					<SheetHeader>
						<SheetTitle>{form.id ? "编辑密钥" : "新增密钥"}</SheetTitle>
						<SheetDescription>
							API 密钥用于外部系统接入鉴权；修改/删除可能影响已接入设备
						</SheetDescription>
					</SheetHeader>
					<div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
						<div className="space-y-1.5">
							<Label>密钥名称</Label>
							<Input
								value={form.api_name}
								placeholder="如：OA 系统对接"
								onChange={(e) => setForm({ ...form, api_name: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5">
							<Label>API 密钥</Label>
							<div className="flex gap-2">
								<Input
									value={form.api_key}
									onChange={(e) => setForm({ ...form, api_key: e.target.value })}
								/>
								<Button
									variant="outline"
									size="icon"
									title="重新生成"
									onClick={() => setForm({ ...form, api_key: genApiKey() })}
								>
									<RefreshCw className="size-4" />
								</Button>
							</div>
						</div>
						{form.id > 0 && (
							<div className="space-y-1.5">
								<Label>绑定设备 SN</Label>
								<Input
									value={form.device_sn}
									placeholder="留空=不绑定设备"
									onChange={(e) => setForm({ ...form, device_sn: e.target.value })}
								/>
							</div>
						)}
						<div className="space-y-1.5">
							<Label>IP 白名单（逗号分隔，留空=不限制）</Label>
							<Input
								value={form.ip_whitelist}
								placeholder="192.168.1.10,10.0.0.5"
								onChange={(e) => setForm({ ...form, ip_whitelist: e.target.value })}
							/>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1.5">
								<Label>生效时间戳</Label>
								<Input
									value={form.start_ts}
									placeholder="0=立即"
									onChange={(e) => setForm({ ...form, start_ts: e.target.value })}
								/>
							</div>
							<div className="space-y-1.5">
								<Label>失效时间戳</Label>
								<Input
									value={form.end_ts}
									placeholder="0=永久"
									onChange={(e) => setForm({ ...form, end_ts: e.target.value })}
								/>
							</div>
						</div>
						<div className="flex items-center justify-between rounded border px-3 py-2.5">
							<Label className="font-normal">启用</Label>
							<Switch
								checked={form.status === 1}
								onCheckedChange={(v) => setForm({ ...form, status: v ? 1 : 0 })}
							/>
						</div>
						{formError && <p className="text-sm text-destructive">{formError}</p>}
					</div>
					<SheetFooter>
						<Button onClick={save} disabled={saving}>
							保存
						</Button>
						<SheetClose asChild>
							<Button variant="outline">取消</Button>
						</SheetClose>
					</SheetFooter>
				</SheetContent>
			</Sheet>

			{ }
			<AlertDialog open={!!delIds} onOpenChange={(o) => !o && setDelIds(null)}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>删除 API 密钥</AlertDialogTitle>
						<AlertDialogDescription>
							确定删除选中的 {delIds?.length ?? 0} 个密钥？密钥关联的已接入设备/系统将立即失去鉴权能力。
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>取消</AlertDialogCancel>
						<AlertDialogAction onClick={doDelete} disabled={delBusy}>
							{delBusy ? "删除中…" : "确定删除"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</Card>
	);
}

