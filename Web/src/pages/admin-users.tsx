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
import {
	assembleSearch,
	multiFilter,
	TableColumnFilter,
	TableColumnFilterGroup,
} from "@/components/table-column-filter";
import {
	ChevronLeft,
	ChevronRight,
	Eye,
	EyeOff,
	FileText,
	Lock,
	Pencil,
	Plus,
	Trash2,
	User,
} from "lucide-react";

type ManageRow = {
	id: number;
	loginid: string;
	rem?: string;
	permission?: string;
};

type ListResponse = {
	code: number;
	msg?: string;
	list?: ManageRow[];
	page?: { pageSize: number; total: number };
};

type SimpleResponse = { code: number; msg?: string };

const PAGE_SIZE = 30;

const PERMISSION_GROUPS: {
	value: number;
	label: string;
	items: { value: number; label: string }[];
}[] = [
	{
		value: 100,
		label: "后台",
		items: [
			{ value: 101, label: "后台登录" },
			{ value: 102, label: "系统设置" },
			{ value: 103, label: "API 密钥" },
			{ value: 104, label: "管理员管理" },
			{ value: 105, label: "系统日志" },
			{ value: 106, label: "设备管理" },
		],
	},
	{
		value: 200,
		label: "通行审批",
		items: [
			{ value: 201, label: "来访区域" },
			{ value: 202, label: "审批单" },
			{ value: 203, label: "审批记录" },
			{ value: 204, label: "访客信息" },
			{ value: 205, label: "审批流程" },
		],
	},
	{
		value: 400,
		label: "人事",
		items: [
			{ value: 401, label: "人员信息" },
			{ value: 402, label: "组织架构" },
			{ value: 403, label: "三方同步" },
		],
	},
	{
		value: 300,
		label: "通行记录",
		items: [
			{ value: 301, label: "人员放行单" },
			{ value: 302, label: "人员通行记录" },
			{ value: 303, label: "车辆放行单" },
			{ value: 304, label: "车辆通行记录" },
		],
	},
];

const parsePerm = (s?: string): number[] => {
	try {
		const v = JSON.parse(s ?? "[]");
		return Array.isArray(v) ? v.map(Number) : [];
	} catch {
		return [];
	}
};

