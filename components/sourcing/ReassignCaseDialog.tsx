"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Search, UserCheck, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProcurementUserItem } from "@/lib/sourcing/types";
import { getProcurementUsers, reassignCase } from "@/lib/sourcing/api";

interface ReassignCaseDialogProps {
  caseId: string;
  requestNo: string;
  currentOwnerName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function ReassignCaseDialog({
  caseId,
  requestNo,
  currentOwnerName,
  open,
  onOpenChange,
  onSuccess,
}: ReassignCaseDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<ProcurementUserItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setSearchQuery("");
      setSelectedUserId("");
      setReason("");
      setErrorMessage(null);
    }
    onOpenChange(isOpen);
  };

  useEffect(() => {
    if (!open) return;

    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await getProcurementUsers(searchQuery.trim() || undefined);
        if (active) {
          setUsers(res);
          setLoading(false);
        }
      } catch {
        if (active) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, searchQuery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      setErrorMessage("Please select an eligible Procurement user.");
      return;
    }
    if (!reason.trim() || reason.trim().length < 3) {
      setErrorMessage("Please provide a reason of at least 3 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      await reassignCase(caseId, {
        ownerUserId: selectedUserId,
        reason: reason.trim(),
      });

      const selectedUser = users.find((u) => u.userId === selectedUserId);
      toast.success(
        selectedUser
          ? `Case ${requestNo} reassigned to ${selectedUser.displayName}.`
          : `Case ${requestNo} reassigned successfully.`,
      );

      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setErrorMessage(errorObj?.response?.data?.message || "Failed to reassign case owner.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-full sm:max-w-lg p-6 gap-6" aria-describedby="reassign-case-desc">
        <DialogHeader className="gap-1">
          <DialogTitle className="text-xl font-semibold text-[var(--text-primary)]">
            Reassign case owner
          </DialogTitle>
          <DialogDescription id="reassign-case-desc" className="text-sm text-[var(--text-secondary)]">
            Transfer ownership of {requestNo} {currentOwnerName ? `from ${currentOwnerName}` : ""} to an active Procurement specialist.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs font-medium text-[var(--danger)] flex items-start gap-2">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* User Search & Selection */}
          <div className="space-y-2">
            <label htmlFor="procurement-user-search" className="text-xs font-medium text-[var(--text-secondary)]">
              Select new case owner
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--text-muted)] pointer-events-none" />
              <Input
                id="procurement-user-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search procurement team members..."
                className="pl-9 min-h-[44px] text-sm"
              />
            </div>

            <div className="max-h-44 overflow-y-auto space-y-1.5 border border-[var(--border)] rounded-lg p-2 bg-[var(--surface-2)]/30">
              {loading ? (
                <div className="p-4 text-center text-xs text-[var(--text-muted)]">
                  Loading procurement specialists...
                </div>
              ) : users.length === 0 ? (
                <div className="p-4 text-center text-xs text-[var(--text-muted)]">
                  No eligible procurement users found.
                </div>
              ) : (
                users.map((u) => {
                  const isSelected = selectedUserId === u.userId;
                  return (
                    <div
                      key={u.userId}
                      onClick={() => setSelectedUserId(u.userId)}
                      className={`p-2.5 rounded-md border transition-all cursor-pointer flex items-center justify-between text-xs select-none ${
                        isSelected
                          ? "border-[var(--primary-dark)] bg-[var(--primary-tint)]/30 text-[var(--text-primary)] font-semibold"
                          : "border-transparent bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <UserCheck className={`size-4 ${isSelected ? "text-[var(--primary-dark)]" : "text-[var(--text-muted)]"}`} />
                        <span>{u.displayName}</span>
                      </div>
                      {u.unitName && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {u.unitName}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="reassign-reason-input" className="text-xs font-medium text-[var(--text-secondary)]">
                Reason for reassignment
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                Required (3–300 chars)
              </span>
            </div>
            <Textarea
              id="reassign-reason-input"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Case owner on leave; transferred to cover upcoming deadline..."
              className="text-sm min-h-[70px]"
              required
              minLength={3}
              maxLength={300}
            />
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !selectedUserId || reason.trim().length < 3}
              className="min-h-[44px] bg-[var(--primary-dark)] text-white hover:bg-[var(--primary-dark)]/90"
            >
              {submitting ? "Reassigning..." : "Confirm reassignment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
