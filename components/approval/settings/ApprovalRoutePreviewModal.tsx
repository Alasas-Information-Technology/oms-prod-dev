"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { previewProcess, PublishProcessVersionInput } from "@/lib/approval";
import { Eye, Loader2, CheckCircle2, User, Building2, ShieldCheck, Clock, AlertTriangle } from "lucide-react";

interface ApprovalRoutePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  processId: string;
  draftSettings?: PublishProcessVersionInput;
}

const SAMPLE_REQUESTERS = [
  {
    id: "1053433E-F36B-1410-85ED-009A959FB122",
    name: "Ahmed Al Suwaidi",
    department: "DAFZA Digital Security & IT",
    section: "Digital Architecture",
    orgUnitId: "F936F483-1D6A-4BA1-B9C3-4607BE982FCE",
  },
  {
    id: "E3687263-E93A-4965-9F82-8A7510133463",
    name: "Salma Al Ketbi",
    department: "Corporate HR & Talent",
    section: "Recruitment Section",
    orgUnitId: "4B1FF1FB-FB64-448A-98C1-8BCFEA8A2761",
  },
];

export function ApprovalRoutePreviewModal({
  isOpen,
  onClose,
  processId,
  draftSettings,
}: ApprovalRoutePreviewModalProps) {
  const [selectedRequesterId, setSelectedRequesterId] = useState<string>(SAMPLE_REQUESTERS[0].id);
  const [includeFinance, setIncludeFinance] = useState<boolean>(true);
  const [amount, setAmount] = useState<number>(150000);

  const [previewResult, setPreviewResult] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const currentRequester =
    SAMPLE_REQUESTERS.find((r) => r.id === selectedRequesterId) || SAMPLE_REQUESTERS[0];

  const runPreview = async () => {
    if (!processId) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await previewProcess(processId, {
        requesterUserId: currentRequester.id,
        orgUnitId: currentRequester.orgUnitId,
        context: {
          useTestFlow: true,
          includeFinance,
          amount,
        },
        versionDraft: draftSettings
          ? {
              ...draftSettings,
              changeNote: draftSettings.changeNote || "Simulated preview draft",
            }
          : undefined,
      });
      setPreviewResult(res);
    } catch (err: any) {
      setError(err?.response?.data?.message || err.message || "Failed to simulate approval route.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      runPreview();
    }
  }, [isOpen, selectedRequesterId, includeFinance, amount]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-6">
        <DialogHeader className="pb-3 border-b border-border shrink-0">
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
            <Eye className="size-5 text-primary" />
            Approval Route Simulation (Preview)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5">
            Completely read-only simulator. Resolves the routing chain against your <strong>draft settings</strong> without writing any database records.
          </DialogDescription>
        </DialogHeader>

        {/* Simulator Parameters */}
        <div className="bg-surface-2/60 p-4 rounded-lg border border-border/80 grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0 text-xs">
          <div>
            <label className="block font-semibold text-foreground mb-1">
              Sample Requester
            </label>
            <select
              value={selectedRequesterId}
              onChange={(e) => setSelectedRequesterId(e.target.value)}
              className="w-full bg-card border border-border rounded-md px-2.5 py-1.5 font-medium text-foreground cursor-pointer focus:outline-none"
            >
              {SAMPLE_REQUESTERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.section})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-foreground mb-1">
              Line Amount (AED)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full bg-card border border-border rounded-md px-2.5 py-1.5 font-medium text-foreground focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-center">
            <label className="block font-semibold text-foreground mb-1">
              Trigger Finance Step
            </label>
            <div className="flex items-center gap-2">
              <Switch
                checked={includeFinance}
                onCheckedChange={setIncludeFinance}
              />
              <span className="font-medium text-foreground">
                {includeFinance ? "Yes (Included)" : "No (Bypassed)"}
              </span>
            </div>
          </div>
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto py-4">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p>Simulating approval route...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm flex items-start gap-3">
              <AlertTriangle className="size-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Simulation Error</p>
                <p className="text-xs mt-1 text-foreground/80">{error}</p>
              </div>
            </div>
          ) : previewResult ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground pb-2 border-b border-border/60">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <CheckCircle2 className="size-4 text-success" />
                  Route Resolved ({previewResult.steps?.length || 0} Stages)
                </div>
                <span>
                  Using Draft Overrides:{" "}
                  <strong>{draftSettings ? "Active in Memory" : "Published Version"}</strong>
                </span>
              </div>

              {/* Stepper Timeline */}
              <div className="relative border-l-2 border-border/80 ml-5 pl-6 space-y-6">
                {previewResult.steps?.map((step: any, idx: number) => {
                  const isSkipped = step.state === "SKIPPED" || step.state === "NOT_REQUIRED";
                  const isCurrent = step.state === "PENDING" || idx === 0;

                  return (
                    <div key={step.stepKey || idx} className="relative">
                      {/* Circle Marker */}
                      <div
                        className={`absolute -left-[35px] top-0.5 flex size-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                          isSkipped
                            ? "bg-muted text-muted-foreground border border-border"
                            : isCurrent
                            ? "bg-primary text-primary-foreground shadow-sm ring-4 ring-primary/20"
                            : "bg-surface-2 text-foreground border border-border"
                        }`}
                      >
                        {step.stage || idx + 1}
                      </div>

                      {/* Step Details Card */}
                      <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-foreground text-sm">
                                {step.name || step.stepName}
                              </h4>
                              <Badge
                                variant={
                                  step.kind === "INFORM"
                                    ? "outline"
                                    : isSkipped
                                    ? "secondary"
                                    : "default"
                                }
                                className="text-[10px] uppercase font-semibold"
                              >
                                {step.kind || "APPROVAL"}
                              </Badge>
                              {isSkipped && (
                                <span className="text-xs text-muted-foreground font-medium">
                                  (Skipped / Not Required)
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Step Key: <span className="font-mono">{step.stepKey}</span>
                            </p>
                          </div>

                          {/* SLA Badge */}
                          {step.slaHours && !isSkipped && (
                            <div className="flex items-center gap-1 text-xs font-semibold text-muted-foreground bg-surface-2 px-2.5 py-1 rounded-md border border-border/60">
                              <Clock className="size-3.5" />
                              {step.slaHours}h SLA
                            </div>
                          )}
                        </div>

                        {/* Resolved Approvers */}
                        {step.tasks && step.tasks.length > 0 ? (
                          <div className="mt-3 pt-3 border-t border-border/60">
                            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">
                              Designated Approvers
                            </span>
                            <div className="space-y-1">
                              {step.tasks.map((task: any, tIdx: number) => (
                                <div
                                  key={tIdx}
                                  className="flex items-center gap-2 text-xs font-medium text-foreground bg-surface-2/60 px-2.5 py-1.5 rounded-md"
                                >
                                  <User className="size-3.5 text-primary" />
                                  <span>{task.assignee?.name || task.assignedToName || "Assigned Approver"}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-2 text-xs text-muted-foreground italic">
                            {isSkipped ? "Bypassed based on rule conditions." : "Auto-resolves dynamically at runtime."}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="pt-3 border-t border-border flex justify-end shrink-0">
          <Button variant="outline" onClick={onClose} className="min-h-[44px]">
            Close Preview
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
