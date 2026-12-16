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
import { PopupPicker, type PickerRecord } from "@/components/popup-picker";
import { fetchEmployeePicker, fetchRegionPicker } from "@/lib/picker-fetchers";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
	assembleSearch,
	multiFilter,
	TableColumnFilter,
	TableColumnFilterGroup,
} from "@/components/table-column-filter";
import {
	Ban,
	CheckCircle2,
	ChevronLeft,
	ChevronRight,
	Eye,
	LogIn,
	LogOut,
	Pencil,
	Plus,
	Power,
	Trash2,
} from "lucide-react";

interface PassRow {
	id: number;
	order_no: string;
	order_type: number;
	visitor_record_id: number;
	emp_id: number;
	person_name: string;
	person_phone: string;
	person_no: string;
	region_id: number;
	region_name: string;
	valid_start_ts: number;
	valid_end_ts: number;
	status: number;
	remark: string;
	created_ts: number;
	valid: boolean;
	reason: string;
}

interface AccessLogRow {
	id: number;
	order_no: string;
	order_type: number;
	person_name: string;
	person_phone: string;
	region_name: string;
	direction: number;
	pass_ts: number;
	verify_result: number;
	device_sn: string;
	remark: string;
}

interface ListResponse {
	code?: number;
	list?: PassRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

interface DetailResponse {
	code?: number;
	data?: PassRow;
	logs?: AccessLogRow[];
}

type SimpleResponse = { code: number; msg?: string };

const PAGE_SIZE = 30;

const TYPE_OPTIONS = [
	{ value: "1", label: "普通访客" },
	{ value: "2", label: "内部员工" },
];
const TYPE_LABELS: Record<number, string> = { 1: "普通访客", 2: "内部员工" };

const STATUS_OPTIONS = [
	{ value: "1", label: "停用" },
	{ value: "2", label: "有效" },
];
const STATUS_LABELS: Record<number, string> = { 1: "停用", 2: "有效" };

const fmtTime = (ts: number) => {
	if (!Number(ts)) return "";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const dtToTs = (v: string) => (v ? Math.floor(Date.parse(v) / 1000) : 0);
const tsToDT = (ts: number) => {
	if (!Number(ts)) return "";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const cleanText = (s: unknown) =>
	String(s ?? "").replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_, e: string) => {
		const map: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
		return map[e] ?? _;
	});

const normPass = (r: PassRow): PassRow => ({
	...r,
	id: Number(r.id),
	order_no: cleanText(r.order_no),
	order_type: Number(r.order_type),
	visitor_record_id: Number(r.visitor_record_id),
	emp_id: Number(r.emp_id),
	person_name: cleanText(r.person_name),
	person_phone: cleanText(r.person_phone),
	person_no: cleanText(r.person_no),
	region_id: Number(r.region_id),
	region_name: cleanText(r.region_name),
	valid_start_ts: Number(r.valid_start_ts),
	valid_end_ts: Number(r.valid_end_ts),
	status: Number(r.status),
	remark: cleanText(r.remark),
	created_ts: Number(r.created_ts),
	valid: Boolean(r.valid),
	reason: cleanText(r.reason),
});

const normLog = (l: AccessLogRow): AccessLogRow => ({
	...l,
	id: Number(l.id),
	order_no: cleanText(l.order_no),
	order_type: Number(l.order_type),
	person_name: cleanText(l.person_name),
	person_phone: cleanText(l.person_phone),
	region_name: cleanText(l.region_name),
	direction: Number(l.direction),
	pass_ts: Number(l.pass_ts),
	verify_result: Number(l.verify_result),
	device_sn: cleanText(l.device_sn),
	remark: cleanText(l.remark),
});

const emptyForm = () => ({
	emp_id: 0,
	empRecord: null as PickerRecord | null,
	region_id: 0,
	regionRecord: null as PickerRecord | null,
	valid_start: "",
	valid_end: "",
	person_no: "",
	remark: "",
});

export default function PassesPage() {
	const [rows, setRows] = useState<PassRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [pageCount, setPageCount] = useState(1);
	const [loading, setLoading] = useState(false);
	const [sorting, setSorting] = useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [activeRowId, setActiveRowId] = useState<number | null>(null);
	const [selected, setSelected] = useState<Set<number>>(new Set());
	const [confirmDel, setConfirmDel] = useState<{ open: boolean; ids: number[] }>({
		open: false,
		ids: [],
	});
		const [detail, setDetail] = useState<{ row: PassRow | null; logs: AccessLogRow[] }>({
		row: null,
		logs: [],
	});
		const [editor, setEditor] = useState(false);
	const [editing, setEditing] = useState<PassRow | null>(null);
	const [form, setForm] = useState(emptyForm());
	const [formError, setFormError] = useState("");
	const [toast, setToast] = useState("");

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
				const res = await Http.Post<ListResponse>("/admin/pass_list", TokenData({
					page: { current: page, pageSize: PAGE_SIZE },
					filter: assembleSearch(columnFilters, sorting),
				}));
				if (res.code === 1) {
					setRows((res.list ?? []).map(normPass));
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

	useEffect(() => {
		if (!toast) return;
		const t = setTimeout(() => setToast(""), 2500);
		return () => clearTimeout(t);
	}, [toast]);

	const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));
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

