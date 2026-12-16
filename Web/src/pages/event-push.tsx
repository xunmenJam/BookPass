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
import { ChevronLeft, ChevronRight, Pencil, Plus, RefreshCw, Trash2, Webhook } from "lucide-react";

interface PushRow {
	id: number;
	push_name: string;
	push_url: string;
	event_ids: string;
	status: number;
	created_ts: number;
}

interface ListResponse {
	code?: number;
	msg?: string;
	list?: PushRow[];
	page?: { pageSize?: number; total?: number };
}

const PAGE_SIZE = 30;

const fmtTime = (ts: number) => {
	if (!ts) return "-";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const EVENT_TYPE_OPTIONS = [
	{ value: 10, label: "员工事件" },
	{ value: 20, label: "预约事件" },
	{ value: 30, label: "车辆预约" },
	{ value: 40, label: "账号安全" },
];

const emptyForm = { id: 0, push_name: "", push_url: "", event_ids: [] as number[], status: 1 };

export default function EventPushPage() {
	const [rows, setRows] = useState<PushRow[]>([]);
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

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
				const res = await Http.Post<ListResponse>("/admin/push_list", TokenData({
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
		setForm(emptyForm);
		setFormError("");
		setSheetOpen(true);
	};

	const openEdit = (row: PushRow) => {
		let ids: number[] = [];
		try {
			const arr = JSON.parse(row.event_ids || "[]");
			ids = Array.isArray(arr) ? arr.map(Number) : [];
		} catch {   }
		setForm({ id: row.id, push_name: row.push_name, push_url: row.push_url, event_ids: ids, status: row.status });
		setFormError("");
		setSheetOpen(true);
	};

	const save = async () => {
		if (!form.push_name.trim()) { setFormError("投递名称不能为空"); return; }
		if (!form.push_url.trim()) { setFormError("投递 URL 不能为空"); return; }
		setSaving(true);
		setFormError("");
		try {
			const payload = {
				id: form.id,
				push_name: form.push_name.trim(),
				push_url: form.push_url.trim(),
				event_ids: JSON.stringify(form.event_ids),
				status: form.status,
			};
			const url = form.id ? "/admin/push_edit" : "/admin/push_add";
			const res = await Http.Post<{ code: number; msg?: string }>(url, TokenData({ event_push: payload }));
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
				"/admin/push_del",
				TokenData({ ids: delIds.join(",") }),
			);
			if (res.code === 1) load(current);
		} finally {
			setDelBusy(false);
			setDelIds(null);
		}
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

	const columns: ColumnDef<PushRow, any>[] = [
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
			accessorKey: "push_name",
			header: "名称",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => <span className="font-medium">{info.getValue<string>() || "-"}</span>,
		},
		{
			accessorKey: "push_url",
			header: "投递 URL",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => {
				const url = info.getValue<string>();
				return (
					<div className="max-w-[280px] truncate" title={url}>
						<span className="text-muted-foreground">{url || "-"}</span>
					</div>
				);
			},
		},
		{
			accessorKey: "event_ids",
			header: "投递事件",
			filterFn: multiFilter,
			cell: (info) => {
				let ids: number[] = [];
				try {
					const arr = JSON.parse(info.getValue<string>() || "[]");
					ids = Array.isArray(arr) ? arr.map(Number) : [];
				} catch {   }
				if (!ids.length) return <span className="text-muted-foreground">全部</span>;
				return (
					<div className="flex flex-wrap gap-1">
						{ids.map((id) => (
							<Badge key={id} variant="secondary" className="text-xs">
								{EVENT_TYPE_OPTIONS.find((o) => o.value === id)?.label ?? id}
							</Badge>
						))}
					</div>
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
			accessorKey: "created_ts",
			header: "创建时间",
			filterFn: multiFilter,
			meta: { filterProp: "sort|date|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">{fmtTime(info.getValue<number>())}</span>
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
		id === "select" ? "w-10" : id === "id" ? "w-14" : id === "status" ? "w-20" : id === "created_ts" ? "w-36" : id === "actions" ? "w-24" : "";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle className="flex items-center gap-2">
						<Webhook className="size-4" /> 投递设置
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
							<Plus /> 新增配置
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
										<td colSpan={8} className="h-24 text-center text-muted-foreground">
											暂无投递配置，点击右上角「新增配置」创建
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
						<SheetTitle>{form.id ? "编辑投递配置" : "新增投递配置"}</SheetTitle>
						<SheetDescription>
							配置投递 URL 与需要投递的事件类型；实际投递由外部服务执行
						</SheetDescription>
					</SheetHeader>
					<div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
						<div className="space-y-1.5">
							<Label>投递名称</Label>
							<Input
								value={form.push_name}
								placeholder="如：门禁事件转发"
								onChange={(e) => setForm({ ...form, push_name: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5">
							<Label>投递 URL</Label>
							<Input
								value={form.push_url}
								placeholder="http://…"
								onChange={(e) => setForm({ ...form, push_url: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5">
							<Label>投递的事件类型（不选=全部）</Label>
							<div className="space-y-2 rounded border p-3">
								{EVENT_TYPE_OPTIONS.map((opt) => (
									<label key={opt.value} className="flex cursor-pointer items-center gap-2 text-sm">
										<Checkbox
											checked={form.event_ids.includes(opt.value)}
											onCheckedChange={(v) =>
												setForm({
													...form,
													event_ids: v
														? [...form.event_ids, opt.value]
														: form.event_ids.filter((x) => x !== opt.value),
												})
											}
										/>
										{opt.label}
									</label>
								))}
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
						<AlertDialogTitle>删除投递配置</AlertDialogTitle>
						<AlertDialogDescription>
							确定删除选中的 {delIds?.length ?? 0} 项投递配置？删除后外部服务将不再按此配置投递事件。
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

