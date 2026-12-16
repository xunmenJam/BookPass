import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
	Background,
	BackgroundVariant,
	Controls,
	Handle,
	MarkerType,
	MiniMap,
	Position,
	ReactFlow,
	ReactFlowProvider,
	addEdge,
	useEdgesState,
	useNodesState,
	useReactFlow,
	type Connection,
	type Edge,
	type Node,
	type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { BellRing, Flag, GitBranch, Play, UserCog } from "lucide-react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Http, TokenData } from "@/lib/http";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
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
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { PopupPicker } from "@/components/popup-picker";
import { fetchAdminPicker, fetchApprovalTestPicker, fetchRegionPicker } from "@/lib/picker-fetchers";


type FlowNodeData = {
	label: string;
		mode?: string;
		host?: boolean;
		admins?: number[];
		adminNames?: string[];
};

type FlowEdgeData = {
	cond?: { field: string; op: string; value: string } | null;
	isDefault?: boolean;
};

type FlowNode = Node<FlowNodeData>;
type FlowEdge = Edge<FlowEdgeData>;

const COND_FIELDS = [
	{ value: "visitor_type", label: "访客类型（相等）" },
	{ value: "region_id", label: "来访区域ID（相等）" },
	{ value: "companion_count", label: "随行人数（≥）" },
];

const ADDABLE_TYPES = [
	{ type: "approval", label: "审批节点", desc: "指定审批人审单", icon: "UserCog" },
	{ type: "condition", label: "条件分支", desc: "按条件路由分流", icon: "GitBranch" },
	{ type: "cc", label: "抄送节点", desc: "仅通知不审批", icon: "BellRing" },
] as const;

interface FlowDetailResponse {
	code?: number;
	data?: {
		version?: number;
		flow?: { nodes?: unknown[]; edges?: unknown[] };
		node_count?: number;
		created_ts?: number;
	};
}

interface FlowTestStep {
	type: string;
	label: string;
	detail: string;
}

