import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "cn"
import { FileText, UploadCloud, X } from "lucide-react"

export type UploadFile = {
	id: string;
	file: File;
	previewUrl?: string; 
};

type UploadProps = {
	className?: string;
		accept?: string;
		multiple?: boolean;
		maxCount?: number;
		value?: UploadFile[];
		onChange?: (files: UploadFile[]) => void;
		onReject?: (reason: string) => void;
};

let seq = 0;

function formatBytes(n: number) {
	if (n < 1024) return `${n} B`;
	if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
	return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function Upload({
	className,
	accept,
	multiple,
	maxCount = Infinity,
	value,
	onChange,
	onReject,
}: UploadProps) {
	const inputRef = React.useRef<HTMLInputElement>(null);
	const [internal, setInternal] = React.useState<UploadFile[]>([]);
	const [dragOver, setDragOver] = React.useState(false);

	const files = value ?? internal;
	const setFiles = (next: UploadFile[]) => {
		if (!value) setInternal(next);
		onChange?.(next);
	};

	const addFiles = (incoming: FileList | null) => {
		if (!incoming || incoming.length === 0) return;
		const room = maxCount - files.length;
		if (room <= 0) {
			onReject?.(`最多上传 ${maxCount} 个文件`);
			return;
		}
		const accepted = Array.from(incoming).slice(0, room);
		if (accepted.length < incoming.length) {
			onReject?.(`最多上传 ${maxCount} 个文件，已忽略多余文件`);
		}
		const next = [
			...files,
			...accepted.map((file) => ({
				id: `f${++seq}`,
				file,
				previewUrl: file.type.startsWith("image/")
					? URL.createObjectURL(file)
					: undefined,
			})),
		];
		setFiles(next);
	};

	const remove = (id: string) => {
		const target = files.find((f) => f.id === id);
		if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
		setFiles(files.filter((f) => f.id !== id));
	};

	React.useEffect(
		() => () => {
						files.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
		},
				[],
	);

	return (
		<div className={cn("space-y-2", className)}>
			<div
				role="button"
				tabIndex={0}
				aria-label="上传附件"
				onClick={() => inputRef.current?.click()}
				onKeyDown={(e) => {
					if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
				}}
				onDragOver={(e) => {
					e.preventDefault();
					setDragOver(true);
				}}
				onDragLeave={() => setDragOver(false)}
				onDrop={(e) => {
					e.preventDefault();
					setDragOver(false);
					addFiles(e.dataTransfer.files);
				}}
				className={cn(
					"flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground transition-colors",
					"hover:border-primary/50 hover:bg-primary/5",
					dragOver && "border-primary bg-primary/10 text-foreground",
				)}
			>
				<UploadCloud className="size-6" />
				<span>
					点击或拖拽文件到此处上传
					{maxCount !== Infinity && (
						<span className="text-xs">
							（最多 {maxCount} 个，已选 {files.length}）
						</span>
					)}
				</span>
				{accept && <span className="text-xs">支持格式：{accept}</span>}
			</div>
			<input
				ref={inputRef}
				type="file"
				accept={accept}
				multiple={multiple}
				className="hidden"
				onChange={(e) => {
					addFiles(e.target.files);
					e.target.value = ""; 
				}}
			/>
			{files.length > 0 && (
				<ul className="space-y-1">
					{files.map((f) => (
						<li
							key={f.id}
							className="flex items-center gap-2 rounded-md border bg-card px-2 py-1.5 text-sm"
						>
							{f.previewUrl ? (
								<img
									src={f.previewUrl}
									alt={f.file.name}
									className="size-8 rounded object-cover"
								/>
							) : (
								<FileText className="size-4 text-muted-foreground" />
							)}
							<span className="min-w-0 flex-1 truncate" title={f.file.name}>
								{f.file.name}
							</span>
							<span className="text-xs text-muted-foreground">
								{formatBytes(f.file.size)}
							</span>
							<Button
								variant="ghost"
								size="icon"
								className="size-6"
								aria-label={`删除 ${f.file.name}`}
								onClick={() => remove(f.id)}
							>
								<X className="size-3.5" />
							</Button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
