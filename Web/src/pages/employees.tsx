import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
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
import { PopupPicker } from "@/components/popup-picker";
import { fetchOrgPicker } from "@/lib/picker-fetchers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import { ChevronDown, ChevronLeft, ChevronRight, Network, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "cn";

interface EmployeeRow {
	id: number;
	name: string;
	mobile: string;
	emp_no: string;
	gender: number;
	status: number;
	org_id: number;
	id_card: string;
	audit_remark: string;
	created_ts: number;
}

interface ListResponse {
	code?: number;
	list?: EmployeeRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

interface OrgRow {
	id: number;
	org_name: string;
	parent_id: number;
}

interface OrgListResponse {
	code?: number;
	list?: OrgRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

type SimpleResponse = { code: number; msg?: string };

const PAGE_SIZE = 30;

const STATUS_OPTIONS = [
	{ value: "1", label: "停用" },
	{ value: "2", label: "启用" },
];
const GENDER_OPTIONS = [
	{ value: "0", label: "未知" },
	{ value: "1", label: "男" },
	{ value: "2", label: "女" },
];
const GENDER_LABELS: Record<number, string> = { 0: "未知", 1: "男", 2: "女" };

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

const normEmployee = (r: EmployeeRow): EmployeeRow => ({
	...r,
	id: Number(r.id),
	name: cleanText(r.name),
	mobile: cleanText(r.mobile),
	emp_no: cleanText(r.emp_no),
	gender: r.gender == null ? -1 : Number(r.gender),
	status: Number(r.status),
	org_id: Number(r.org_id),
	id_card: cleanText(r.id_card),
	audit_remark: cleanText(r.audit_remark),
	created_ts: Number(r.created_ts),
});

const emptyForm = () => ({
	name: "",
	mobile: "",
	emp_no: "",
	org_id: 0,
	gender: 0,
	status: 2,
	id_card: "",
	audit_remark: "",
});

interface OrgTreeNode {
	id: number;
	org_name: string;
	parent_id: number;
	children: OrgTreeNode[];
}

const buildOrgTree = (list: OrgRow[]) => {
	const byId = new Map<number, OrgTreeNode>();
	for (const o of list) {
		byId.set(o.id, { id: o.id, org_name: o.org_name, parent_id: o.parent_id, children: [] });
	}
	const attached = new Set<number>();
	const roots: OrgTreeNode[] = [];
	for (const n of byId.values()) {
		const p = n.parent_id !== 0 && n.parent_id !== n.id ? byId.get(n.parent_id) : undefined;
		if (p) {
			p.children.push(n);
			attached.add(n.id);
		} else {
			roots.push(n);
		}
	}
		for (const n of byId.values()) {
		if (!attached.has(n.id) && !roots.some((r) => r.id === n.id)) roots.push(n);
	}
	return { roots, byId };
};

const collectSelfAndChildren = (node: OrgTreeNode): number[] => {
	const ids = [node.id];
	for (const c of node.children) ids.push(...collectSelfAndChildren(c));
	return ids;
};

export default function EmployeesPage() {
	const [rows, setRows] = useState<EmployeeRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [pageCount, setPageCount] = useState(1);
	const [loading, setLoading] = useState(false);
	const [sorting, setSorting] = useState<SortingState>([
		{ id: "id", desc: true },
	]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
		const [activeRowId, setActiveRowId] = useState<number | null>(null);
	const [selected, setSelected] = useState<Set<number>>(new Set());
	const [confirmDel, setConfirmDel] = useState<{ open: boolean; ids: number[] }>({
		open: false,
		ids: [],
	});
		const [editor, setEditor] = useState(false);
	const [editing, setEditing] = useState<EmployeeRow | null>(null);
	const [form, setForm] = useState(emptyForm());
	const [formError, setFormError] = useState("");
		const [orgMap, setOrgMap] = useState<Map<number, string>>(new Map());
		const [orgList, setOrgList] = useState<OrgRow[]>([]);
		const [orgFilter, setOrgFilter] = useState<number | null>(null);
		const [treeOpen, setTreeOpen] = useState(false);

	const orgTree = useMemo(() => buildOrgTree(orgList), [orgList]);
		const orgFilterIds = useMemo(() => {
		if (orgFilter == null) return [] as number[];
		const node = orgTree.byId.get(orgFilter);
		return node ? collectSelfAndChildren(node) : [];
	}, [orgTree, orgFilter]);
	const orgFilterName = orgFilter == null ? null : (orgMap.get(orgFilter) ?? null);

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
				const filter = assembleSearch(columnFilters, sorting);
				if (orgFilterIds.length > 0) {
					filter.where = { ...filter.where, org_id: orgFilterIds.join(",") };
				}
				const res = await Http.Post<ListResponse>("/admin/employee_list", TokenData({
					page: { current: page, pageSize: PAGE_SIZE },
					filter,
				}));
				if (res.code === 1) {
					setRows((res.list ?? []).map(normEmployee));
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
		[columnFilters, sorting, orgFilterIds],
	);

	useEffect(() => {
		load(1);
	}, [load]);

		useEffect(() => {
		(async () => {
			const res = await Http.Post<OrgListResponse>("/admin/org_list", TokenData({
				page: { current: 1, pageSize: 500 },
				filter: assembleSearch([], []),
			}));
			if (res.code === 1) {
				const list = (res.list ?? []).map((o) => ({
					id: Number(o.id),
					org_name: cleanText(o.org_name),
					parent_id: Number(o.parent_id),
				}));
				setOrgList(list);
				setOrgMap(new Map(list.map((o) => [o.id, o.org_name])));
			}
		})();
	}, []);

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

	function openAdd() {
		setEditing(null);
		setForm(emptyForm());
		setFormError("");
		setEditor(true);
	}
	function openEdit(row: EmployeeRow) {
		setEditing(row);
		setForm({
			name: row.name ?? "",
			mobile: row.mobile ?? "",
			emp_no: row.emp_no ?? "",
			org_id: row.org_id ?? 0,
			gender: row.gender ?? 0,
			status: row.status ?? 2,
			id_card: row.id_card ?? "",
			audit_remark: row.audit_remark ?? "",
		});
		setFormError("");
		setEditor(true);
	}

	async function handleSubmit() {
		if (!form.name.trim()) return setFormError("请输入姓名");
		if (!form.org_id) return setFormError("请选择所属组织");
		try {
			const payload = editing
				? { employee: { id: editing.id, ...form } }
				: { employee: form };
			const res = await Http.Post<SimpleResponse>(
				editing ? "/admin/employee_edit" : "/admin/employee_add",
				TokenData(payload),
			);
			if (res.code === 1) {
				setEditor(false);
				load(current);
			} else {
				setFormError(res.msg || "保存失败");
			}
		} catch {
			setFormError("网络错误，请稍后重试");
		}
	}

	async function handleDelete(ids: number[]) {
		const res = await Http.Post<SimpleResponse>("/admin/employee_del", TokenData({
			employee: { id: ids.join(",") },
		}));
		if (res.code === 1) {
			setSelected(new Set());
			load(current);
		}
	}

	const columns: ColumnDef<EmployeeRow, any>[] = [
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
					aria-label={`选择 ${row.original.name}`}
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
			accessorKey: "name",
			header: "姓名",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => <span className="font-medium">{info.getValue<string>()}</span>,
		},
		{
			accessorKey: "emp_no",
			header: "工号",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => (
				<span className="text-muted-foreground">{info.getValue<string>() || "-"}</span>
			),
		},
		{
			accessorKey: "mobile",
			header: "手机号",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "gender",
			header: "性别",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: GENDER_OPTIONS },
			cell: (info) => {
				const v = info.getValue<number>();
				return (
					<span className="text-muted-foreground">
						{GENDER_LABELS[v] ?? "-"}
					</span>
				);
			},
		},
		{
			accessorKey: "status",
			header: "状态",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: STATUS_OPTIONS },
			cell: (info) => {
				const v = Number(info.getValue());
				return v === 2 ? (
					<span className="text-xs text-emerald-600 dark:text-emerald-400">启用</span>
				) : (
					<span className="text-xs text-muted-foreground">停用</span>
				);
			},
		},
		{
			accessorKey: "org_id",
			header: "所属组织",
			cell: (info) => (
				<span className="text-muted-foreground">
					{orgMap.get(info.getValue<number>()) ?? "-"}
				</span>
			),
		},
		{
			accessorKey: "created_ts",
			header: "创建时间",
			filterFn: multiFilter,
			meta: { filterProp: "sort|date|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{fmtTime(info.getValue<number>())}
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
						<span className="sr-only">编辑</span>
					</Button>
					<Button
						variant="ghost"
						size="icon"
						className="size-7 text-destructive"
						title="删除"
						onClick={() => setConfirmDel({ open: true, ids: [row.original.id] })}
					>
						<Trash2 />
						<span className="sr-only">删除</span>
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
		id === "select"
			? "w-10"
			: id === "id"
				? "w-16"
				: id === "name"
					? "w-32"
					: id === "emp_no"
						? "w-28"
						: id === "mobile"
							? "w-32"
							: id === "gender"
								? "w-20"
								: id === "status"
									? "w-20"
									: id === "created_ts"
										? "w-40"
										: "";
	const tdAlign = (id: string) =>
		id === "select" || id === "actions" ? "text-right" : "text-left";

	const renderNodes = (nodes: OrgTreeNode[], depth: number): ReactNode =>
		nodes.map((n) => (
			<div key={n.id}>
				<button
					type="button"
					onClick={() => setOrgFilter(n.id)}
					className={cn(
						"flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs",
						orgFilter === n.id ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted",
					)}
					style={{ paddingLeft: `${8 + depth * 14}px` }}
				>
					<Network className="size-3.5 shrink-0 opacity-60" />
					<span className="truncate">{n.org_name}</span>
				</button>
				{n.children.length > 0 && renderNodes(n.children, depth + 1)}
			</div>
		));

	const orgTreePanel = (
		<div className="space-y-0.5">
			<button
				type="button"
				onClick={() => setOrgFilter(null)}
				className={cn(
					"flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs",
					orgFilter == null ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted",
				)}
			>
				<Users className="size-3.5 shrink-0 opacity-60" />
				<span>全部人员</span>
			</button>
			{renderNodes(orgTree.roots, 0)}
		</div>
	);

	return (
		<div className="flex min-w-0 flex-col gap-4 lg:flex-row">
			{ }
			<Card className="hidden shrink-0 self-start gap-0 lg:block lg:w-60">
				<CardHeader className="border-b">
					<CardTitle className="text-sm">组织架构</CardTitle>
				</CardHeader>
				<CardContent className="max-h-[70vh] overflow-auto p-2">
					{orgTreePanel}
				</CardContent>
			</Card>

			{ }
			<Card className="gap-0 lg:hidden">
				<Collapsible open={treeOpen} onOpenChange={setTreeOpen}>
					<CollapsibleTrigger asChild>
						<button
							type="button"
							className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium"
						>
							<span className="truncate">
								组织架构{orgFilterName ? `：${orgFilterName}` : ""}
							</span>
							<ChevronDown
								className={cn("size-4 shrink-0 transition-transform", treeOpen && "rotate-180")}
							/>
						</button>
					</CollapsibleTrigger>
					<CollapsibleContent>
						<div className="max-h-64 overflow-auto border-t p-2">
							{orgTreePanel}
						</div>
					</CollapsibleContent>
				</Collapsible>
			</Card>

			<Card className="min-w-0 flex-1 gap-0">
				<CardHeader>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<CardTitle className="truncate">
							人员信息{orgFilterName ? ` · ${orgFilterName}` : ""}
						</CardTitle>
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
						<Button size="icon" className="size-8" title="新增员工" onClick={openAdd}>
							<Plus />
							<span className="sr-only">新增员工</span>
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
			<Sheet
				open={editor}
				onOpenChange={(open) => {
					if (!open) setEditor(false);
				}}
			>
				<SheetContent side="right" className="gap-0">
					<SheetHeader className="border-b bg-primary/8 px-5 py-4">
						<SheetTitle>{editing ? `编辑员工（ID:${editing.id}）` : "新增员工"}</SheetTitle>
						<SheetDescription>
							{editing ? "修改该员工的信息" : "创建一条员工档案"}
						</SheetDescription>
					</SheetHeader>
					<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
						<div className="space-y-2">
							<Label htmlFor="emp-name">姓名</Label>
							<Input
								id="emp-name"
								value={form.name}
								onChange={(e) => setForm({ ...form, name: e.target.value })}
								placeholder="请输入姓名"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label>所属组织</Label>
							<PopupPicker
								mode="single"
								value={form.org_id || null}
								records={
									form.org_id
										? [{ id: form.org_id, org_name: orgMap.get(form.org_id) ?? String(form.org_id) }]
										: []
								}
								onChange={(k) => setForm({ ...form, org_id: k == null ? 0 : Number(k) })}
								fetcher={fetchOrgPicker}
								displayFields={["org_name"]}
								headers={["组织名称"]}
								placeholder="请选择所属组织"
								title="选择所属组织"
								description="按组织名称搜索并点选"
							/>
						</div>
							<div className="space-y-2">
								<Label htmlFor="emp-no">工号</Label>
								<Input
									id="emp-no"
									value={form.emp_no}
									onChange={(e) => setForm({ ...form, emp_no: e.target.value })}
									placeholder="选填"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="emp-mobile">手机号</Label>
								<Input
									id="emp-mobile"
									value={form.mobile}
									onChange={(e) => setForm({ ...form, mobile: e.target.value })}
									placeholder="选填"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label>性别</Label>
								<RadioGroup
									value={String(form.gender)}
									onValueChange={(v) => setForm({ ...form, gender: Number(v) })}
									className="flex h-10 items-center gap-4"
								>
									{GENDER_OPTIONS.map((o) => (
										<label key={o.value} className="flex cursor-pointer items-center gap-1.5 text-sm">
											<RadioGroupItem value={o.value} />
											{o.label}
										</label>
									))}
								</RadioGroup>
							</div>
							<div className="space-y-2">
								<Label>状态</Label>
								<RadioGroup
									value={String(form.status)}
									onValueChange={(v) => setForm({ ...form, status: Number(v) })}
									className="flex h-10 items-center gap-4"
								>
									{STATUS_OPTIONS.map((o) => (
										<label key={o.value} className="flex cursor-pointer items-center gap-1.5 text-sm">
											<RadioGroupItem value={o.value} />
											{o.label}
										</label>
									))}
								</RadioGroup>
							</div>
						<div className="space-y-2">
							<Label htmlFor="emp-idcard">身份证号</Label>
							<Input
								id="emp-idcard"
								value={form.id_card}
								onChange={(e) => setForm({ ...form, id_card: e.target.value })}
								placeholder="选填"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="emp-rem">备注</Label>
							<Input
								id="emp-rem"
								value={form.audit_remark}
								onChange={(e) => setForm({ ...form, audit_remark: e.target.value })}
								placeholder="备注（选填）"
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
			<AlertDialog
				open={confirmDel.open}
				onOpenChange={(open) => setConfirmDel((prev) => ({ ...prev, open }))}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>确认删除</AlertDialogTitle>
						<AlertDialogDescription>
							将删除 {confirmDel.ids.length} 名员工，删除后不可恢复。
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
		</div>
	);
}