const STEP_STYLES: Record<string, { badge: string; icon: typeof Play }> = {
	start: { badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400", icon: Play },
	approval: { badge: "bg-blue-500/15 text-blue-600 dark:text-blue-400", icon: UserCog },
	condition: { badge: "bg-amber-500/15 text-amber-600 dark:text-amber-400", icon: GitBranch },
	cc: { badge: "bg-violet-500/15 text-violet-600 dark:text-violet-400", icon: BellRing },
	end: { badge: "bg-rose-500/15 text-rose-600 dark:text-rose-400", icon: Flag },
	error: { badge: "bg-destructive/15 text-destructive", icon: Flag },
};
const STEP_NAMES: Record<string, string> = {
	start: "提交", approval: "审批", condition: "分支", cc: "抄送", end: "结束", error: "异常",
};

type AdminMap = Record<number, string>;


const EditModeContext = createContext(false);

const handleCls = "!min-h-2 !h-2 !min-w-2 !w-2 !border-0 !bg-muted-foreground/40 hover:!bg-primary";

function StartNode({ data }: NodeProps<FlowNode>) {
	return (
		<div className="flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5">
			<span className="flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white">
				<Play className="size-3" />
			</span>
			<div>
				<div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
					{data.label || "提交申请"}
				</div>
				<div className="text-[10px] text-muted-foreground">流程起点</div>
			</div>
			<Handle type="source" position={Position.Bottom} className={handleCls} />
		</div>
	);
}

function EndNode({ data }: NodeProps<FlowNode>) {
	return (
		<div className="flex items-center gap-2 rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1.5">
			<span className="flex size-5 items-center justify-center rounded-full bg-rose-500 text-white">
				<Flag className="size-3" />
			</span>
			<div>
				<div className="text-xs font-medium text-rose-700 dark:text-rose-400">
					{data.label || "流程结束"}
				</div>
				<div className="text-[10px] text-muted-foreground">审批完成</div>
			</div>
			<Handle type="target" position={Position.Top} className={handleCls} />
		</div>
	);
}

function ApprovalNode({ id, data, selected }: NodeProps<FlowNode>) {
	const editable = useContext(EditModeContext);
	const { deleteElements } = useReactFlow();
	const names = data.host && (!data.admins || data.admins.length === 0)
		? ["被访员工本人"]
		: data.adminNames ?? [];
	return (
		<div
			className={`relative w-44 rounded-lg border bg-card p-2.5 transition-colors ${
				selected ? "border-primary/70" : "border-blue-500/30"
			}`}
		>
			<div className="flex items-center gap-2">
				<span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-blue-500/15 text-blue-600 dark:text-blue-400">
					<UserCog className="size-4" />
				</span>
				<div className="min-w-0 flex-1">
					<div className="truncate text-xs font-medium">{data.label || "审批节点"}</div>
					<div className="text-[10px] text-muted-foreground">
						{data.mode === "all" ? "全部通过" : "任一通过"}
					</div>
				</div>
			</div>
			<div className="mt-2 truncate rounded-md bg-muted/60 px-2 py-1 text-[10px] text-muted-foreground">
				{names.length > 0 ? names.join("、") : "未指定审批人"}
			</div>
			{editable && (
				<button
					type="button"
					title="删除节点"
					className="absolute -top-2 -right-2 hidden size-5 items-center justify-center rounded-full bg-destructive text-white group-hover:flex lg:flex"
					onClick={() => deleteElements({ nodes: [{ id }] })}
				>
					×
				</button>
			)}
			<Handle type="target" position={Position.Top} className={handleCls} />
			<Handle type="source" position={Position.Bottom} className={handleCls} />
		</div>
	);
}

function ConditionNode({ id, data, selected }: NodeProps<FlowNode>) {
	const editable = useContext(EditModeContext);
	const { deleteElements } = useReactFlow();
	return (
		<div
			className={`relative w-44 rounded-lg border bg-card p-2.5 ${
				selected ? "border-primary/70" : "border-amber-500/30"
			}`}
		>
			<div className="flex items-center gap-2">
				<span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
					<GitBranch className="size-4" />
				</span>
				<div className="min-w-0 flex-1">
					<div className="truncate text-xs font-medium">{data.label || "条件分支"}</div>
					<div className="text-[10px] text-muted-foreground">按条件路由</div>
				</div>
			</div>
			{editable && (
				<button
					type="button"
					title="删除节点"
					className="absolute -top-2 -right-2 hidden size-5 items-center justify-center rounded-full bg-destructive text-white group-hover:flex lg:flex"
					onClick={() => deleteElements({ nodes: [{ id }] })}
				>
					×
				</button>
			)}
			<Handle type="target" position={Position.Top} className={handleCls} />
			<Handle type="source" position={Position.Bottom} className={handleCls} />
			<Handle type="source" position={Position.Right} id="r" className={handleCls} />
			<Handle type="source" position={Position.Left} id="l" className={handleCls} />
		</div>
	);
}

function CcNode({ id, data, selected }: NodeProps<FlowNode>) {
	const editable = useContext(EditModeContext);
	const { deleteElements } = useReactFlow();
	const names = data.host && (!data.admins || data.admins.length === 0)
		? ["被访员工本人"]
		: data.adminNames ?? [];
	return (
		<div
			className={`relative w-44 rounded-lg border bg-card p-2.5 ${
				selected ? "border-primary/70" : "border-violet-500/30"
			}`}
		>
			<div className="flex items-center gap-2">
				<span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-violet-500/15 text-violet-600 dark:text-violet-400">
					<BellRing className="size-4" />
				</span>
				<div className="min-w-0 flex-1">
					<div className="truncate text-xs font-medium">{data.label || "抄送"}</div>
					<div className="text-[10px] text-muted-foreground">仅通知不审批</div>
				</div>
			</div>
			<div className="mt-2 truncate rounded-md bg-muted/60 px-2 py-1 text-[10px] text-muted-foreground">
				{names.length > 0 ? names.join("、") : "未指定抄送人"}
			</div>
			{editable && (
				<button
					type="button"
					title="删除节点"
					className="absolute -top-2 -right-2 hidden size-5 items-center justify-center rounded-full bg-destructive text-white group-hover:flex lg:flex"
					onClick={() => deleteElements({ nodes: [{ id }] })}
				>
					×
				</button>
			)}
			<Handle type="target" position={Position.Top} className={handleCls} />
			<Handle type="source" position={Position.Bottom} className={handleCls} />
		</div>
	);
}

const nodeTypes = {
	start: StartNode,
	end: EndNode,
	approval: ApprovalNode,
	condition: ConditionNode,
	cc: CcNode,
};


const genId = (prefix: string) =>
	`${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const fmtTime = (ts: number) => {
	if (!ts) return "-";
	const d = new Date(ts * 1000);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const edgeLabel = (data?: FlowEdgeData): string => {
	if (!data) return "";
	if (data.isDefault) return "默认";
	if (data.cond) {
		const f = COND_FIELDS.find((x) => x.value === data.cond?.field);
		return `${f ? f.label.split("（")[0] : data.cond.field}=${data.cond.value}`;
	}
	return "";
};

function validateFlow(nodes: FlowNode[], edges: FlowEdge[]): string | null {
	const nodeMap = new Map(nodes.map((n) => [n.id, n]));
	const start = nodes.filter((n) => n.type === "start");
	const end = nodes.filter((n) => n.type === "end");
	if (start.length !== 1) return "流程必须恰好一个开始节点";
	if (end.length !== 1) return "流程必须恰好一个结束节点";
	const approvals = nodes.filter((n) => n.type === "approval");
	if (approvals.length === 0) return "流程至少需要一个审批节点";
	for (const n of approvals) {
		if (!n.data.host && (!n.data.admins || n.data.admins.length === 0))
			return `审批节点「${n.data.label || n.id}」未指定审批人`;
	}
	const startOut = edges.filter((e) => e.source === "start");
	if (startOut.length !== 1) return "开始节点必须且只能有一条连线";
	const inDeg = new Map<string, number>();
	for (const e of edges) {
		if (!nodeMap.has(e.source) || !nodeMap.has(e.target)) return "连线引用了不存在的节点";
		if (e.source === e.target) return "节点不能连接自己";
		if (nodeMap.get(e.target)?.type === "start") return "开始节点不允许有入线";
		if (nodeMap.get(e.source)?.type === "end") return "结束节点不允许有出线";
		inDeg.set(e.target, (inDeg.get(e.target) ?? 0) + 1);
	}
	for (const n of nodes) {
		if (n.type !== "start" && !inDeg.has(n.id))
			return `节点「${n.data.label || n.id}」没有入线（不可达）`;
	}
	return null;
}

function hydrate(flow: { nodes?: unknown[]; edges?: unknown[] }, adminMap: AdminMap): {
	nodes: FlowNode[];
	edges: FlowEdge[];
} {
	const nodes: FlowNode[] = (flow.nodes ?? []).map((raw) => {
		const n = raw as FlowNode;
		const data: FlowNodeData = {
			label: String(n.data?.label ?? ""),
			mode: n.data?.mode === "all" ? "all" : "any",
			host: Boolean(n.data?.host),
		};
		const admins: number[] = Array.isArray(n.data?.admins) ? n.data.admins.map(Number) : [];
		data.admins = admins;
		data.adminNames = admins.map((id) => adminMap[id] ?? `#${id}`);
		return {
			id: String(n.id),
			type: String(n.type),
			position: { x: Number(n.position?.x ?? 0), y: Number(n.position?.y ?? 0) },
			data,
			deletable: n.type !== "start" && n.type !== "end",
		};
	});
	const edges: FlowEdge[] = (flow.edges ?? []).map((raw) => {
		const e = raw as FlowEdge;
		const data: FlowEdgeData = {
			cond: e.data?.cond ?? null,
			isDefault: Boolean(e.data?.isDefault),
		};
		return {
			id: String(e.id),
			source: String(e.source),
			target: String(e.target),
			data,
			label: edgeLabel(data) || undefined,
		};
	});
	return { nodes, edges };
}


