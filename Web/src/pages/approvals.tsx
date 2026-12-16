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
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { PopupPicker, type PickerRecord } from "@/components/popup-picker";
import { fetchEmployeePicker, fetchRegionPicker } from "@/lib/picker-fetchers";
import { parseFormFields } from "@/components/dynamic-form-builder";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
	assembleSearch,
	multiFilter,
	TableColumnFilter,
	TableColumnFilterGroup,
} from "@/components/table-column-filter";
import {
	Check,
	ChevronLeft,
	ChevronRight,
	Eye,
	Plus,
	X,
} from "lucide-react";

interface ApprovalRow {
	id: number;
	visitor_name: string;
	visitor_phone: string;
	visitor_type: string;
	region_id: number;
	region_name: string;
	host_emp_id: number;
	host_name: string;
	org_name: string;
	visit_reason: string;
	resv_visit_ts: number;
	resv_depart_ts: number;
	entry_ts: number;
	exit_ts: number;
	source: number;
	status: number;
	form_data: string;
	custom_fields: string;
	companion_count: number;
	vehicles: VehicleItem[];
	created_ts: number;
}

interface VehicleItem {
	plate_no: string;
	vehicle_type: string;
	vehicle_color: string;
	driver_name: string;
	driver_phone: string;
}

interface PassBrief {
	id: number;
	order_no: string;
	person_name: string;
	person_phone: string;
	region_name: string;
	valid_start_ts: number;
	valid_end_ts: number;
}

interface VehiclePassBrief {
	id: number;
	order_no: string;
	plate_no: string;
	order_type: number;
	vehicle_type: string;
	vehicle_color: string;
	driver_name: string;
	driver_phone: string;
	region_name: string;
	valid_start_ts: number;
	valid_end_ts: number;
	valid: boolean;
}

interface ApprovalLog {
	id: number;
	visitor_record_id: number;
	auditor_id: number;
	auditor_name: string;
	result: number;
	remark: string;
	created_ts: number;
	visitor_name?: string;
	visitor_phone?: string;
}

interface ListResponse {
	code?: number;
	list?: ApprovalRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

interface DetailResponse {
	code?: number;
	data?: ApprovalRow;
	passes?: PassBrief[];
	vehicle_passes?: VehiclePassBrief[];
	flow?: { version?: number; current_node?: string; current_label?: string };
	logs?: ApprovalLog[];
}

type SimpleResponse = { code: number; msg?: string };

const PAGE_SIZE = 30;

const STATUS_OPTIONS = [
	{ value: "1", label: "待审" },
	{ value: "2", label: "已通过" },
	{ value: "4", label: "已驳回" },
];
const STATUS_LABELS: Record<number, string> = {
	1: "待审",
	2: "已通过",
	4: "已驳回",
	8: "已进场",
	16: "已离场",
};
const STATUS_CLASS: Record<number, string> = {
	1: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
	2: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
	4: "bg-destructive/15 text-destructive",
	8: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
	16: "bg-muted text-muted-foreground",
};

const fmtTime = (ts: number) => {
	if (!Number(ts)) return "";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const cleanText = (s: unknown) =>
	String(s ?? "").replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_, e: string) => {
		const map: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
		return map[e] ?? _;
	});

const dtToTs = (v: string) => (v ? Math.floor(Date.parse(v) / 1000) : 0);

const normRow = (r: ApprovalRow): ApprovalRow => ({
	...r,
	id: Number(r.id),
	visitor_name: cleanText(r.visitor_name),
	visitor_phone: cleanText(r.visitor_phone),
	visitor_type: cleanText(r.visitor_type),
	region_id: Number(r.region_id),
	region_name: cleanText(r.region_name),
	host_emp_id: Number(r.host_emp_id),
	host_name: cleanText(r.host_name),
	org_name: cleanText(r.org_name),
	visit_reason: cleanText(r.visit_reason),
	resv_visit_ts: Number(r.resv_visit_ts),
	resv_depart_ts: Number(r.resv_depart_ts),
	entry_ts: Number(r.entry_ts),
	exit_ts: Number(r.exit_ts),
	source: Number(r.source),
	status: Number(r.status),
	companion_count: Number(r.companion_count),
	vehicles: (Array.isArray((r as ApprovalRow).vehicles) ? (r as ApprovalRow).vehicles : []).map((v) => ({
		plate_no: cleanText(v?.plate_no),
		vehicle_type: cleanText(v?.vehicle_type),
		vehicle_color: cleanText(v?.vehicle_color),
		driver_name: cleanText(v?.driver_name),
		driver_phone: cleanText(v?.driver_phone),
	})),
	created_ts: Number(r.created_ts),
});