export default function AdminUsersPage() {
	const [rows, setRows] = useState<ManageRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [loading, setLoading] = useState(false);
	const [selected, setSelected] = useState<Set<number>>(new Set());
		const [activeRowId, setActiveRowId] = useState<number | null>(null);
	const [sorting, setSorting] = useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
		const [editor, setEditor] = useState(false);
	const [editing, setEditing] = useState<ManageRow | null>(null);
	const [showPwd, setShowPwd] = useState(false);
	const [pwdVisible, setPwdVisible] = useState(false);
	const [form, setForm] = useState({
		loginid: "",
		loginpass: "",
		rem: "",
		permission: [] as number[],
	});
	const [formError, setFormError] = useState("");
	const [confirmDel, setConfirmDel] = useState<{ open: boolean; ids: number[] }>({
		open: false,
		ids: [],
	});

	const load = useCallback(async (page: number) => {
		setLoading(true);
		try {
						const res = await Http.Post<ListResponse>("/admin/manage_list", TokenData({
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

	function togglePerm(value: number, checked: boolean) {
		setForm((prev) => ({
			...prev,
			permission: checked
				? [...prev.permission, value]
				: prev.permission.filter((v) => v !== value),
		}));
	}

	function openAdd() {
		setEditing(null);
		setShowPwd(false);
		setPwdVisible(false);
		setForm({ loginid: "", loginpass: "", rem: "", permission: [] });
		setFormError("");
		setEditor(true);
	}
	function openEdit(row: ManageRow) {
		setEditing(row);
		setShowPwd(false);
		setPwdVisible(false);
		setForm({ loginid: row.loginid, loginpass: "", rem: row.rem ?? "", permission: parsePerm(row.permission) });
		setFormError("");
		setEditor(true);
	}

	async function handleSubmit() {
		if (!form.loginid.trim()) return setFormError("请输入登录账号");
		if (!editing && !form.loginpass) return setFormError("请输入登录密码");
		if (editing && showPwd && !form.loginpass) return setFormError("请输入新密码");
		try {
			const payload = editing
				? {
						manage: {
							id: editing.id,
							loginid: form.loginid,
							...(form.loginpass ? { loginpass: form.loginpass } : {}),
							rem: form.rem,
							permission: form.permission,
						},
					}
				: { manage: { loginid: form.loginid, loginpass: form.loginpass, rem: form.rem, permission: form.permission } };
			const res = await Http.Post<SimpleResponse>(
				editing ? "/admin/manage_edit" : "/admin/manage_add",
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
		const res = await Http.Post<SimpleResponse>("/admin/manage_del", TokenData({
			manage: { id: ids.join(",") },
		}));
		if (res.code === 1) {
						const leftOnPage = rows.filter((r) => !ids.includes(r.id)).length;
			load(leftOnPage === 0 && current > 1 ? current - 1 : current);
		}
	}

	const allChecked = rows.length > 0 && selected.size === rows.length;

		const columns: ColumnDef<ManageRow, any>[] = [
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
					aria-label={`选择 ${row.original.loginid}`}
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
			accessorKey: "loginid",
			header: "登录账号",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => (
				<span className="font-medium">{info.getValue<string>()}</span>
			),
		},
		{
			accessorKey: "rem",
			header: "备注",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">{info.getValue<string>() || "-"}</span>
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
						onClick={() => openEdit(row.original)}
					>
						<Pencil />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						className="size-7 text-destructive"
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
		id === "select" ? "w-12" : id === "id" ? "w-16" : id === "actions" ? "w-28" : "";
	const tdAlign = (id: string) =>
		id === "select" ? "" : id === "actions" ? "text-right" : "text-left";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>管理员列表</CardTitle>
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
						<Button size="icon" className="size-8" title="新增管理员" onClick={openAdd}>
							<Plus />
							<span className="sr-only">新增管理员</span>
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
										<td colSpan={5} className="h-24 text-center text-muted-foreground">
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
							{editing ? `编辑管理员（ID:${editing.id}）` : "新增管理员"}
						</SheetTitle>
						<SheetDescription>
							{editing ? "修改该管理员的账号信息" : "创建一个新的管理员登录账号"}
						</SheetDescription>
					</SheetHeader>
					<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
						<div className="space-y-2">
							<Label htmlFor="mg-loginid">登录账号</Label>
							<div className="relative">
								<User className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
								<Input
									id="mg-loginid"
									value={form.loginid}
									onChange={(e) => setForm({ ...form, loginid: e.target.value })}
									placeholder="请输入登录账号"
									className="h-10 rounded-lg bg-background pl-9"
								/>
							</div>
						</div>
						{ }
						{(!editing || showPwd) && (
							<div className="space-y-2">
								<Label htmlFor="mg-pass">{editing ? "新密码" : "登录密码"}</Label>
								<div className="relative">
									<Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
									<Input
										id="mg-pass"
										type={pwdVisible ? "text" : "password"}
										value={form.loginpass}
										onChange={(e) => setForm({ ...form, loginpass: e.target.value })}
										placeholder={editing ? "不修改请留空" : "请输入登录密码"}
										className="h-10 rounded-lg bg-background pr-10 pl-9"
									/>
									<button
										type="button"
										aria-label={pwdVisible ? "隐藏密码" : "显示密码"}
										className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
										onClick={() => setPwdVisible((v) => !v)}
									>
										{pwdVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
									</button>
								</div>
							</div>
						)}
						{editing && !showPwd && (
							<Button
								variant="link"
								className="h-auto w-fit p-0"
								onClick={() => setShowPwd(true)}
							>
								<Lock className="size-3.5" /> 修改密码
							</Button>
						)}
						<div className="space-y-2">
							<Label htmlFor="mg-rem">备注</Label>
							<div className="relative">
								<FileText className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
								<Input
									id="mg-rem"
									value={form.rem}
									onChange={(e) => setForm({ ...form, rem: e.target.value })}
									placeholder="备注（选填）"
									className="h-10 rounded-lg bg-background pl-9"
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label>权限设置</Label>
							{PERMISSION_GROUPS.map((g) => (
								<div key={g.value} className="space-y-2 rounded-lg border p-3">
									<label className="flex cursor-pointer items-center gap-2">
										<Checkbox
											checked={form.permission.includes(g.value)}
											onCheckedChange={(v) => togglePerm(g.value, v === true)}
										/>
										<span className="text-sm font-medium">{g.label}</span>
									</label>
									<div className="grid grid-cols-2 gap-2">
										{g.items.map((it) => (
											<label key={it.value} className="flex cursor-pointer items-center gap-2 text-sm">
												<Checkbox
													checked={form.permission.includes(it.value)}
													onCheckedChange={(v) => togglePerm(it.value, v === true)}
												/>
												{it.label}
											</label>
										))}
									</div>
								</div>
							))}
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
						确定要删除选中的 {state.ids.length} 个管理员账号吗？删除后将无法恢复。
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
