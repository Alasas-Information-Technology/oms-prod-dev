"use client";

import React, { useState, useEffect, useId } from "react";
import { toast } from "sonner";
import { Search, ChevronDown, ChevronUp, AlertCircle, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  SourcingCaseSettings,
  EligibleVendorsResponse,
  EligibleVendorItem,
  IneligibleVendorItem,
} from "@/lib/sourcing/types";
import { getEligibleVendors, previewBrief, createInvitations } from "@/lib/sourcing/api";
import { formatSourcingDate } from "@/lib/sourcing/date-utils";

interface InviteVendorsDialogProps {
  caseId: string;
  settings: SourcingCaseSettings;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface FormInnerProps {
  caseId: string;
  settings: SourcingCaseSettings;
  onClose: () => void;
  onSuccess: () => void;
}

function InviteVendorsForm({ caseId, settings, onClose, onSuccess }: FormInnerProps) {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [eligibleData, setEligibleData] = useState<EligibleVendorsResponse | null>(null);

  // Form parameters initialized from settings directly (no setState in effect)
  const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);
  const [windowDays, setWindowDays] = useState<number>(settings.windowDefaultDays || 5);
  const [cvLimit, setCvLimit] = useState<number>(settings.cvLimitDefault || 10);
  const [message, setMessage] = useState<string>("");
  const [singleSourceReason, setSingleSourceReason] = useState<string>("");

  // Preview state
  const [briefPreviewText, setBriefPreviewText] = useState<string>("");
  const [showFullBrief, setShowFullBrief] = useState(false);
  const [cantInviteOpen, setCantInviteOpen] = useState(false);

  // Confirmation on discard
  const [showConfirmClose, setShowConfirmClose] = useState(false);

  // Field errors
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const searchInputId = useId();
  const windowInputId = useId();
  const cvLimitInputId = useId();
  const messageInputId = useId();
  const singleSourceInputId = useId();

  // Debounced search & window change
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await getEligibleVendors(caseId, {
          windowDays,
          q: searchQuery.trim() || undefined,
        });
        if (active) {
          setEligibleData(res);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (active) {
          const apiMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          toast.error(apiMsg || "Failed to load vendors.");
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [caseId, windowDays, searchQuery]);

  // Debounced brief preview
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await previewBrief(caseId, {
          message: message.trim() || null,
          windowDays,
          cvLimit,
        });
        if (active) {
          setBriefPreviewText(res.text);
        }
      } catch {
        // ignore preview errors
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [caseId, message, windowDays, cvLimit]);

  // Check if form is dirty
  const isDirty =
    selectedVendorIds.length > 0 ||
    message.trim().length > 0 ||
    singleSourceReason.trim().length > 0 ||
    windowDays !== (settings.windowDefaultDays || 5) ||
    cvLimit !== (settings.cvLimitDefault || 10);

  const handleRequestClose = () => {
    if (isDirty && !submitting) {
      setShowConfirmClose(true);
    } else {
      onClose();
    }
  };

