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
import { PopupPicker, type PickerSearch } from "@/components/popup-picker";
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
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";

interface OrgRow {
	id: number;
	org_name: string;
	parent_id: number;
	org_type: string;
	org_code: string;
	contact_person: string;
	contact_phone: string;
	sort_order: number;
	created_ts: number;
}

interface ListResponse {
	code?: number;
	list?: OrgRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

type SimpleResponse = { code: number; msg?: string };

const PAGE_SIZE = 30;

const ORG_TYPE_OPTIONS = [
	{ value: "COMPANY", label: "公司" },
	{ value: "DEPT", label: "部门" },
	{ value: "GROUP", label: "班组" },
	{ value: "AREA", label: "区域" },
];
const ORG_TYPE_LABELS: Record<string, string> = {
	COMPANY: "公司",
	DEPT: "部门",
	GROUP: "班组",
	AREA: "区域",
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

const normOrg = (r: OrgRow): OrgRow => ({
	...r,
	id: Number(r.id),
	org_name: cleanText(r.org_name),
	parent_id: Number(r.parent_id),
	org_code: cleanText(r.org_code),
	contact_person: cleanText(r.contact_person),
	contact_phone: cleanText(r.contact_phone),
	sort_order: Number(r.sort_order),
	created_ts: Number(r.created_ts),
});

const emptyForm = () => ({
	org_name: "",
	parent_id: 0,
	org_type: "DEPT",
	org_code: "",
	contact_person: "",
	contact_phone: "",
	address: "",
	description: "",
	sort_order: 0,
});

export default function OrgsPage() {
	const [rows, setRows] = useState<OrgRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [pageCount, setPageCount] = useState(1);
	const [loading, setLoading] = useState(false);
	const [sorting, setSorting] = useState<SortingState>([
		{ id: "sort_order", desc: false },
	]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [activeRowId, setActiveRowId] = useState<number | null>(null);
	const [selected, setSelected] = useState<Set<number>>(new Set());
	const [confirmDel, setConfirmDel] = useState<{ open: boolean; ids: number[] }>({
		open: false,
		ids: [],
	});
	const [editor, setEditor] = useState(false);
	const [editing, setEditing] = useState<OrgRow | null>(null);
	const [form, setForm] = useState(emptyForm());
	const [formError, setFormError] = useState("");
		const [orgMap, setOrgMap] = useState<Map<number, string>>(new Map());

		const fetchParentPicker = useCallback(
		async (s: PickerSearch) => {
			const list = await fetchOrgPicker(s);
			return editing ? list.filter((r) => Number(r.id) !== editing.id) : list;
		},
		[editing],
	);

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
				const res = await Http.Post<ListResponse>("/admin/org_list", TokenData({
					page: { current: page, pageSize: PAGE_SIZE },
					filter: assembleSearch(columnFilters, sorting),
				}));
				if (res.code === 1) {
					setRows((res.list ?? []).map(normOrg));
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

		const loadAll = useCallback(async () => {
		const res = await Http.Post<ListResponse>("/admin/org_list", TokenData({
			page: { current: 1, pageSize: 500 },
			filter: assembleSearch([], []),
		}));
		if (res.code === 1) {
			const list = (res.list ?? []).map(normOrg);

			setOrgMap(new Map(list.map((o) => [o.id, o.org_name])));
		}
	}, []);

	useEffect(() => {
		load(1);
		loadAll();
	}, [load, loadAll]);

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
	function openEdit(row: OrgRow) {
		setEditing(row);
		setForm({
			org_name: row.org_name ?? "",
			parent_id: row.parent_id ?? 0,
			org_type: row.org_type ?? "DEPT",
			org_code: row.org_code ?? "",
			contact_person: row.contact_person ?? "",
			contact_phone: row.contact_phone ?? "",
			address: (row as OrgRow & { address?: string }).address ?? "",
			description: (row as OrgRow & { description?: string }).description ?? "",
			sort_order: row.sort_order ?? 0,
		});
		setFormError("");
		setEditor(true);
	}

	async function handleSubmit() {
		if (!form.org_name.trim()) return setFormError("请输入组织名称");
		try {
			const payload = editing
				? { org: { id: editing.id, ...form } }
				: { org: form };
			const res = await Http.Post<SimpleResponse>(
				editing ? "/admin/org_edit" : "/admin/org_add",
				TokenData(payload),
			);
			if (res.code === 1) {
				setEditor(false);
				load(current);
				loadAll();
			} else {
				setFormError(res.msg || "保存失败");
			}
		} catch {
			setFormError("网络错误，请稍后重试");
		}
	}

	async function handleDelete(ids: number[]) {
		const res = await Http.Post<SimpleResponse>("/admin/org_del", TokenData({
			org: { id: ids.join(",") },
		}));
		if (res.code === 1) {
			setSelected(new Set());
			load(current);
			loadAll();
		}
	}

	const columns: ColumnDef<OrgRow, any>[] = [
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
					aria-label={`选择 ${row.original.org_name}`}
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
			accessorKey: "org_name",
			header: "组织名称",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => <span className="font-medium">{info.getValue<string>()}</span>,
		},
		{
			accessorKey: "org_type",
			header: "类型",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: ORG_TYPE_OPTIONS },
			cell: (info) => (
				<span className="text-muted-foreground">
					{ORG_TYPE_LABELS[info.getValue<string>()] ?? info.getValue<string>()}
				</span>
			),
		},
		{
			accessorKey: "parent_id",
			header: "上级组织",
			cell: (info) => {
				const pid = info.getValue<number>();
				return (
					<span className="text-muted-foreground">
						{pid ? (orgMap.get(pid) ?? "-") : "—"}
					</span>
				);
			},
		},
		{
			accessorKey: "contact_person",
			header: "联系人",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "contact_phone",
			header: "联系电话",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "sort_order",
			header: "排序",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{info.getValue<number>()}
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
				: id === "org_name"
					? "w-44"
					: id === "org_type"
						? "w-24"
						: id === "contact_person"
							? "w-28"
							: id === "contact_phone"
								? "w-32"
								: id === "sort_order"
									? "w-16"
									: id === "created_ts"
										? "w-40"
										: "";
	const tdAlign = (id: string) =>
		id === "select" || id === "actions" ? "text-right" : "text-left";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>组织架构</CardTitle>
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
						<Button size="icon" className="size-8" title="新增组织" onClick={openAdd}>
							<Plus />
							<span className="sr-only">新增组织</span>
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
						<SheetTitle>{editing ? `编辑组织（ID:${editing.id}）` : "新增组织"}</SheetTitle>
						<SheetDescription>
							{editing ? "修改该组织的信息" : "创建一个部门/机构"}
						</SheetDescription>
					</SheetHeader>
					<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
						<div className="space-y-2">
							<Label htmlFor="org-name">组织名称</Label>
							<Input
								id="org-name"
								value={form.org_name}
								onChange={(e) => setForm({ ...form, org_name: e.target.value })}
								placeholder="请输入组织名称"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
							<div className="space-y-2">
							<Label>上级组织</Label>
							<div className="flex gap-2">
								<PopupPicker
									className="flex-1"
									mode="single"
									value={form.parent_id || null}
									records={
										form.parent_id
											? [{ id: form.parent_id, org_name: orgMap.get(form.parent_id) ?? String(form.parent_id) }]
											: []
									}
									onChange={(k) => setForm({ ...form, parent_id: k == null ? 0 : Number(k) })}
									fetcher={fetchParentPicker}
									displayFields={["org_name"]}
									headers={["组织名称"]}
									placeholder="顶级组织（未指定上级）"
									title="选择上级组织"
									description="按组织名称搜索并点选；留空即为顶级组织"
								/>
								{form.parent_id !== 0 && (
									<Button
										type="button"
										variant="outline"
										className="h-10 shrink-0 rounded-lg"
										onClick={() => setForm({ ...form, parent_id: 0 })}
									>
										顶级
									</Button>
								)}
							</div>
						</div>
							<div className="space-y-2">
								<Label>类型</Label>
								<RadioGroup
									value={form.org_type}
									onValueChange={(v) => setForm({ ...form, org_type: v })}
									className="flex h-10 items-center gap-3"
								>
									{ORG_TYPE_OPTIONS.map((o) => (
										<label key={o.value} className="flex cursor-pointer items-center gap-1 text-xs">
											<RadioGroupItem value={o.value} />
											{o.label}
										</label>
									))}
								</RadioGroup>
							</div>
							<div className="space-y-2">
								<Label htmlFor="org-code">编码</Label>
								<Input
									id="org-code"
									value={form.org_code}
									onChange={(e) => setForm({ ...form, org_code: e.target.value })}
									placeholder="选填"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="org-sort">排序</Label>
								<Input
									id="org-sort"
									type="number"
									value={form.sort_order}
									onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="org-person">联系人</Label>
								<Input
									id="org-person"
									value={form.contact_person}
									onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
									placeholder="选填"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="org-phone">联系电话</Label>
								<Input
									id="org-phone"
									value={form.contact_phone}
									onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
									placeholder="选填"
									className="h-10 rounded-lg bg-background"
								/>
							</div>
						<div className="space-y-2">
							<Label htmlFor="org-address">地址</Label>
							<Input
								id="org-address"
								value={form.address}
								onChange={(e) => setForm({ ...form, address: e.target.value })}
								placeholder="选填"
								className="h-10 rounded-lg bg-background"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="org-desc">简介</Label>
							<Input
								id="org-desc"
								value={form.description}
								onChange={(e) => setForm({ ...form, description: e.target.value })}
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
							将删除 {confirmDel.ids.length} 个组织，存在子组织或员工时会被拒绝。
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