	async function openDetail(row: PassRow) {
		setDetail({ row, logs: [] });
		const res = await Http.Post<DetailResponse>("/admin/pass_detail", TokenData({
			pass: { id: row.id },
		}));
		if (res.code === 1 && res.data) {
			setDetail({ row: normPass(res.data), logs: (res.logs ?? []).map(normLog) });
		}
	}

	function openAdd() {
		setEditing(null);
		setForm(emptyForm());
		setFormError("");
		setEditor(true);
	}

		function openEdit(row: PassRow) {
		setEditing(row);
		setForm({
			...emptyForm(),
			region_id: row.region_id,
			regionRecord: null,
			valid_start: tsToDT(row.valid_start_ts),
			valid_end: tsToDT(row.valid_end_ts),
			person_no: row.person_no,
			remark: row.remark,
		});
		setFormError("");
		setEditor(true);
	}

	async function handleSubmit() {
		if (editing) {
						if (!form.valid_start || !form.valid_end) return setFormError("请选择有效期");
			if (dtToTs(form.valid_end) <= dtToTs(form.valid_start)) return setFormError("有效期结束必须晚于开始");
			const res = await Http.Post<SimpleResponse>("/admin/pass_edit", TokenData({
				pass: {
					id: editing.id,
					valid_start_ts: dtToTs(form.valid_start),
					valid_end_ts: dtToTs(form.valid_end),
					person_no: form.person_no,
					remark: form.remark,
				},
			}));
			if (res.code === 1) {
				setEditor(false);
				setToast("保存成功");
				load(current);
			} else setFormError(res.msg || "保存失败");
			return;
		}
				if (!form.emp_id) return setFormError("请选择员工");
		if (!form.region_id) return setFormError("请选择可通行区域");
		if (!form.valid_start || !form.valid_end) return setFormError("请选择有效期");
		if (dtToTs(form.valid_end) <= dtToTs(form.valid_start)) return setFormError("有效期结束必须晚于开始");
		try {
			const res = await Http.Post<SimpleResponse>("/admin/pass_add", TokenData({
				pass: {
					emp_id: form.emp_id,
					region_id: form.region_id,
					valid_start_ts: dtToTs(form.valid_start),
					valid_end_ts: dtToTs(form.valid_end),
					person_no: form.person_no,
					remark: form.remark,
				},
			}));
			if (res.code === 1) {
				setEditor(false);
				setToast(res.msg ?? "创建成功");
				load(current);
			} else setFormError(res.msg || "创建失败");
		} catch {
			setFormError("网络错误，请稍后重试");
		}
	}

	async function handleToggle(id: number) {
		const res = await Http.Post<SimpleResponse>("/admin/pass_toggle", TokenData({
			pass: { id },
		}));
		setToast(res.msg ?? "");
		load(current);
	}

		async function handlePass(r: PassRow, direction: 1 | 2) {
		const res = await Http.Post<SimpleResponse>("/admin/access_log_add", TokenData({
			access: { order_no: r.order_no, direction },
		}));
		setToast(res.msg ?? "");
		load(current);
				if (detail.row?.id === r.id) openDetail(r);
	}

	async function handleDelete(ids: number[]) {
		const res = await Http.Post<SimpleResponse>("/admin/pass_del", TokenData({
			pass: { id: ids.join(",") },
		}));
		if (res.code === 1) {
			setSelected(new Set());
			load(current);
		}
	}

