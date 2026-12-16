import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type {
	ColumnDef,
	SortingState,
} from "@tanstack/react-table";
import {
	flexRender,
	getCoreRowModel,
	getFilteredRowModel,
	getSortedRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

import { DebugFab } from "@/components/debug-fab";
import { ThemeMenu } from "@/components/theme-switcher";
import { PopupPicker, type PickerRecord, type PickerSearch } from "@/components/popup-picker";
import {
	multiFilter,
	TableColumnFilter,
	TableColumnFilterGroup,
} from "@/components/table-column-filter";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Upload, type UploadFile } from "@/components/upload";
import {
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";


type Employee = {
	id: number;
	name: string;
	dept: string;
	role: string;
	status: string;
	joined: string;
};

const EMPLOYEE_ROWS: Employee[] = [
	{
		id: 1,
		name: "张伟",
		dept: "研发部",
		role: "前端工程师",
		status: "在职",
		joined: "2021-03-15",
	},
	{
		id: 2,
		name: "李娜",
		dept: "人事部",
		role: "人事专员",
		status: "在职",
		joined: "2020-07-01",
	},
	{
		id: 3,
		name: "王强",
		dept: "研发部",
		role: "后端工程师",
		status: "试用期",
		joined: "2024-11-20",
	},
	{
		id: 4,
		name: "赵敏",
		dept: "财务部",
		role: "会计",
		status: "在职",
		joined: "2019-05-18",
	},
	{
		id: 5,
		name: "刘洋",
		dept: "运营部",
		role: "运营经理",
		status: "离职",
		joined: "2018-09-10",
	},
	{
		id: 6,
		name: "陈晨",
		dept: "研发部",
		role: "测试工程师",
		status: "在职",
		joined: "2022-02-28",
	},
	{
		id: 7,
		name: "孙悦",
		dept: "市场部",
		role: "市场专员",
		status: "试用期",
		joined: "2025-01-06",
	},
	{
		id: 8,
		name: "周杰",
		dept: "人事部",
		role: "招聘主管",
		status: "在职",
		joined: "2021-08-23",
	},
	{
		id: 9,
		name: "吴磊",
		dept: "运营部",
		role: "活动策划",
		status: "在职",
		joined: "2023-04-03",
	},
	{
		id: 10,
		name: "郑爽",
		dept: "财务部",
		role: "出纳",
		status: "离职",
		joined: "2020-12-14",
	},
];

const PICKER_POOL: PickerRecord[] = EMPLOYEE_ROWS.map(({ id, name, dept }) => ({
	id,
	name,
	dept,
}));

const fetchEmployees = (s: PickerSearch) =>
	new Promise<PickerRecord[]>((resolve) =>
		setTimeout(() => {
			let rows = [...PICKER_POOL];
			for (const [k, v] of Object.entries(s.like ?? {})) {
				rows = rows.filter((r) =>
					String(r[k] ?? "").toLowerCase().includes(String(v).toLowerCase()),
				);
			}
			for (const [k, w] of Object.entries(s.where ?? {})) {
				if (w.startsWith("#")) {
					const m = /^#(\d+)#(\d+)$/.exec(w);
					if (m) {
						rows = rows.filter((r) => {
							const t = Date.parse(String(r[k] ?? ""));
							if (Number.isNaN(t)) return false;
							const sec = t / 1000;
							return sec >= Number(m[1]) && sec <= Number(m[2]) + 86399;
						});
					}
				} else {
					const arr = w.split(",").filter(Boolean);
					if (arr.length > 0) {
						rows = rows.filter((r) => arr.includes(String(r[k] ?? "")));
					}
				}
			}
			for (const [k, dir] of Object.entries(s.sort ?? {})) {
				rows.sort((a, b) => {
					const av = String(a[k] ?? "");
					const bv = String(b[k] ?? "");
					return dir === "asc" ? av.localeCompare(bv, "zh") : bv.localeCompare(av, "zh");
				});
			}
			resolve(rows);
		}, 300),
	);


function SectionCard({
	title,
	desc,
	children,
}: {
	title: string;
	desc?: string;
	children: React.ReactNode;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base">{title}</CardTitle>
				{desc && <CardDescription>{desc}</CardDescription>}
			</CardHeader>
			<CardContent>{children}</CardContent>
		</Card>
	);
}

export default function DemoPage() {
	return (
		<div className="min-h-svh bg-background">
			<div className="mx-auto max-w-5xl space-y-6 p-6 md:p-10">
				<header className="space-y-1">
					<div className="flex flex-wrap items-center gap-3">
						<h1 className="text-2xl font-bold tracking-tight">组件 Demo</h1>
						<Button asChild variant="ghost" size="sm">
							<Link to="/">
								<ArrowLeft className="size-4" /> 返回登录页
							</Link>
						</Button>
						<ThemeMenu className="ml-auto" />
					</div>
					<p className="text-sm text-muted-foreground">
						重构基座组件预览；后续 EmployeeTable / 动态表单在此基座上扩展。
					</p>
				</header>

				<SectionCard title="Button 按钮" desc="variant × size 全量展示">
					<ButtonDemo />
				</SectionCard>

				<div className="grid gap-6 md:grid-cols-2">
					<SectionCard title="Card 卡片" desc="统计卡片示例">
						<CardDemo />
					</SectionCard>
					<SectionCard title="Dialog 弹窗" desc="表单内容 + 确认/取消">
						<DialogDemo />
					</SectionCard>
				</div>

				<div className="grid gap-6 md:grid-cols-2">
					<SectionCard title="AlertDialog 警告弹窗" desc="不可逆操作的二次确认">
						<AlertDialogDemo />
					</SectionCard>
					<SectionCard title="Checkbox 复选" desc="受控勾选">
						<CheckboxDemo />
					</SectionCard>
				</div>

				<SectionCard
					title="弹窗选择器（shadcn 版 TablePicker）"
					desc="对齐旧版 TablePicker：列头筛选表格 + 行选中 + onChange(keys, records)，demo 用 mock 数据源"
				>
					<PickerDemo />
				</SectionCard>

				<SectionCard
					title="Table 表格（带筛选器）"
					desc="每列头内嵌筛选面板（对齐旧版 TableFilterDropdown）：排序/枚举/日期/文本 + 搜索/重置"
				>
					<TableDemo />
				</SectionCard>

				<SectionCard
					title="标准表单（上传 / 手风琴 / 抽屉）"
					desc="Input/Select/Textarea + Upload + Accordion 高级选项 + Drawer 提交预览；校验错误固定红"
				>
					<FormDemo />
				</SectionCard>
			</div>

			<DebugFab />
		</div>
	);
}


function ButtonDemo() {
	return (
		<div className="space-y-4">
			<div className="flex flex-wrap gap-2">
				<Button>默认</Button>
				<Button variant="secondary">次要</Button>
				<Button variant="destructive">危险</Button>
				<Button variant="outline">描边</Button>
				<Button variant="ghost">幽灵</Button>
				<Button variant="link">链接</Button>
			</div>
			<div className="flex flex-wrap items-center gap-2">
				<Button size="sm">小号</Button>
				<Button size="lg">大号</Button>
				<Button size="icon" aria-label="新增">
					<Plus className="size-4" />
				</Button>
				<Button disabled>禁用</Button>
			</div>
		</div>
	);
}


function CardDemo() {
	return (
		<Card>
			<CardHeader>
				<CardTitle>今日到访</CardTitle>
				<CardDescription>截至 10:00 的访客统计</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="text-3xl font-bold">128</div>
				<p className="text-sm text-muted-foreground">较昨日 +12%</p>
			</CardContent>
		</Card>
	);
}


function DialogDemo() {
	const [name, setName] = useState("");
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button>打开弹窗</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>新增员工</DialogTitle>
					<DialogDescription>
						填写员工基本信息，点击确定提交。
					</DialogDescription>
				</DialogHeader>
				<div className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="demo-name">姓名</Label>
						<Input
							id="demo-name"
							placeholder="请输入姓名"
							value={name}
							onChange={(e) => setName(e.target.value)}
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="demo-dept">部门</Label>
						<Input id="demo-dept" placeholder="请输入部门" />
					</div>
				</div>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">取消</Button>
					</DialogClose>
					<DialogClose asChild>
						<Button onClick={() => console.log("[demo] 提交姓名：", name)}>
							确定
						</Button>
					</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}


function AlertDialogDemo() {
	return (
		<AlertDialog>
			<AlertDialogTrigger asChild>
				<Button variant="destructive">
					<Trash2 className="size-4" /> 删除记录
				</Button>
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>确认删除？</AlertDialogTitle>
					<AlertDialogDescription>
						此操作将删除选中的 1 条记录，删除后不可恢复。
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>取消</AlertDialogCancel>
					<AlertDialogAction onClick={() => console.log("[demo] 已确认删除")}>
						确认删除
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}


function CheckboxDemo() {
	const [checked, setChecked] = useState(true);
	return (
		<div className="flex items-center gap-3">
			<Checkbox
				id="demo-check"
				checked={checked}
				onCheckedChange={(v) => setChecked(v === true)}
			/>
			<Label htmlFor="demo-check">
				启用访客照片留档（当前：{checked ? "开" : "关"}）
			</Label>
		</div>
	);
}


function PickerDemo() {
	const [single, setSingle] = useState<PickerRecord | null>(null);
	const [multi, setMulti] = useState<PickerRecord[]>([]);

	return (
		<div className="grid gap-6 md:grid-cols-2">
			<div className="space-y-2">
				<Label>单选 · 选择部门主管</Label>
				<PopupPicker
					mode="single"
					value={single?.id ?? null}
					records={single ? [single] : []}
					onChange={(_k, recs) => setSingle(recs[0] ?? null)}
					fetcher={fetchEmployees}
					displayFields={["name", "dept"]}
					headers={["姓名", "部门"]}
					description="单选模式：搜索并点选一名员工"
				/>
				{single && (
					<p className="text-sm text-muted-foreground">
						onChange keys=<code className="text-xs">{String(single.id)}</code>{" "}
						records={String(single.name)}（{String(single.dept)}）
					</p>
				)}
			</div>

			<div className="space-y-2">
				<Label>多选 · 选择项目成员</Label>
				<PopupPicker
					mode="multiple"
					value={multi.map((r) => r.id)}
					records={multi}
					onChange={(_k, recs) => setMulti(recs)}
					fetcher={fetchEmployees}
					displayFields={["name", "dept"]}
					headers={["姓名", "部门"]}
					description="多选模式：可勾选多名员工"
				/>
				{multi.length > 0 && (
					<div className="flex flex-wrap gap-1.5">
						{multi.map((r) => (
							<Badge key={r.id} variant="secondary">
								{String(r.name)}
							</Badge>
						))}
					</div>
				)}
			</div>
		</div>
	);
}


const DEPTS = ["研发部", "人事部", "财务部", "运营部", "市场部"];

function statusBadgeVariant(v: string) {
	return v === "在职" ? "default" : v === "试用期" ? "secondary" : "outline";
}

function TableDemo() {
	const [sorting, setSorting] = useState<SortingState>([]);

	const columns = useMemo<ColumnDef<Employee>[]>(
		() => [
			{
				accessorKey: "name",
				header: "姓名",
				filterFn: multiFilter,
				meta: { filterProp: "sort|text|" },
			},
			{
				accessorKey: "dept",
				header: "部门",
				filterFn: multiFilter,
				meta: {
					filterProp: "sort|checkbox|",
					checkboxOptions: DEPTS.map((d) => ({ label: d, value: d })),
				},
			},
			{
				accessorKey: "role",
				header: "职位",
				filterFn: multiFilter,
				meta: { filterProp: "text|" },
			},
			{
				accessorKey: "status",
				header: "状态",
				filterFn: multiFilter,
				meta: {
					filterProp: "checkbox|",
					checkboxOptions: [
						{ label: "在职", value: "在职" },
						{ label: "试用期", value: "试用期" },
						{ label: "离职", value: "离职" },
					],
				},
				cell: (info) => {
					const v = info.getValue<string>();
					return <Badge variant={statusBadgeVariant(v)}>{v}</Badge>;
				},
			},
			{
				accessorKey: "joined",
				header: "入职日期",
				filterFn: multiFilter,
				meta: { filterProp: "sort|date|" },
			},
		],
		[],
	);

	const table = useReactTable({
		data: EMPLOYEE_ROWS,
		columns,
		state: { sorting },
		onSortingChange: setSorting,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		filterFns: { multiFilter },
	});

	const rows = table.getRowModel().rows;

	return (
		<div className="space-y-3">
			<div className="flex justify-end">
				<span className="text-sm text-muted-foreground">共 {rows.length} 条</span>
			</div>
			{ }
			{ }
			<div className="max-h-60 overflow-y-auto rounded-md border">
			<TableColumnFilterGroup>
				<table className="w-full caption-bottom text-xs">
					{ }
					<TableHeader className="sticky top-0 z-10">
						{table.getHeaderGroups().map((hg) => (
							<TableRow key={hg.id}>
								{hg.headers.map((header) => (
									<TableHead key={header.id} className="sticky top-0 z-10 bg-primary-tint">
										<div className="flex items-center gap-1">
											{flexRender(
												header.column.columnDef.header,
												header.getContext(),
											)}
											<TableColumnFilter
												column={header.column}
												filterProp={header.column.columnDef.meta?.filterProp}
												checkboxOptions={header.column.columnDef.meta?.checkboxOptions}
												radioOptions={header.column.columnDef.meta?.radioOptions}
											/>
										</div>
									</TableHead>
								))}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{rows.length === 0 ? (
							<TableRow>
								<TableCell
									colSpan={5}
									className="h-24 text-center text-muted-foreground"
								>
									暂无匹配数据
								</TableCell>
							</TableRow>
						) : (
							rows.map((row) => (
								<TableRow key={row.id}>
									{row.getVisibleCells().map((cell) => (
										<TableCell key={cell.id}>
											{flexRender(
												cell.column.columnDef.cell,
												cell.getContext(),
											)}
										</TableCell>
									))}
								</TableRow>
							))
						)}
					</TableBody>
					</table>
				</TableColumnFilterGroup>
			</div>
		</div>
	);
}


const VISIT_TYPES = ["上门拜访", "远程会议", "现场勘查"];
const PRIORITIES = ["低", "中", "高"];
const NOTIFY_CHANNELS = ["站内消息", "短信", "邮件"];

type FormSummary = {
	title: string;
	type: string;
	remark: string;
	fileNames: string[];
	priority: string;
	notify: string[];
};

function FormDemo() {
	const [title, setTitle] = useState("");
	const [type, setType] = useState("");
	const [remark, setRemark] = useState("");
	const [files, setFiles] = useState<UploadFile[]>([]);
	const [priority, setPriority] = useState("中");
	const [notify, setNotify] = useState<string[]>(["站内消息"]);
	const [titleError, setTitleError] = useState("");
	const [preview, setPreview] = useState<FormSummary | null>(null);

	const toggleNotify = (c: string) =>
		setNotify((prev) =>
			prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
		);

	const handleSubmit = () => {
		if (!title.trim()) {
			setTitleError("请填写访客单标题");
			return;
		}
		setTitleError("");
		setPreview({
			title: title.trim(),
			type,
			remark,
			fileNames: files.map((f) => f.file.name),
			priority,
			notify,
		});
	};

	const confirmSubmit = () => {
		console.log("[demo] 标准表单提交", preview);
		setPreview(null);
	};

	return (
		<div className="grid gap-6 md:grid-cols-2">
			{ }
			<div className="space-y-4">
				<div className="space-y-1.5">
					<Label htmlFor="fm-title">
						标题 <span className="text-destructive">*</span>
					</Label>
					<Input
						id="fm-title"
						placeholder="访客单标题"
						value={title}
						onChange={(e) => {
							setTitle(e.target.value);
							if (titleError) setTitleError("");
						}}
						aria-invalid={!!titleError}
					/>
					{titleError && (
						<p className="text-xs text-destructive" role="alert">
							{titleError}
						</p>
					)}
				</div>

				<div className="space-y-1.5">
					<Label>拜访类型</Label>
					<Select value={type} onValueChange={setType}>
						<SelectTrigger className="w-full">
							<SelectValue placeholder="请选择类型" />
						</SelectTrigger>
						<SelectContent>
							{VISIT_TYPES.map((t) => (
								<SelectItem key={t} value={t}>
									{t}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="space-y-1.5">
					<Label htmlFor="fm-remark">备注</Label>
					<Textarea
						id="fm-remark"
						rows={3}
						placeholder="补充说明（选填）"
						value={remark}
						onChange={(e) => setRemark(e.target.value)}
					/>
				</div>

				<div className="space-y-1.5">
					<Label>附件</Label>
					<Upload
						multiple
						maxCount={5}
						accept="image/*,.pdf,.docx,.xlsx"
						value={files}
						onChange={setFiles}
						onReject={(r) => console.log("[demo] 上传拒绝:", r)}
					/>
				</div>
			</div>

			{ }
			<div className="space-y-4">
				<Accordion type="single" collapsible className="rounded-lg border px-4">
					<AccordionItem value="advanced" className="border-b-0">
						<AccordionTrigger>高级选项</AccordionTrigger>
						<AccordionContent className="space-y-4">
							<div className="space-y-1.5">
								<Label>优先级</Label>
								<div className="flex gap-4">
									{PRIORITIES.map((p) => (
										<label
											key={p}
											className="flex cursor-pointer items-center gap-1.5 text-sm"
										>
											<input
												type="radio"
												name="fm-priority"
												checked={priority === p}
												onChange={() => setPriority(p)}
												className="accent-primary"
											/>
											{p}
										</label>
									))}
								</div>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="fm-tag">标签</Label>
								<Input id="fm-tag" placeholder="自定义标签（选填）" />
							</div>
						</AccordionContent>
					</AccordionItem>
				</Accordion>

				<div className="space-y-1.5">
					<Label>提交后通知方式</Label>
					<div className="flex flex-wrap gap-4">
						{NOTIFY_CHANNELS.map((c) => (
							<label
								key={c}
								className="flex cursor-pointer items-center gap-2 text-sm"
							>
								<Checkbox
									checked={notify.includes(c)}
									onCheckedChange={() => toggleNotify(c)}
								/>
								{c}
							</label>
						))}
					</div>
				</div>

				<Button onClick={handleSubmit} className="w-full">
					预览并提交
				</Button>
			</div>

			{ }
			<Drawer open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
				<DrawerContent>
					<div className="mx-auto w-full max-w-md">
						<DrawerHeader>
							<DrawerTitle>确认提交</DrawerTitle>
							<DrawerDescription>请核对以下访客单信息</DrawerDescription>
						</DrawerHeader>
						{preview && (
							<dl className="space-y-2 px-4 text-sm">
								{[
									["标题", preview.title],
									["拜访类型", preview.type || "未选择"],
									["备注", preview.remark || "无"],
									["优先级", preview.priority],
									["附件", preview.fileNames.join("、") || "无"],
									["通知方式", preview.notify.join("、") || "无"],
								].map(([k, v]) => (
									<div key={k} className="flex gap-3">
										<dt className="w-16 shrink-0 text-muted-foreground">{k}</dt>
										<dd className="min-w-0 flex-1 break-words">{v}</dd>
									</div>
								))}
							</dl>
						)}
						<DrawerFooter>
							<Button onClick={confirmSubmit}>确认提交</Button>
							<DrawerClose asChild>
								<Button variant="outline">返回修改</Button>
							</DrawerClose>
						</DrawerFooter>
					</div>
				</DrawerContent>
			</Drawer>
		</div>
	);
}
