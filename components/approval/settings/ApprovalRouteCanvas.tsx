"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BaseEdge, getSmoothStepPath, Handle, MarkerType, Panel, Position, ReactFlow, useReactFlow, useStore, useStoreApi, useViewport,
  type Edge, type EdgeProps, type Node, type NodeProps, type XYPosition,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Bell, Check, ChevronRight, GitBranch, Maximize, Minus, Play, Plus, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { DottedCanvasGrid } from "@/components/organization/chart/DottedCanvasGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { ApprovalStep, Definition, Texts, Validation } from "@/lib/approval-config/types";

interface Props {
  definition: Definition;
  mobile: boolean;
  texts: Texts;
  validation?: Validation;
  selectedStep?: string;
  onSelectStep: (key: string, trigger: HTMLButtonElement) => void;
  onAddStep?: (after: number) => string | undefined;
  onAddBeside?: (stage: number) => string | undefined;
  inspector?: ReactNode;
  test?: ReactNode;
}

const nodeWidth = 256;
const nodeHeight = 116;
const rowGap = 184;
const columnGap = 304;

type GraphNode = Node<{
  name?: string;
  kind: ApprovalStep["kind"] | "start" | "end" | "junction";
  stage?: number;
  stepKey?: string;
  description?: string;
  conditional?: boolean;
  errors?: number;
}, "approval">;

type Placement = "after" | "parallel";
type Insertion = { key: string; placement: Placement };
type RouteEdge = Edge<Record<string, never>, "route">;

const placementOptions = [
  { id: "after", label: "Add after", hint: "Start a new stage below" },
  { id: "parallel", label: "Add in parallel", hint: "Run in the same stage" },
] as const;
const placementEase = [0.2, 0.75, 0.25, 1] as const;

function PlacementDiagram({ placement, active }: { placement: Placement; active: boolean }) {
  const parallel = placement === "parallel";
  const reducedMotion = useReducedMotion();
  const path = parallel ? "M10 22V17Q10 14 13 14H31Q34 14 34 17V22" : "M22 17V27";

  return <svg viewBox="0 0 44 44" aria-hidden="true" className="!size-11 shrink-0 rounded-lg bg-primary/10 text-primary">
    <path d={path} fill="none" stroke="currentColor" strokeDasharray="2 2" strokeWidth="1.5" />
    {active && <motion.path d={path} fill="none" stroke="currentColor" strokeWidth="2"
      initial={reducedMotion ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25, ease: placementEase }} />}
    <rect x={parallel ? 4 : 16} y={parallel ? 21 : 7} width="12" height="9" rx="2" fill="var(--card)" stroke="var(--muted-foreground)" />
    <rect x={parallel ? 28 : 16} y={parallel ? 21 : 27} width="12" height="9" rx="2" fill="var(--card)" stroke="currentColor" />
  </svg>;
}