	const columns: ColumnDef<PassRow, any>[] = [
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
					aria-label={`选择 ${row.original.order_no}`}
				/>
			),
		},
		{
			accessorKey: "order_no",
			header: "放行单号",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="font-mono font-medium">{info.getValue<string>()}</span>
			),
		},
		{
			accessorKey: "order_type",
			header: "类型",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: TYPE_OPTIONS },
			cell: (info) => {
				const v = info.getValue<number>();
				return (
					<Badge
						variant="secondary"
						className={
							v === 2
								? "bg-sky-500/15 text-sky-700 dark:text-sky-400"
								: "bg-violet-500/15 text-violet-700 dark:text-violet-400"
						}
					>
						{TYPE_LABELS[v] ?? v}
					</Badge>
				);
			},
		},
		{
			accessorKey: "person_name",
			header: "人员",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: ({ row }) => (
				<span>
					<span className="font-medium">{row.original.person_name}</span>
					{row.original.person_no && (
						<span className="ml-1 text-muted-foreground">({row.original.person_no})</span>
					)}
				</span>
			),
		},
		{
			accessorKey: "person_phone",
			header: "电话",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "region_name",
			header: "可通行区域",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "valid_start_ts",
			header: "有效期",
			filterFn: multiFilter,
			meta: { filterProp: "date|" },
			cell: ({ row }) => (
				<span className="text-muted-foreground tabular-nums">
					{fmtTime(row.original.valid_start_ts)} ~ {fmtTime(row.original.valid_end_ts)}
				</span>
			),
		},
		{
			accessorKey: "status",
			header: "状态",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: STATUS_OPTIONS },
			cell: ({ row }) => {
				const r = row.original;
				if (r.status === 1) {
					return <Badge variant="secondary" className="bg-muted text-muted-foreground">停用</Badge>;
				}
				return r.valid ? (
					<Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
						<CheckCircle2 /> 有效
					</Badge>
				) : (
					<Badge variant="secondary" className="bg-amber-500/15 text-amber-700 dark:text-amber-400">
						<Ban /> {r.reason}
					</Badge>
				);
			},
		},
		{
			id: "actions",
			header: "",
			cell: ({ row }) => {
				const r = row.original;
				return (
					<div
						className="ml-auto flex w-fit gap-1 rounded-lg bg-card p-0.5 shadow-sm ring-1 ring-black/5 opacity-0 pointer-events-none transition-opacity duration-150 group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto data-[active=true]:opacity-100 data-[active=true]:pointer-events-auto"
						data-active={r.id === activeRowId}
						onClick={(e) => e.stopPropagation()}
					>
						<Button
							variant="ghost"
							size="icon"
							className="size-7"
							title="详情"
							onClick={() => openDetail(r)}
						>
							<Eye />
							<span className="sr-only">详情</span>
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="size-7"
							title="编辑有效期"
							onClick={() => openEdit(r)}
						>
							<Pencil />
							<span className="sr-only">编辑有效期</span>
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="size-7 text-sky-600"
							title="登记进场"
							onClick={() => handlePass(r, 1)}
						>
							<LogIn />
							<span className="sr-only">登记进场</span>
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="size-7 text-muted-foreground"
							title="登记离场"
							onClick={() => handlePass(r, 2)}
						>
							<LogOut />
							<span className="sr-only">登记离场</span>
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className={`size-7 ${r.status === 2 ? "text-muted-foreground" : "text-emerald-600"}`}
							title={r.status === 2 ? "停用" : "启用"}
							onClick={() => handleToggle(r.id)}
						>
							<Power />
							<span className="sr-only">{r.status === 2 ? "停用" : "启用"}</span>
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="size-7 text-destructive"
							title="删除"
							onClick={() => setConfirmDel({ open: true, ids: [r.id] })}
						>
							<Trash2 />
							<span className="sr-only">删除</span>
						</Button>
					</div>
				);
			},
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
		id === "select"
			? "w-10"
			: id === "id"
				? "w-16"
				: id === "order_no"
					? "w-36"
					: id === "order_type"
						? "w-20"
						: id === "valid_start_ts"
							? "w-52"
							: id === "status"
								? "w-24"
								: "";
	const tdAlign = (id: string) =>
		id === "select" || id === "actions" ? "text-right" : "text-left";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>放行单管理</CardTitle>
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
						<Button size="icon" className="size-8" title="新建员工放行单" onClick={openAdd}>
							<Plus />
							<span className="sr-only">新建员工放行单</span>
						</Button>
					</div>
				</div>
			</CardHeader>
			<CardContent className="min-w-0 p-0">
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
										<td colSpan={9} className="h-24 text-center text-muted-foreground">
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
											<td key={cell.id} className={`p-2 px-3 align-top ${tdAlign(cell.column.id)} ${cell.column.id === "actions" ? "sticky right-0" : ""}`}>
												{flexRender(cell.column.columnDef.cell, cell.getContext())}
											</td>
										))}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</TableColumnFilterGroup>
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

			{toast && (
				<div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
					<p className="rounded-full bg-foreground px-4 py-1.5 text-xs text-background shadow-lg">
						{toast}
					</p>
				</div>
			)}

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
							{editing ? `编辑放行单（${editing.order_no}）` : "新建员工放行单"}
						</SheetTitle>
						<SheetDescription>
							{editing
								? "调整有效期 / 工号 / 备注"
								: "为内部员工创建放行单（可配置长期有效期）；普通访客单由审批通过后自动生成"}
						</SheetDescription>
					</SheetHeader>
					<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
						{editing ? (
							<div className="space-y-2 rounded-lg border p-3 text-xs">
								<div className="flex gap-2">
									<span className="w-20 shrink-0 text-muted-foreground">单号</span>
									<span className="font-mono">{editing.order_no}</span>
								</div>
								<div className="flex gap-2">
									<span className="w-20 shrink-0 text-muted-foreground">类型</span>
									<span>{TYPE_LABELS[editing.order_type]}</span>
								</div>
								<div className="flex gap-2">
									<span className="w-20 shrink-0 text-muted-foreground">人员</span>
									<span>
										{editing.person_name}
										{editing.person_phone ? ` · ${editing.person_phone}` : ""}
									</span>
								</div>
								<div className="flex gap-2">
									<span className="w-20 shrink-0 text-muted-foreground">区域</span>
									<span>{editing.region_name}</span>
								</div>
							</div>
						) : (
							<>
								<div className="space-y-2">
									<Label>员工</Label>
									<PopupPicker
										mode="single"
										value={form.emp_id || null}
										records={form.empRecord ? [form.empRecord] : []}
										onChange={(_k, recs) =>
											setForm({
												...form,
												emp_id: recs[0] ? Number(recs[0].id) : 0,
												empRecord: recs[0] ?? null,
											})
										}
										fetcher={fetchEmployeePicker}
										displayFields={["name", "mobile"]}
										headers={["姓名", "手机号"]}
										placeholder="选择员工"
										title="选择员工"
									/>
								</div>
								<div className="space-y-2">
									<Label>可通行区域</Label>
									<PopupPicker
										mode="single"
										value={form.region_id || null}
										records={form.regionRecord ? [form.regionRecord] : []}
										onChange={(_k, recs) =>
											setForm({
												...form,
												region_id: recs[0] ? Number(recs[0].id) : 0,
												regionRecord: recs[0] ?? null,
											})
										}
										fetcher={fetchRegionPicker}
										displayFields={["region_name"]}
										headers={["区域名称"]}
										placeholder="选择可通行区域"
										title="选择可通行区域"
									/>
								</div>
							</>
						)}
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-2">
								<Label htmlFor="ps-start">有效期开始</Label>
								<Input
									id="ps-start"
									type="datetime-local"
									value={form.valid_start}
									onChange={(e) => setForm({ ...form, valid_start: e.target.value })}
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="ps-end">有效期结束</Label>
								<Input
									id="ps-end"
									type="datetime-local"
									value={form.valid_end}
									onChange={(e) => setForm({ ...form, valid_end: e.target.value })}
									className="h-10 rounded-lg bg-background"
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label htmlFor="ps-no">工号 / 证件号</Label>
							<Input
								id="ps-no"
								value={form.person_no}
								onChange={(e) => setForm({ ...form, person_no: e.target.value })}
								placeholder="选填"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="ps-remark">备注</Label>
							<Input
								id="ps-remark"
								value={form.remark}
								onChange={(e) => setForm({ ...form, remark: e.target.value })}
								placeholder="选填"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						{formError && (
							<p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
								{formError}
							</p>
						)}
					</div>
					<div className="mt-auto flex gap-2 border-t px-5 py-4">
						<Button className="flex-1" onClick={handleSubmit}>
							{editing ? "保存" : "创建"}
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
				open={detail.row != null}
				onOpenChange={(open) => {
					if (!open) setDetail({ row: null, logs: [] });
				}}
			>
				<SheetContent side="right" className="gap-0">
					{detail.row && (
						<>
							<SheetHeader className="border-b bg-primary/8 px-5 py-4">
								<SheetTitle className="font-mono">{detail.row.order_no}</SheetTitle>
								<SheetDescription>放行单详情与通行记录</SheetDescription>
							</SheetHeader>
							<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
								<div className="flex items-center gap-2">
									<Badge
										variant="secondary"
										className={
											detail.row.order_type === 2
												? "bg-sky-500/15 text-sky-700 dark:text-sky-400"
												: "bg-violet-500/15 text-violet-700 dark:text-violet-400"
										}
									>
										{TYPE_LABELS[detail.row.order_type]}
									</Badge>
									<span className="text-sm font-medium">{detail.row.person_name}</span>
									{detail.row.valid ? (
										<Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
											<CheckCircle2 /> 有效
										</Badge>
									) : (
										<Badge variant="secondary" className="bg-amber-500/15 text-amber-700 dark:text-amber-400">
											<Ban /> {detail.row.status === 1 ? "已停用" : detail.row.reason}
										</Badge>
									)}
								</div>

								<div className="space-y-2 rounded-lg border p-3 text-xs">
									{(() => {
										const fields: Array<[string, string]> = [
											["电话", detail.row.person_phone || "-"],
											["工号/证件", detail.row.person_no || "-"],
											["可通行区域", detail.row.region_name || "-"],
											["有效期", `${fmtTime(detail.row.valid_start_ts)} ~ ${fmtTime(detail.row.valid_end_ts)}`],
											["库内状态", STATUS_LABELS[detail.row.status] ?? String(detail.row.status)],
										];
										if (detail.row.order_type === 1 && detail.row.visitor_record_id) {
											fields.push(["关联审批单", `#${detail.row.visitor_record_id}`]);
										}
										fields.push(
											["备注", detail.row.remark || "-"],
											["创建时间", fmtTime(detail.row.created_ts) || "-"],
										);
										return fields.map(([k, v]) => (
											<div key={k} className="flex gap-2">
												<span className="w-20 shrink-0 text-muted-foreground">{k}</span>
												<span className="min-w-0 break-all">{v}</span>
											</div>
										));
									})()}
								</div>

								<div className="space-y-2">
									<Label>通行记录</Label>
									{detail.logs.length === 0 ? (
										<p className="text-xs text-muted-foreground">暂无通行记录</p>
									) : (
										<div className="space-y-2">
											{detail.logs.map((l) => (
												<div key={l.id} className="rounded-lg border p-3 text-xs">
													<div className="flex items-center justify-between gap-2">
														<div className="flex items-center gap-2">
															<Badge variant="secondary" className={l.direction === 1 ? "bg-sky-500/15 text-sky-700 dark:text-sky-400" : "bg-muted text-muted-foreground"}>
																{l.direction === 1 ? "进场" : "离场"}
															</Badge>
															<Badge
																variant="secondary"
																className={
																	l.verify_result === 2
																		? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
																		: "bg-destructive/15 text-destructive"
																}
															>
																{l.verify_result === 2 ? "放行" : "拒绝"}
															</Badge>
														</div>
														<span className="text-muted-foreground tabular-nums">
															{fmtTime(l.pass_ts)}
														</span>
													</div>
													{(l.device_sn || l.remark) && (
														<div className="mt-2 flex gap-2">
															<span className="shrink-0 text-muted-foreground">
																{l.device_sn ? `设备 ${l.device_sn}` : ""}
																{l.device_sn && l.remark ? " · " : ""}
															</span>
															<span className="min-w-0 break-all">{l.remark}</span>
														</div>
													)}
												</div>
											))}
										</div>
									)}
								</div>
							</div>
						</>
					)}
				</SheetContent>
			</Sheet>

			{ }
			<AlertDialog
				open={confirmDel.open}
				onOpenChange={(open) => setConfirmDel((prev) => ({ ...prev, open }))}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>确认删除</AlertDialogTitle>
						<AlertDialogDescription>
							将删除 {confirmDel.ids.length} 张放行单及其全部通行记录，操作不可恢复。
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>取消</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								handleDelete(confirmDel.ids);
								setConfirmDel({ open: false, ids: [] });
							}}
						>
							删除
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</Card>
	);
}