  const toggleVendor = (vendorId: string, forceState?: boolean) => {
    setSelectedVendorIds((prev) => {
      const isSelected = prev.includes(vendorId);
      const nextState = forceState !== undefined ? forceState : !isSelected;
      if (nextState === isSelected) return prev;
      return nextState ? [...prev, vendorId] : prev.filter((id) => id !== vendorId);
    });
    if (fieldErrors.vendors) {
      setFieldErrors((prev) => {
        if (!prev.vendors) return prev;
        const updated = { ...prev };
        delete updated.vendors;
        return updated;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (selectedVendorIds.length === 0) {
      errors.vendors = "Select at least one vendor to invite.";
    }

    if (selectedVendorIds.length === 1 && !singleSourceReason.trim()) {
      errors.singleSourceReason = "A single-source reason is required when inviting only one vendor.";
    }

    if (windowDays < settings.windowMinDays || windowDays > settings.windowMaxDays) {
      errors.windowDays = `Window must be between ${settings.windowMinDays} and ${settings.windowMaxDays} working days.`;
    }

    if (cvLimit < 1 || cvLimit > settings.cvLimitMax) {
      errors.cvLimit = `CV limit must be between 1 and ${settings.cvLimitMax}.`;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setSubmitting(true);
      setFieldErrors({});

      await createInvitations(caseId, {
        vendorIds: selectedVendorIds,
        windowDays,
        cvLimit,
        message: message.trim() || null,
        singleSourceReason: selectedVendorIds.length === 1 ? singleSourceReason.trim() : null,
      });

      const count = selectedVendorIds.length;
      toast.success(`Invited ${count} vendor${count === 1 ? "" : "s"}.`);
      onClose();
      onSuccess();
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { code?: string; message?: string } } })?.response?.data;
      if (data?.code === "SINGLE_SOURCE_REASON_REQUIRED") {
        setFieldErrors((prev) => ({
          ...prev,
          singleSourceReason: data.message || "A single-source reason is required.",
        }));
      } else if (data?.code === "WINDOW_OUT_OF_RANGE") {
        setFieldErrors((prev) => ({
          ...prev,
          windowDays: data.message || "Window days out of allowed range.",
        }));
      } else if (data?.code === "CV_LIMIT_OUT_OF_RANGE") {
        setFieldErrors((prev) => ({
          ...prev,
          cvLimit: data.message || "CV limit out of allowed range.",
        }));
      } else {
        toast.error(data?.message || "Failed to send invitations.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const eligibleList = eligibleData?.eligible ?? [];
  const ineligibleList = eligibleData?.notEligible ?? [];

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Search Vendors */}
        <div className="space-y-2">
          <label htmlFor={searchInputId} className="text-xs font-medium text-[var(--text-secondary)]">
            Search vendors
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--text-muted)] pointer-events-none" />
            <Input
              id={searchInputId}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by vendor name or code..."
              className="pl-9 min-h-[44px] text-sm"
            />
          </div>
        </div>

        {/* Vendor Lists */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              Can be invited ({eligibleList.length})
            </span>
            {selectedVendorIds.length > 0 && (
              <span className="text-xs font-medium text-[var(--primary-dark)]">
                {selectedVendorIds.length} selected
              </span>
            )}
          </div>

          {fieldErrors.vendors && (
            <p className="text-xs font-medium text-[var(--danger)] flex items-center gap-1">
              <AlertCircle className="size-3.5 shrink-0" />
              {fieldErrors.vendors}
            </p>
          )}

          {loading && !eligibleData ? (
            <div className="p-4 text-center text-xs text-[var(--text-muted)] border border-[var(--border)] rounded-md">
              Loading available vendors...
            </div>
          ) : eligibleList.length === 0 ? (
            <div className="p-4 text-center text-xs text-[var(--text-muted)] border border-[var(--border)] rounded-md">
              No eligible vendors found matching the search.
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {eligibleList.map((item: EligibleVendorItem) => {
                const isSelected = selectedVendorIds.includes(item.vendor.vendorId);
                const checkboxId = `vendor-chk-${item.vendor.vendorId}`;
                const responsePct = Math.round(item.answeredShare * 100);

                return (
                  <div
                    key={item.vendor.vendorId}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('button, input, [role="checkbox"], label')) {
                        return;
                      }
                      toggleVendor(item.vendor.vendorId);
                    }}
                    className={`p-3 rounded-lg border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      isSelected
                        ? "border-[var(--primary-dark)] bg-[var(--primary-tint)]/30"
                        : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    <Checkbox
                      id={checkboxId}
                      checked={isSelected}
                      onCheckedChange={(checked) => toggleVendor(item.vendor.vendorId, Boolean(checked))}
                      className="mt-0.5 size-4.5 rounded-[3px]"
                      aria-label={`Select ${item.vendor.name}`}
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-[var(--text-primary)]">
                          {item.vendor.name}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          ({item.vendor.code})
                        </span>
                        {item.hasRatesThisYear && (
                          <Badge variant="outline" className="text-[11px] font-normal py-0 px-1.5 border-[var(--border)] text-[var(--text-secondary)]">
                            Has 2026 rates
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)] flex-wrap">
                        <span>Licence ends {formatSourcingDate(item.licenceExpiry)}</span>
                        <span>•</span>
                        <span>{responsePct}% response rate ({item.pastInvitations} invited)</span>
                      </div>

                      {item.warning && (
                        <div className="text-xs font-medium text-[var(--warning)] flex items-center gap-1 pt-0.5">
                          <AlertCircle className="size-3.5 shrink-0" />
                          <span>{item.warning}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Collapsible Can't be invited */}
          {ineligibleList.length > 0 && (
            <Collapsible open={cantInviteOpen} onOpenChange={setCantInviteOpen}>
              <CollapsibleTrigger asChild>
                <button
                  type="button"
                  className="w-full flex items-center justify-between py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
                >
                  <span>Can&apos;t be invited ({ineligibleList.length})</span>
                  {cantInviteOpen ? (
                    <ChevronUp className="size-4" />
                  ) : (
                    <ChevronDown className="size-4" />
                  )}
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-1.5 pt-1">
                {ineligibleList.map((item: IneligibleVendorItem) => (
                  <div
                    key={item.vendor.vendorId}
                    className="p-2.5 rounded-md border border-[var(--border)]/70 bg-[var(--surface-2)]/50 text-xs flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-[var(--text-secondary)]">
                        {item.vendor.name}
                      </span>
                      <span className="text-[var(--text-muted)] ml-1.5">
                        ({item.vendor.code})
                      </span>
                    </div>
                    <span className="text-[var(--danger)] font-medium shrink-0">
                      {item.reason}
                    </span>
                  </div>
                ))}
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>

        {/* Invitation Parameters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
          {/* Window Days */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor={windowInputId} className="text-xs font-medium text-[var(--text-secondary)]">
                Window (working days)
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                {settings.windowMinDays} to {settings.windowMaxDays} days
              </span>
            </div>
            <Input
              id={windowInputId}
              type="number"
              min={settings.windowMinDays}
              max={settings.windowMaxDays}
              value={windowDays}
              onChange={(e) => setWindowDays(parseInt(e.target.value, 10) || settings.windowMinDays)}
              className="min-h-[44px] text-sm"
            />
            {fieldErrors.windowDays && (
              <p className="text-xs font-medium text-[var(--danger)]">{fieldErrors.windowDays}</p>
            )}
            {/* Live Deadline Sentence */}
            {eligibleData?.deadlineText && (
              <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1 pt-0.5">
                <Info className="size-3.5 shrink-0 text-[var(--primary-dark)]" />
                <span>Deadline {eligibleData.deadlineText}</span>
              </p>
            )}
          </div>

          {/* CV Limit */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor={cvLimitInputId} className="text-xs font-medium text-[var(--text-secondary)]">
                CV limit per vendor
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                1 to {settings.cvLimitMax}
              </span>
            </div>
            <Input
              id={cvLimitInputId}
              type="number"
              min={1}
              max={settings.cvLimitMax}
              value={cvLimit}
              onChange={(e) => setCvLimit(parseInt(e.target.value, 10) || 1)}
              className="min-h-[44px] text-sm"
            />
            {fieldErrors.cvLimit && (
              <p className="text-xs font-medium text-[var(--danger)]">{fieldErrors.cvLimit}</p>
            )}
          </div>
        </div>

        {/* Single Source Reason (Only visible when exactly 1 vendor selected) */}
        {selectedVendorIds.length === 1 && (
          <div className="space-y-1.5 p-3 rounded-lg border border-[var(--warning)]/40 bg-[var(--warning)]/5">
            <div className="flex items-center justify-between">
              <label htmlFor={singleSourceInputId} className="text-xs font-semibold text-[var(--text-primary)]">
                Single-source reason
              </label>
              <span className="text-[11px] font-medium text-[var(--warning)]">
                Required for 1 vendor
              </span>
            </div>
            <Input
              id={singleSourceInputId}
              value={singleSourceReason}
              onChange={(e) => {
                setSingleSourceReason(e.target.value);
                if (fieldErrors.singleSourceReason) {
                  setFieldErrors((prev) => {
                    const updated = { ...prev };
                    delete updated.singleSourceReason;
                    return updated;
                  });
                }
              }}
              placeholder="Explain why only one vendor is being invited..."
              className="min-h-[44px] text-sm bg-[var(--surface)]"
              maxLength={500}
            />
            {fieldErrors.singleSourceReason ? (
              <p className="text-xs font-medium text-[var(--danger)]">{fieldErrors.singleSourceReason}</p>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Direct or single-source selections require procurement justification for governance audit.
              </p>
            )}
          </div>
        )}

        {/* Optional Message */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor={messageInputId} className="text-xs font-medium text-[var(--text-secondary)]">
              Message to vendors (optional)
            </label>
            <span className="text-[11px] text-[var(--text-muted)]">
              {message.length} / 1000
            </span>
          </div>
          <Textarea
            id={messageInputId}
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
            placeholder="Add special instructions, priority skills, or scheduling preferences..."
            rows={3}
            className="text-sm min-h-[80px]"
          />
        </div>

        {/* What vendors will see (Server Brief Preview) */}
        <div className="space-y-2 p-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              What vendors will see
            </span>
            <button
              type="button"
              onClick={() => setShowFullBrief((prev) => !prev)}
              className="text-xs font-medium text-[var(--primary-dark)] hover:underline"
            >
              {showFullBrief ? "Show brief summary" : "Show the full brief"}
            </button>
          </div>

          {briefPreviewText ? (
            <div className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap font-mono p-2.5 rounded bg-[var(--surface)] border border-[var(--border)]/60 max-h-48 overflow-y-auto">
              {showFullBrief ? briefPreviewText : briefPreviewText.slice(0, 240) + (briefPreviewText.length > 240 ? "..." : "")}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)] italic">
              Loading brief preview...
            </p>
          )}
        </div>

        {/* Footer Buttons */}
        <DialogFooter className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleRequestClose}
            disabled={submitting}
            className="min-h-[44px] text-sm"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting || selectedVendorIds.length === 0}
            className="min-h-[44px] text-sm bg-[var(--primary-dark)] text-white hover:bg-[var(--primary-dark)]/90"
          >
            {submitting
              ? "Inviting..."
              : `Invite ${selectedVendorIds.length} vendor${selectedVendorIds.length === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </form>

      {/* Discard confirmation dialog */}
      <AlertDialog open={showConfirmClose} onOpenChange={setShowConfirmClose}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold text-[var(--text-primary)]">
              Discard unsaved invitation?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-[var(--text-secondary)]">
              You have selected vendors or entered invitation details. Discarding will lose these changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-[44px]">Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowConfirmClose(false);
                onClose();
              }}
              className="min-h-[44px] bg-[var(--danger)] text-white hover:bg-[var(--danger)]/90"
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function InviteVendorsDialog({
  caseId,
  settings,
  open,
  onOpenChange,
  onSuccess,
}: InviteVendorsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-full sm:max-w-3xl max-h-[92vh] max-sm:h-full max-sm:max-h-full max-sm:rounded-none overflow-y-auto p-4 sm:p-6 gap-6"
        aria-describedby="invite-vendors-desc"
      >
        <DialogHeader className="gap-1">
          <DialogTitle className="text-xl font-semibold text-[var(--text-primary)]">
            Invite vendors
          </DialogTitle>
          <DialogDescription id="invite-vendors-desc" className="text-sm text-[var(--text-secondary)]">
            Select accredited vendors to receive this requirement and set the submission deadline.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InviteVendorsForm
            caseId={caseId}
            settings={settings}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
