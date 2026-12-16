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

interface ApprovalLogRow {
	id: number;
	visitor_record_id: number;
	visitor_name: string;
	visitor_phone: string;
	auditor_id: number;
	auditor_name: string;
	result: number;
	remark: string;
	created_ts: number;
}

interface ListResponse {
	code?: number;
	list?: ApprovalLogRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

const PAGE_SIZE = 30;

const RESULT_OPTIONS = [
	{ value: "1", label: "驳回" },
	{ value: "2", label: "通过" },
];

const fmtTime = (ts: number) => {
	if (!Number(ts)) return "";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

const cleanText = (s: unknown) =>
	String(s ?? "").replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_, e: string) => {
		const map: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
		return map[e] ?? _;
	});

const normLog = (r: ApprovalLogRow): ApprovalLogRow => ({
	...r,
	id: Number(r.id),
	visitor_record_id: Number(r.visitor_record_id),
	visitor_name: cleanText(r.visitor_name),
	visitor_phone: cleanText(r.visitor_phone),
	auditor_id: Number(r.auditor_id),
	auditor_name: cleanText(r.auditor_name),
	result: Number(r.result),
	remark: cleanText(r.remark),
	created_ts: Number(r.created_ts),
});

export default function ApprovalLogsPage() {
	const [rows, setRows] = useState<ApprovalLogRow[]>([]);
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
				const res = await Http.Post<ListResponse>("/admin/approval_log_list", TokenData({
					page: { current: page, pageSize: PAGE_SIZE },
					filter: assembleSearch(columnFilters, sorting),
				}));
				if (res.code === 1) {
					setRows((res.list ?? []).map(normLog));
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

	const columns: ColumnDef<ApprovalLogRow, any>[] = [
		{
			accessorKey: "id",
			header: "ID",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">{info.getValue<number>()}</span>
			),
		},
		{
			accessorKey: "visitor_record_id",
			header: "审批单",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{info.getValue<number>()}
				</span>
			),
		},
		{
			accessorKey: "visitor_name",
			header: "访客",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => <span className="font-medium">{info.getValue<string>() || "-"}</span>,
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
			accessorKey: "result",
			header: "结果",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: RESULT_OPTIONS },
			cell: (info) => {
				const v = info.getValue<number>();
				return (
					<Badge
						variant="secondary"
						className={
							v === 2
								? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
								: "bg-destructive/15 text-destructive"
						}
					>
						{v === 2 ? "通过" : "驳回"}
					</Badge>
				);
			},
		},
		{
			accessorKey: "auditor_name",
			header: "审批人",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">{info.getValue<string>()}</span>
			),
		},
		{
			accessorKey: "remark",
			header: "备注",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "created_ts",
			header: "审批时间",
			filterFn: multiFilter,
			meta: { filterProp: "sort|date|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{fmtTime(info.getValue<number>())}
				</span>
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
		id === "id"
			? "w-16"
			: id === "visitor_record_id"
				? "w-20"
				: id === "result"
					? "w-20"
					: id === "created_ts"
						? "w-40"
						: "";
	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<CardTitle>审批记录</CardTitle>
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
										<td colSpan={8} className="h-24 text-center text-muted-foreground">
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