function InsertStep({ name, stage }: { name?: string; stage?: number }) {
  const { insert, onAddBeside, reducedMotion } = useCanvasActions();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Placement>();

  return (
    <>
      {open && preview && <svg aria-hidden="true" viewBox="0 0 44 44"
        className={cn("pointer-events-none absolute z-10 size-11 overflow-visible text-primary",
          preview === "after" ? cn("left-1/2 top-full -translate-x-1/2", stage == null && "top-[calc(100%-1.5rem)]") : "left-full top-1/2 -translate-y-1/2")}>
        <motion.path d={preview === "after" ? "M22 0V35" : "M0 22H35"} fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" initial={reducedMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: placementEase }} />
        <circle cx={preview === "after" ? 22 : 35} cy={preview === "after" ? 35 : 22} r="4" fill="var(--card)" stroke="currentColor" strokeWidth="2" />
      </svg>}
      <Popover open={open} onOpenChange={(next) => { setOpen(next); setPreview(undefined); }}>
        <PopoverTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={`Add a step from ${name}`}
            className={cn("nodrag nopan pointer-events-auto absolute left-1/2 z-10 size-11 -translate-x-1/2 rounded-full hover:bg-transparent",
              stage == null ? "bottom-0" : "-bottom-6")}>
            <motion.span initial={false} animate={{ rotate: open && !reducedMotion ? 45 : 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2, ease: placementEase }}
              className={cn("grid size-7 place-items-center rounded-full border border-border bg-card shadow-sm",
                open && "border-primary bg-primary/15")}>
              <Plus aria-hidden="true" className="size-4" />
            </motion.span>
          </Button>
        </PopoverTrigger>
        <PopoverContent aria-label={`Add a step from ${name}`} collisionPadding={12} sideOffset={5}
          className="w-64 max-w-[calc(100vw-1.5rem)] p-1.5 sm:w-72 data-[state=open]:animate-none data-[state=closed]:animate-none">
          <motion.div initial={reducedMotion ? false : { clipPath: "inset(0 0 100% 0 round 8px)" }}
            animate={{ clipPath: "inset(0 0 0% 0 round 8px)" }} transition={{ duration: 0.21, ease: placementEase }}>
            {placementOptions.filter(({ id }) => id === "after" || (stage != null && onAddBeside)).map(({ id, label, hint }) =>
              <Button key={id} type="button" variant="ghost" className="h-auto min-h-14 w-full justify-start gap-2.5 px-1.5 py-1.5 text-left motion-reduce:transition-none"
                onPointerEnter={() => setPreview(id)} onPointerLeave={() => setPreview(undefined)}
                onFocus={() => setPreview(id)} onBlur={() => setPreview(undefined)}
                onClick={() => {
                  insert(id, stage ?? 0);
                  setOpen(false);
                  setPreview(undefined);
                }}>
                <PlacementDiagram placement={id} active={preview === id} />
                <span className="min-w-0 whitespace-normal">
                  <span className="block text-sm font-semibold text-foreground">{label}</span>
                  <span className="block text-xs font-normal text-muted-foreground">{hint}</span>
                </span>
              </Button>)}
          </motion.div>
        </PopoverContent>
      </Popover>
    </>
  );
}

const nodeIcons = { start: Play, end: Check, APPROVAL: ShieldCheck, INFORM: Bell };

function RouteNode({ data }: NodeProps<GraphNode>) {
  const { selectStep, selectedStep, onAddStep, insertion, reducedMotion } = useCanvasActions();
  const isInserted = insertion != null && insertion.key === data.stepKey;
  const arrival = !reducedMotion && isInserted ? insertion.placement : undefined;
  const active = data.stepKey != null && selectedStep === data.stepKey;
  const { screenToFlowPosition, setCenter, getZoom } = useReactFlow();
  const junction = data.kind === "junction";
  const Icon = data.kind === "junction" ? null : nodeIcons[data.kind];
  function revealOnFocus(button: HTMLButtonElement) {
    if (!button.matches(":focus-visible")) return;
    const viewport = button.closest(".react-flow")?.getBoundingClientRect();
    const bounds = button.getBoundingClientRect();
    if (!viewport || (bounds.left >= viewport.left && bounds.right <= viewport.right &&
      bounds.top >= viewport.top + 50 && bounds.bottom <= viewport.bottom - 60)) return;
    const zoom = getZoom();
    const center = screenToFlowPosition({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
    void setCenter(center.x, center.y, { zoom });
  }
  const terminal = data.kind === "start" || data.kind === "end";
  const portClass = cn(
    "!pointer-events-none !size-2 !border-2 !border-card !bg-muted-foreground",
    junction && "!opacity-0",
    active && "!bg-primary",
  );

  return (
    <>
      {data.kind !== "start" && <Handle aria-hidden="true" type="target" position={Position.Top}
        className={cn(portClass, terminal && "!top-6")} />}
      {junction ? <div aria-hidden="true" className="size-1.5 rounded-full bg-muted-foreground/65" /> : (
        <div className="relative grid h-[116px] w-64 grid-cols-1 place-items-center">
          {terminal ? (
            <div className={cn("flex h-[68px] w-full items-center gap-3 rounded-full border px-3.5 shadow-xs",
              data.kind === "end" ? "border-success/30 bg-card" : "border-border bg-card")}>
              {Icon && <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-foreground",
                data.kind === "end" ? "bg-success/15" : "bg-secondary/10 dark:bg-muted")}>
                <Icon aria-hidden="true" className="size-4" />
              </span>}
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">{data.name}</span>
                <span className="block text-xs text-muted-foreground">{data.description}</span>
              </span>
            </div>
          ) : (
            <motion.div className="size-full min-w-0"
              initial={arrival ? {
                clipPath: arrival === "after" ? "inset(0 0 88% 0 round 12px)" : "inset(0 92% 0 0 round 12px)",
                x: arrival === "parallel" ? -20 : 0,
                y: arrival === "after" ? -16 : 0,
              } : false}
              animate={{ clipPath: "inset(-4% -4% -4% -4% round 12px)", x: 0, y: 0 }}
              transition={{ duration: arrival ? 0.38 : 0, delay: arrival ? 0.1 : 0, ease: placementEase }}>
              <Button type="button" variant="outline" aria-pressed={active}
                onFocus={(event) => revealOnFocus(event.currentTarget)}
                onClick={(event) => { if (data.stepKey) selectStep(data.stepKey, event.currentTarget); }}
                className={cn(
                  "nodrag nopan group/step pointer-events-auto h-full w-full flex-col items-stretch justify-center gap-0 overflow-hidden rounded-xl bg-card p-0 text-left shadow-xs motion-safe:transition-[background-color,border-color,box-shadow,scale] motion-safe:active:scale-[0.98] motion-reduce:transition-none",
                  active || isInserted ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/70 hover:bg-card",
                )}>
                <span className="flex min-h-8 items-center gap-2 border-b border-border/80 bg-muted/45 px-3 text-xs">
                  <span className="font-semibold text-foreground">{data.kind === "INFORM" ? "Notification" : "Approval"}</span>
                  {data.conditional && <span title="Conditional"><GitBranch aria-hidden="true" className="size-3.5 text-muted-foreground" /><span className="sr-only">Conditional</span></span>}
                  {Boolean(data.errors) && <Badge variant="destructive" className="px-1.5 py-0">{data.errors} {data.errors === 1 ? "issue" : "issues"}</Badge>}
                  <span className="ml-auto font-medium text-muted-foreground tabular-nums">Step {data.stage}</span>
                </span>
                <span className="flex min-h-0 flex-1 items-center gap-3 px-3">
                  {Icon && <span className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-lg text-foreground",
                    data.kind === "INFORM" ? "bg-accent/15" : "bg-primary/20",
                  )}><Icon aria-hidden="true" className="size-[18px]" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-foreground" title={data.name}>{data.name}</span>
                    {data.description && <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground" title={data.description}>{data.description}</span>}
                  </span>
                  <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground motion-safe:transition-transform group-hover/step:translate-x-0.5 motion-reduce:transform-none" />
                </span>
              </Button>
            </motion.div>
          )}
          {onAddStep && data.kind !== "end" && <InsertStep name={data.name} stage={data.stage} />}
        </div>
      )}
      {data.kind !== "end" && <Handle aria-hidden="true" type="source" position={Position.Bottom} className={cn(portClass, terminal && "!bottom-6")} />}
    </>
  );
}


