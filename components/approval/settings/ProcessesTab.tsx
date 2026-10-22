"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ProcessSummaryItem,
  ProcessVersionDetail,
  StepDefinitionDetail,
} from "@/lib/approval";
import {
  GitFork,
  Layers,
  ArrowRight,
  Clock,
  Lock,
  Sliders,
  Info,
  Calendar,
  Sparkles,
} from "lucide-react";

interface ProcessesTabProps {
  processes: ProcessSummaryItem[];
  selectedProcessId: string;
  onSelectProcess: (processId: string) => void;
  currentVersionDetail: ProcessVersionDetail | null;
  canManage: boolean;
  onGoToStepSettings: () => void;
}

export function ProcessesTab({
  processes,
  selectedProcessId,
  onSelectProcess,
  currentVersionDetail,
  canManage,
  onGoToStepSettings,
}: ProcessesTabProps) {
  return (
    <div className="space-y-6">
      {/* Header Info Banner */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-foreground text-base flex items-center gap-2">
            <Layers className="size-5 text-primary" />
            Universal Approval Process Definitions
          </h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
            Approval workflows define the sequential stages, approver resolvers, SLA durations, and skip policies for business subjects.
            Active instances remain locked to the version they were submitted under.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="outline" className="bg-card text-xs font-semibold px-3 py-1">
            {processes.length} Active {processes.length === 1 ? "Workflow" : "Workflows"}
          </Badge>
        </div>
      </div>

      {/* Process Selection Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {processes.map((proc) => {
          const isSelected = proc.processId === selectedProcessId;

          return (
            <div
              key={proc.processId}
              onClick={() => onSelectProcess(proc.processId)}
              className={`rounded-xl border p-5 cursor-pointer transition-all duration-200 relative ${
                isSelected
                  ? "border-primary bg-card shadow-md ring-2 ring-primary/20"
                  : "border-border bg-card/60 hover:bg-card hover:border-border/80 shadow-xs"
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                    {proc.subjectTypeCode}
                  </span>
                  <h4 className="font-bold text-foreground text-base mt-0.5">
                    {proc.processName}
                  </h4>
                </div>

                <Badge
                  variant={isSelected ? "default" : "secondary"}
                  className="text-xs font-semibold shrink-0"
                >
                  v{proc.publishedVersionNo} Active
                </Badge>
              </div>

              <p className="text-xs text-muted-foreground line-clamp-2 mb-4">
                {proc.description || "Standard organizational hierarchical approval chain."}
              </p>

              {/* Bindings pill */}
              <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1 font-medium">
                  <GitFork className="size-3.5 text-primary" />
                  {proc.bindings && proc.bindings.length > 0
                    ? `${proc.bindings.length} Binding Rule`
                    : "Default Fallback"}
                </span>
                <span className="font-mono text-[11px]">
                  {proc.processCode}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Process Detail Card */}
      {currentVersionDetail && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
          {/* Process Overview Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-border">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="font-mono text-xs">
                  {currentVersionDetail.subjectTypeCode}
                </Badge>
                <Badge variant="default" className="text-xs font-bold">
                  Version {currentVersionDetail.versionNo} (PUBLISHED)
                </Badge>
              </div>
              <h3 className="text-xl font-bold text-foreground">
                {currentVersionDetail.processName}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Process Code: <span className="font-mono">{currentVersionDetail.processCode}</span> ·{" "}
                Published: {currentVersionDetail.publishedAt ? new Date(currentVersionDetail.publishedAt).toLocaleDateString() : "Active"}
              </p>
            </div>

            {canManage && (
              <Button
                variant="default"
                size="default"
                onClick={onGoToStepSettings}
                className="min-h-[44px] px-5 font-semibold cursor-pointer"
              >
                <Sliders className="size-4 mr-2" />
                Configure Step Settings
              </Button>
            )}
          </div>

          {/* Bindings & Applicability Section */}
          <div className="bg-surface-2/40 rounded-lg p-4 border border-border/70 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <GitFork className="size-4 text-primary" />
              Binding Activation Rules
            </h4>
            <p className="text-xs text-foreground/90">
              This process is automatically selected for <strong>{currentVersionDetail.subjectTypeCode}</strong> submissions when the following priority rules evaluate:
            </p>
            <div className="bg-card border border-border rounded-md p-3 text-xs space-y-1.5 font-mono">
              <div className="flex items-center justify-between text-muted-foreground font-sans">
                <span>Priority: <strong>100</strong> (Precedence Order)</span>
                <span>Status: <strong>Active &amp; Effective</strong></span>
              </div>
              <div className="text-foreground">
                Condition: <span className="text-primary font-semibold">Standard Hierarchical Requisition Approval (Default)</span>
              </div>
            </div>
          </div>

          {/* Stepper Timeline in Plain Words */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Layers className="size-4 text-primary" />
                Configured Workflow Stages ({currentVersionDetail.steps.length} Steps)
              </h4>
              <span className="text-xs text-muted-foreground">
                Sequential stage-ordered resolution
              </span>
            </div>

            <div className="relative border-l-2 border-border ml-5 pl-6 space-y-6">
              {currentVersionDetail.steps.map((step, idx) => (
                <StepStageRow key={step.stepKey} step={step} stageNumber={step.stageNo || idx + 1} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StepStageRow({
  step,
  stageNumber,
}: {
  step: StepDefinitionDetail;
  stageNumber: number;
}) {
  const isInform = step.stepKind === "INFORM";
  const isOptional = step.condition !== null && step.condition !== undefined;

  return (
    <div className="relative">
      {/* Disc Marker */}
      <div className="absolute -left-[35px] top-1 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs shadow-xs ring-4 ring-background">
        {stageNumber}
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-2xs hover:shadow-xs transition-shadow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5">
            <h5 className="font-bold text-foreground text-sm">{step.stepName}</h5>
            <Badge
              variant={isInform ? "outline" : "default"}
              className="text-[10px] uppercase font-semibold"
            >
              {step.stepKind}
            </Badge>
            {isOptional ? (
              <Badge variant="secondary" className="text-[10px] font-semibold bg-warning/15 text-warning-dark border-warning/30">
                Conditional
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[10px] font-semibold flex items-center gap-1 text-muted-foreground">
                <Lock className="size-2.5" />
                Mandatory
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {step.slaHours ? (
              <span className="flex items-center gap-1 bg-surface-2 px-2.5 py-1 rounded-md border border-border/60 font-semibold">
                <Clock className="size-3 text-primary" />
                {step.slaHours} hours SLA
              </span>
            ) : (
              <span className="bg-surface-2 px-2.5 py-1 rounded-md border border-border/60">
                No SLA limit
              </span>
            )}
          </div>
        </div>

        {/* Plain English Resolver Explanation */}
        <div className="text-xs text-foreground/90 bg-surface-2/40 rounded-lg p-3 border border-border/60 mt-2 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <span className="text-muted-foreground font-normal">Approver Resolver:</span>
            <span>{formatResolverInPlainWords(step.resolverType, step.resolverConfig)}</span>
          </div>

          {step.condition && (
            <div className="text-muted-foreground pt-1 border-t border-border/40 mt-1">
              <span className="font-semibold text-foreground">Activation Condition:</span>{" "}
              {formatConditionInPlainWords(step.condition)}
            </div>
          )}

          <div className="flex items-center gap-4 pt-1 text-[11px] text-muted-foreground">
            <span>Timeout Policy: <strong>{step.onTimeout}</strong></span>
            <span>Unresolved Policy: <strong>{step.onUnresolved}</strong></span>
            <span>Permitted Actions: <strong>{step.allowedActions.join(", ")}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatResolverInPlainWords(resolverType: string, config: any): string {
  switch (resolverType) {
    case "ORG_HEAD":
      const level = config?.level || "UNIT";
      if (level === "SECTION") return "Section Head of the requester's section";
      if (level === "DEPARTMENT") return "Department Head of the requester's department";
      if (level === "BUSINESS_UNIT") return "Business Unit Head / VP of the requester's unit";
      return `Head of organization unit (${level})`;
    case "ORG_FUNCTION_HEAD":
      return `Functional Lead (${config?.function || "Finance / PMO"})`;
    case "DIRECT_MANAGER":
      return "Direct Line Manager of the requester";
    case "USER":
      return `Designated User (${config?.userId ? "Specific assigned account" : "Pre-configured user"})`;
    case "ROLE":
      return `Holders of role (${config?.roleCode || "Specified RBAC Role"})`;
    case "NONE":
      return "Broadcast notification (No decision required)";
    default:
      return `${resolverType} resolver`;
  }
}

function formatConditionInPlainWords(condition: any): string {
  if (!condition) return "Unconditional (Always evaluated)";
  try {
    if (condition.field === "includeFinance" && condition.op === "eq" && condition.value === true) {
      return "Evaluates when line item requires dedicated Finance approval (includeFinance = true).";
    }
    if (condition.field === "useTestFlow") {
      return "Evaluates when test workflow flag is enabled.";
    }
    return `Evaluates when ${condition.field || "context"} ${condition.op || "=="} ${JSON.stringify(condition.value)}`;
  } catch {
    return JSON.stringify(condition);
  }
}