const normLog = (l: ApprovalLog): ApprovalLog => ({
	...l,
	id: Number(l.id),
	visitor_record_id: Number(l.visitor_record_id),
	auditor_id: Number(l.auditor_id),
	auditor_name: cleanText(l.auditor_name),
	result: Number(l.result),
	remark: cleanText(l.remark),
	created_ts: Number(l.created_ts),
});

const presetList = (v: unknown): string[] =>
	Array.isArray(v) ? v.map((x) => String(x ?? "").trim()).filter(Boolean) : [];

const emptyForm = () => ({
	visitor_name: "",
	visitor_phone: "",
	visitor_type: "一般事务",
	region_id: 0,
	regionRecord: null as PickerRecord | null,
	host_emp_id: 0,
	hostRecord: null as PickerRecord | null,
	visit_reason: "",
	resv_visit: "",
	resv_depart: "",
	companion_count: 0,
	vehicles: [] as VehicleItem[],
});

export default function ApprovalsPage() {
	const [rows, setRows] = useState<ApprovalRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [pageCount, setPageCount] = useState(1);
	const [loading, setLoading] = useState(false);
	const [sorting, setSorting] = useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [activeRowId, setActiveRowId] = useState<number | null>(null);
	const [selected, setSelected] = useState<Set<number>>(new Set());
		const [reject, setReject] = useState<{ open: boolean; ids: number[] }>({
		open: false,
		ids: [],
	});
	const [rejectRemark, setRejectRemark] = useState("");
		const [detail, setDetail] = useState<{
		row: ApprovalRow | null;
		logs: ApprovalLog[];
		passes: PassBrief[];
		vehiclePasses: VehiclePassBrief[];
		flow: { version: number; current_label: string };
	}>({
		row: null,
		logs: [],
		passes: [],
		vehiclePasses: [],
		flow: { version: 0, current_label: "" },
	});
		const [creator, setCreator] = useState(false);
	const [form, setForm] = useState(emptyForm());
	const [formError, setFormError] = useState("");
		const [toast, setToast] = useState("");

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
				const res = await Http.Post<ListResponse>("/admin/approval_list", TokenData({
					page: { current: page, pageSize: PAGE_SIZE },
					filter: assembleSearch(columnFilters, sorting),
				}));
				if (res.code === 1) {
					setRows((res.list ?? []).map(normRow));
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

		async function doAudit(ids: number[], result: 1 | 2, remark = "") {
		const res = await Http.Post<SimpleResponse>("/admin/approval_audit", TokenData({
			approval: { id: ids.join(","), result, remark },
		}));
		setToast(res.code === 1 ? (res.msg ?? "操作成功") : (res.msg ?? "操作失败"));
		load(current);
	}

		async function openDetail(rowHint?: ApprovalRow) {
		const row = rowHint ?? detail.row;
		if (!row) return;
		const res = await Http.Post<DetailResponse>("/admin/approval_detail", TokenData({
			approval: { id: row.id },
		}));
	if (res.code === 1 && res.data) {
		setDetail({
			row: normRow(res.data),
			logs: (res.logs ?? []).map(normLog),
			passes: res.passes ?? [],
			flow: {
				version: Number(res.flow?.version) || 0,
				current_label: cleanText(res.flow?.current_label),
			},
			vehiclePasses: (res.vehicle_passes ?? []).map((v) => ({
				...v,
					id: Number(v.id),
					order_no: cleanText(v.order_no),
					plate_no: cleanText(v.plate_no),
					order_type: Number(v.order_type),
					vehicle_type: cleanText(v.vehicle_type),
					vehicle_color: cleanText(v.vehicle_color),
					driver_name: cleanText(v.driver_name),
					driver_phone: cleanText(v.driver_phone),
					region_name: cleanText(v.region_name),
					valid_start_ts: Number(v.valid_start_ts),
					valid_end_ts: Number(v.valid_end_ts),
					valid: Boolean(v.valid),
				})),
		});
	}
	}

	function openCreate() {
		setForm(emptyForm());
		setFormError("");
		setCreator(true);
	}

	async function handleCreate() {
		if (!form.visitor_name.trim()) return setFormError("请输入访客姓名");
		if (!form.visitor_phone.trim()) return setFormError("请输入访客电话");
		if (!form.region_id) return setFormError("请选择来访区域");
		if (!form.host_emp_id) return setFormError("请选择被访员工");
		if (!form.resv_visit) return setFormError("请选择预约到访时间");
		try {
			const res = await Http.Post<SimpleResponse>("/admin/approval_add", TokenData({
				approval: {
					visitor_name: form.visitor_name,
					visitor_phone: form.visitor_phone,
					visitor_type: form.visitor_type,
					region_id: form.region_id,
					host_emp_id: form.host_emp_id,
					visit_reason: form.visit_reason,
					resv_visit_ts: dtToTs(form.resv_visit),
					resv_depart_ts: dtToTs(form.resv_depart),
					companion_count: form.companion_count,
					vehicles: form.vehicles.filter((v) => v.plate_no.trim() !== ""),
				},
			}));
			if (res.code === 1) {
				setCreator(false);
				load(current);
			} else {
				setFormError(res.msg || "创建失败");
			}
		} catch {
			setFormError("网络错误，请稍后重试");
		}
	}

		const renderFormData = (row: ApprovalRow) => {
		const fields = parseFormFields(row.custom_fields ?? "");
		let values: Record<string, unknown> = {};
		try {
			values = JSON.parse(row.form_data || "{}");
		} catch {
			values = {};
		}
		if (fields.length === 0) return <p className="text-xs text-muted-foreground">该区域未配置补充表单</p>;
		return (
			<div className="space-y-2">
				{fields.map((f) => {
					const name = f.name || f.key;
					const v = values[name];
										if (f.type === "Table") {
						const cols = f.columns ?? [];
						const rows = Array.isArray(v) ? (v as Record<string, unknown>[]) : [];
						return (
							<div key={f.key} className="space-y-1">
								<div className="text-xs font-medium">{f.label || name}</div>
								{cols.length === 0 ? (
									<p className="text-xs text-muted-foreground">表格未配置列</p>
								) : rows.length === 0 ? (
									<p className="text-xs text-muted-foreground">未填写</p>
								) : (
									<div className="overflow-x-auto rounded-md border">
										<table className="w-full text-xs">
											<thead>
												<tr className="border-b bg-muted/50">
													{cols.map((c, ci) => (
														<th key={c.key || ci} className="whitespace-nowrap px-2 py-1.5 text-left font-medium">
															{c.label || c.name || `列${ci + 1}`}
														</th>
													))}
												</tr>
											</thead>
											<tbody>
												{rows.map((row, ri) => (
													<tr key={ri} className="border-b last:border-0">
														{cols.map((c, ci) => {
															const cv = row[c.name || c.key];
															return (
																<td key={c.key || ci} className="whitespace-nowrap px-2 py-1.5">
																	{cv == null || cv === ""
																		? "—"
																		: Array.isArray(cv)
																			? cv.join("、")
																			: String(cv)}
																</td>
															);
														})}
													</tr>
												))}
											</tbody>
										</table>
									</div>
								)}
							</div>
						);
					}
					return (
						<div key={f.key} className="flex gap-2 text-xs">
							<span className="w-28 shrink-0 text-muted-foreground">{f.label || name}</span>
							<span className="min-w-0 break-all">
								{v == null || v === ""
									? "—"
									: Array.isArray(v)
										? v.join("、")
										: String(v)}
							</span>
						</div>
					);
				})}
			</div>
		);
	};

	const columns: ColumnDef<ApprovalRow, any>[] = [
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
					aria-label={`选择 ${row.original.visitor_name}`}
				/>
			),
		},
		{
			accessorKey: "id",
			header: "单号",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">{info.getValue<number>()}</span>
			),
		},
		{
			accessorKey: "visitor_name",
			header: "访客",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => <span className="font-medium">{info.getValue<string>()}</span>,
		},
		{
			accessorKey: "visitor_phone",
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
			header: "来访区域",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "host_name",
			header: "被访员工",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: ({ row }) => (
				<span className="text-muted-foreground">
					{row.original.host_name || "-"}
					{row.original.org_name ? `（${row.original.org_name}）` : ""}
				</span>
			),
		},
		{
			accessorKey: "visitor_type",
			header: "访客类型",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "resv_visit_ts",
			header: "预约到访",
			filterFn: multiFilter,
			meta: { filterProp: "sort|date|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{fmtTime(info.getValue<number>()) || "-"}
				</span>
			),
		},
		{
			accessorKey: "status",
			header: "状态",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: STATUS_OPTIONS },
			cell: (info) => {
				const v = info.getValue<number>();
				return (
					<Badge variant="secondary" className={STATUS_CLASS[v] ?? ""}>
						{STATUS_LABELS[v] ?? v}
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
						{r.status === 1 && (
							<>
								<Button
									variant="ghost"
									size="icon"
									className="size-7 text-emerald-600"
									title="通过"
									onClick={() => doAudit([r.id], 2)}
								>
									<Check />
									<span className="sr-only">通过</span>
								</Button>
								<Button
									variant="ghost"
									size="icon"
									className="size-7 text-destructive"
									title="驳回"
									onClick={() => setReject({ open: true, ids: [r.id] })}
								>
									<X />
									<span className="sr-only">驳回</span>
								</Button>
							</>
						)}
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
				: id === "visitor_name"
					? "w-28"
					: id === "visitor_phone"
						? "w-32"
						: id === "status"
							? "w-24"
							: id === "resv_visit_ts"
								? "w-36"
								: "";
	const tdAlign = (id: string) =>
		id === "select" || id === "actions" ? "text-right" : "text-left";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>审批单</CardTitle>
					<div className="flex gap-2">
						<Button
							variant="outline"
							size="sm"
							className="h-8 text-emerald-600"
							disabled={selected.size === 0 || loading}
							onClick={() => doAudit([...selected], 2)}
						>
							<Check /> 批量通过
						</Button>
						<Button
							variant="outline"
							size="sm"
							className="h-8 text-destructive"
							disabled={selected.size === 0 || loading}
							onClick={() => setReject({ open: true, ids: [...selected] })}
						>
							<X /> 批量驳回
						</Button>
						<Button size="icon" className="size-8" title="代建审批单" onClick={openCreate}>
							<Plus />
							<span className="sr-only">代建审批单</span>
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

			{ }
			{toast && (
				<div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
					<p className="rounded-full bg-foreground px-4 py-1.5 text-xs text-background shadow-lg">
						{toast}
					</p>
				</div>
			)}

			{ }
			<Dialog
				open={reject.open}
				onOpenChange={(open) => setReject((p) => ({ ...p, open }))}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>驳回审批单</DialogTitle>
						<DialogDescription>
							将驳回 {reject.ids.length} 条审批单，可填写驳回原因（访客端可见）。
						</DialogDescription>
					</DialogHeader>
					<Textarea
						rows={3}
						value={rejectRemark}
						onChange={(e) => setRejectRemark(e.target.value)}
						placeholder="驳回原因（选填）"
					/>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => {
								setReject({ open: false, ids: [] });
								setRejectRemark("");
							}}
						>
							取消
						</Button>
						<Button
							variant="destructive"
							onClick={() => {
								doAudit(reject.ids, 1, rejectRemark);
								setReject({ open: false, ids: [] });
								setRejectRemark("");
							}}
						>
							确认驳回
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{ }
			<Sheet
				open={detail.row != null}
				onOpenChange={(open) => {
					if (!open) setDetail({ row: null, logs: [], passes: [], vehiclePasses: [], flow: { version: 0, current_label: "" } });
				}}
			>
				<SheetContent side="right" className="gap-0">
					{detail.row && (
						<>
							<SheetHeader className="border-b bg-primary/8 px-5 py-4">
								<SheetTitle>审批单 {detail.row.id}</SheetTitle>
								<SheetDescription>访客预约单详情与审批流水</SheetDescription>
							</SheetHeader>
							<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
								<div className="flex items-center gap-2">
									<Badge variant="secondary" className={STATUS_CLASS[detail.row.status] ?? ""}>
										{STATUS_LABELS[detail.row.status] ?? detail.row.status}
									</Badge>
									<span className="text-sm font-medium">{detail.row.visitor_name}</span>
									<span className="text-xs text-muted-foreground tabular-nums">
										{detail.row.visitor_phone}
									</span>
								</div>

								<div className="space-y-2 rounded-lg border p-3 text-xs">
									{[
										["来访区域", detail.row.region_name || "-"],
										["被访员工", detail.row.host_name
											? `${detail.row.host_name}${detail.row.org_name ? `（${detail.row.org_name}）` : ""}`
											: "-"],
										["访客类型", detail.row.visitor_type || "-"],
										...(detail.flow.version > 0 && detail.row.status === 1
											? [[`流程节点（v${detail.flow.version}）`, detail.flow.current_label || "-"] as [string, string]]
											: []),
										["随行人数", String(detail.row.companion_count || 0)],
										["来访事由", detail.row.visit_reason || "-"],
										["预约到访", fmtTime(detail.row.resv_visit_ts) || "-"],
										["预约离场", fmtTime(detail.row.resv_depart_ts) || "-"],
										["创建时间", fmtTime(detail.row.created_ts) || "-"],
									].map(([k, v]) => (
										<div key={k} className="flex gap-2">
											<span className="w-20 shrink-0 text-muted-foreground">{k}</span>
											<span className="min-w-0 break-all">{v}</span>
										</div>
									))}
								</div>

								{detail.row.vehicles.length > 0 && (
									<div className="space-y-2">
										<Label>随行车辆（{detail.row.vehicles.length} 辆）</Label>
										<div className="space-y-1.5">
											{detail.row.vehicles.map((v, i) => (
												<div key={i} className="rounded-lg border p-3 text-xs">
													<div className="flex items-center gap-2">
														<span className="font-mono font-medium">{v.plate_no}</span>
														{[v.vehicle_type, v.vehicle_color].filter(Boolean).length > 0 && (
															<span className="text-muted-foreground">
																{[v.vehicle_type, v.vehicle_color].filter(Boolean).join(" / ")}
															</span>
														)}
													</div>
													{v.driver_name && (
														<div className="mt-1 text-muted-foreground">
															驾驶人 {v.driver_name}{v.driver_phone ? " · " + v.driver_phone : ""}
														</div>
													)}
												</div>
											))}
										</div>
									</div>
								)}

								{(detail.passes.length > 0 || detail.vehiclePasses.length > 0) && (
									<div className="space-y-2">
										<Label>已生成放行单</Label>
										{detail.passes.map((p) => (
											<div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs">
												<span>
													<span className="font-mono font-medium">{p.order_no}</span>
													<span className="ml-2">{p.person_name}</span>
												</span>
												<span className="text-muted-foreground tabular-nums">
													{fmtTime(p.valid_start_ts)} ~ {fmtTime(p.valid_end_ts)}
												</span>
											</div>
										))}
										{detail.vehiclePasses.map((p) => (
											<div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs">
												<span>
													<span className="font-mono font-medium">{p.order_no}</span>
													<span className="ml-2 font-mono">{p.plate_no}</span>
													{p.driver_name && <span className="ml-2 text-muted-foreground">{p.driver_name}</span>}
												</span>
												<span className="text-muted-foreground tabular-nums">
													{fmtTime(p.valid_start_ts)} ~ {fmtTime(p.valid_end_ts)}
												</span>
											</div>
										))}
									</div>
								)}

								<div className="space-y-2">
									<Label>补充表单</Label>
									{renderFormData(detail.row)}
								</div>

								<div className="space-y-2">
									<Label>审批流水</Label>
									<p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
										审批流水展示调整中…
									</p>
								</div>
							</div>
						</>
					)}
				</SheetContent>
			</Sheet>

			{ }
			<Sheet
				open={creator}
				onOpenChange={(open) => {
					if (!open) setCreator(false);
				}}
			>
				<SheetContent side="right" className="gap-0">
					<SheetHeader className="border-b bg-primary/8 px-5 py-4">
						<SheetTitle>代建审批单</SheetTitle>
						<SheetDescription>为访客创建预约单（提交后处于待审状态）</SheetDescription>
					</SheetHeader>
					<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
						<div className="space-y-2">
							<Label htmlFor="ap-name">访客姓名</Label>
							<Input
								id="ap-name"
								value={form.visitor_name}
								onChange={(e) => setForm({ ...form, visitor_name: e.target.value })}
								placeholder="请输入访客姓名"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="ap-phone">访客电话</Label>
							<Input
								id="ap-phone"
								value={form.visitor_phone}
								onChange={(e) => setForm({ ...form, visitor_phone: e.target.value })}
								placeholder="请输入访客电话"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="ap-type">访客类型</Label>
							{presetList(form.regionRecord?.visitor_types).length > 0 ? (
								<Select
									value={form.visitor_type || undefined}
									onValueChange={(v) => setForm({ ...form, visitor_type: v })}
								>
									<SelectTrigger id="ap-type" className="h-10 w-full rounded-lg bg-background">
										<SelectValue placeholder="请选择访客类型" />
									</SelectTrigger>
									<SelectContent>
										{presetList(form.regionRecord?.visitor_types).map((t) => (
											<SelectItem key={t} value={t}>
												{t}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							) : (
								<Input
									id="ap-type"
									value={form.visitor_type}
									onChange={(e) => setForm({ ...form, visitor_type: e.target.value })}
									placeholder="如：一般事务"
									className="h-10 rounded-lg bg-background"
								/>
							)}
						</div>
						<div className="space-y-2">
							<Label>来访区域</Label>
							<PopupPicker
								mode="single"
								value={form.region_id || null}
								records={form.regionRecord ? [form.regionRecord] : []}
								onChange={(_k, recs) => {
									const rec = recs[0] ?? null;
									const types = presetList(rec?.visitor_types);
									const reasons = presetList(rec?.visit_reasons);
									setForm({
										...form,
										region_id: rec ? Number(rec.id) : 0,
										regionRecord: rec,
																				visitor_type: types.length > 0 && !types.includes(form.visitor_type) ? "" : form.visitor_type,
										visit_reason: reasons.length > 0 && !reasons.includes(form.visit_reason) ? "" : form.visit_reason,
									});
								}}
								fetcher={fetchRegionPicker}
								displayFields={["region_name"]}
								headers={["区域名称"]}
								placeholder="选择来访区域"
								title="选择来访区域"
							/>
						</div>
						<div className="space-y-2">
							<Label>被访员工</Label>
							<PopupPicker
								mode="single"
								value={form.host_emp_id || null}
								records={form.hostRecord ? [form.hostRecord] : []}
								onChange={(_k, recs) =>
									setForm({
										...form,
										host_emp_id: recs[0] ? Number(recs[0].id) : 0,
										hostRecord: recs[0] ?? null,
									})
								}
								fetcher={fetchEmployeePicker}
								displayFields={["name", "mobile"]}
								headers={["姓名", "手机号"]}
								placeholder="选择被访员工"
								title="选择被访员工"
							/>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-2">
								<Label htmlFor="ap-visit">预约到访</Label>
								<Input
									id="ap-visit"
									type="datetime-local"
									value={form.resv_visit}
									onChange={(e) => setForm({ ...form, resv_visit: e.target.value })}
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="ap-depart">预约离场</Label>
								<Input
									id="ap-depart"
									type="datetime-local"
									value={form.resv_depart}
									onChange={(e) => setForm({ ...form, resv_depart: e.target.value })}
									className="h-10 rounded-lg bg-background"
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label htmlFor="ap-companion">随行人数</Label>
							<Input
								id="ap-companion"
								type="number"
								min={0}
								value={form.companion_count}
								onChange={(e) => setForm({ ...form, companion_count: Number(e.target.value) })}
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<div className="flex items-center justify-between">
							<Label>随行车辆</Label>
							<Button
								variant="outline"
								size="sm"
								className="h-7 rounded-full px-3 text-xs"
								onClick={() =>
									setForm({
										...form,
										vehicles: [...form.vehicles, { plate_no: "", vehicle_type: "", vehicle_color: "", driver_name: "", driver_phone: "" }],
										})
									}
								>
									<Plus /> 添加车辆
								</Button>
							</div>
							{form.vehicles.length === 0 ? (
								<p className="text-xs text-muted-foreground">可不填；通过审批后每辆车自动生成一张车辆放行单</p>
							) : (
								<div className="space-y-2">
									{form.vehicles.map((v, i) => (
										<div key={i} className="space-y-2 rounded-lg border p-3">
											<div className="flex items-center gap-2">
												<Input
													className="h-9 flex-1"
													placeholder="车牌号（必填）"
													value={v.plate_no}
													onChange={(e) => {
														const next = [...form.vehicles];
														next[i] = { ...v, plate_no: e.target.value };
														setForm({ ...form, vehicles: next });
													}}
												/>
												<Button
													variant="ghost"
													size="icon"
													className="size-7 shrink-0 text-destructive"
													title="删除车辆"
													onClick={() => setForm({ ...form, vehicles: form.vehicles.filter((_, j) => j !== i) })}
												>
													<X />
												</Button>
											</div>
											<div className="grid grid-cols-2 gap-2">
												<Input
													className="h-9"
													placeholder="车型"
													value={v.vehicle_type}
													onChange={(e) => {
														const next = [...form.vehicles];
														next[i] = { ...v, vehicle_type: e.target.value };
														setForm({ ...form, vehicles: next });
													}}
												/>
												<Input
													className="h-9"
													placeholder="颜色"
													value={v.vehicle_color}
													onChange={(e) => {
														const next = [...form.vehicles];
														next[i] = { ...v, vehicle_color: e.target.value };
														setForm({ ...form, vehicles: next });
													}}
												/>
												<Input
													className="h-9"
													placeholder="驾驶人（默认访客）"
													value={v.driver_name}
													onChange={(e) => {
														const next = [...form.vehicles];
														next[i] = { ...v, driver_name: e.target.value };
														setForm({ ...form, vehicles: next });
													}}
												/>
												<Input
													className="h-9"
													placeholder="驾驶人电话"
													value={v.driver_phone}
													onChange={(e) => {
														const next = [...form.vehicles];
														next[i] = { ...v, driver_phone: e.target.value };
														setForm({ ...form, vehicles: next });
													}}
												/>
											</div>
										</div>
									))}
								</div>
							)}
						</div>
						<div className="space-y-2">
							<Label htmlFor="ap-reason">来访事由</Label>
							{presetList(form.regionRecord?.visit_reasons).length > 0 ? (
								<Select
									value={form.visit_reason || undefined}
									onValueChange={(v) => setForm({ ...form, visit_reason: v })}
								>
									<SelectTrigger id="ap-reason" className="h-10 w-full rounded-lg bg-background">
										<SelectValue placeholder="请选择来访事由" />
									</SelectTrigger>
									<SelectContent>
										{presetList(form.regionRecord?.visit_reasons).map((t) => (
											<SelectItem key={t} value={t}>
												{t}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							) : (
								<Textarea
									id="ap-reason"
									rows={3}
									value={form.visit_reason}
									onChange={(e) => setForm({ ...form, visit_reason: e.target.value })}
									placeholder="选填"
								/>
							)}
						</div>
						{formError && (
							<p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
								{formError}
							</p>
						)}
					</div>
					<div className="mt-auto flex gap-2 border-t px-5 py-4">
						<Button className="flex-1" onClick={handleCreate}>
							创建
						</Button>
						<SheetClose asChild>
							<Button variant="outline" className="flex-1">
								取消
							</Button>
						</SheetClose>
					</div>
				</SheetContent>
			</Sheet>
		</Card>
	);
}