const CanvasActions = createContext<Pick<Props, "selectedStep" | "onAddStep" | "onAddBeside"> & {
  selectStep: Props["onSelectStep"];
  insert: (placement: Placement, stage: number) => void;
  insertion?: Insertion;
  reducedMotion: boolean;
}>({
  reducedMotion: false,
  selectStep: () => undefined,
  insert: () => undefined,
});
const useCanvasActions = () => useContext(CanvasActions);
const nodeTypes = { approval: RouteNode };

function RouteConnector({ id, style, markerEnd, source, target, ...coordinates }: EdgeProps<RouteEdge>) {
  const { insertion, reducedMotion } = useCanvasActions();
  const [path] = getSmoothStepPath({ ...coordinates, offset: 8, borderRadius: 8 });
  const insertedId = insertion && `step:${insertion.key}`;
  const incoming = target === insertedId;
  const outgoing = source === insertedId;
  return <>
    <BaseEdge id={id} path={path} style={style} markerEnd={markerEnd} interactionWidth={0} />
    {!reducedMotion && insertion && (incoming || outgoing) && <motion.path
      key={insertion.key}
      d={path} fill="none" stroke="var(--primary)" strokeWidth={3} strokeLinecap="round" pointerEvents="none"
      initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: [1, 1, 0] }}
      transition={{ duration: 0.52, delay: outgoing ? 0.15 : 0, ease: placementEase }} />}
  </>;
}

const edgeTypes = { route: RouteConnector };

