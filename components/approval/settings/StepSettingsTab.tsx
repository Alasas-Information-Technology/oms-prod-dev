"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ProcessVersionDetail,
  StepDefinitionDetail,
  ProcessSettingsDetail,
  StepSettingsUpdateInput,
} from "@/lib/approval";
import {
  Sliders,
  Clock,
  Bell,
  AlertTriangle,
  Lock,
  ShieldCheck,
  UserCheck,
  CheckSquare,
  Building,
} from "lucide-react";

interface StepSettingsTabProps {
  versionDetail: ProcessVersionDetail;
  processDraft: ProcessSettingsDetail;
  stepDrafts: Record<string, StepSettingsUpdateInput>;
  onUpdateProcessSetting: <K extends keyof ProcessSettingsDetail>(
    key: K,
    val: ProcessSettingsDetail[K],
  ) => void;
  onUpdateStepSetting: (
    stepKey: string,
    patch: Partial<StepSettingsUpdateInput>,
  ) => void;
}

export function StepSettingsTab({
  versionDetail,
  processDraft,
  stepDrafts,
  onUpdateProcessSetting,
  onUpdateStepSetting,
}: StepSettingsTabProps) {
  return (
    <div className="space-y-8">
      {/* ─── 1. Process-Level Global Policies ─────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <Sliders className="size-5 text-primary" />
              Process-Level Governance Policies
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Rules governing resubmission lifecycle, self-approval bypass, duplicate approver skipping, and hierarchy fallback.
            </p>
          </div>
          <Badge variant="outline" className="text-xs font-semibold">
            Version {versionDetail.versionNo}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-sm">
          {/* Resubmit Mode */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-foreground">
              Resubmission Lifecycle Mode
            </Label>
            <p className="text-[11px] text-muted-foreground">
              Determines where a requisition returns after send-back edits.
            </p>
            <select
              value={processDraft.resubmitMode || "RESUME_IF_UNCHANGED"}
              onChange={(e) =>
                onUpdateProcessSetting("resubmitMode", e.target.value as any)
              }
              className="w-full bg-surface-2 border border-border rounded-md px-3 py-2.5 font-medium text-foreground cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20 min-h-[44px]"
            >
              <option value="RESUME_IF_UNCHANGED">
                Resume if Unchanged (Fast-track prior approvals)
              </option>
              <option value="RESUME">
                Resume at Rejecting Step
              </option>
              <option value="RESTART">
                Full Restart (Re-run all approval stages)
              </option>
            </select>
          </div>

          {/* Missing Head Policy */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-foreground">
              Missing Hierarchy Head Policy
            </Label>
            <p className="text-[11px] text-muted-foreground">
              Fallback action when a unit has no active manager assigned.
            </p>
            <select
              value={processDraft.missingHeadBehavior || "BLOCK"}
              onChange={(e) =>
                onUpdateProcessSetting("missingHeadBehavior", e.target.value as any)
              }
              className="w-full bg-surface-2 border border-border rounded-md px-3 py-2.5 font-medium text-foreground cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20 min-h-[44px]"
            >
              <option value="BLOCK">Block Workflow (Require manual intervention)</option>
              <option value="SKIP">Skip Stage (Escalate to next level)</option>
              <option value="FALLBACK">Fallback to Parent Unit Head</option>
            </select>
          </div>

          {/* Auto-Close Expiry Days */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-foreground">
              Auto-Close Expiry (Days)
            </Label>
            <p className="text-[11px] text-muted-foreground">
              Maximum days before pending requests auto-expire (0 to disable).
            </p>
            <Input
              type="number"
              min={0}
              max={365}
              value={processDraft.autoCloseDays ?? 30}
              onChange={(e) =>
                onUpdateProcessSetting("autoCloseDays", Number(e.target.value))
              }
              className="min-h-[44px] bg-surface-2 text-foreground font-semibold"
            />
          </div>

          {/* Skip Self Toggle */}
          <div className="flex items-center justify-between p-3.5 bg-surface-2/40 rounded-lg border border-border/60">
            <div>
              <span className="text-xs font-bold text-foreground block">
                Skip Self-Approval
              </span>
              <span className="text-[11px] text-muted-foreground">
                Auto-approve step if requester is the assigned head
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={processDraft.skipSelf ?? true}
                onCheckedChange={(checked) =>
                  onUpdateProcessSetting("skipSelf", checked)
                }
              />
              <span className="text-xs font-semibold text-foreground w-7">
                {processDraft.skipSelf ? "Yes" : "No"}
              </span>
            </div>
          </div>

          {/* Skip Duplicates Toggle */}
          <div className="flex items-center justify-between p-3.5 bg-surface-2/40 rounded-lg border border-border/60">
            <div>
              <span className="text-xs font-bold text-foreground block">
                Skip Duplicate Approver
              </span>
              <span className="text-[11px] text-muted-foreground">
                Auto-approve step if user already approved an earlier stage
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={processDraft.skipDuplicates ?? true}
                onCheckedChange={(checked) =>
                  onUpdateProcessSetting("skipDuplicates", checked)
                }
              />
              <span className="text-xs font-semibold text-foreground w-7">
                {processDraft.skipDuplicates ? "Yes" : "No"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 2. Per-Step SLA, Escalation & Policy Controls ───────────────── */}
      <div className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Clock className="size-5 text-primary" />
            Stage-by-Stage Step Settings &amp; SLA Rules
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure resolution SLAs (1–720 hours), reminder notices, and automated escalation targets.
            Mandatory steps cannot be toggled off. Resolver hierarchies are fixed by system policy.
          </p>
        </div>

        <div className="space-y-5">
          {versionDetail.steps.map((step) => {
            const draft = stepDrafts[step.stepKey] || {
              stepKey: step.stepKey,
              slaHours: step.slaHours || 48,
              reminderAfter: step.reminderAfterHours || 24,
              escalateAfter: step.escalateAfterHours || 48,
              escalateTo: step.escalateTo || "",
              isEnabled: step.enabled !== false,
              commentRequiredOn: ["REJECT", "SEND_BACK"],
            };

            const isMandatory = !step.condition;
            const isEscalateInvalid =
              draft.escalateAfter &&
              draft.reminderAfter &&
              draft.escalateAfter <= draft.reminderAfter;

            return (
              <div
                key={step.stepKey}
                className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-5 transition-all"
              >
                {/* Step Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/60">
                  <div className="flex items-center gap-3">
                    <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
                      {step.stageNo}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-foreground text-sm">
                          {step.stepName}
                        </h4>
                        <span className="text-xs font-mono text-muted-foreground">
                          ({step.stepKey})
                        </span>
                        <Badge
                          variant={step.stepKind === "INFORM" ? "outline" : "default"}
                          className="text-[10px] uppercase font-semibold"
                        >
                          {step.stepKind}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Resolver: <strong className="text-foreground">{step.resolverType}</strong> · Action Mode: <strong>{step.mode}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Step Enable/Disable Switch (Mandatory Steps Have No Switch) */}
                  <div className="flex items-center gap-3">
                    {isMandatory ? (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-2 border border-border/60 text-xs text-muted-foreground font-semibold">
                        <Lock className="size-3.5 text-muted-foreground" />
                        <span>Mandatory Stage (No switch)</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5 bg-surface-2/60 px-3 py-1.5 rounded-lg border border-border/60">
                        <span className="text-xs font-bold text-foreground">
                          Include Step:
                        </span>
                        <Switch
                          checked={draft.isEnabled ?? true}
                          onCheckedChange={(checked) =>
                            onUpdateStepSetting(step.stepKey, { isEnabled: checked })
                          }
                        />
                        <span className="text-xs font-semibold text-foreground w-7">
                          {draft.isEnabled ? "Yes" : "No"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Step Form Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  {/* SLA Hours */}
                  <div>
                    <Label className="block font-semibold text-foreground mb-1">
                      SLA Resolution (Hours)
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      max={720}
                      value={draft.slaHours ?? 48}
                      onChange={(e) =>
                        onUpdateStepSetting(step.stepKey, {
                          slaHours: Math.min(720, Math.max(1, Number(e.target.value))),
                        })
                      }
                      className="min-h-[44px] bg-surface-2 font-semibold"
                    />
                    <span className="text-[11px] text-muted-foreground mt-1 block">
                      Permitted: 1 to 720 hours
                    </span>
                  </div>

                  {/* Reminder After Hours */}
                  <div>
                    <Label className="block font-semibold text-foreground mb-1">
                      Reminder After (Hours)
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      max={720}
                      value={draft.reminderAfter ?? 24}
                      onChange={(e) =>
                        onUpdateStepSetting(step.stepKey, {
                          reminderAfter: Number(e.target.value),
                        })
                      }
                      className="min-h-[44px] bg-surface-2 font-semibold"
                    />
                    <span className="text-[11px] text-muted-foreground mt-1 block">
                      Sends nudge to approver
                    </span>
                  </div>

                  {/* Escalate After Hours */}
                  <div>
                    <Label className="block font-semibold text-foreground mb-1">
                      Escalate After (Hours)
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      max={720}
                      value={draft.escalateAfter ?? 48}
                      onChange={(e) =>
                        onUpdateStepSetting(step.stepKey, {
                          escalateAfter: Number(e.target.value),
                        })
                      }
                      className={`min-h-[44px] bg-surface-2 font-semibold ${
                        isEscalateInvalid ? "border-danger text-danger" : ""
                      }`}
                    />
                    <span
                      className={`text-[11px] mt-1 block ${
                        isEscalateInvalid ? "text-danger font-bold" : "text-muted-foreground"
                      }`}
                    >
                      {isEscalateInvalid
                        ? "Must be > reminder duration!"
                        : "Triggers escalation task"}
                    </span>
                  </div>

                  {/* Escalate To Target */}
                  <div>
                    <Label className="block font-semibold text-foreground mb-1">
                      Escalate To Target
                    </Label>
                    <Input
                      type="text"
                      placeholder="e.g. SYSTEM_ADMIN or user UUID"
                      value={draft.escalateTo ?? ""}
                      onChange={(e) =>
                        onUpdateStepSetting(step.stepKey, {
                          escalateTo: e.target.value,
                        })
                      }
                      className="min-h-[44px] bg-surface-2 font-mono text-xs"
                    />
                    <span className="text-[11px] text-muted-foreground mt-1 block">
                      User UUID or active Role Code
                    </span>
                  </div>
                </div>

                {/* Comment Requirements Checkboxes */}
                <div className="pt-3 border-t border-border/40 flex flex-wrap items-center gap-6 text-xs">
                  <span className="font-bold text-muted-foreground uppercase tracking-wider text-[11px]">
                    Require Written Comment On:
                  </span>
                  {["APPROVE", "REJECT", "SEND_BACK"].map((action) => {
                    const currentReqs: string[] = draft.commentRequiredOn || ["REJECT", "SEND_BACK"];
                    const isChecked = currentReqs.includes(action);

                    return (
                      <label
                        key={action}
                        className="flex items-center gap-2 cursor-pointer font-medium text-foreground select-none"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...currentReqs, action]
                              : currentReqs.filter((a) => a !== action);
                            onUpdateStepSetting(step.stepKey, { commentRequiredOn: next });
                          }}
                          className="size-4 rounded text-primary focus:ring-primary border-border cursor-pointer"
                        />
                        <span>{action}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
