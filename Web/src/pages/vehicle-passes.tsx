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
import {
	fetchApprovalPicker,
	fetchEmployeePicker,
	fetchPersonPassPicker,
	fetchRegionPicker,
} from "@/lib/picker-fetchers";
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
	X,
} from "lucide-react";

interface VehicleRow {
	id: number;
	order_no: string;
	order_type: number;
	plate_no: string;
	vehicle_type: string;
	vehicle_color: string;
	visitor_record_id: number;
	emp_id: number;
	driver_name: string;
	driver_phone: string;
	companion_pass_ids: number[];
	companion_json: { name: string; phone: string; id_card: string }[];
	companion_count: number;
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

interface CompanionPassRow {
	id: number;
	order_no: string;
	person_name: string;
	person_phone: string;
	status: number;
	valid: boolean;
	reason: string;
}

interface AccessLogRow {
	id: number;
	order_no: string;
	plate_no: string;
	direction: number;
	pass_ts: number;
	verify_result: number;
	companion_count: number;
	device_sn: string;
	remark: string;
}

interface ListResponse {
	code?: number;
	list?: VehicleRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

interface DetailResponse {
	code?: number;
	data?: VehicleRow;
	companions?: CompanionPassRow[];
	logs?: AccessLogRow[];
}

type SimpleResponse = { code: number; msg?: string };

type InlineCompanion = { name: string; phone: string; id_card: string };

const PAGE_SIZE = 30;

const TYPE_OPTIONS = [
	{ value: "1", label: "来访车辆" },
	{ value: "2", label: "员工车辆" },
];
const TYPE_LABELS: Record<number, string> = { 1: "来访车辆", 2: "员工车辆" };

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

const normRow = (r: VehicleRow): VehicleRow => ({
	...r,
	id: Number(r.id),
	order_no: cleanText(r.order_no),
	order_type: Number(r.order_type),
	plate_no: cleanText(r.plate_no),
	vehicle_type: cleanText(r.vehicle_type),
	vehicle_color: cleanText(r.vehicle_color),
	visitor_record_id: Number(r.visitor_record_id),
	emp_id: Number(r.emp_id),
	driver_name: cleanText(r.driver_name),
	driver_phone: cleanText(r.driver_phone),
	companion_pass_ids: (r.companion_pass_ids ?? []).map(Number),
	companion_json: (r.companion_json ?? []).map((p) => ({
		name: cleanText(p?.name),
		phone: cleanText(p?.phone),
		id_card: cleanText(p?.id_card),
	})),
	companion_count: Number(r.companion_count ?? 0),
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

const normCompanion = (c: CompanionPassRow): CompanionPassRow => ({
	...c,
	id: Number(c.id),
	order_no: cleanText(c.order_no),
	person_name: cleanText(c.person_name),
	person_phone: cleanText(c.person_phone),
	status: Number(c.status),
	valid: Boolean(c.valid),
	reason: cleanText(c.reason),
});

const emptyForm = () => ({
	order_type: 1 as 1 | 2,
	plate_no: "",
	vehicle_type: "",
	vehicle_color: "",
	visitor_record_id: 0,
	approvalRecord: null as PickerRecord | null,
	emp_id: 0,
	empRecord: null as PickerRecord | null,
	driver_name: "",
	driver_phone: "",
	region_id: 0,
	regionRecord: null as PickerRecord | null,
	valid_start: "",
	valid_end: "",
	companionPassIds: [] as number[],
	companionPassRecords: [] as PickerRecord[],
	inlineCompanions: [] as InlineCompanion[],
	remark: "",
});

export default function VehiclePassesPage() {
	const [rows, setRows] = useState<VehicleRow[]>([]);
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
		const [detail, setDetail] = useState<{
		row: VehicleRow | null;
		companions: CompanionPassRow[];
		logs: AccessLogRow[];
	}>({ row: null, companions: [], logs: [] });
		const [editor, setEditor] = useState(false);
	const [editing, setEditing] = useState<VehicleRow | null>(null);
	const [form, setForm] = useState(emptyForm());
	const [formError, setFormError] = useState("");
	const [toast, setToast] = useState("");

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
				const res = await Http.Post<ListResponse>("/admin/vehicle_pass_list", TokenData({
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

	async function openDetail(row: VehicleRow) {
		setDetail({ row, companions: [], logs: [] });
		const res = await Http.Post<DetailResponse>("/admin/vehicle_pass_detail", TokenData({
			vehicle: { id: row.id },
		}));
		if (res.code === 1 && res.data) {
			setDetail({
				row: normRow(res.data),
				companions: (res.companions ?? []).map(normCompanion),
				logs: res.logs ?? [],
			});
		}
	}

	function openAdd() {
		setEditing(null);
		setForm(emptyForm());
		setFormError("");
		setEditor(true);
	}

		async function openEdit(row: VehicleRow) {
		setEditing(row);
		setFormError("");
		setForm({
			...emptyForm(),
			order_type: (row.order_type === 2 ? 2 : 1) as 1 | 2,
			plate_no: row.plate_no,
			vehicle_type: row.vehicle_type,
			vehicle_color: row.vehicle_color,
			driver_name: row.driver_name,
			driver_phone: row.driver_phone,
			region_id: row.region_id,
			regionRecord: null,
			valid_start: tsToDT(row.valid_start_ts),
			valid_end: tsToDT(row.valid_end_ts),
			companionPassIds: row.companion_pass_ids,
			companionPassRecords: [],
			inlineCompanions: row.companion_json.map((p) => ({ ...p })),
			remark: row.remark,
		});
		setEditor(true);
				if (row.companion_pass_ids.length > 0) {
			const recs = await fetchPersonPassPicker({ where: { id: row.companion_pass_ids.join(",") } });
			setForm((prev) => ({ ...prev, companionPassRecords: recs }));
		}
	}

	async function handleSubmit() {
		if (!form.plate_no.trim()) return setFormError("请输入车牌号");
		if (!form.region_id) return setFormError("请选择来访区域");
		if (!form.valid_start || !form.valid_end) return setFormError("请选择有效期");
		if (dtToTs(form.valid_end) <= dtToTs(form.valid_start)) return setFormError("有效期结束必须晚于开始");
		if (form.order_type === 2 && !form.emp_id) return setFormError("员工车辆请选择员工");

		const payload = {
			plate_no: form.plate_no.trim(),
			vehicle_type: form.vehicle_type,
			vehicle_color: form.vehicle_color,
			driver_name: form.driver_name,
			driver_phone: form.driver_phone,
			valid_start_ts: dtToTs(form.valid_start),
			valid_end_ts: dtToTs(form.valid_end),
			companion_pass_ids: form.companionPassIds,
			companion_json: form.inlineCompanions.filter((c) => c.name.trim() !== ""),
			remark: form.remark,
		};

		try {
			let res: SimpleResponse;
			if (editing) {
				res = await Http.Post<SimpleResponse>("/admin/vehicle_pass_edit", TokenData({
					vehicle: { id: editing.id, ...payload },
				}));
			} else {
				res = await Http.Post<SimpleResponse>("/admin/vehicle_pass_add", TokenData({
					vehicle: {
						...payload,
						order_type: form.order_type,
						visitor_record_id: form.order_type === 1 ? form.visitor_record_id : 0,
						emp_id: form.order_type === 2 ? form.emp_id : 0,
						region_id: form.region_id,
					},
				}));
			}
			if (res.code === 1) {
				setEditor(false);
				setToast(res.msg ?? "保存成功");
				load(current);
			} else setFormError(res.msg || "保存失败");
		} catch {
			setFormError("网络错误，请稍后重试");
		}
	}

		async function handlePass(r: VehicleRow, direction: 1 | 2) {
		const res = await Http.Post<SimpleResponse>("/admin/vehicle_access_log_add", TokenData({
			access: { order_no: r.order_no, direction, plate_no: r.plate_no },
		}));
		setToast(res.msg ?? "");
		load(current);
				if (detail.row?.id === r.id) openDetail(r);
	}

	async function handleToggle(id: number) {
		const res = await Http.Post<SimpleResponse>("/admin/vehicle_pass_toggle", TokenData({
			vehicle: { id },
		}));
		setToast(res.msg ?? "");
		load(current);
	}

	async function handleDelete(ids: number[]) {
		const res = await Http.Post<SimpleResponse>("/admin/vehicle_pass_del", TokenData({
			vehicle: { id: ids.join(",") },
		}));
		if (res.code === 1) {
			setSelected(new Set());
			load(current);
		}
	}

	const columns: ColumnDef<VehicleRow, any>[] = [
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
			header: "单号",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="font-mono font-medium">{info.getValue<string>()}</span>
			),
		},
		{
			accessorKey: "plate_no",
			header: "车牌",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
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
			accessorKey: "vehicle_type",
			header: "车型",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: ({ row }) => (
				<span className="text-muted-foreground">
					{[row.original.vehicle_type, row.original.vehicle_color].filter(Boolean).join(" ") || "-"}
				</span>
			),
		},
		{
			accessorKey: "driver_name",
			header: "驾驶人",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: ({ row }) => (
				<span>
					<span className="font-medium">{row.original.driver_name || "-"}</span>
					{row.original.driver_phone && (
						<span className="ml-1 text-muted-foreground tabular-nums">
							{row.original.driver_phone}
						</span>
					)}
				</span>
			),
		},
		{
			accessorKey: "region_name",
			header: "来访区域",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">{info.getValue<string>() || "-"}</span>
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
			id: "companion",
			header: "随车",
			cell: ({ row }) => {
				const r = row.original;
				const rel = r.companion_pass_ids.length;
				const inline = r.companion_json.length;
				if (rel === 0 && inline === 0) {
					return <span className="text-muted-foreground">-</span>;
				}
				return (
					<span className="flex items-center gap-1">
						{rel > 0 && (
							<Badge variant="secondary" className="bg-sky-500/15 text-sky-700 dark:text-sky-400">
								关联 {rel}
							</Badge>
						)}
						{inline > 0 && (
							<Badge variant="secondary" className="bg-muted text-muted-foreground">
								直录 {inline}
							</Badge>
						)}
					</span>
				);
			},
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
							title="编辑"
							onClick={() => openEdit(r)}
						>
							<Pencil />
							<span className="sr-only">编辑</span>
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
			: id === "order_no" || id === "plate_no"
				? "w-36"
				: id === "order_type"
					? "w-20"
					: id === "valid_start_ts"
						? "w-52"
						: id === "companion" || id === "status"
							? "w-24"
							: "";

		function renderInlineCompanions() {
		return (
			<div className="space-y-2">
				<div className="flex items-center justify-between">
					<Label>随车人员（直接记录）</Label>
					<Button
						variant="outline"
						size="sm"
						className="h-7 rounded-full px-3 text-xs"
						onClick={() =>
							setForm({
								...form,
								inlineCompanions: [...form.inlineCompanions, { name: "", phone: "", id_card: "" }],
							})
						}
					>
						<Plus /> 添加
					</Button>
				</div>
				{form.inlineCompanions.length === 0 ? (
					<p className="text-xs text-muted-foreground">无需审批的随车人员，直接登记姓名 / 电话 / 证件号</p>
				) : (
					form.inlineCompanions.map((c, i) => (
						<div key={i} className="flex items-center gap-2">
							<Input
								className="h-9 flex-1"
								placeholder="姓名"
								value={c.name}
								onChange={(e) => {
									const next = [...form.inlineCompanions];
									next[i] = { ...c, name: e.target.value };
									setForm({ ...form, inlineCompanions: next });
								}}
							/>
							<Input
								className="h-9 flex-1"
								placeholder="电话"
								value={c.phone}
								onChange={(e) => {
									const next = [...form.inlineCompanions];
									next[i] = { ...c, phone: e.target.value };
									setForm({ ...form, inlineCompanions: next });
								}}
							/>
							<Input
								className="h-9 flex-1"
								placeholder="证件号"
								value={c.id_card}
								onChange={(e) => {
									const next = [...form.inlineCompanions];
									next[i] = { ...c, id_card: e.target.value };
									setForm({ ...form, inlineCompanions: next });
								}}
							/>
							<Button
								variant="ghost"
								size="icon"
								className="size-7 shrink-0 text-destructive"
								title="删除"
								onClick={() =>
									setForm({
										...form,
										inlineCompanions: form.inlineCompanions.filter((_, j) => j !== i),
									})
								}
							>
								<X />
							</Button>
						</div>
					))
				)}
			</div>
		);
	}

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>车辆放行单</CardTitle>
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
						<Button size="icon" className="size-8" title="新建车辆放行单" onClick={openAdd}>
							<Plus />
							<span className="sr-only">新建车辆放行单</span>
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
										<td colSpan={11} className="h-24 text-center text-muted-foreground">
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
												className={`p-2 px-3 align-top ${cell.column.id === "actions" ? "text-right sticky right-0" : "text-left"}`}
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
							{editing ? `编辑车辆放行单（${editing.order_no}）` : "新建车辆放行单"}
						</SheetTitle>
						<SheetDescription>
							{editing
								? "调整车辆信息 / 驾驶人 / 有效期 / 随车人员"
								: "来访车辆可关联审批单；员工车辆选择员工；随车人员可关联人员放行单或直接记录"}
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
									<span className="w-20 shrink-0 text-muted-foreground">区域</span>
									<span>{editing.region_name}</span>
								</div>
							</div>
						) : (
							<>
								<div className="space-y-2">
									<Label>车辆类型</Label>
									<div className="flex gap-2">
										{TYPE_OPTIONS.map((t) => (
											<Button
												key={t.value}
												variant={form.order_type === Number(t.value) ? "default" : "outline"}
												size="sm"
												className="h-9 rounded-full px-4"
												onClick={() => setForm({ ...form, order_type: Number(t.value) as 1 | 2 })}
											>
												{t.label}
											</Button>
										))}
									</div>
								</div>
								{form.order_type === 1 ? (
									<div className="space-y-2">
										<Label>关联审批单（选填）</Label>
										<PopupPicker
											mode="single"
											value={form.visitor_record_id || null}
											records={form.approvalRecord ? [form.approvalRecord] : []}
											onChange={(_k, recs) => {
												const rec = recs[0] ?? null;
												setForm({
													...form,
													visitor_record_id: rec ? Number(rec.id) : 0,
													approvalRecord: rec,
																										driver_name: rec ? String(rec.visitor_name ?? "") : form.driver_name,
													driver_phone: rec ? String(rec.visitor_phone ?? "") : form.driver_phone,
													region_id: rec && rec.region_id ? Number(rec.region_id) : form.region_id,
													regionRecord: rec && rec.region_name
														? { id: Number(rec.region_id ?? 0), region_name: String(rec.region_name) }
														: form.regionRecord,
												});
											}}
											fetcher={fetchApprovalPicker}
											displayFields={["id", "visitor_name", "visitor_phone", "region_name"]}
											headers={["审批单", "访客", "电话", "区域"]}
											placeholder="选择已通过的审批单（可跳过）"
											title="选择审批单"
										/>
									</div>
								) : (
									<div className="space-y-2">
										<Label>员工</Label>
										<PopupPicker
											mode="single"
											value={form.emp_id || null}
											records={form.empRecord ? [form.empRecord] : []}
											onChange={(_k, recs) => {
												const rec = recs[0] ?? null;
												setForm({
													...form,
													emp_id: rec ? Number(rec.id) : 0,
													empRecord: rec,
													driver_name: rec ? String(rec.name ?? "") : form.driver_name,
													driver_phone: rec ? String(rec.mobile ?? "") : form.driver_phone,
												});
											}}
											fetcher={fetchEmployeePicker}
											displayFields={["name", "mobile"]}
											headers={["姓名", "手机号"]}
											placeholder="选择员工"
											title="选择员工"
										/>
									</div>
								)}
								<div className="space-y-2">
									<Label>来访区域</Label>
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
										placeholder="选择来访区域"
										title="选择来访区域"
									/>
								</div>
							</>
						)}

						<div className="grid grid-cols-3 gap-3">
							<div className="space-y-2">
								<Label htmlFor="vp-plate">车牌号</Label>
								<Input
									id="vp-plate"
									value={form.plate_no}
									onChange={(e) => setForm({ ...form, plate_no: e.target.value })}
									placeholder="如：京A12345"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="vp-type">车型</Label>
								<Input
									id="vp-type"
									value={form.vehicle_type}
									onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
									placeholder="轿车 / 货车"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="vp-color">颜色</Label>
								<Input
									id="vp-color"
									value={form.vehicle_color}
									onChange={(e) => setForm({ ...form, vehicle_color: e.target.value })}
									placeholder="黑色"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-2">
								<Label htmlFor="vp-dname">驾驶人姓名</Label>
								<Input
									id="vp-dname"
									value={form.driver_name}
									onChange={(e) => setForm({ ...form, driver_name: e.target.value })}
									placeholder="关联审批单/员工时自动带出"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="vp-dphone">驾驶人电话</Label>
								<Input
									id="vp-dphone"
									value={form.driver_phone}
									onChange={(e) => setForm({ ...form, driver_phone: e.target.value })}
									className="h-10 rounded-lg bg-background"
								/>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-2">
								<Label htmlFor="vp-start">有效期开始</Label>
								<Input
									id="vp-start"
									type="datetime-local"
									value={form.valid_start}
									onChange={(e) => setForm({ ...form, valid_start: e.target.value })}
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="vp-end">有效期结束</Label>
								<Input
									id="vp-end"
									type="datetime-local"
									value={form.valid_end}
									onChange={(e) => setForm({ ...form, valid_end: e.target.value })}
									className="h-10 rounded-lg bg-background"
								/>
							</div>
						</div>

						<div className="space-y-2">
							<Label>随车人员（关联人员放行单）</Label>
							<PopupPicker
								mode="multiple"
								value={form.companionPassIds}
								records={form.companionPassRecords}
								onChange={(_k, recs) =>
									setForm({
										...form,
										companionPassIds: recs.map((r) => Number(r.id)),
										companionPassRecords: recs,
									})
								}
								fetcher={fetchPersonPassPicker}
								displayFields={["order_no", "person_name", "region_name"]}
								headers={["放行单号", "姓名", "区域"]}
								placeholder="选择人员放行单（可多选）"
								title="随车人员（关联放行单）"
							/>
						</div>
						{renderInlineCompanions()}

						<div className="space-y-2">
							<Label htmlFor="vp-remark">备注</Label>
							<Input
								id="vp-remark"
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
					if (!open) setDetail({ row: null, companions: [], logs: [] });
				}}
			>
				<SheetContent side="right" className="gap-0">
					{detail.row && (
						<>
							<SheetHeader className="border-b bg-primary/8 px-5 py-4">
								<SheetTitle className="font-mono">{detail.row.order_no}</SheetTitle>
								<SheetDescription>车辆放行单详情与随车人员</SheetDescription>
							</SheetHeader>
							<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
								<div className="flex flex-wrap items-center gap-2">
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
									<span className="font-mono text-sm font-medium">{detail.row.plate_no}</span>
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
										const r = detail.row;
										const fields: Array<[string, string]> = [
											["车型 / 颜色", [r.vehicle_type, r.vehicle_color].filter(Boolean).join(" / ") || "-"],
											["驾驶人", r.driver_name ? `${r.driver_name}${r.driver_phone ? ` · ${r.driver_phone}` : ""}` : "-"],
											["来访区域", r.region_name || "-"],
											["有效期", `${fmtTime(r.valid_start_ts)} ~ ${fmtTime(r.valid_end_ts)}`],
											["库内状态", STATUS_LABELS[r.status] ?? String(r.status)],
										];
										if (r.order_type === 1 && r.visitor_record_id) {
											fields.push(["关联审批单", String(r.visitor_record_id)]);
										}
										if (r.order_type === 2 && r.emp_id) {
											fields.push(["关联员工ID", String(r.emp_id)]);
										}
										fields.push(
											["备注", r.remark || "-"],
											["创建时间", fmtTime(r.created_ts) || "-"],
										);
										return fields.map(([k, v]) => (
											<div key={k} className="flex gap-2">
												<span className="w-20 shrink-0 text-muted-foreground">{k}</span>
												<span className="min-w-0 break-all">{v}</span>
											</div>
										));
									})()}
								</div>

								{detail.companions.length > 0 && (
									<div className="space-y-2">
										<Label>随车人员（关联放行单）</Label>
										<div className="space-y-2">
											{detail.companions.map((c) => (
												<div key={c.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-xs">
													<span className="min-w-0">
														<span className="font-mono">{c.order_no}</span>
														<span className="ml-2">{c.person_name}</span>
													</span>
													{c.valid ? (
														<Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
															有效
														</Badge>
													) : (
														<Badge variant="secondary" className="bg-amber-500/15 text-amber-700 dark:text-amber-400">
															{c.status === 1 ? "停用" : c.reason || "无效"}
														</Badge>
													)}
												</div>
											))}
										</div>
									</div>
								)}

								{detail.row.companion_json.length > 0 && (
									<div className="space-y-2">
										<Label>随车人员（直接记录）</Label>
										<div className="space-y-1.5">
											{detail.row.companion_json.map((p, i) => (
												<div key={i} className="flex items-center gap-2 rounded-lg border p-3 text-xs">
													<span className="font-medium">{p.name}</span>
													{p.phone && (
														<span className="text-muted-foreground tabular-nums">{p.phone}</span>
													)}
													{p.id_card && (
														<span className="text-muted-foreground tabular-nums">{p.id_card}</span>
													)}
												</div>
											))}
										</div>
									</div>
								)}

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
																<Badge variant="secondary" className={l.verify_result === 2 ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-destructive/15 text-destructive"}>
																	{l.verify_result === 2 ? "放行" : "拒绝"}
																</Badge>
																{l.companion_count > 0 && (
																	<Badge variant="secondary" className="bg-muted text-muted-foreground">
																		随车 {l.companion_count} 人
																	</Badge>
																)}
															</div>
															<span className="text-muted-foreground tabular-nums">{fmtTime(l.pass_ts)}</span>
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
							将删除 {confirmDel.ids.length} 张车辆放行单及其全部通行记录，操作不可恢复。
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