function RevealInsertion({ position, hasInspector }: { position?: XYPosition; hasInspector: boolean }) {
  const { getViewport, setCenter } = useReactFlow();
  const store = useStoreApi();
  const reducedMotion = useReducedMotion();
  const x = position?.x;
  const y = position?.y;

  useEffect(() => {
    if (x == null || y == null) return;
    const { width, height } = store.getState();
    if (!width || !height) return;
    const viewport = getViewport();
    const inset = hasInspector ? Math.min(width * 0.41, 368) + 12 : 0;
    const left = x * viewport.zoom + viewport.x;
    const top = y * viewport.zoom + viewport.y;
    if (left >= 12 && left + nodeWidth * viewport.zoom <= width - inset - 12 &&
      top >= 24 && top + nodeHeight * viewport.zoom <= height - 68) return;
    const zoom = Math.min(viewport.zoom, (width - inset - 24) / nodeWidth, (height - 92) / nodeHeight);
    void setCenter(x + nodeWidth / 2 + inset / (zoom * 2), y + nodeHeight / 2, {
      zoom,
      duration: reducedMotion ? 0 : 280,
    });
  }, [getViewport, hasInspector, reducedMotion, setCenter, store, x, y]);
  return null;
}

function buildGraph(definition: Definition, texts: Texts, validation?: Validation) {
  const stages = new Map<number, ApprovalStep[]>();
  for (const step of definition.steps) {
    const stage = stages.get(step.stageNo);
    if (stage) stage.push(step);
    else stages.set(step.stageNo, [step]);
  }
  const issues = new Map<string, number>();
  for (const issue of validation?.errors ?? []) {
    if (issue.stepKey) issues.set(issue.stepKey, (issues.get(issue.stepKey) ?? 0) + 1);
  }

  const nodes: GraphNode[] = [];
  const edges: RouteEdge[] = [];
  function node(id: string, x: number, y: number, data: GraphNode["data"]) {
    const junction = data.kind === "junction";
    nodes.push({ id, type: "approval", position: { x, y }, data, width: junction ? 6 : nodeWidth,
      height: junction ? 6 : nodeHeight, focusable: false, selectable: false });
    return id;
  }
  function connect(source: string, target: string, arrow = true) {
    edges.push({ id: JSON.stringify([source, target]), source, target, type: "route", selectable: false,
      style: { stroke: "var(--muted-foreground)", strokeWidth: 1.5 },
      markerEnd: arrow ? { type: MarkerType.ArrowClosed, color: "var(--muted-foreground)", width: 13, height: 13 } : undefined });
  }

  let previous = [node("start", 0, 0, { name: "Request submitted", kind: "start", description: "By the requester" })];
  let y = 0;
  function connectRow(row: string[]) {
    if (previous.length === 1 && row.length === 1) {
      connect(previous[0], row[0]);
    } else {
      const junction = node(`junction:${y}`, nodeWidth / 2 - 3, y - (rowGap - nodeHeight) / 2 - 3, { kind: "junction" });
      for (const id of previous) connect(id, junction, false);
      for (const id of row) connect(junction, id);
    }
    previous = row;
  }

  for (const [stage, steps] of [...stages].sort(([a], [b]) => a - b)) {
    y += rowGap;
    connectRow(steps.map((step, index) => node(`step:${step.stepKey}`, (index - (steps.length - 1) / 2) * columnGap, y, {
      name: step.name, kind: step.kind, stage, stepKey: step.stepKey, description: texts.steps[step.stepKey]?.who,
      conditional: Boolean(step.condition), errors: issues.get(step.stepKey),
    })));
  }
  y += rowGap;
  if (stages.size) connectRow([node("end", 0, y, { name: "Approved", kind: "end", description: "The request goes live" })]);
  return { nodes, edges };
}

function CanvasControls({ hasInspector }: { hasInspector: boolean }) {
  const width = useStore((state) => state.width);
  const inspectorWidth = hasInspector ? Math.min(width * 0.41, 368) + 12 : 0;
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  const reducedMotion = useReducedMotion();
  const duration = reducedMotion ? 0 : 220;
  return (
    <Panel position={inspectorWidth ? "bottom-left" : "bottom-center"} className="!m-3 flex items-center gap-0.5 rounded-xl border border-border bg-card p-0.5 shadow-sm sm:!m-4">
      <Button type="button" variant="ghost" size="icon" className="size-11" onClick={() => void zoomOut({ duration })} aria-label="Zoom out" title="Zoom out"><Minus /></Button>
      <span className="w-9 text-center text-xs tabular-nums text-muted-foreground" aria-label={`Zoom ${Math.round(zoom * 100)} percent`}>{Math.round(zoom * 100)}%</span>
      <Button type="button" variant="ghost" size="icon" className="size-11" onClick={() => void zoomIn({ duration })} aria-label="Zoom in" title="Zoom in"><Plus /></Button>
      <Button type="button" variant="ghost" size="icon" className="size-11" onClick={() => void fitView({ padding: inspectorWidth ? { top: "56px", right: `${inspectorWidth}px`, bottom: "64px", left: "24px" } : 0.16, maxZoom: 1, duration })} aria-label="Fit route" title="Fit route"><Maximize /></Button>
    </Panel>
  );
}