function FlowCanvas({ toast }: { toast: (msg: string) => void }) {
	const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>([]);
	const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>([]);
	const [editable, setEditable] = useState(false);
	const [version, setVersion] = useState(0);
	const [publishedAt, setPublishedAt] = useState(0);
	const [loading, setLoading] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
		const [selectedId, setSelectedId] = useState<string | null>(null);
	const [adminMap, setAdminMap] = useState<AdminMap>({});
	const { screenToFlowPosition } = useReactFlow();
	const wrapperRef = useRef<HTMLDivElement>(null);

	const selectedNode = nodes.find((n) => n.id === selectedId) ?? null;

	const load = useCallback(async () => {
		setLoading(true);
		try {
			const res = await Http.Post<FlowDetailResponse>("/admin/flow_detail", TokenData({}));
			if (res.code === 1 && res.data) {
				setVersion(Number(res.data.version) || 0);
				setPublishedAt(Number(res.data.created_ts) || 0);
				const { nodes: ns, edges: es } = hydrate(
					res.data.flow ?? {},
					adminMapRef.current,
				);
				setNodes(ns);
				setEdges(es);
			}
		} catch {
			setError("加载失败，请刷新重试");
		} finally {
			setLoading(false);
		}
	}, [setNodes, setEdges]);

		const adminMapRef = useRef<AdminMap>({});
	const loadAdmins = useCallback(async () => {
		try {
			const res = await Http.Post<{ code: number; list?: Record<string, unknown>[] }>(
				"/admin/manage_list",
				TokenData({ page: { current: 1, pageSize: 500 } }),
			);
			if (res.code === 1 && res.list) {
				const map: AdminMap = {};
				for (const it of res.list) {
					map[Number(it.id)] = String(it.rem || it.loginid || `#${it.id}`);
				}
				adminMapRef.current = map;
				setAdminMap(map);
			}
		} catch {
					}
	}, []);

	useEffect(() => {
		(async () => {
			await loadAdmins();
			await load();
		})();
	}, [loadAdmins, load]);

		const startEdit = () => {
		setEditable(true);
		setError("");
		if (nodes.length === 0) {
			const firstApproval = genId("ap");
			setNodes([
				{
					id: "start",
					type: "start",
					position: { x: 220, y: 0 },
					data: { label: "提交申请" },
					deletable: false,
				},
				{
					id: firstApproval,
					type: "approval",
					position: { x: 220, y: 120 },
					data: { label: "一级审批", mode: "any", host: false, admins: [] },
				},
				{
					id: "end",
					type: "end",
					position: { x: 220, y: 260 },
					data: { label: "流程结束" },
					deletable: false,
				},
			]);
			setEdges([
				{ id: genId("e"), source: "start", target: firstApproval, data: {} },
				{ id: genId("e"), source: firstApproval, target: "end", data: {} },
			]);
		}
	};

		const onDrop = useCallback(
		(event: React.DragEvent) => {
			event.preventDefault();
			if (!editable) return;
			const type = event.dataTransfer.getData("application/reactflow");
			if (!["approval", "condition", "cc"].includes(type)) return;
			const pos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
			const labels: Record<string, string> = {
				approval: "审批节点",
				condition: "条件分支",
				cc: "抄送",
			};
			const newNode: FlowNode = {
				id: genId(type.slice(0, 2)),
				type,
				position: pos,
				data: { label: labels[type], mode: "any", host: false, admins: [] },
			};
			setNodes((ns) => [...ns, newNode]);
		},
		[editable, screenToFlowPosition, setNodes],
	);

		const onConnect = useCallback(
		(conn: Connection) => {
			if (conn.target === "start") return toast("开始节点不允许有入线");
			if (conn.source === "end") return toast("结束节点不允许有出线");
			if (conn.source === conn.target) return toast("节点不能连接自己");
			if (edges.some((e) => e.source === conn.source && e.target === conn.target))
				return toast("两节点间已存在连线");
			if (conn.source === "start") {
								setEdges((es) => es.filter((e) => e.source !== "start"));
			}
			setEdges((es) =>
				addEdge(
					{
						...conn,
						id: genId("e"),
						data: { cond: null, isDefault: false },
					} as FlowEdge,
					es,
				),
			);
		},
		[edges, setEdges, toast],
	);

			const buildFlowJson = () => ({
		nodes: nodes.map((n) => ({
			id: n.id,
			type: n.type,
			position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
			data: {
				label: n.data.label,
				mode: n.data.mode ?? "any",
				host: Boolean(n.data.host),
				admins: n.data.admins ?? [],
			},
		})),
		edges: edges.map((e) => ({
			id: e.id,
			source: e.source,
			target: e.target,
			data: { cond: e.data?.cond ?? null, isDefault: Boolean(e.data?.isDefault) },
		})),
	});

	const save = async () => {
		const err = validateFlow(nodes, edges);
		if (err) {
			setError(err);
			return;
		}
		setSaving(true);
		setError("");
		try {
			const payload = { flow: { flow: buildFlowJson(), remark: "" } };
			const res = await Http.Post<{ code: number; msg?: string; data?: { version?: number } }>(
				"/admin/flow_save",
				TokenData(payload),
			);
			if (res.code === 1) {
				setEditable(false);
				setSelectedId(null);
				toast(`已发布 v${res.data?.version ?? ""}`);
				await load();
			} else {
				setError(res.msg || "保存失败");
			}
		} catch {
			setError("网络错误，请稍后重试");
		} finally {
			setSaving(false);
		}
	};

		const [testOpen, setTestOpen] = useState(false);
	const [testPick, setTestPick] = useState<{ id: number; label: string } | null>(null);
	const [testSteps, setTestSteps] = useState<FlowTestStep[] | null>(null);
	const [testing, setTesting] = useState(false);
	const [testError, setTestError] = useState("");

	const runTest = async () => {
		if (!testPick) return setTestError("请先选择审批单");
		const err = validateFlow(nodes, edges);
		if (err) return setTestError("画布流程未通过校验：" + err);
		setTesting(true);
		setTestError("");
		setTestSteps(null);
		try {
			const res = await Http.Post<{ code: number; msg?: string; steps?: FlowTestStep[] }>(
				"/admin/flow_test",
				TokenData({ flow: { flow: buildFlowJson() }, approval: { id: testPick.id } }),
			);
			if (res.code === 1) setTestSteps(res.steps ?? []);
			else setTestError(res.msg || "测试失败");
		} catch {
			setTestError("网络错误，请稍后重试");
		} finally {
			setTesting(false);
		}
	};

	const cancelEdit = () => {
		setEditable(false);
		setSelectedId(null);
		setError("");
		load();
	};

		const condEdges = edges.filter((e) => e.source === selectedId);

		const patchNode = (patch: Partial<FlowNodeData>) => {
		if (!selectedId) return;
		setNodes((ns) =>
			ns.map((n) =>
				n.id === selectedId
					? {
							...n,
							data: {
								...n.data,
								...patch,
								adminNames: (patch.admins ?? n.data.admins ?? []).map(
									(id) => adminMap[id] ?? `#${id}`,
								),
							},
						}
					: n,
			),
		);
	};

		const patchEdge = (edgeId: string, patch: Partial<FlowEdgeData>) => {
		setEdges((es) =>
			es.map((e) => {
				if (e.id !== edgeId) return e;
				const data: FlowEdgeData = { ...e.data, ...patch };
				return { ...e, data, label: edgeLabel(data) || undefined };
			}),
		);
	};

	return (
		<Card className="gap-0 overflow-hidden">
			<CardHeader className="border-b bg-primary/8 px-5 py-4">
				<CardTitle className="flex items-center gap-3 text-base">
					审批流程设计
					<Badge variant="secondary" className="font-normal">
						{version > 0 ? `当前 v${version}` : "未配置"}
					</Badge>
				</CardTitle>
				<CardDescription>
					{version > 0
						? `发布于 ${fmtTime(publishedAt)} · 在途审批单按创建时版本快照执行`
						: "尚未配置流程，点击「编辑」开始设计（开始/结束节点固定，其余节点可自由拖入编排）"}
				</CardDescription>
				<CardAction className="flex items-center gap-2">
					<Button
						variant="outline"
						size="sm"
						disabled={loading || nodes.length === 0}
						onClick={() => {
							setTestOpen(true);
							setTestSteps(null);
							setTestError("");
						}}
					>
						测试
					</Button>
					{editable ? (
						<>
							<Button variant="outline" size="sm" onClick={cancelEdit}>
								取消
							</Button>
							<Button size="sm" onClick={save} disabled={saving || loading}>
								{saving ? "发布中…" : "保存并发布"}
							</Button>
						</>
					) : (
						<Button size="sm" onClick={startEdit} disabled={loading}>
							编辑
						</Button>
					)}
				</CardAction>
			</CardHeader>
			<CardContent className="p-0">
				<div className="flex h-[calc(100vh-15rem)] min-h-[480px]">
					{editable && (
						<aside className="w-44 shrink-0 space-y-2 border-r p-3">
							<p className="px-1 text-xs font-medium text-muted-foreground">拖入节点</p>
							{ADDABLE_TYPES.map((t) => (
								<div
									key={t.type}
									draggable
									onDragStart={(e) => {
										e.dataTransfer.setData("application/reactflow", t.type);
										e.dataTransfer.effectAllowed = "move";
									}}
									className="cursor-grab rounded-lg border border-border/60 bg-card p-2 transition-colors hover:border-primary/50 active:cursor-grabbing"
								>
									<div className="flex items-center gap-2 text-xs font-medium">
										{t.icon === "UserCog" && <UserCog className="size-3.5 text-blue-500" />}
										{t.icon === "GitBranch" && <GitBranch className="size-3.5 text-amber-500" />}
										{t.icon === "BellRing" && <BellRing className="size-3.5 text-violet-500" />}
										{t.label}
									</div>
									<div className="mt-0.5 text-[10px] text-muted-foreground">{t.desc}</div>
								</div>
							))}
							<p className="px-1 pt-2 text-[10px] leading-relaxed text-muted-foreground">
								开始 / 结束节点固定不可增删；拖节点顶部/底部锚点连线；点击节点配置属性
							</p>
						</aside>
					)}
					<div
						ref={wrapperRef}
						className="relative flex-1"
						onDrop={onDrop}
						onDragOver={(e) => {
							e.preventDefault();
							e.dataTransfer.dropEffect = "move";
						}}
					>
						<EditModeContext.Provider value={editable}>
							<ReactFlow
								nodes={nodes}
								edges={edges}
								onNodesChange={onNodesChange}
								onEdgesChange={onEdgesChange}
								onConnect={onConnect}
								nodeTypes={nodeTypes}
								onNodeClick={(_, n) => {
									if (editable && n.type !== "start" && n.type !== "end") setSelectedId(n.id);
								}}
								onPaneClick={() => setSelectedId(null)}
								defaultEdgeOptions={{
									markerEnd: { type: MarkerType.ArrowClosed },
									style: { strokeWidth: 1.5, stroke: "var(--border)" },
									labelStyle: { fontSize: 10, fill: "var(--foreground)" },
									labelBgStyle: { fill: "var(--card)", stroke: "var(--border)", strokeWidth: 1 },
									labelBgPadding: [6, 3] as [number, number],
									labelBgBorderRadius: 4,
								}}
								nodesDraggable={editable}
								nodesConnectable={editable}
								elementsSelectable={editable}
								edgesFocusable={editable}
								fitView
								proOptions={{ hideAttribution: true }}
								className="bg-muted/30"
							>
								<Background variant={BackgroundVariant.Dots} gap={16} size={1} />
								<Controls showInteractive={false} />
								<MiniMap pannable zoomable style={{ width: 140, height: 96 }} className="!bg-background" />
							</ReactFlow>
						</EditModeContext.Provider>
						{nodes.length === 0 && !loading && (
							<div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
								{version > 0 ? "暂无流程数据" : "点击右上角「编辑」开始设计流程"}
							</div>
						)}
					</div>
				</div>
			</CardContent>

			{ }
			<Sheet open={Boolean(selectedNode)} onOpenChange={(o) => !o && setSelectedId(null)}>
				<SheetContent side="right" className="gap-0">
					<SheetHeader className="border-b bg-primary/8 px-5 py-4">
						<SheetTitle className="text-base">节点属性</SheetTitle>
						<SheetDescription>
							{selectedNode?.type === "approval" && "配置审批人与通过方式"}
							{selectedNode?.type === "condition" && "配置出线条件（不满足走默认线）"}
							{selectedNode?.type === "cc" && "配置抄送人（流程途经时通知）"}
						</SheetDescription>
					</SheetHeader>
					{selectedNode && (
						<div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
							<div className="space-y-2">
								<Label htmlFor="fn-label">节点名称</Label>
								<Input
									id="fn-label"
									value={selectedNode.data.label}
									onChange={(e) => patchNode({ label: e.target.value })}
									placeholder="30 字内"
								/>
							</div>

							{(selectedNode.type === "approval" || selectedNode.type === "cc") && (
								<>
									<div className="space-y-2">
										<Label>{selectedNode.type === "approval" ? "审批人" : "抄送人"}</Label>
										<PopupPicker
											mode="multiple"
											value={selectedNode.data.admins ?? []}
											records={(selectedNode.data.admins ?? []).map((id) => ({
												id,
												loginid: String(id),
												rem: adminMap[id] ?? `#${id}`,
											}))}
											onChange={(_k, recs) =>
												patchNode({ admins: recs.map((r) => Number(r.id)) })
											}
											fetcher={fetchAdminPicker}
											displayFields={["loginid", "rem"]}
											headers={["账号", "名称"]}
											placeholder="选择管理员"
											title="选择管理员"
										/>
									</div>
									<div className="flex items-center justify-between rounded-lg border p-3">
										<div className="text-xs">
											<div className="font-medium">被访员工本人</div>
											<div className="text-muted-foreground">
												{selectedNode.type === "approval" ? "由被访员工审批此节点" : "同时抄送被访员工"}
											</div>
										</div>
										<Switch
											checked={Boolean(selectedNode.data.host)}
											onCheckedChange={(v) => patchNode({ host: v })}
										/>
									</div>
								</>
							)}

							{selectedNode.type === "approval" && (
								<div className="space-y-2">
									<Label>通过方式</Label>
									<RadioGroup
										value={selectedNode.data.mode === "all" ? "all" : "any"}
										onValueChange={(v) => patchNode({ mode: v })}
										className="flex items-center gap-4"
									>
										<label className="flex cursor-pointer items-center gap-1.5 text-xs">
											<RadioGroupItem value="any" />
											任一通过
										</label>
										<label className="flex cursor-pointer items-center gap-1.5 text-xs">
											<RadioGroupItem value="all" />
											全部通过
										</label>
									</RadioGroup>
								</div>
							)}

							{selectedNode.type === "condition" && (
								<div className="space-y-3">
									<Label>出线条件（{condEdges.length} 条）</Label>
									{condEdges.length === 0 && (
										<p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
											该节点暂无出线，请先在画布上从该节点拖出连线
										</p>
									)}
									{condEdges.map((e) => {
										const target = nodes.find((n) => n.id === e.target);
										return (
											<div key={e.id} className="space-y-2 rounded-lg border p-3">
												<div className="flex items-center justify-between text-xs">
													<span className="font-medium">
														→ {target?.data.label || e.target}
													</span>
													<div className="flex items-center gap-1.5">
														<span className="text-muted-foreground">默认线</span>
														<Switch
															checked={Boolean(e.data?.isDefault)}
															onCheckedChange={(v) =>
																patchEdge(e.id, { isDefault: v, cond: v ? null : e.data?.cond ?? null })
															}
														/>
													</div>
												</div>
												{!e.data?.isDefault && (
													<div className="grid grid-cols-2 gap-2">
														<Select
															value={e.data?.cond?.field || "visitor_type"}
															onValueChange={(v) =>
																patchEdge(e.id, {
																	cond: { field: v, op: "eq", value: e.data?.cond?.value ?? "" },
																})
															}
														>
															<SelectTrigger className="h-9">
																<SelectValue />
															</SelectTrigger>
															<SelectContent>
																{COND_FIELDS.map((f) => (
																	<SelectItem key={f.value} value={f.value}>
																		{f.label}
																	</SelectItem>
																))}
															</SelectContent>
														</Select>
														{e.data?.cond?.field === "region_id" ? (
															<PopupPicker
																mode="single"
																value={e.data?.cond?.value || null}
																records={
																	e.data?.cond?.value
																		? [{ id: Number(e.data.cond.value), region_name: `区域#${e.data.cond.value}` }]
																		: []
																}
																onChange={(_k, recs) =>
																	patchEdge(e.id, {
																		cond: {
																			field: "region_id",
																			op: "eq",
																			value: recs[0] ? String(recs[0].id) : "",
																		},
																	})
																}
																fetcher={fetchRegionPicker}
																displayFields={["region_name"]}
																headers={["区域名称"]}
																placeholder="选择区域"
																title="选择区域"
															/>
														) : (
															<Input
																className="h-9"
																placeholder={
																	e.data?.cond?.field === "companion_count" ? "人数阈值，如 3" : "匹配值，如 施工维修"
																}
																value={e.data?.cond?.value ?? ""}
																onChange={(ev) =>
																	patchEdge(e.id, {
																		cond: {
																			field: e.data?.cond?.field ?? "visitor_type",
																			op: "eq",
																			value: ev.target.value,
																		},
																	})
																}
															/>
														)}
													</div>
												)}
											</div>
										);
									})}
									<p className="text-[10px] leading-relaxed text-muted-foreground">
										路由规则：自上而下匹配首条满足的条件线；都不满足走「默认线」；无默认线走第一条出线
									</p>
								</div>
							)}
						</div>
					)}
				</SheetContent>
			</Sheet>

			{ }
			<Dialog open={testOpen} onOpenChange={(o) => !o && setTestOpen(false)}>
				<DialogContent className="max-w-lg">
					<DialogHeader>
						<DialogTitle className="text-base">流程测试</DialogTitle>
						<DialogDescription>
							选一张审批单，按当前画布流程做沙盘推演（不写库、不产生真实审批与放行单）
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-4">
						<div className="space-y-2">
							<Label>选择审批单</Label>
							<PopupPicker
								mode="single"
								value={testPick?.id ?? null}
								records={
									testPick
										? [{ id: testPick.id, visitor_name: testPick.label }]
										: []
								}
								onChange={(_k, recs) => {
									const r = recs[0];
									setTestPick(r ? { id: Number(r.id), label: String(r.visitor_name || `#${r.id}`) } : null);
									setTestSteps(null);
								}}
								fetcher={fetchApprovalTestPicker}
								displayFields={["visitor_name", "visitor_type", "status_text"]}
								headers={["访客", "类型", "状态"]}
								placeholder="搜索访客姓名选择"
								title="选择审批单"
							/>
						</div>
						<Button size="sm" onClick={runTest} disabled={testing} className="w-full">
							{testing ? "测试中…" : "开始测试"}
						</Button>
						{testError && <p className="text-xs text-destructive">{testError}</p>}
						{testSteps && (
							<div className="space-y-2">
								<p className="text-xs font-medium">
									测试结果（{testSteps.length} 步）
									{testSteps.some((x) => x.type === "error") && (
										<span className="ml-2 text-destructive">存在异常步骤</span>
									)}
								</p>
								<div className="max-h-72 space-y-1.5 overflow-y-auto">
									{testSteps.map((st, i) => {
										const meta = STEP_STYLES[st.type] ?? STEP_STYLES.error;
										const Icon = meta.icon;
										return (
											<div key={i} className="flex gap-2.5 rounded-md border bg-muted/30 p-2.5">
												<div className="flex flex-col items-center">
													<span className={`flex size-6 items-center justify-center rounded-full ${meta.badge}`}>
														<Icon className="size-3" />
													</span>
													{i < testSteps.length - 1 && <span className="mt-1 w-px flex-1 bg-border" />}
												</div>
												<div className="min-w-0 flex-1 text-xs">
													<div className="font-medium">
														{STEP_NAMES[st.type] ?? st.type} · {st.label}
													</div>
													<div className="mt-0.5 break-words text-muted-foreground">{st.detail}</div>
												</div>
											</div>
										);
									})}
								</div>
							</div>
						)}
					</div>
				</DialogContent>
			</Dialog>

			{error && (
				<div className="border-t bg-destructive/10 px-5 py-2.5 text-xs text-destructive">{error}</div>
			)}
		</Card>
	);
}


export default function ApprovalFlowPage() {
	const [toastMsg, setToastMsg] = useState("");
	useEffect(() => {
		if (!toastMsg) return;
		const t = setTimeout(() => setToastMsg(""), 2500);
		return () => clearTimeout(t);
	}, [toastMsg]);

	return (
		<div className="w-full space-y-4 p-4">
			<ReactFlowProvider>
				<FlowCanvas toast={setToastMsg} />
			</ReactFlowProvider>
			{toastMsg && (
				<div className="fixed top-4 left-1/2 z-100 -translate-x-1/2 rounded-lg bg-foreground px-4 py-2 text-sm text-background shadow-lg">
					{toastMsg}
				</div>
			)}
		</div>
	);
}
