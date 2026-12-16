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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
	assembleSearch,
	multiFilter,
	TableColumnFilter,
	TableColumnFilterGroup,
} from "@/components/table-column-filter";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

interface EventRow {
	id: number;
	event_name: string;
	ip: string;
	mode: number;
	direction: number;
	location: string;
	description: string;
	created_ts: number;
}

interface ListResponse {
	code?: number;
	list?: EventRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

const PAGE_SIZE = 30;

const MODE_LABELS: Record<number, string> = {
	0: "系统事件",
	10: "员工事件",
	20: "预约事件",
	30: "车辆预约",
	40: "账号安全",
};

const MODE_OPTIONS = Object.entries(MODE_LABELS).map(([value, label]) => ({
	value,
	label,
}));

const fmtTime = (ts: number) => {
	if (!ts) return "";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

export default function SystemLogsPage() {
	const [rows, setRows] = useState<EventRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [pageCount, setPageCount] = useState(1);
	const [loading, setLoading] = useState(false);
	const [sorting, setSorting] = useState<SortingState>([
		{ id: "created_ts", desc: true },
	]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

	const load = useCallback(
		async (page: number) => {
			setLoading(true);
			try {
								const res = await Http.Post<ListResponse>("/admin/event_list", TokenData({
					page: { current: page, pageSize: PAGE_SIZE },
					filter: assembleSearch(columnFilters, sorting),
				}));
				if (res.code === 1) {
					setRows(res.list ?? []);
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

	const columns: ColumnDef<EventRow, any>[] = [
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
			accessorKey: "event_name",
			header: "事件名称",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: (info) => (
				<span className="font-medium">{info.getValue<string>()}</span>
			),
		},
		{
			accessorKey: "mode",
			header: "类型",
			filterFn: multiFilter,
			meta: { filterProp: "sort|radio|", radioOptions: MODE_OPTIONS },
			cell: (info) => (
				<span className="text-muted-foreground">
					{MODE_LABELS[info.getValue<number>()] ?? info.getValue<number>()}
				</span>
			),
		},
		{
			accessorKey: "description",
			header: "描述",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => {
				const text = info.getValue<string>() || "-";
				return (
					<div className="max-w-[520px] truncate" title={text}>
						<span className="text-muted-foreground">{text}</span>
					</div>
				);
			},
		},
		{
			accessorKey: "ip",
			header: "IP",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "created_ts",
			header: "时间",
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
			: id === "event_name"
				? "w-44"
						: id === "mode"
							? "w-32"
							: id === "ip"
								? "w-36"
								: id === "created_ts"
									? "w-44"
									: "";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>系统日志</CardTitle>
					<Button
						variant="outline"
						size="sm"
						disabled={loading}
						onClick={() => load(current)}
					>
						<RefreshCw /> 刷新
					</Button>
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
										<td colSpan={6} className="h-24 text-center text-muted-foreground">
											暂无数据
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
		</Card>
	);
}
