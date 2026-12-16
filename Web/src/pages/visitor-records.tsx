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
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
	assembleSearch,
	multiFilter,
	TableColumnFilter,
	TableColumnFilterGroup,
} from "@/components/table-column-filter";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface VisitorRow {
	id: number;
	visitor_name: string;
	visitor_phone: string;
	visitor_type: string;
	region_name: string;
	host_name: string;
	org_name: string;
	companion_count: number;
	visit_reason: string;
	resv_visit_ts: number;
	resv_depart_ts: number;
	entry_ts: number;
	exit_ts: number;
	source: number;
	status: number;
}

interface ListResponse {
	code?: number;
	list?: VisitorRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

const PAGE_SIZE = 30;

const STATUS_OPTIONS = [
	{ value: "1", label: "待审" },
	{ value: "2", label: "已通过" },
	{ value: "4", label: "已驳回" },
	{ value: "8", label: "已进场" },
	{ value: "16", label: "已离场" },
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

const SOURCE_OPTIONS = [
	{ value: "1", label: "访客自主" },
	{ value: "2", label: "代建" },
];
const SOURCE_LABELS: Record<number, string> = { 1: "访客自主", 2: "代建" };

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

const normRow = (r: VisitorRow): VisitorRow => ({
	...r,
	id: Number(r.id),
	visitor_name: cleanText(r.visitor_name),
	visitor_phone: cleanText(r.visitor_phone),
	visitor_type: cleanText(r.visitor_type),
	region_name: cleanText(r.region_name),
	host_name: cleanText(r.host_name),
	org_name: cleanText(r.org_name),
	companion_count: Number(r.companion_count),
	visit_reason: cleanText(r.visit_reason),
	resv_visit_ts: Number(r.resv_visit_ts),
	resv_depart_ts: Number(r.resv_depart_ts),
	entry_ts: Number(r.entry_ts),
	exit_ts: Number(r.exit_ts),
	source: Number(r.source),
	status: Number(r.status),
});

export default function VisitorRecordsPage() {
	const [rows, setRows] = useState<VisitorRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [pageCount, setPageCount] = useState(1);
	const [loading, setLoading] = useState(false);
	const [sorting, setSorting] = useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
				const res = await Http.Post<ListResponse>("/admin/visitor_record_list", TokenData({
					page: { current: page, pageSize: PAGE_SIZE },
					filter: assembleSearch(columnFilters, sorting),
				}));
				if (res.code === 1) {
					setRows((res.list ?? []).map(normRow));
					const t = Number(res.page?.total ?? 0);
					setTotal(t);
					setCurrent(page);
					setPageCount(Math.max(1, Math.ceil(t / (res.page?.pageSize ?? PAGE_SIZE))));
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

	const columns: ColumnDef<VisitorRow, any>[] = [
		{
			accessorKey: "id",
			header: "记录",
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
			cell: ({ row }) => (
				<span>
					<span className="font-medium">{row.original.visitor_name}</span>
					{row.original.companion_count > 0 && (
						<span className="ml-1 text-muted-foreground">
							+{row.original.companion_count}随行
						</span>
					)}
				</span>
			),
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
			accessorKey: "visitor_type",
			header: "类型",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">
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
			accessorKey: "visit_reason",
			header: "事由",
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
			accessorKey: "entry_ts",
			header: "实际进场",
			filterFn: multiFilter,
			meta: { filterProp: "date|" },
			cell: (info) => (
				<span className="tabular-nums">{fmtTime(info.getValue<number>()) || "-"}</span>
			),
		},
		{
			accessorKey: "exit_ts",
			header: "实际离场",
			filterFn: multiFilter,
			meta: { filterProp: "date|" },
			cell: (info) => (
				<span className="tabular-nums">{fmtTime(info.getValue<number>()) || "-"}</span>
			),
		},
		{
			accessorKey: "source",
			header: "来源",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: SOURCE_OPTIONS },
			cell: (info) => {
				const v = info.getValue<number>();
				return (
					<span className="text-muted-foreground">{SOURCE_LABELS[v] ?? v}</span>
				);
			},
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
		id === "id"
			? "w-16"
			: id === "visitor_name"
				? "w-32"
				: id === "resv_visit_ts" || id === "entry_ts" || id === "exit_ts"
					? "w-36"
					: id === "source" || id === "status"
						? "w-20"
						: "";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<CardTitle>访客信息</CardTitle>
			</CardHeader>
			<CardContent className="min-w-0 p-0">
				<TableColumnFilterGroup>
					<div className="max-h-[70vh] overflow-auto">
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
										<td colSpan={12} className="h-24 text-center text-muted-foreground">
											暂无数据
										</td>
									</tr>
								)}
								{table.getRowModel().rows.map((row) => (
									<tr key={row.id} className="border-b transition-colors hover:bg-muted/40">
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
		</Card>
	);
}
