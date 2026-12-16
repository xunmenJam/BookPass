import { useState } from "react";
import {
	Activity,
	ArrowUpRight,
	Bell,
	CalendarDays,
	CircleAlert,
	CircleCheck,
	ClipboardCheck,
	Home,
	Info,
	Plus,
	ShieldCheck,
	TriangleAlert,
	UserRound,
} from "lucide-react";

import { PalettePicker } from "@/components/palette-picker";
import { ThemeSwitcher } from "@/components/theme-switcher";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogMedia,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const NAV = [
	{ label: "首页", icon: Home },
	{ label: "预约", icon: CalendarDays },
	{ label: "审批", icon: ClipboardCheck },
	{ label: "我的", icon: UserRound },
] as const;

const COLORS = [
	{ css: "var(--primary)", label: "主色", hint: "品牌蓝 · 唯一强调" },
	{ css: "var(--foreground)", label: "正文", hint: "主要阅读文字" },
	{ css: "var(--muted-foreground)", label: "次级文字", hint: "说明与辅助" },
	{ css: "var(--border)", label: "描边", hint: "控件边界" },
	{ css: "var(--success)", label: "成功", hint: "通过 / 放行" },
	{ css: "var(--warning)", label: "提醒", hint: "待处理" },
	{ css: "var(--destructive)", label: "错误", hint: "驳回 / 删除" },
] as const;

const ROWS = [
	["张伟", "李娜", "待审批", "12:30"],
	["王芳", "陈刚", "已通过", "10:15"],
	["赵敏", "周涛", "已放行", "09:02"],
] as const;

function PrimaryAction() {
	return (
		<Button size="lg" className="group/button gap-3 px-2.5">
			<span className="pl-3">发起预约</span>
			<span className="flex size-9 items-center justify-center rounded-[var(--radius-control)] bg-primary-foreground/15 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover/button:translate-x-0.5 group-hover/button:scale-105">
				<ArrowUpRight className="size-4" />
			</span>
		</Button>
	);
}

