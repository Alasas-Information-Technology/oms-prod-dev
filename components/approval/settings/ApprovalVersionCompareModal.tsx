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
import { ProcessVersionDetail, ProcessVersionHistoryItem, getProcessVersion } from "@/lib/approval";
import { GitCompare, Loader2, ArrowRight, Check, X, ShieldAlert } from "lucide-react";

interface ApprovalVersionCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  processId: string;
  versionsList: ProcessVersionHistoryItem[];
  initialVersionA?: number;
  initialVersionB?: number;
}

export function ApprovalVersionCompareModal({
  isOpen,
  onClose,
  processId,
  versionsList,
  initialVersionA,
  initialVersionB,
}: ApprovalVersionCompareModalProps) {
  const defaultA = initialVersionA || versionsList?.[0]?.versionNo || 1;
  const defaultB =
    initialVersionB ||
    (versionsList && versionsList.length > 1
      ? versionsList[1].versionNo
      : versionsList?.[0]?.versionNo || 1);

  const [versionANo, setVersionANo] = useState<number>(defaultA);
  const [versionBNo, setVersionBNo] = useState<number>(defaultB);

  const [versionA, setVersionA] = useState<ProcessVersionDetail | null>(null);
  const [versionB, setVersionB] = useState<ProcessVersionDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (initialVersionA) {
      setVersionANo(initialVersionA);
    } else if (versionsList && versionsList.length > 0) {
      setVersionANo(versionsList[0].versionNo);
    }

    if (initialVersionB) {
      setVersionBNo(initialVersionB);
    } else if (versionsList && versionsList.length > 1) {
      setVersionBNo(versionsList[1].versionNo);
    } else if (versionsList && versionsList.length > 0) {
      setVersionBNo(versionsList[0].versionNo);
    }
  }, [initialVersionA, initialVersionB, versionsList]);

  useEffect(() => {
    if (!isOpen || !processId) return;

    let isMounted = true;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([
      getProcessVersion(processId, versionANo),
      getProcessVersion(processId, versionBNo),
    ])
      .then(([resA, resB]) => {
        if (isMounted) {
          setVersionA(resA);
          setVersionB(resB);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setLoadError(err.message || "Failed to load version details for comparison.");
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, processId, versionANo, versionBNo]);

  // Merge unique step keys across both versions
  const allStepKeys = Array.from(
    new Set([
      ...(versionA?.steps?.map((s) => s.stepKey) || []),
      ...(versionB?.steps?.map((s) => s.stepKey) || []),
    ]),
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col p-6">
        <DialogHeader className="pb-3 border-b border-border shrink-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
                <GitCompare className="size-5 text-primary" />
                Compare Process Versions
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Side-by-side audit diff of SLA durations, escalation rules, and step policies.
              </DialogDescription>
            </div>

            {/* Version Selectors */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-surface-2 px-3 py-1.5 rounded-md border border-border text-xs">
                <span className="font-semibold text-muted-foreground">Version A:</span>
                <select
                  value={versionANo}
                  onChange={(e) => setVersionANo(Number(e.target.value))}
                  className="bg-transparent font-bold text-foreground focus:outline-none cursor-pointer"
                >
                  {(versionsList || []).map((v) => (
                    <option key={`a-${v.versionNo}`} value={v.versionNo}>
                      v{v.versionNo} {v.status === "PUBLISHED" ? "(Published)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <ArrowRight className="size-4 text-muted-foreground shrink-0" />

              <div className="flex items-center gap-1.5 bg-surface-2 px-3 py-1.5 rounded-md border border-border text-xs">
                <span className="font-semibold text-muted-foreground">Version B:</span>
                <select
                  value={versionBNo}
                  onChange={(e) => setVersionBNo(Number(e.target.value))}
                  className="bg-transparent font-bold text-foreground focus:outline-none cursor-pointer"
                >
                  {(versionsList || []).map((v) => (
                    <option key={`b-${v.versionNo}`} value={v.versionNo}>
                      v{v.versionNo} {v.status === "PUBLISHED" ? "(Published)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-6 text-sm">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p>Loading version configurations...</p>
            </div>
          ) : loadError ? (
            <div className="py-12 text-center text-danger">
              <ShieldAlert className="size-8 mx-auto mb-2 text-danger" />
              <p className="font-semibold">{loadError}</p>
            </div>
          ) : (
            <>
              {/* Meta & Notes Row */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3.5 rounded-lg border border-border/80 bg-surface-2/40 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">Version {versionA?.versionNo}</span>
                    <Badge variant={versionA?.status === "PUBLISHED" ? "default" : "secondary"}>
                      {versionA?.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Published: {versionA?.publishedAt ? new Date(versionA.publishedAt).toLocaleString() : "Initial"}
                  </p>
                  <p className="text-xs text-foreground italic">
                    &ldquo;{versionA?.changeNote || "Initial standard release"}&rdquo;
                  </p>
                </div>

                <div className="p-3.5 rounded-lg border border-border/80 bg-surface-2/40 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">Version {versionB?.versionNo}</span>
                    <Badge variant={versionB?.status === "PUBLISHED" ? "default" : "secondary"}>
                      {versionB?.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Published: {versionB?.publishedAt ? new Date(versionB.publishedAt).toLocaleString() : "Initial"}
                  </p>
                  <p className="text-xs text-foreground italic">
                    &ldquo;{versionB?.changeNote || "Initial standard release"}&rdquo;
                  </p>
                </div>
              </div>

              {/* Process-Level Settings Section */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                  Process Policies
                </h4>
                <div className="border border-border rounded-lg overflow-hidden divide-y divide-border/60">
                  <DiffRow
                    label="Resubmit Mode"
                    valA={versionA?.settings?.resubmitMode || "RESUME_IF_UNCHANGED"}
                    valB={versionB?.settings?.resubmitMode || "RESUME_IF_UNCHANGED"}
                  />
                  <DiffRow
                    label="Skip Self (Requester Auto-Approve)"
                    valA={versionA?.settings?.skipSelf ? "Yes" : "No"}
                    valB={versionB?.settings?.skipSelf ? "Yes" : "No"}
                  />
                  <DiffRow
                    label="Skip Duplicates (Prior Approver Auto-Approve)"
                    valA={versionA?.settings?.skipDuplicates ? "Yes" : "No"}
                    valB={versionB?.settings?.skipDuplicates ? "Yes" : "No"}
                  />
                  <DiffRow
                    label="Missing Head Policy"
                    valA={versionA?.settings?.missingHeadBehavior || "BLOCK"}
                    valB={versionB?.settings?.missingHeadBehavior || "BLOCK"}
                  />
                  <DiffRow
                    label="Auto-Close Expiry Days"
                    valA={`${versionA?.settings?.autoCloseDays || 30} days`}
                    valB={`${versionB?.settings?.autoCloseDays || 30} days`}
                  />
                </div>
              </div>

              {/* Step Settings Comparison */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                  Step SLA &amp; Escalation Settings
                </h4>
                <div className="border border-border rounded-lg overflow-hidden divide-y divide-border">
                  {allStepKeys.map((key) => {
                    const stepA = versionA?.steps?.find((s) => s.stepKey === key);
                    const stepB = versionB?.steps?.find((s) => s.stepKey === key);
                    const name = stepB?.stepName || stepA?.stepName || key;

                    return (
                      <div key={key} className="p-3 bg-card space-y-2">
                        <div className="flex items-center justify-between pb-1 border-b border-border/40">
                          <span className="font-bold text-foreground text-sm">{name}</span>
                          <span className="text-xs font-mono text-muted-foreground">{key}</span>
                        </div>

                        <div className="space-y-1.5">
                          <DiffRow
                            label="SLA Resolution Duration"
                            valA={stepA?.slaHours ? `${stepA.slaHours} hours` : "None"}
                            valB={stepB?.slaHours ? `${stepB.slaHours} hours` : "None"}
                          />
                          <DiffRow
                            label="Timeout Action"
                            valA={stepA?.onTimeout || "NONE"}
                            valB={stepB?.onTimeout || "NONE"}
                          />
                          <DiffRow
                            label="Unresolved Action"
                            valA={stepA?.onUnresolved || "BLOCK"}
                            valB={stepB?.onUnresolved || "BLOCK"}
                          />
                          <DiffRow
                            label="Allowed Actions"
                            valA={stepA?.allowedActions?.join(", ") || "None"}
                            valB={stepB?.allowedActions?.join(", ") || "None"}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="pt-3 border-t border-border flex justify-end shrink-0">
          <Button variant="outline" onClick={onClose} className="min-h-[44px]">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DiffRow({ label, valA, valB }: { label: string; valA: string; valB: string }) {
  const isDifferent = valA !== valB;
  return (
    <div
      className={`grid grid-cols-5 gap-2 px-3 py-2 text-xs items-center ${
        isDifferent ? "bg-warning/10 font-medium" : ""
      }`}
    >
      <span className="col-span-2 text-muted-foreground">{label}</span>
      <span className={`col-span-1 truncate ${isDifferent ? "text-danger font-semibold" : "text-foreground"}`}>
        {valA}
      </span>
      <span className="col-span-1 text-center text-muted-foreground shrink-0">
        {isDifferent ? "≠" : "="}
      </span>
      <span className={`col-span-1 truncate ${isDifferent ? "text-success font-semibold" : "text-foreground"}`}>
        {valB}
      </span>
    </div>
  );
}