export function ApprovalRouteCanvas({ definition, mobile, texts, validation, selectedStep, onSelectStep, onAddStep, onAddBeside, inspector, test }: Props) {
  const { nodes, edges } = useMemo(() => buildGraph(definition, texts, validation), [definition, texts, validation]);
  const [insertion, setInsertion] = useState<Insertion>();
  const reducedMotion = Boolean(useReducedMotion());
  useEffect(() => {
    if (!insertion) return;
    const timer = window.setTimeout(() => setInsertion(undefined), 1100);
    return () => window.clearTimeout(timer);
  }, [insertion]);
  const insertedNode = insertion && nodes.find(({ data }) => data.stepKey === insertion.key);

  function insert(placement: Placement, stage: number) {
    const key = (placement === "after" ? onAddStep : onAddBeside)?.(stage);
    if (key) setInsertion({ key, placement });
  }

  const initialStep = nodes.find(({ position }) => position.y === rowGap);
  const lastRow = nodes.at(-1)?.position.y ?? 0;
  const initialNodes = (mobile || lastRow > rowGap * 4) && initialStep ? [nodes[0], initialStep] : undefined;
  const selectedId = selectedStep ? `step:${selectedStep}` : undefined;
  const highlightedEdges = useMemo(() => edges.map((edge) => edge.source === selectedId || edge.target === selectedId
    ? { ...edge, style: { ...edge.style, stroke: "var(--primary)", strokeWidth: 2 },
      markerEnd: edge.markerEnd && typeof edge.markerEnd !== "string" ? { ...edge.markerEnd, color: "var(--primary)" } : edge.markerEnd }
    : edge), [edges, selectedId]);

  return (
    <section aria-label="Approval route canvas" className="relative isolate flex min-h-52 min-w-0 flex-1 overflow-hidden rounded-xl border border-border bg-muted/25">
      <CanvasActions.Provider value={{ selectStep: onSelectStep, selectedStep, onAddStep, onAddBeside, insert, insertion, reducedMotion }}>
        <div className="absolute inset-0">
          <ReactFlow nodes={nodes} edges={highlightedEdges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} nodesDraggable={false} nodesConnectable={false}
            elementsSelectable={false} edgesFocusable={false} deleteKeyCode={null} zoomOnDoubleClick={false}
            panOnDrag panOnScroll zoomOnScroll={false} zoomOnPinch minZoom={0.15} maxZoom={1.75}
            fitView fitViewOptions={{
              padding: mobile && lastRow > rowGap * 2 ? { top: "68px", bottom: "32%", left: "16px", right: "16px" } : 0.2,
              maxZoom: 0.95,
              nodes: initialNodes,
            }} proOptions={{ hideAttribution: true }}>
            <RevealInsertion position={insertedNode?.position} hasInspector={Boolean(inspector)} />
            <DottedCanvasGrid className="motion-reduce:[&>div]:transition-none" />
            {!definition.steps.length && <Panel position="bottom-center" className="!mb-[4.5rem] rounded-lg bg-card px-3 py-2 text-xs text-muted-foreground shadow-sm">
              {onAddStep ? "Use the + button to add the first step." : "There are no approval steps."}
            </Panel>}
            {test && <Panel position="top-left" className="!m-3 sm:!m-4">{test}</Panel>}
            <CanvasControls hasInspector={Boolean(inspector)} />
          </ReactFlow>
        </div>
      </CanvasActions.Provider>
      <p role="status" className="sr-only">
        {insertedNode ? `Step added ${insertion?.placement === "parallel" ? "in parallel" : "in a new stage"}. Select it to configure.` : ""}
      </p>
      {inspector && <div className="pointer-events-none absolute inset-y-3 right-3 z-10 hidden w-[min(41%,23rem)] md:block [&>*]:pointer-events-auto">{inspector}</div>}
    </section>
  );
}
