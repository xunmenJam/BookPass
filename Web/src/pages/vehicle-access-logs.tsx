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

interface VehicleLogRow {
	id: number;
	order_no: string;
	order_type: number;
	plate_no: string;
	vehicle_type: string;
	vehicle_color: string;
	driver_name: string;
	driver_phone: string;
	companion_count: number;
	region_id: number;
	region_name: string;
	direction: number;
	pass_ts: number;
	verify_result: number;
	device_sn: string;
	remark: string;
}

interface ListResponse {
	code?: number;
	list?: VehicleLogRow[];
	page?: { pageSize?: number; total?: number; pages?: number };
}

const PAGE_SIZE = 30;

const TYPE_OPTIONS = [
	{ value: "1", label: "来访车辆" },
	{ value: "2", label: "员工车辆" },
];
const TYPE_LABELS: Record<number, string> = { 1: "来访车辆", 2: "员工车辆" };

const DIRECTION_OPTIONS = [
	{ value: "1", label: "进场" },
	{ value: "2", label: "离场" },
];

const RESULT_OPTIONS = [
	{ value: "1", label: "拒绝" },
	{ value: "2", label: "放行" },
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

const normLog = (r: VehicleLogRow): VehicleLogRow => ({
	...r,
	id: Number(r.id),
	order_no: cleanText(r.order_no),
	order_type: Number(r.order_type),
	plate_no: cleanText(r.plate_no),
	vehicle_type: cleanText(r.vehicle_type),
	vehicle_color: cleanText(r.vehicle_color),
	driver_name: cleanText(r.driver_name),
	driver_phone: cleanText(r.driver_phone),
	companion_count: Number(r.companion_count),
	region_id: Number(r.region_id),
	region_name: cleanText(r.region_name),
	direction: Number(r.direction),
	pass_ts: Number(r.pass_ts),
	verify_result: Number(r.verify_result),
	device_sn: cleanText(r.device_sn),
	remark: cleanText(r.remark),
});

export default function VehicleAccessLogsPage() {
	const [rows, setRows] = useState<VehicleLogRow[]>([]);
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
				const res = await Http.Post<ListResponse>("/admin/vehicle_access_log_list", TokenData({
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

	const columns: ColumnDef<VehicleLogRow, any>[] = [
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
			accessorKey: "pass_ts",
			header: "通行时间",
			filterFn: multiFilter,
			meta: { filterProp: "sort|date|" },
			cell: (info) => (
				<span className="tabular-nums">{fmtTime(info.getValue<number>())}</span>
			),
		},
		{
			accessorKey: "order_no",
			header: "放行单号",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: ({ row }) => (
				<span className="font-mono font-medium">
					{row.original.order_no || "-"}
				</span>
			),
		},
		{
			accessorKey: "plate_no",
			header: "车牌",
			filterFn: multiFilter,
			meta: { filterProp: "sort|text|" },
			cell: ({ row }) => (
				<span className="font-mono font-medium">{row.original.plate_no || "-"}</span>
			),
		},
		{
			accessorKey: "order_type",
			header: "类型",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: TYPE_OPTIONS },
			cell: (info) => {
				const v = info.getValue<number>();
				return v === 1 || v === 2 ? (
					<Badge
						variant="secondary"
						className={
							v === 2
								? "bg-sky-500/15 text-sky-700 dark:text-sky-400"
								: "bg-violet-500/15 text-violet-700 dark:text-violet-400"
						}
					>
						{TYPE_LABELS[v]}
					</Badge>
				) : (
					<span className="text-muted-foreground">-</span>
				);
			},
		},
		{
			accessorKey: "vehicle_type",
			header: "车型 / 颜色",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: ({ row }) => (
				<span className="text-muted-foreground">
					{[row.original.vehicle_type, row.original.vehicle_color].filter(Boolean).join(" / ") || "-"}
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
			accessorKey: "companion_count",
			header: "随车",
			filterFn: multiFilter,
			meta: { filterProp: "sort|" },
			cell: ({ row }) => (
				<span className="text-muted-foreground tabular-nums">
					{row.original.companion_count > 0 ? `${row.original.companion_count} 人` : "-"}
				</span>
			),
		},
		{
			accessorKey: "region_name",
			header: "区域",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">
					{info.getValue<string>() || "-"}
				</span>
			),
		},
		{
			accessorKey: "direction",
			header: "方向",
			filterFn: multiFilter,
			meta: { filterProp: "radio|", radioOptions: DIRECTION_OPTIONS },
			cell: (info) => {
				const v = info.getValue<number>();
				return (
					<Badge
						variant="secondary"
						className={v === 1 ? "bg-sky-500/15 text-sky-700 dark:text-sky-400" : "bg-muted text-muted-foreground"}
					>
						{v === 1 ? "进场" : v === 2 ? "离场" : "-"}
					</Badge>
				);
			},
		},
		{
			accessorKey: "verify_result",
			header: "核验",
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
						{v === 2 ? "放行" : "拒绝"}
					</Badge>
				);
			},
		},
		{
			accessorKey: "device_sn",
			header: "设备",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground font-mono">
					{info.getValue<string>() || "-"}
				</span>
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
			: id === "pass_ts"
				? "w-40"
				: id === "order_no" || id === "plate_no"
					? "w-36"
					: id === "order_type" || id === "direction" || id === "verify_result"
						? "w-20"
						: id === "companion_count"
							? "w-16"
							: "";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<CardTitle>车辆通行记录</CardTitle>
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
										<td colSpan={13} className="h-24 text-center text-muted-foreground">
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
