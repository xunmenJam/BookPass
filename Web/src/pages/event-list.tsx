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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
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
	submit: number;
	_data: string;
	_reply: string;
	created_ts: number;
}

interface ListResponse {
	code?: number;
	list?: EventRow[];
	page?: { pageSize?: number; total?: number };
}

const PAGE_SIZE = 30;

const MODE_LABELS: Record<number, string> = {
	0: "系统事件",
	10: "员工事件",
	20: "预约事件",
	30: "车辆预约",
	40: "账号安全",
};

const DIRECTION_LABELS: Record<number, string> = {
	0: "未知",
	1: "入场",
	2: "出场",
	3: "审批通过",
	4: "审批不通过",
	5: "超时进入",
	6: "超时离开",
	7: "短信发送",
	8: "员工绑定",
	9: "员工解绑",
};

const SUBMIT_LABELS: Record<number, { label: string; variant: "secondary" | "default" | "destructive" | "outline" }> = {
	0: { label: "不投递", variant: "secondary" },
	1: { label: "等待投递", variant: "default" },
	2: { label: "已投递", variant: "outline" },
	3: { label: "投递失败", variant: "destructive" },
	4: { label: "已回收", variant: "secondary" },
	5: { label: "归档", variant: "outline" },
};

const fmtTime = (ts: number) => {
	if (!ts) return "";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

export default function EventListPage() {
	const [rows, setRows] = useState<EventRow[]>([]);
	const [total, setTotal] = useState(0);
	const [current, setCurrent] = useState(1);
	const [pageCount, setPageCount] = useState(1);
	const [loading, setLoading] = useState(false);
	const [sorting, setSorting] = useState<SortingState>([
		{ id: "created_ts", desc: true },
	]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [detail, setDetail] = useState<EventRow | null>(null);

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
			meta: { filterProp: "text|" },
			cell: (info) => <span className="font-medium">{info.getValue<string>()}</span>,
		},
		{
			accessorKey: "mode",
			header: "类型",
			filterFn: multiFilter,
			meta: {
				filterProp: "radio|",
				radioOptions: Object.entries(MODE_LABELS).map(([value, label]) => ({ value, label })),
			},
			cell: (info) => (
				<span className="text-muted-foreground">
					{MODE_LABELS[info.getValue<number>()] ?? info.getValue<number>()}
				</span>
			),
		},
		{
			accessorKey: "direction",
			header: "方向",
			filterFn: multiFilter,
			meta: {
				filterProp: "radio|",
				radioOptions: Object.entries(DIRECTION_LABELS).map(([value, label]) => ({ value, label })),
			},
			cell: (info) => (
				<span className="text-muted-foreground">
					{DIRECTION_LABELS[info.getValue<number>()] ?? info.getValue<number>()}
				</span>
			),
		},
		{
			accessorKey: "location",
			header: "位置",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => (
				<span className="text-muted-foreground">{info.getValue<string>() || "-"}</span>
			),
		},
		{
			accessorKey: "submit",
			header: "投递状态",
			filterFn: multiFilter,
			meta: {
				filterProp: "radio|",
				radioOptions: Object.entries(SUBMIT_LABELS).map(([value, v]) => ({ value, label: v.label })),
			},
			cell: (info) => {
				const s = SUBMIT_LABELS[info.getValue<number>()];
				return s ? <Badge variant={s.variant} className="text-xs">{s.label}</Badge> : "-";
			},
		},
		{
			accessorKey: "description",
			header: "描述",
			filterFn: multiFilter,
			meta: { filterProp: "text|" },
			cell: (info) => {
				const text = info.getValue<string>() || "-";
				return (
					<div className="max-w-[420px] truncate" title={text}>
						<span className="text-muted-foreground">{text}</span>
					</div>
				);
			},
		},
		{
			accessorKey: "created_ts",
			header: "时间",
			filterFn: multiFilter,
			meta: { filterProp: "sort|date|" },
			cell: (info) => (
				<span className="text-muted-foreground tabular-nums">{fmtTime(info.getValue<number>())}</span>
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
		id === "id" ? "w-16" : id === "event_name" ? "w-40" : id === "submit" ? "w-24" : id === "created_ts" ? "w-40" : "";

	return (
		<Card className="min-w-0 gap-0">
			<CardHeader>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<CardTitle>事件列表</CardTitle>
					<Button variant="outline" size="sm" disabled={loading} onClick={() => load(current)}>
						<RefreshCw /> 刷新
					</Button>
				</div>
			</CardHeader>
			<CardContent className="min-w-0 p-0">
				<TableColumnFilterGroup>
					<div className="max-h-[62vh] overflow-auto">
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
														: flexRender(header.column.columnDef.header, header.getContext())}
													{header.column.columnDef.meta?.filterProp && (
														<TableColumnFilter
															column={header.column}
															filterProp={header.column.columnDef.meta?.filterProp}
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
									<tr
										key={row.id}
										className="group cursor-pointer border-b transition-colors hover:bg-muted/40"
										onClick={() => setDetail(row.original)}
									>
										{row.getVisibleCells().map((cell) => (
											<td key={cell.id} className="p-2 px-3 align-top">
												{flexRender(cell.column.columnDef.cell, cell.getContext())}
											</td>
										))}
									</tr>
								))}
								{loading && (
									<tr>
										<td colSpan={8} className="h-16 text-center text-muted-foreground">
											加载中…
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
				</TableColumnFilterGroup>

				{ }
				<div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
					<span>共 {total} 条 · 第 {current}/{pageCount} 页</span>
					<div className="flex items-center gap-1">
						<Button variant="outline" size="sm" disabled={current <= 1 || loading} onClick={() => load(current - 1)}>
							<ChevronLeft /> 上一页
						</Button>
						<Button variant="outline" size="sm" disabled={current >= pageCount || loading} onClick={() => load(current + 1)}>
							下一页 <ChevronRight />
						</Button>
					</div>
				</div>
			</CardContent>

			{ }
			<Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
				<DialogContent className="max-w-lg">
					<DialogHeader>
						<DialogTitle>事件详情 #{detail?.id}</DialogTitle>
						<DialogDescription>
							{detail ? `${MODE_LABELS[detail.mode] ?? detail.mode} · ${fmtTime(detail.created_ts)}` : ""}
						</DialogDescription>
					</DialogHeader>
					{detail && (
						<div className="space-y-3 text-sm">
							<div className="grid grid-cols-[80px_1fr] gap-y-2">
								<span className="text-muted-foreground">事件名称</span>
								<span>{detail.event_name}</span>
								<span className="text-muted-foreground">方向</span>
								<span>{DIRECTION_LABELS[detail.direction] ?? detail.direction}</span>
								<span className="text-muted-foreground">位置</span>
								<span>{detail.location || "-"}</span>
								<span className="text-muted-foreground">IP</span>
								<span className="tabular-nums">{detail.ip || "-"}</span>
								<span className="text-muted-foreground">描述</span>
								<span>{detail.description || "-"}</span>
							</div>
							<div className="space-y-1">
								<div className="text-xs font-medium text-muted-foreground">投递数据 _data</div>
								<pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-xs whitespace-pre-wrap">
									{detail._data ? (() => { try { return JSON.stringify(JSON.parse(detail._data), null, 2); } catch { return detail._data; } })() : "（无）"}
								</pre>
							</div>
							<div className="space-y-1">
								<div className="text-xs font-medium text-muted-foreground">投递回复 _reply</div>
								<pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-xs whitespace-pre-wrap">
									{detail._reply ? (() => { try { return JSON.stringify(JSON.parse(detail._reply), null, 2); } catch { return detail._reply; } })() : "（无）"}
								</pre>
							</div>
						</div>
					)}
				</DialogContent>
			</Dialog>
		</Card>
	);
}