export default function DemoPage() {
	const [active, setActive] = useState<string>("首页");
	const [checked, setChecked] = useState<boolean>(true);
	const [switched, setSwitched] = useState<boolean>(false);
	const [dialogResult, setDialogResult] = useState<string>("尚未操作");
	const [visitType, setVisitType] = useState<string>("");
	const [priority, setPriority] = useState<string>("中");
	const [drawerPreview, setDrawerPreview] = useState<boolean>(false);

	return (
		<div className="relative min-h-dvh">
			<div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-5 md:px-8 md:pt-8">
				<header className="surface flex h-16 items-center gap-3 rounded-[var(--radius-control)] px-4 md:px-5">
					<div className="flex size-10 items-center justify-center rounded-[var(--radius-control)] bg-primary text-primary-foreground shadow-[0_6px_16px_-6px_var(--primary)]">
						<Activity className="size-5" strokeWidth={1.6} />
					</div>
					<div className="min-w-0 flex-1">
						<p className="truncate text-base font-semibold tracking-[-0.02em]">预约通</p>
						<p className="hidden truncate text-xs text-muted-foreground sm:block">组件与配色 · 自适应 Web / 公众号 H5</p>
					</div>
					<Button variant="ghost" size="icon-lg" aria-label="通知" className="outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
						<Bell className="size-5" strokeWidth={1.6} aria-hidden="true" />
					</Button>
					<ThemeSwitcher />
				</header>

				<div className="flex gap-8 py-10 md:py-16">
					<aside className="hidden w-44 shrink-0 md:block">
						<nav className="sticky top-10 flex flex-col gap-1.5">
							<span className="mb-3 px-3 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">导航</span>
							{NAV.map((item) => {
								const isActive = active === item.label;
								return (
									<button
										key={item.label}
										type="button"
										onClick={() => setActive(item.label)}
										aria-current={isActive ? "page" : undefined}
										className={`group relative flex h-12 items-center gap-3 rounded-[var(--radius-control)] px-2.5 text-sm font-medium outline-none transition-[background-color,color] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
											isActive
												? "surface bg-primary/8 text-primary"
												: "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
										}`}
									>
										{isActive && (
											<span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-[var(--radius-control)] bg-primary" aria-hidden="true" />
										)}
										<span
											className={`flex size-8 items-center justify-center rounded-[var(--radius-control)] transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
												isActive ? "bg-primary/12" : "bg-muted/50 group-hover:bg-muted"
											}`}
										>
											<item.icon className="size-[18px]" strokeWidth={isActive ? 1.9 : 1.6} aria-hidden="true" />
										</span>
										{item.label}
									</button>
								);
							})}
							<Separator className="my-5" />
							<div className="flex items-center gap-2 px-3 text-xs text-muted-foreground">
								<ShieldCheck className="size-4" strokeWidth={1.6} aria-hidden="true" />
								安全通行 · v0.1
							</div>
						</nav>
					</aside>

					<main className="min-w-0 flex-1 space-y-14 pb-28 md:space-y-20 md:pb-16">
						<section className="space-y-5">
							<Badge variant="outline" className="tracking-[0.18em] text-[10px] uppercase">
								Design System
							</Badge>
							<h1 className="max-w-2xl text-3xl leading-[1.15] font-semibold tracking-[-0.025em] text-balance md:text-5xl">
								克制的界面，<br className="hidden sm:block" />
								从容的预约体验
							</h1>
							<p className="max-w-xl text-[15px] leading-relaxed text-muted-foreground">
								以柔和的层次、真实的字体与唯一的强调色构建。移动端单列、桌面端多列，同一套 token 贯穿明暗两种主题。
							</p>
							<div className="flex flex-wrap items-center gap-4 pt-2">
								<PrimaryAction />
								<Button variant="ghost" className="text-muted-foreground">
									查看组件说明
								</Button>
							</div>
						</section>

						<section className="space-y-6">
							<div className="space-y-1.5">
								<h2 className="text-xl font-semibold md:text-2xl">基础组件</h2>
								<p className="text-sm text-muted-foreground">按钮、徽章、表单与选择状态</p>
							</div>
							<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
								<Card>
									<CardHeader>
										<CardTitle>按钮</CardTitle>
										<CardDescription>主操作唯一，其余次级或静默</CardDescription>
									</CardHeader>
									<CardContent className="flex flex-wrap items-center gap-2.5">
										<Button>主要按钮</Button>
										<Button variant="secondary">次要按钮</Button>
										<Button variant="outline">描边按钮</Button>
										<Button variant="ghost">静默按钮</Button>
									</CardContent>
									<CardContent className="flex flex-wrap items-center gap-2.5 pt-0">
										<Button size="sm">小号</Button>
										<Button size="lg">大号</Button>
										<Button size="icon" aria-label="新增" >
											<Plus className="size-4" strokeWidth={1.6} aria-hidden="true" />
										</Button>
										<Button disabled>禁用</Button>
									</CardContent>
								</Card>

								<Card>
									<CardHeader>
										<CardTitle>状态按钮</CardTitle>
										<CardDescription>一般 · 成功 · 警告 · 失败</CardDescription>
									</CardHeader>
									<CardContent className="flex flex-wrap items-center gap-2.5">
										<Button variant="normal">一般</Button>
										<Button variant="success">成功</Button>
										<Button variant="warning">警告</Button>
										<Button variant="failure">失败</Button>
									</CardContent>
								</Card>

								<Card>
									<CardHeader>
										<CardTitle>状态标记</CardTitle>
										<CardDescription>颜色只承载语义，不做装饰</CardDescription>
									</CardHeader>
									<CardContent className="flex flex-wrap gap-2">
										<Badge variant="normal"><Info strokeWidth={1.6} aria-hidden="true" />一般</Badge>
										<Badge variant="success"><CircleCheck strokeWidth={1.6} aria-hidden="true" />成功</Badge>
										<Badge variant="warning"><TriangleAlert strokeWidth={1.6} aria-hidden="true" />警告</Badge>
										<Badge variant="failure"><CircleAlert strokeWidth={1.6} aria-hidden="true" />失败</Badge>
									</CardContent>
								</Card>

								<Card>
									<CardHeader>
										<CardTitle>表单控件</CardTitle>
										<CardDescription>16px 输入字号，避免 iOS 聚焦缩放</CardDescription>
									</CardHeader>
									<CardContent className="space-y-4">
										<div className="space-y-2">
											<Label htmlFor="demo-name">访客姓名</Label>
											<Input id="demo-name" placeholder="请输入姓名" />
										</div>
										<div className="space-y-2">
											<Label>拜访类型</Label>
											<Select value={visitType} onValueChange={setVisitType}>
												<SelectTrigger className="w-full" aria-label="拜访类型">
													<SelectValue placeholder="请选择类型" />
												</SelectTrigger>
												<SelectContent>
													{["商务洽谈", "技术交流", "面试", "参观访问"].map((t) => (
														<SelectItem key={t} value={t}>{t}</SelectItem>
													))}
												</SelectContent>
											</Select>
										</div>
										<div className="space-y-2">
											<Label htmlFor="demo-remark">备注</Label>
											<Textarea id="demo-remark" placeholder="请输入备注" rows={2} />
										</div>
									</CardContent>
								</Card>

								<Card>
									<CardHeader>
										<CardTitle>选择状态</CardTitle>
										<CardDescription>足触控区域，清晰的选中反馈</CardDescription>
									</CardHeader>
									<CardContent className="space-y-3">
										<label className="flex min-h-11 items-center gap-3 text-sm">
											<Checkbox checked={checked} onCheckedChange={(value) => setChecked(value === true)} />
											已阅读并同意访问须知
										</label>
										<Separator />
										<label className="flex min-h-11 items-center justify-between gap-3 text-sm">
											接收审批结果通知
											<Switch checked={switched} onCheckedChange={setSwitched} />
										</label>
										<Separator />
										<div className="space-y-2">
											<Label>优先级</Label>
											<RadioGroup value={priority} onValueChange={setPriority} className="flex flex-wrap gap-x-5 gap-y-2">
												{["高", "中", "低"].map((p) => (
													<label key={p} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
														<RadioGroupItem value={p} />
														{p}
													</label>
												))}
											</RadioGroup>
										</div>
									</CardContent>
								</Card>

								<Card className="sm:col-span-2 xl:col-span-1">
									<CardHeader>
										<CardTitle>排版尺度</CardTitle>
										<CardDescription>角色化字号 · 无衬线 · 根级抗锯齿</CardDescription>
									</CardHeader>
									<CardContent className="space-y-2 text-sm">
										<p className="text-lg font-semibold tracking-[-0.02em]">标题 18 / 600</p>
										<p className="text-[15px]">正文 15 / 400 · 行高 1.6</p>
										<p className="text-xs text-muted-foreground">辅助 12 / 400</p>
										<p className="tnum pt-1 text-xs text-muted-foreground">数字 09:02 · 1,240</p>
									</CardContent>
								</Card>
							</div>
						</section>

						<section className="space-y-6">
							<div className="space-y-1.5">
								<h2 className="text-xl font-semibold md:text-2xl">模态框</h2>
								<p className="text-sm text-muted-foreground">普通态可点背景关闭；强提醒态必须点确认</p>
							</div>
							<Card>
								<CardContent className="flex flex-wrap items-center gap-3 pt-5">
									<Dialog>
										<DialogTrigger asChild>
											<Button variant="outline">打开普通弹窗</Button>
										</DialogTrigger>
										<DialogContent>
											<DialogHeader>
												<DialogTitle>发起预约</DialogTitle>
												<DialogDescription>
													确认后进入预约填写流程。点击背景、按 Esc 或关闭按钮均可返回。
												</DialogDescription>
											</DialogHeader>
											<DialogFooter>
												<DialogClose asChild>
													<Button variant="ghost">取消</Button>
												</DialogClose>
												<DialogClose asChild>
													<Button onClick={() => setDialogResult("已确认预约")}>确认</Button>
												</DialogClose>
											</DialogFooter>
										</DialogContent>
									</Dialog>

									<AlertDialog>
										<AlertDialogTrigger asChild>
											<Button variant="outline">打开强提醒</Button>
										</AlertDialogTrigger>
										<AlertDialogContent>
											<AlertDialogHeader>
												<AlertDialogMedia>
													<CircleAlert strokeWidth={1.6} aria-hidden="true" />
												</AlertDialogMedia>
												<AlertDialogTitle>提交失败</AlertDialogTitle>
												<AlertDialogDescription>
													网络连接异常，预约未能提交。请确认后重试，点击背景不会关闭此提示。
												</AlertDialogDescription>
											</AlertDialogHeader>
											<AlertDialogFooter>
												<AlertDialogAction onClick={() => setDialogResult("已确认错误提示")}>
													确认
												</AlertDialogAction>
											</AlertDialogFooter>
										</AlertDialogContent>
									</AlertDialog>

									<span className="tnum w-full text-xs text-muted-foreground">最近操作：{dialogResult}</span>
								</CardContent>
							</Card>
						</section>

						<section className="space-y-6">
							<div className="space-y-1.5">
								<h2 className="text-xl font-semibold md:text-2xl">高级表单</h2>
								<p className="text-sm text-muted-foreground">手风琴收纳选项；抽屉提交前预览</p>
							</div>
							<div className="grid gap-5 md:grid-cols-2">
								<Card>
									<CardHeader>
										<CardTitle>手风琴</CardTitle>
										<CardDescription>折叠收纳次要选项</CardDescription>
									</CardHeader>
									<CardContent>
										<Accordion type="single" collapsible className="rounded-[var(--radius-control)] bg-muted/40 px-4">
											<AccordionItem value="advanced" className="border-b-0">
												<AccordionTrigger className="text-sm">高级选项</AccordionTrigger>
												<AccordionContent className="space-y-3">
													<div className="space-y-2">
														<Label>优先级</Label>
														<RadioGroup value={priority} onValueChange={setPriority} className="flex gap-5">
															{["高", "中", "低"].map((p) => (
																<label key={p} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
																	<RadioGroupItem value={p} />{p}
																</label>
															))}
														</RadioGroup>
													</div>
													<div className="space-y-2">
														<Label htmlFor="demo-tag">标签</Label>
														<Input id="demo-tag" placeholder="自定义标签（选填）" />
													</div>
												</AccordionContent>
											</AccordionItem>
										</Accordion>
									</CardContent>
								</Card>

								<Card>
									<CardHeader>
										<CardTitle>抽屉</CardTitle>
										<CardDescription>提交前的确认预览</CardDescription>
									</CardHeader>
									<CardContent className="space-y-3">
										<p className="text-sm text-muted-foreground">填写信息后，用抽屉展示核对内容，避免打断当前流程。</p>
										<Drawer open={drawerPreview} onOpenChange={setDrawerPreview}>
											<DrawerTrigger asChild>
												<Button variant="outline">预览提交内容</Button>
											</DrawerTrigger>
											<DrawerContent>
												<div className="mx-auto w-full max-w-md">
													<DrawerHeader>
														<DrawerTitle>确认提交</DrawerTitle>
														<DrawerDescription>请核对以下访客单信息</DrawerDescription>
													</DrawerHeader>
													<dl className="space-y-2 px-4 text-sm">
														{[
															["拜访类型", visitType || "未选择"],
															["优先级", priority],
															["通知", switched ? "开启" : "关闭"],
														].map(([k, v]) => (
															<div key={k} className="flex gap-3">
																<dt className="w-20 shrink-0 text-muted-foreground">{k}</dt>
																<dd className="min-w-0 flex-1 break-words">{v}</dd>
															</div>
														))}
													</dl>
													<DrawerFooter>
														<Button onClick={() => { setDrawerPreview(false); setDialogResult("已提交表单"); }}>
															确认提交
														</Button>
														<DrawerClose asChild>
															<Button variant="outline">返回修改</Button>
														</DrawerClose>
													</DrawerFooter>
												</div>
											</DrawerContent>
										</Drawer>
									</CardContent>
								</Card>
							</div>
						</section>

						<section className="space-y-6">
							<div className="space-y-1.5">
								<h2 className="text-xl font-semibold md:text-2xl">配色方案</h2>
								<p className="text-sm text-muted-foreground">一套角色 token，明暗独立；蓝是唯一强调色</p>
							</div>
							<div className="surface-raised rounded-[var(--radius-control)] p-1.5">
								<div className="grid gap-2 rounded-[var(--radius-control)] bg-card p-4 sm:grid-cols-2">
									{COLORS.map((color) => (
										<div key={color.label} className="flex items-center gap-3 rounded-[var(--radius-control)] bg-muted/40 px-3 py-3">
											<span
												className="size-9 shrink-0 rounded-[var(--radius-control)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
												style={{ backgroundColor: color.css }}
											/>
											<span className="min-w-0">
												<span className="block text-sm font-medium">{color.label}</span>
												<span className="block truncate text-xs text-muted-foreground">{color.hint}</span>
											</span>
										</div>
									))}
								</div>
							</div>
							<div className="space-y-3">
								<div className="space-y-1">
									<h3 className="text-base font-semibold">预定义配色表 · 即时预览</h3>
									<p className="text-xs text-muted-foreground">来自 ui-ux-pro-max 的 194 套配色表，挑一套直接看效果</p>
								</div>
								<PalettePicker />
							</div>
						</section>

						<section className="space-y-6">
							<div className="space-y-1.5">
								<h2 className="text-xl font-semibold md:text-2xl">数据表格</h2>
								<p className="text-sm text-muted-foreground">窄屏横向滚动，保留完整信息</p>
							</div>
							<Card>
								<CardContent className="overflow-x-auto pt-5">
									<Table className="min-w-[480px]">
										<TableHeader>
											<TableRow>
												<TableHead>访客</TableHead>
												<TableHead>接待人</TableHead>
												<TableHead>状态</TableHead>
												<TableHead>时间</TableHead>
												<TableHead className="text-right">操作</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{ROWS.map((row) => (
												<TableRow key={row[0]}>
													<TableCell className="font-medium">{row[0]}</TableCell>
													<TableCell>{row[1]}</TableCell>
													<TableCell><Badge variant="outline">{row[2]}</Badge></TableCell>
													<TableCell className="tnum text-muted-foreground">{row[3]}</TableCell>
													<TableCell className="text-right">
														<Button variant="ghost" size="sm" className="text-primary">
															查看
															<ArrowUpRight className="size-4" strokeWidth={1.6} />
														</Button>
													</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
								</CardContent>
							</Card>
						</section>
					</main>
				</div>
			</div>

			<nav aria-label="主导航" className="safe-bottom surface-raised fixed inset-x-3 bottom-3 z-20 flex gap-1 rounded-[var(--radius-control)] bg-card/92 backdrop-blur-xl md:hidden">
				{NAV.map((item) => {
					const isActive = active === item.label;
					return (
						<button
							key={item.label}
							type="button"
							onClick={() => setActive(item.label)}
							aria-current={isActive ? "page" : undefined}
							className={`rounded-[var(--radius-control)] flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs outline-none transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
								isActive ? "text-primary" : "text-muted-foreground"
							}`}
						>
							<span
								className={`flex size-8 items-center justify-center rounded-[var(--radius-control)] transition-colors duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
									isActive ? "bg-primary/12" : ""
								}`}
							>
								<item.icon className="size-5" strokeWidth={isActive ? 1.9 : 1.6} aria-hidden="true" />
							</span>
							<span className={isActive ? "font-semibold" : ""}>{item.label}</span>
						</button>
					);
				})}
			</nav>
		</div>
	);
}
