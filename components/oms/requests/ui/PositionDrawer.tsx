"use client";

import React, { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChoiceCard, ChoiceCardGroup } from "./ChoiceCard";
import { BudgetMeter } from "./BudgetMeter";
import { AttachmentList } from "@/components/oms/clarification/AttachmentList";
import { useMasterOptions } from "@/lib/requisition/api";
import { isPositionComplete } from "@/lib/requisition/positions-logic";
import {
  RequisitionPosition,
  RequisitionLine,
} from "@/components/oms/requests/foundation/requisition.types";
import {
  Building2,
  Home,
  Copy,
  CheckCircle2,
  AlertCircle,
  Coins,
  MapPin,
  Calendar,
  User,
  Paperclip,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PositionDrawerProps {
  position: RequisitionPosition | null;
  line: RequisitionLine | null;
  open: boolean;
  onClose: () => void;
  onSave?: (updated: RequisitionPosition, copyToAll?: boolean) => void;
  readOnly?: boolean;
}

export function PositionDrawer({
  position,
  line,
  open,
  onClose,
  onSave,
  readOnly = false,
}: PositionDrawerProps) {
  // Master options via hooks — NO hardcoded option lists
  const workLocations = useMasterOptions("work-location");
  const documentTypes = useMasterOptions("document-type");

  const [manager, setManager] = useState("");
  const [startDate, setStartDate] = useState("");
  const [locationCode, setLocationCode] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [budgetLineName, setBudgetLineName] = useState("");
  const [fundingAmountAed, setFundingAmountAed] = useState<number>(0);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [selectedDocType, setSelectedDocType] = useState("");

  // Sync state when position or line changes
  useEffect(() => {
    if (position) {
      setManager(position.reportingManagerName || position.reportingManagerId || "");

      // Default expected start date to line engagement start or default
      const defaultStart =
        line?.engagement?.start ||
        line?.assignment?.expectedStartDate ||
        "2026-10-01";
      setStartDate(position.expectedStart || defaultStart);

      // Default work location from position or line
      const initialLocCode =
        position.workLocation?.code ||
        (workLocations.length > 0 ? workLocations[0].code : "DIEZ_HQ");
      const matchedLoc = workLocations.find((l) => l.code === initialLocCode);
      setLocationCode(initialLocCode);
      setLocationLabel(position.workLocation?.label || matchedLoc?.label || "DIEZ premises");

      // Default funding budget line and amount from line's commercial rate / budget
      const defaultBudgetLine =
        line?.commercials?.budgetLineId ||
        (line?.budget as any)?.budgetLineName ||
        "Technology Operations (bgt-line-cs-01)";
      setBudgetLineName(position.fundingBudgetLineName || defaultBudgetLine);

      const defaultAmountFils =
        position.fundingAmount && position.fundingAmount > 0
          ? position.fundingAmount
          : line?.budget?.estimate
            ? Math.round(line.budget.estimate / Math.max(1, line.numberOfPositions || 1))
            : 25000000;
      setFundingAmountAed(Math.round(defaultAmountFils / 100));

      setAttachments(position.attachments || []);
    }

    if (documentTypes.length > 0 && !selectedDocType) {
      setSelectedDocType(documentTypes[0].label || documentTypes[0].code);
    }
  }, [position, line, workLocations, documentTypes]);

  if (!position) return null;

  const currentFils = (fundingAmountAed || 0) * 100;
  const lineBudgetCommitted = line?.budget?.committed ?? 5000000;
  const lineBudgetAvailable = line?.budget?.available ?? 15000000;

  // Real-time completeness check
  const draftPos: RequisitionPosition = {
    ...position,
    reportingManagerName: manager,
    expectedStart: startDate,
    workLocation: { code: locationCode, label: locationLabel },
    fundingAmount: currentFils,
  };
  const { complete: isCompleteNow, missing } = isPositionComplete(draftPos);

  const handleSave = (copyToAll = false) => {
    if (!onSave) {
      onClose();
      return;
    }

    const updated: RequisitionPosition = {
      ...position,
      reportingManagerName: manager,
      reportingManagerId: manager ? `usr-${manager.toLowerCase().replace(/\s+/g, "-")}` : undefined,
      expectedStart: startDate,
      workLocation: {
        code: locationCode,
        label: locationLabel,
      },
      fundingBudgetLineName: budgetLineName,
      fundingAmount: currentFils,
      attachments: attachments.map((att) => ({
        ...att,
        documentType: att.documentType || selectedDocType,
      })),
      isComplete: isCompleteNow,
    };

    onSave(updated, copyToAll);
    onClose();
  };

  const handleAddAttachment = (newAtt: any) => {
    const enriched = {
      ...newAtt,
      documentType: selectedDocType,
      scanStatus: "VERIFIED",
    };
    setAttachments((prev) => [...prev, enriched]);
  };

  const handleRemoveAttachment = (attId: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== attId));
  };

  return (
    <Sheet open={open} onOpenChange={(val) => !val && onClose()}>
      <SheetContent
        side="right"
        className="w-[560px] sm:max-w-[560px] p-0 flex flex-col bg-card dark:bg-background border-l border-border shadow-xl z-50"
      >
        {/* Header */}
        <SheetHeader className="p-6 border-b border-border bg-surface shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <SheetTitle className="text-lg font-bold text-foreground">
                  Position {position.positionNo}
                </SheetTitle>
                <div
                  className={cn(
                    "w-2.5 h-2.5 rounded-full shrink-0",
                    isCompleteNow ? "bg-success" : "bg-warning"
                  )}
                  title={isCompleteNow ? "Complete" : "Incomplete"}
                />
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Line {line?.lineNo || 1} · {line?.designation?.name || "Candidate Position"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isCompleteNow ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-success/15 text-success border border-success/30">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Complete
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-warning/15 text-warning border border-warning/30">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {missing.length} missing
                </span>
              )}
            </div>
          </div>
        </SheetHeader>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Section 1: Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border/50 pb-2">
              <User className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-text-primary">
                Position Details
              </h3>
            </div>

            {/* Reporting Manager */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-text-secondary">
                Reporting Manager <span className="text-danger">*</span>
              </Label>
              <Input
                value={manager}
                onChange={(e) => setManager(e.target.value)}
                placeholder="e.g. Fatima Al Hashimi"
                disabled={readOnly}
                className="bg-surface focus:border-primary"
              />
              <p className="text-[12px] text-text-muted">
                Line manager or team lead supervising this position.
              </p>
            </div>

            {/* Expected Start Date */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-text-secondary">
                Expected Start Date <span className="text-danger">*</span>
              </Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={readOnly}
                className="bg-surface focus:border-primary"
              />
              <p className="text-[12px] text-text-muted">
                Target onboarding date for resource delivery.
              </p>
            </div>

            {/* Work Location — ChoiceCards from useMasterOptions("work-location") */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-text-secondary">
                Work Location <span className="text-danger">*</span>
              </Label>
              <ChoiceCardGroup
                value={locationCode}
                onValueChange={(code) => {
                  const matched = workLocations.find((l) => l.code === code);
                  setLocationCode(code);
                  setLocationLabel(matched?.label || code);
                }}
                disabled={readOnly}
                className="grid grid-cols-2 gap-3"
              >
                {workLocations.map((loc) => (
                  <ChoiceCard
                    key={loc.id || loc.code}
                    value={loc.code}
                    title={loc.label}
                    caption={
                      loc.code === "DIEZ_HQ"
                        ? "Dubai Silicon Oasis"
                        : loc.code === "REMOTE"
                          ? "Remote / Hybrid"
                          : undefined
                    }
                    icon={
                      loc.code === "REMOTE" ? (
                        <Home className="w-4 h-4 text-primary" />
                      ) : (
                        <Building2 className="w-4 h-4 text-primary" />
                      )
                    }
                  />
                ))}
              </ChoiceCardGroup>
            </div>
          </div>

          {/* Section 2: Funding */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border/50 pb-2">
              <Coins className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-text-primary">
                Funding & Budget Allocation
              </h3>
            </div>
            <p className="text-xs text-text-secondary">
              Defaulting to the line's budget allocation and commercials.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-text-secondary">
                  Budget Line
                </Label>
                <Input
                  value={budgetLineName}
                  onChange={(e) => setBudgetLineName(e.target.value)}
                  placeholder="e.g. bgt-line-cs-01"
                  disabled={readOnly}
                  className="bg-surface focus:border-primary text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-text-secondary">
                  Funding Amount (AED) <span className="text-danger">*</span>
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="1000"
                  value={fundingAmountAed || ""}
                  onChange={(e) => setFundingAmountAed(Number(e.target.value))}
                  disabled={readOnly}
                  className="bg-surface focus:border-primary tabular-nums font-medium text-sm"
                />
              </div>
            </div>

            {/* Budget Meter */}
            <div className="p-4 border border-border rounded-lg bg-surface space-y-2">
              <div className="text-xs font-semibold text-text-secondary">
                Budget Allocation Meter
              </div>
              <BudgetMeter
                committed={lineBudgetCommitted}
                thisLine={currentFils}
                available={lineBudgetAvailable}
                over={currentFils > lineBudgetAvailable}
                overBy={currentFils > lineBudgetAvailable ? currentFils - lineBudgetAvailable : 0}
                budgetLineName={budgetLineName}
              />
            </div>
          </div>

          {/* Section 3: Attachments */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border/50 pb-2">
              <Paperclip className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-text-primary">
                Attachments & Supporting Documents
              </h3>
            </div>

            {/* Document Type chosen from useMasterOptions("document-type") */}
            {!readOnly && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-text-secondary">
                  Document Type for Upload <span className="text-danger">*</span>
                </Label>
                <select
                  value={selectedDocType}
                  onChange={(e) => setSelectedDocType(e.target.value)}
                  disabled={readOnly}
                  className="w-full h-10 px-3 rounded-md border border-border bg-surface text-foreground text-sm focus:outline-none focus:border-primary"
                >
                  {documentTypes.map((dt) => (
                    <option key={dt.id || dt.code} value={dt.label || dt.code}>
                      {dt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[12px] text-text-muted">
                  Choose a document classification from the master catalog before uploading.
                </p>
              </div>
            )}

            {/* Existing AttachmentList with scanning states */}
            <AttachmentList
              attachments={attachments}
              editable={!readOnly}
              readOnly={readOnly}
              scanningStates={true}
              onAddAttachment={handleAddAttachment}
              onRemoveAttachment={handleRemoveAttachment}
              title="Position Documents"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border bg-surface shrink-0 flex items-center justify-between gap-3">
          {readOnly ? (
            <div className="w-full flex justify-end">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSave(true)}
                className="gap-2 text-xs"
                title="Save and propagate details to all positions on this line"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy to all positions on this line
              </Button>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" onClick={() => handleSave(false)}>
                  Save changes
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
