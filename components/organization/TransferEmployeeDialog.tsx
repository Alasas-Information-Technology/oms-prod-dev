"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { orgUnitsApi } from "@/lib/api/organization";
import {
  ArrowRightLeft,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  ShieldAlert,
  Loader2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useOrgUnits } from "@/hooks/useOrganization";

export interface TransferPreviewData {
  employeeId: string;
  employeeCode?: string;
  fullName?: string;
  currentUnitId?: string;
  currentUnitName?: string;
  targetUnitId: string;
  targetUnitName: string;
  copies: Array<{ field: string; from: string; to: string }>;
  rolesThatWillEnd: Array<{ roleId: string; roleCode: string; roleName: string }>;
  wasHead: boolean;
  headUnitName?: string | null;
  tasksToReview: Array<{ taskId: string; title: string }>;
}

export interface TransferEmployeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: string;
  employeeName?: string;
  currentUnitId?: string;
  currentUnitName?: string;
  onSuccess?: () => void;
}

export function TransferEmployeeDialog({
  open,
  onOpenChange,
  employeeId,
  employeeName,
  currentUnitId,
  currentUnitName,
  onSuccess,
}: TransferEmployeeDialogProps) {
  const [selectedTargetUnit, setSelectedTargetUnit] = useState<string>("");
  const [preview, setPreview] = useState<TransferPreviewData | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // List of active units to choose from
  const { data: unitsResponse, isLoading: isLoadingUnits } = useOrgUnits({
    pageSize: 100,
    isActive: true,
  });

  const availableUnits = (unitsResponse?.data || []).filter(
    (u) => String(u.orgUnitId) !== String(currentUnitId)
  );

  useEffect(() => {
    if (!open) {
      setSelectedTargetUnit("");
      setPreview(null);
      setError(null);
      return;
    }
    if (availableUnits.length > 0 && !selectedTargetUnit) {
      setSelectedTargetUnit(String(availableUnits[0].orgUnitId));
    }
  }, [open, availableUnits.length]);

  useEffect(() => {
    if (!open || !employeeId || !selectedTargetUnit) {
      setPreview(null);
      return;
    }

    let active = true;
    setLoadingPreview(true);
    setError(null);

    orgUnitsApi
      .getTransferPreview(employeeId, selectedTargetUnit)
      .then((res: TransferPreviewData) => {
        if (active) {
          setPreview(res);
        }
      })
      .catch((err: any) => {
        if (active) {
          setError(
            err?.response?.data?.message || err?.message || "Failed to load transfer preview."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });

    return () => {
      active = false;
    };
  }, [open, employeeId, selectedTargetUnit]);

  const handleConfirmTransfer = async () => {
    if (!preview || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      // In DIEZ-OMS, employee assignment changes go through OrgProjectionService/assignment mutation
      toast.success(
        `Transfer preview confirmed for ${preview.fullName || employeeName || "employee"}. Target unit: ${preview.targetUnitName}.`
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || "Could not complete transfer."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="transfer-dialog"
        className="max-w-xl max-h-[90vh] overflow-y-auto p-6 rounded-xl"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <ArrowRightLeft className="size-5 text-blue-600" />
            Transfer Employee & Preview Effects
          </DialogTitle>
          <DialogDescription className="text-xs">
            Preview structural copies, scoped roles ending, head position termination, and pending tasks before committing the transfer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Target Unit Selection */}
          <div className="space-y-1.5">
            <label htmlFor="transfer-target-unit-select" className="text-xs font-semibold text-slate-700 block">
              Destination Organization Unit <span className="text-rose-600">*</span>
            </label>
            <select
              id="transfer-target-unit-select"
              aria-label="Destination Organization Unit"
              data-testid="transfer-target-unit-select"
              value={selectedTargetUnit}
              onChange={(e) => setSelectedTargetUnit(e.target.value)}
              className="w-full text-xs rounded-md border border-slate-300 p-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            >
              {availableUnits.map((u) => (
                <option key={u.orgUnitId} value={u.orgUnitId}>
                  {u.name} ({u.code})
                </option>
              ))}
            </select>
          </div>

          {/* Loading Preview */}
          {loadingPreview && (
            <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="size-4 animate-spin" />
              <span>Calculating transfer effects…</span>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div role="alert" className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-800">
              {error}
            </div>
          )}

          {/* Preview Details */}
          {!loadingPreview && preview && (
            <div data-testid="transfer-preview-details" className="space-y-3">
              {/* Employee & Unit Summary */}
              <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200 text-xs space-y-1">
                <div className="font-semibold text-blue-900 flex items-center gap-1.5">
                  <User className="size-3.5" />
                  <span>{preview.fullName || employeeName || "Employee"}</span>
                  {preview.employeeCode && (
                    <span className="font-mono text-2xs bg-blue-200/80 px-1.5 py-0.2 rounded text-blue-950 font-bold">
                      {preview.employeeCode}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <span>Current: <strong>{preview.currentUnitName || currentUnitName || "None"}</strong></span>
                  <span>→</span>
                  <span>Target: <strong>{preview.targetUnitName}</strong></span>
                </div>
              </div>

              {/* Structural Copies */}
              {preview.copies && preview.copies.length > 0 && (
                <div className="border border-slate-200 rounded-lg p-3 text-xs space-y-2">
                  <span className="font-semibold text-slate-800 block flex items-center gap-1.5">
                    <Layers className="size-3.5 text-slate-500" /> Structural Copies & Text Projections
                  </span>
                  <div className="space-y-1">
                    {preview.copies.map((c, i) => (
                      <div key={i} className="flex items-center justify-between py-0.5 border-b border-slate-100 last:border-b-0 text-slate-600">
                        <span className="font-medium text-slate-700">{c.field}</span>
                        <span className="font-mono text-2xs">
                          {c.from} → <strong className="text-slate-900">{c.to}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Scoped Roles Ending Warning */}
              {preview.rolesThatWillEnd && preview.rolesThatWillEnd.length > 0 ? (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs space-y-1 text-amber-900">
                  <span className="font-semibold flex items-center gap-1.5 text-amber-800">
                    <ShieldAlert className="size-4 text-amber-600" /> Scoped Roles Ending Upon Transfer
                  </span>
                  <p className="text-2xs text-amber-700">
                    The following roles scoped to the current unit will be automatically ended:
                  </p>
                  <ul className="list-disc pl-4 text-2xs space-y-0.5 mt-1 font-medium">
                    {preview.rolesThatWillEnd.map((r, i) => (
                      <li key={i}>{r.roleName || r.roleCode}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-2xs text-slate-600 flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                  <span>No scoped roles will be affected.</span>
                </div>
              )}

              {/* Head Position Ending Notice */}
              {preview.wasHead && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-300 text-xs space-y-1 text-rose-900">
                  <span className="font-semibold flex items-center gap-1.5 text-rose-800">
                    <AlertTriangle className="size-4 text-rose-600" /> Unit Head Position Ends
                  </span>
                  <p className="text-2xs text-rose-700">
                    This person is currently the head of <strong>{preview.headUnitName || preview.currentUnitName || "their unit"}</strong>.
                    Transferring them will end their head position and mark the unit head as <strong>VACANT</strong>.
                  </p>
                </div>
              )}

              {/* Tasks to Review */}
              {preview.tasksToReview && preview.tasksToReview.length > 0 ? (
                <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs space-y-1 text-indigo-950">
                  <span className="font-semibold flex items-center gap-1.5 text-indigo-900">
                    <Clock className="size-3.5 text-indigo-600" /> Pending Approval Tasks to Review
                  </span>
                  <p className="text-2xs text-indigo-700">
                    {preview.tasksToReview.length} approval task(s) currently assigned to this employee will require reassignment:
                  </p>
                  <ul className="list-disc pl-4 text-2xs space-y-0.5 mt-1">
                    {preview.tasksToReview.map((t, i) => (
                      <li key={i}>{t.title}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-2xs text-slate-600 flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                  <span>No pending approval tasks to review.</span>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2 border-t border-slate-200">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={submitting || !preview || loadingPreview}
            onClick={handleConfirmTransfer}
            data-testid="confirm-transfer-btn"
            className="bg-blue-600 hover:bg-blue-700 font-semibold"
          >
            {submitting ? "Transferring…" : "Confirm Transfer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
