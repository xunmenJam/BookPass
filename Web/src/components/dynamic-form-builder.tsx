import * as React from "react";
import { cn } from "cn";
import {
	ArrowDownUp,
	Braces,
	ChevronDown,
	Eye,
	EyeOff,
	Plus,
	Table2,
	Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";


export const FIELD_TYPE_OPTIONS = [
	{ label: "单行文本", value: "Input" },
	{ label: "多行文本", value: "TextArea" },
	{ label: "数字输入", value: "InputNumber" },
	{ label: "下拉选择", value: "Select" },
	{ label: "单选框", value: "Radio" },
	{ label: "多选框", value: "Checkbox" },
	{ label: "日期选择", value: "DatePicker" },
	{ label: "日期时间", value: "DateTimePicker" },
	{ label: "开关", value: "Switch" },
	{ label: "图片上传", value: "ImageUpload" },
	{ label: "表格", value: "Table" },
] as const;

export type FieldType = (typeof FIELD_TYPE_OPTIONS)[number]["value"];

export interface FormFieldOption {
	label: string;
	value: string;
}

export interface FormField {
	key: string;
	label: string;
	name: string;
	type: FieldType;
	required: boolean;
	placeholder: string;
	options: FormFieldOption[];
	default_value: string;
	max_length: string;
	description: string;
		columns?: FormField[];
		max_rows?: string;
}

export const typeLabel = (t: string) =>
	FIELD_TYPE_OPTIONS.find((o) => o.value === t)?.label ?? t;

export const parseFormFields = (json: string): FormField[] => {
	if (!json) return [];
	try {
		const v = JSON.parse(json);
		if (!Array.isArray(v)) return [];
		return v.map((f: Record<string, unknown>) => ({
			key: String(f.key ?? `field_${Math.random().toString(36).slice(2)}`),
			label: String(f.label ?? ""),
			name: String(f.name ?? "") || String(f.key ?? ""),
			type: (String(f.type ?? "Input") as FieldType),
			required: Boolean(f.required),
			placeholder: String(f.placeholder ?? ""),
			options: Array.isArray(f.options)
				? f.options.map((o: Record<string, unknown>) => ({
						label: String(o.label ?? ""),
						value: String(o.value ?? ""),
					}))
				: [],
			default_value: String(f.default_value ?? ""),
			max_length: String(f.max_length ?? ""),
			description: String(f.description ?? ""),
			columns: Array.isArray(f.columns) ? parseFormFields(JSON.stringify(f.columns)) : [],
			max_rows: String(f.max_rows ?? ""),
		}));
	} catch {
		return [];
	}
};

export const stringifyFormFields = (fields: FormField[]): string =>
	JSON.stringify(fields, null, 2);

const randName = () =>
	`${Array.from({ length: 3 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("")}${Date.now()}`;

const emptyField = (): FormField => ({
	key: `field_${Date.now()}`,
	name: randName(),
	label: "",
	type: "Input",
	required: false,
	placeholder: "",
	options: [],
	default_value: "",
	max_length: "",
	description: "",
	columns: [],
	max_rows: "",
});


function PreviewField({ field }: { field: FormField }) {
	const label = field.label || field.name || "未命名字段";
	const hint = field.description || "";
	const wrap = (node: React.ReactNode) => (
		<div className="space-y-1.5">
			<Label className="text-xs">
				{label}
				{field.required && <span className="ml-0.5 text-destructive">*</span>}
			</Label>
			{node}
			{hint && <p className="text-xs text-muted-foreground">{hint}</p>}
		</div>
	);
	switch (field.type) {
		case "TextArea":
			return wrap(<Textarea rows={3} placeholder={field.placeholder} />);
		case "InputNumber":
			return wrap(
				<Input type="number" placeholder={field.placeholder} />,
			);
		case "Select":
			return wrap(
				<Select>
					<SelectTrigger>
						<SelectValue placeholder={field.placeholder || "请选择"} />
					</SelectTrigger>
					<SelectContent>
						{field.options
							.filter((o) => o.label || o.value)
							.map((o, i) => (
								<SelectItem key={i} value={o.value || o.label}>
									{o.label || o.value}
								</SelectItem>
							))}
					</SelectContent>
				</Select>,
			);
		case "Radio":
			return wrap(
				<RadioGroup>
					{field.options
						.filter((o) => o.label || o.value)
						.map((o, i) => (
							<div key={i} className="flex items-center gap-2">
								<RadioGroupItem value={o.value || o.label} id={`${field.key}-${i}`} />
								<Label htmlFor={`${field.key}-${i}`} className="font-normal">
									{o.label || o.value}
								</Label>
							</div>
						))}
				</RadioGroup>,
			);
		case "Checkbox":
			return wrap(
				<label className="flex items-center gap-2 font-normal">
					<Checkbox />
					<span className="text-xs">{field.placeholder || label}</span>
				</label>,
			);
		case "DatePicker":
			return wrap(<Input type="date" placeholder={field.placeholder} />);
		case "DateTimePicker":
			return wrap(
				<Input type="datetime-local" placeholder={field.placeholder} />,
			);
		case "Switch":
			return wrap(
				<label className="flex items-center gap-2 font-normal">
					<Switch />
					<span className="text-xs">{field.placeholder || label}</span>
				</label>,
			);
		case "ImageUpload":
			return wrap(
				<div className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
					图片上传（访客端渲染）
				</div>,
			);
		case "Table":
			return wrap(
				<div className="space-y-1.5">
					<div className="overflow-x-auto rounded-md border">
										<table className="w-full text-xs">
												<thead>
														<tr className="border-b bg-muted/50">
																{(field.columns ?? []).length > 0 ? (
																		(field.columns ?? []).map((c, i) => (
																						<th key={c.key || i} className="whitespace-nowrap px-2 py-1.5 text-left font-medium">
																								{c.label || c.name || `列${i + 1}`}
																										{c.required && <span className="ml-0.5 text-destructive">*</span>}
																								</th>
																		))
																) : (
																		<th className="px-2 py-3 text-center text-muted-foreground">未配置列</th>
																)}
														</tr>
												</thead>
												<tbody>
														<tr>
																<td
																		colSpan={Math.max((field.columns ?? []).length, 1)}
																		className="px-2 py-3 text-center text-muted-foreground"
																>
																		访客端可增行填写{field.max_rows ? `（上限 ${field.max_rows} 行）` : ""}
																</td>
														</tr>
										</tbody>
					</table>
					</div>
					{hint && <p className="text-xs text-muted-foreground">{hint}</p>}
				</div>,
			);
		default:
			return wrap(
				<Input
					placeholder={field.placeholder}
					maxLength={Number(field.max_length) || undefined}
				/>,
			);
	}
}


interface DynamicFormBuilderProps {
	value: FormField[];
	onChange?: (fields: FormField[]) => void;
	className?: string;
		allowTable?: boolean;
		scopeLabel?: string;
}

export function DynamicFormBuilder({
	value,
	onChange,
	className,
	allowTable = true,
	scopeLabel = "字段",
}: DynamicFormBuilderProps) {
	const [editingIndex, setEditingIndex] = React.useState<number | null>(null);
	const [preview, setPreview] = React.useState(false);
		const [columnsOf, setColumnsOf] = React.useState<number | null>(null);

	const update = (fields: FormField[]) => onChange?.(fields);

	const addField = () => {
		update([...value, emptyField()]);
		setEditingIndex(value.length);
	};

	const deleteField = (index: number) => {
		update(value.filter((_, i) => i !== index));
		const ei = editingIndex;
		if (ei === index) setEditingIndex(null);
		else if (ei !== null && ei > index) setEditingIndex(ei - 1);
	};

	const moveField = (index: number, dir: -1 | 1) => {
		const next = index + dir;
		if (next < 0 || next >= value.length) return;
		const fields = [...value];
		[fields[index], fields[next]] = [fields[next], fields[index]];
		update(fields);
		const ei = editingIndex;
		if (ei === index) setEditingIndex(next);
		else if (ei === next) setEditingIndex(index);
	};

	const patchField = (index: number, patch: Partial<FormField>) => {
		const fields = [...value];
		fields[index] = { ...fields[index], ...patch };
		update(fields);
	};

	const patchOption = (
		fi: number,
		oi: number,
		patch: Partial<FormFieldOption>,
	) => {
		const opts = [...value[fi].options];
		opts[oi] = { ...opts[oi], ...patch };
		patchField(fi, { options: opts });
	};

	return (
		<div className={cn("rounded-lg border", className)}>
			{ }
			<div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2">
				<div className="flex items-center gap-2">
					<Button size="sm" variant="outline" onClick={addField} disabled={preview}>
						<Plus /> 添加{scopeLabel}
					</Button>
					<span className="text-xs text-muted-foreground">
						共 {value.length} 个{scopeLabel}
					</span>
				</div>
				<Button
					size="sm"
					variant={preview ? "default" : "ghost"}
					onClick={() => setPreview(!preview)}
				>
					{preview ? <EyeOff /> : <Eye />}
					{preview ? "编辑" : "预览"}
				</Button>
			</div>

			{ }
			<div className="max-h-[500px] overflow-y-auto p-3">
				{preview ? (
					<div className="space-y-4">
						{value.map((f) =>
							f.label || f.name ? <PreviewField key={f.key} field={f} /> : null,
						)}
						{value.length === 0 && (
							<p className="py-8 text-center text-xs text-muted-foreground">暂无字段</p>
						)}
					</div>
				) : (
					<div className="space-y-2">
						{value.map((field, index) => {
							const open = editingIndex === index;
							const withOptions = ["Select", "Radio", "Checkbox"].includes(field.type);
							return (
								<div
									key={field.key}
									className={cn(
										"rounded-lg border transition-colors",
										open ? "border-primary/50 bg-primary/5" : "bg-background",
									)}
								>
									{ }
									<div className="flex items-center gap-2 p-2">
										<button
											type="button"
											className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
											onClick={() => setEditingIndex(open ? null : index)}
										>
											<ChevronDown
												className={cn(
													"size-3.5 shrink-0 text-muted-foreground transition-transform",
													!open && "-rotate-90",
												)}
											/>
											<span className="truncate text-sm font-medium">
												{field.label || field.name || "未命名字段"}
											</span>
											<span className="shrink-0 text-xs text-muted-foreground">
												（{field.type === "Table"
													? `表格 · ${(field.columns ?? []).length} 列`
													: typeLabel(field.type)}{field.required ? " · 必填" : ""}）
											</span>
										</button>
										<div className="flex shrink-0 items-center gap-0.5">
											<Button
												size="icon" variant="ghost" className="size-7"
												disabled={index === 0}
												onClick={() => moveField(index, -1)}
												title="上移"
											>
												<ArrowDownUp className="rotate-180" />
											</Button>
											<Button
												size="icon" variant="ghost" className="size-7"
												disabled={index === value.length - 1}
												onClick={() => moveField(index, 1)}
												title="下移"
											>
												<ArrowDownUp />
											</Button>
											<Button
												size="icon" variant="ghost" className="size-7 text-destructive"
												onClick={() => deleteField(index)}
												title="删除"
											>
												<Trash2 />
											</Button>
										</div>
									</div>

									{ }
									{open && (
										<div className="space-y-3 border-t p-3">
											<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
												<div className="space-y-1.5">
													<Label className="text-xs">字段标签</Label>
													<Input
														value={field.label}
														onChange={(e) => patchField(index, { label: e.target.value })}
														placeholder="显示名称"
													/>
												</div>
												<div className="space-y-1.5">
													<Label className="text-xs">字段名</Label>
													<Input
														readOnly
														value={field.name}
														placeholder="自动生成"
														className="cursor-default bg-muted/50 font-mono text-xs text-muted-foreground"
													/>
												</div>
												<div className="space-y-1.5">
													<Label className="text-xs">字段类型</Label>
													<Select
														value={field.type}
														onValueChange={(v) => {
															const patch: Partial<FormField> = { type: v as FieldType };
															if (v !== "Table" && field.type === "Table") patch.columns = [];
															patchField(index, patch);
														}}
													>
														<SelectTrigger>
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															{FIELD_TYPE_OPTIONS.filter((o) => allowTable || o.value !== "Table").map((o) => (
																<SelectItem key={o.value} value={o.value}>
																	{o.label}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</div>
												{field.type !== "Table" && (
													<>
												<div className="space-y-1.5">
													<Label className="text-xs">占位提示</Label>
													<Input
														value={field.placeholder}
														onChange={(e) => patchField(index, { placeholder: e.target.value })}
														placeholder="placeholder"
													/>
												</div>
											<div className="space-y-1.5">
												<Label className="text-xs">默认值</Label>
												<Input
													type={field.type === "DatePicker" ? "date" : field.type === "DateTimePicker" ? "datetime-local" : "text"}
													value={field.default_value}
													onChange={(e) => patchField(index, { default_value: e.target.value })}
												/>
											</div>
												<div className="space-y-1.5">
													<Label className="text-xs">最大长度</Label>
													<Input
														type="number"
														value={field.max_length}
														onChange={(e) => patchField(index, { max_length: e.target.value })}
														placeholder="留空不限制"
													/>
												</div>
											</>
										)}
											</div>
											<div className="space-y-1.5">
												<Label className="text-xs">说明</Label>
												<Input
													value={field.description}
													onChange={(e) => patchField(index, { description: e.target.value })}
													placeholder="字段说明"
												/>
											</div>
											<label className="flex items-center gap-2 text-xs">
												<Switch
													checked={field.required}
													onCheckedChange={(v: boolean) => patchField(index, { required: v })}
												/>
												是否必填
											</label>

											{ }
											{field.type === "Table" && (
											<div className="space-y-2 rounded-md border bg-muted/30 p-3">
												<div className="flex items-center justify-between">
													<div className="text-xs font-medium">
														<Table2 className="mr-1 inline size-3.5 text-primary" />
														列定义（{(field.columns ?? []).length} 列，每列即一个字段）
													</div>
													<Button size="sm" variant="outline" onClick={() => setColumnsOf(index)}>
														<Plus /> 配置列
													</Button>
												</div>
												{(field.columns ?? []).length > 0 ? (
													<p className="truncate text-xs text-muted-foreground">
														{(field.columns ?? [])
															.map((c, i) => `${c.label || c.name || `列${i + 1}`}(${typeLabel(c.type)})`)
															.join("、")}
													</p>
												) : (
													<p className="text-xs text-muted-foreground">尚未配置列，点击「配置列」添加（弹窗中编辑）</p>
												)}
												<div className="space-y-1.5">
													<Label className="text-xs">最多行数</Label>
													<Input
														type="number"
														value={field.max_rows ?? ""}
														onChange={(e) => patchField(index, { max_rows: e.target.value })}
														placeholder="留空不限制"
													/>
												</div>
											</div>
										)}

											{ }
											{withOptions && (
												<div className="space-y-2">
													<div className="flex items-center justify-between">
														<span className="text-xs font-medium">选项列表</span>
														<Button
															size="sm" variant="outline"
															onClick={() =>
																patchField(index, {
																	options: [...field.options, { label: "", value: "" }],
																})
															}
														>
															<Plus /> 添加选项
														</Button>
													</div>
													{field.options.map((opt, oi) => (
														<div key={oi} className="flex items-center gap-2">
															<Input
																value={opt.label}
																onChange={(e) => patchOption(index, oi, { label: e.target.value })}
																placeholder="显示名"
															/>
															<Input
																value={opt.value}
																onChange={(e) => patchOption(index, oi, { value: e.target.value })}
																placeholder="值"
															/>
															<Button
																size="icon" variant="ghost" className="size-7 shrink-0 text-destructive"
																onClick={() =>
																	patchField(index, {
																		options: field.options.filter((_, i) => i !== oi),
																	})
																}
															>
																<Trash2 />
															</Button>
														</div>
													))}
												</div>
											)}
										</div>
									)}
								</div>
							);
						})}
								{value.length === 0 && (
								<div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
									<Braces className="size-6" />
									<p className="text-xs">点击「添加{scopeLabel}」开始配置</p>
								</div>
							)}
						</div>
					)}
			</div>

			{ }
			{columnsOf !== null && value[columnsOf] && (
				<Dialog open onOpenChange={(o) => !o && setColumnsOf(null)}>
					<DialogContent className="max-w-3xl">
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2">
								<Table2 className="size-4 text-primary" />
								配置表格列
								{value[columnsOf].label && (
									<span className="text-sm font-normal text-muted-foreground">
										（{value[columnsOf].label}）
									</span>
								)}
							</DialogTitle>
						<DialogDescription>
								每一列即一个表单字段，访客端按行填写；列顺序 = 显示顺序（表格内不可再嵌套表格）
						</DialogDescription>
					</DialogHeader>
					<DynamicFormBuilder
							value={value[columnsOf].columns ?? []}
							onChange={(cols) => patchField(columnsOf, { columns: cols })}
							allowTable={false}
							scopeLabel="列"
						/>
					</DialogContent>
				</Dialog>
		)}
	</div>
	);
}
