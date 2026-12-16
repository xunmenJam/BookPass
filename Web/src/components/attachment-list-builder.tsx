import * as React from "react";
import { cn } from "cn";
import { ArrowDownUp, FileText, Film, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";


export interface AttachmentItem {
	content: string;
	description: string;
	sort: number;
}

interface AttachmentListBuilderProps {
	value: AttachmentItem[];
	onChange?: (items: AttachmentItem[]) => void;
		type: "agreement" | "video";
	className?: string;
}

export function AttachmentListBuilder({
	value,
	onChange,
	type,
	className,
}: AttachmentListBuilderProps) {
	const [editingIndex, setEditingIndex] = React.useState<number | null>(null);
	const typeLabel = type === "agreement" ? "协议" : "视频";

	const update = (items: AttachmentItem[]) => onChange?.(items);

	const addItem = () => {
		update([...value, { content: "", description: "", sort: value.length }]);
		setEditingIndex(value.length);
	};

	const deleteItem = (index: number) => {
		update(value.filter((_, i) => i !== index));
		const ei = editingIndex;
		if (ei === index) setEditingIndex(null);
		else if (ei !== null && ei > index) setEditingIndex(ei - 1);
	};

	const moveItem = (index: number, dir: -1 | 1) => {
		const next = index + dir;
		if (next < 0 || next >= value.length) return;
		const items = [...value];
		[items[index], items[next]] = [items[next], items[index]];
		update(items);
		const ei = editingIndex;
		if (ei === index) setEditingIndex(next);
		else if (ei === next) setEditingIndex(index);
	};

	const patchItem = (index: number, patch: Partial<AttachmentItem>) => {
		const items = [...value];
		items[index] = { ...items[index], ...patch };
		update(items);
	};

	return (
		<div className={cn("rounded-lg border", className)}>
			{ }
			<div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2">
				<div className="flex items-center gap-2">
					<Button size="sm" variant="outline" onClick={addItem}>
						<Plus /> 添加{typeLabel}
					</Button>
					<span className="text-xs text-muted-foreground">共 {value.length} 条</span>
				</div>
			</div>

			{ }
			<div className="max-h-[400px] space-y-2 overflow-y-auto p-3">
				{value.map((item, index) => {
					const open = editingIndex === index;
					const preview = (item.content || "").slice(0, 50);
					return (
						<div
							key={index}
							className={cn(
								"rounded-lg border transition-colors",
								open ? "border-primary/50 bg-primary/5" : "bg-background",
							)}
						>
							{ }
							<div className="flex items-center gap-2 p-2">
								{type === "video" ? (
									<Film className="size-4 shrink-0 text-muted-foreground" />
								) : (
									<FileText className="size-4 shrink-0 text-muted-foreground" />
								)}
								<button
									type="button"
									className="min-w-0 flex-1 truncate text-left text-sm"
									onClick={() => setEditingIndex(open ? null : index)}
								>
									{item.description || item.content
										? `${preview}${(item.content || "").length > 50 ? "…" : ""}`
										: `未填写${typeLabel}内容`}
								</button>
								<div className="flex shrink-0 items-center gap-0.5">
									<Button
										size="icon" variant="ghost" className="size-7"
										disabled={index === 0}
										onClick={() => moveItem(index, -1)}
										title="上移"
									>
										<ArrowDownUp className="rotate-180" />
									</Button>
									<Button
										size="icon" variant="ghost" className="size-7"
										disabled={index === value.length - 1}
										onClick={() => moveItem(index, 1)}
										title="下移"
									>
										<ArrowDownUp />
									</Button>
									<Button
										size="icon" variant="ghost" className="size-7 text-destructive"
										onClick={() => deleteItem(index)}
										title="删除"
									>
										<Trash2 />
									</Button>
								</div>
							</div>

							{ }
							{open && (
								<div className="space-y-3 border-t p-3">
									<div className="space-y-1.5">
										<Label className="text-xs">{typeLabel}内容</Label>
										{type === "agreement" ? (
											<Textarea
												rows={4}
												value={item.content}
												onChange={(e) => patchItem(index, { content: e.target.value })}
												placeholder="请输入协议内容（访客端展示，需勾选同意）"
											/>
										) : (
											<Input
												value={item.content}
												onChange={(e) => patchItem(index, { content: e.target.value })}
												placeholder="视频 URL（mp4 等，访客端播放）"
											/>
										)}
									</div>
									<div className="space-y-1.5">
										<Label className="text-xs">附件说明</Label>
										<Input
											value={item.description}
											onChange={(e) => patchItem(index, { description: e.target.value })}
											placeholder={`请输入${typeLabel}说明`}
										/>
									</div>
									{ }
									{type === "video" && item.content.trim() !== "" && (
										<div className="space-y-1.5">
											<Label className="text-xs">播放预览</Label>
											<video
												controls
												preload="metadata"
												src={item.content.trim()}
												className="w-full rounded-md border bg-black"
											/>
										</div>
									)}
								</div>
							)}
						</div>
					);
				})}
				{value.length === 0 && (
					<div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
						{type === "video" ? <Film className="size-6" /> : <FileText className="size-6" />}
						<p className="text-xs">点击「添加{typeLabel}」开始录入</p>
					</div>
				)}
			</div>
		</div>
	);
}
