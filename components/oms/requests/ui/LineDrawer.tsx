"use client";

import React, { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { ChoiceCard, ChoiceCardGroup } from "./ChoiceCard";
import { GradeLadder, GradeRungItem } from "./GradeLadder";
import { PersonStepper } from "./PersonStepper";
import { PeriodTimeline } from "./PeriodTimeline";
import { BudgetMeter } from "./BudgetMeter";
import { RequestLine } from "@/components/oms/requests/foundation/requisition.types";
import { useLinePreview } from "@/lib/requisition/api";
import { Wallet, Briefcase, Info, Lock } from "lucide-react";
import { FlagBadge } from "./FlagBadge";
import { formatAmount } from "@/lib/money";
import { calculateMonthlyRate } from "@/components/oms/requests/foundation/cost-helpers";
import { isMaterialChange, getChangedMaterialFields, formatMaterialFieldLabel } from "@/lib/requisition/mock-service";
import { useRequisitionConfig } from "@/lib/requisition/api";
import { SuggestionChips } from "./SuggestionChips";

const FREQUENT_DESIGNATIONS = [
  "Cybersecurity Analyst",
  "Cloud Architect",
  "Data Engineer",
  "Product Manager",
];

// Mocks
const GRADES: GradeRungItem[] = [
  { id: "g3", code: "G3", title: "Analyst", minSalary: 1200000, maxSalary: 2000000 },
  { id: "g4", code: "G4", title: "Senior Analyst", minSalary: 1800000, maxSalary: 2600000, isSuggested: true },
  { id: "g5", code: "G5", title: "Specialist", minSalary: 2400000, maxSalary: 3500000 },
  { id: "g6", code: "G6", title: "Manager", minSalary: 3200000, maxSalary: 4500000, disabled: true, disabledReason: "Requires HOD exception" },
];

const DEPLOYMENT_MODELS = [
  { id: "onsite", title: "On-site", caption: "Full-time presence" },
  { id: "hybrid", title: "Hybrid", caption: "Flexible arrangement" },
  { id: "remote", title: "Remote", caption: "Any location" },
];

export interface LineDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  line: RequestLine | null;
  onSaveLine: (line: RequestLine) => void;
  requestTitle?: string;
  departmentId?: string;
}

export function LineDrawer({ isOpen, onClose, line, onSaveLine, requestTitle = "", departmentId = "dept-1" }: LineDrawerProps) {
  // Local state for the draft line being edited
  const [draft, setDraft] = useState<Partial<RequestLine>>({});
  const [activeSection, setActiveSection] = useState<string>("deployment");
  const config = useRequisitionConfig();
  const isSentBack = line?.status === "SENT_BACK" || line?.status === "RETURNED_BY_HR";
  const changedFields = isSentBack ? getChangedMaterialFields(line, draft, config?.materialFields || []) : [];
  const isMaterial = isSentBack ? isMaterialChange(line, draft, config?.materialFields || []) : false;
  const isHandedOver = line?.status === "HR_APPROVED";
  
  // Reset draft when opening a new line
  useEffect(() => {
    if (isOpen && line) {
      setDraft(line);
      // Auto-open first incomplete section (mock logic)
      setActiveSection("designation");
    } else if (isOpen && !line) {
      // New line default
      setDraft({
        lineNo: "L-NEW",
        commercials: { engagementModelId: "", numberOfPeople: 1, estimatedMonthlyRate: 0, budgetLineId: "" },
        assignment: { durationMonths: 12, location: "Hybrid", departmentOrgUnitId: departmentId, isRemoteOrHybrid: false, projectOrInitiative: "", expectedStartDate: "", isExtendable: false }
      });
      setActiveSection("designation");
    }
  }, [isOpen, line, departmentId]);

  // Handle preview hook for budget
  const preview = useLinePreview({
    designationId: draft.designationId || draft.designation?.id || "",
    deploymentId: draft.commercials?.engagementModelId || "",
    gradeId: draft.grade?.id || "",
    positions: draft.commercials?.numberOfPeople || 1,
    start: draft.assignment?.expectedStartDate || "2026-01-01",
    end: "2027-01-01",
    departmentId: draft.assignment?.departmentOrgUnitId || departmentId,
    fundingRoute: (draft as any).fundingRoute || "BUDGETED",
    estimate: draft.commercials?.estimatedMonthlyRate || 0,
    // Add budget route payload logic based on route selection
    // (We mock passing the actual parameters from the draft state)
  }, { enabled: isOpen, delayMs: 500 });

  const fundingRoute = (draft as any).fundingRoute || "budgeted";

  const handleApplyBudget = () => {
    // If preview has a suggested budget
    if (preview.preview?.suggestions?.estimate) {
      updateDraft("commercials", {
        ...draft.commercials,
        estimatedMonthlyRate: calculateMonthlyRate(
          preview.preview.suggestions.estimate,
          draft.assignment?.durationMonths || 12,
          draft.commercials?.numberOfPeople || 1
        )
      });
    }
  };

  const updateDraft = (field: keyof RequestLine, value: any) => {
    setDraft(prev => ({ ...prev, [field]: value }));
  };

  const handleNextSection = (nextSectionId: string) => {
    setActiveSection(nextSectionId);
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-[560px] sm:max-w-[560px] p-0 flex flex-col bg-surface overflow-hidden">
        {/* Summary Strip (Sticky Header) */}
        <div className="bg-surface border-b border-border p-4 sticky top-0 z-10 shadow-xs flex justify-between items-center">
          <div>
            <SheetTitle className="text-lg">Line details</SheetTitle>
            <p className="text-sm text-text-secondary">
              {draft.designation?.name || requestTitle || "Role"} • {draft.commercials?.numberOfPeople || 1} positions
            </p>
          </div>
          <Button variant="primary" onClick={() => { onSaveLine(draft as RequestLine); onClose(); }}>
            Save Line
          </Button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 pb-20">
          <Accordion 
            type="single" 
            collapsible 
            value={activeSection} 
            onValueChange={setActiveSection}
            className="space-y-4"
          >
            {/* 0. Designation */}
            <AccordionItem value="designation" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Designation</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-3">
                <Input 
                  placeholder="Search designations..." 
                  value={draft.designation?.name || ""}
                  onChange={(e) => updateDraft("designation", { id: "custom", code: "CST", name: e.target.value })}
                  className="w-full h-11"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {FREQUENT_DESIGNATIONS.map(d => (
                    <SuggestionChips 
                      key={d} 
                      label={d}
                      onClick={() => {
                        updateDraft("designation", { id: `des-${d.replace(/\s+/g, '-').toLowerCase()}`, code: d.substring(0, 3).toUpperCase(), name: d });
                        handleNextSection("deployment");
                      }}
                      isSuggested={true}
                      selected={draft.designation?.name === d}
                    />
                  ))}
                </div>
                {draft.designation?.name && (
                  <div className="mt-2 text-sm text-muted-foreground bg-muted/30 p-3 rounded-md border border-border/40 inline-block">
                    <span className="font-semibold text-foreground">{draft.designation.code || "SCA-01"}</span> · Job profile summary from the master data.
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* 1. Deployment */}
            <AccordionItem value="deployment" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Deployment</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                <ChoiceCardGroup className="grid grid-cols-1 gap-2">
                  {DEPLOYMENT_MODELS.map(m => (
                    <ChoiceCard
                      key={m.id}
                      title={m.title}
                      caption={m.caption}
                      selected={draft.commercials?.engagementModelId === m.id}
                      onClick={() => {
                        updateDraft("commercials", { ...draft.commercials, engagementModelId: m.id });
                        handleNextSection("grade");
                      }}
                    />
                  ))}
                </ChoiceCardGroup>
              </AccordionContent>
            </AccordionItem>

            {/* 2. Grade */}
            <AccordionItem value="grade" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Grade</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                <GradeLadder 
                  rungs={GRADES}
                  selectedGradeId={draft.grade?.id}
                  onSelectGrade={(id) => {
                    const grade = GRADES.find(g => g.id === id);
                    if (grade) {
                      updateDraft("grade", { id: grade.id, code: grade.code, name: grade.title });
                      handleNextSection("tier");
                    }
                  }}
                />
              </AccordionContent>
            </AccordionItem>

            {/* 3. Tier and Benefits */}
            <AccordionItem value="tier" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Tier and benefits</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-4">
                <p className="text-sm text-text-secondary">Only showing valid benefit packages for {draft.grade?.id || "selected grade"}.</p>
                <ChoiceCardGroup className="grid grid-cols-1 gap-2">
                  <ChoiceCard
                    title="Standard Tier"
                    caption="Basic allowance + standard health"
                    selected={(draft as any).tier === "standard"}
                    onClick={() => {
                      updateDraft("tier" as any, "standard");
                      handleNextSection("positions");
                    }}
                  />
                  <ChoiceCard
                    title="Executive Tier"
                    caption="Full allowance + premium health"
                    selected={(draft as any).tier === "executive"}
                    disabled={draft.grade?.id !== "G6" && draft.grade?.id !== "G5"}
                    disabledReason="Only available for G5 and above"
                    onClick={() => {
                      updateDraft("tier" as any, "executive");
                      handleNextSection("positions");
                    }}
                  />
                </ChoiceCardGroup>
              </AccordionContent>
            </AccordionItem>

            {/* 4. Positions */}
            <AccordionItem value="positions" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Positions</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                <PersonStepper 
                  value={draft.commercials?.numberOfPeople || 1}
                  onChange={(val) => {
                    updateDraft("commercials", { ...draft.commercials, numberOfPeople: val });
                    // Usually we might let them confirm, but auto-next is fine
                  }}
                  max={10}
                />
                <Button className="mt-4" variant="secondary" onClick={() => handleNextSection("period")}>Continue</Button>
              </AccordionContent>
            </AccordionItem>

            {/* 5. Period */}
            <AccordionItem value="period" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Period</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                <PeriodTimeline 
                  startDate="2026-09-01" 
                  endDate="2027-09-01" 
                  months={draft.assignment?.durationMonths || 12}
                />
                <Button className="mt-4" variant="secondary" onClick={() => handleNextSection("routes")}>Continue</Button>
              </AccordionContent>
            </AccordionItem>

            {/* 6. Routes */}
            <AccordionItem value="routes" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Funding route</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-3">
                <ChoiceCardGroup className="grid grid-cols-1 gap-2">
                  <ChoiceCard
                    title="Budgeted"
                    caption="Allocate from the department's own open budget lines"
                    icon={<Lock className="w-4 h-4" />}
                    selected={fundingRoute === "budgeted"}
                    onClick={() => {
                      updateDraft("fundingRoute" as any, "budgeted");
                      handleNextSection("budget");
                    }}
                  />
                  <ChoiceCard
                    title="Unallocated"
                    caption="Draw from funds not yet assigned to any line"
                    icon={<Wallet className="w-4 h-4" />} // Plain wallet, NOT a lock
                    selected={fundingRoute === "unallocated"}
                    onClick={() => {
                      updateDraft("fundingRoute" as any, "unallocated");
                      handleNextSection("budget");
                    }}
                  />
                  <ChoiceCard
                    title="Unbudgeted"
                    caption="Requires HR approval, then Finance approval"
                    icon={<Briefcase className="w-4 h-4" />}
                    selected={fundingRoute === "unbudgeted"}
                    onClick={() => {
                      updateDraft("fundingRoute" as any, "unbudgeted");
                      updateDraft("commercials", { ...draft.commercials, budgetLineId: undefined }); // Unbudgeted sends no budgetLineId
                      handleNextSection("budget");
                    }}
                  />
                </ChoiceCardGroup>
              </AccordionContent>
            </AccordionItem>

            {/* 7. Budget */}
            <AccordionItem value="budget" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Budget</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-4">
                {fundingRoute === "unbudgeted" ? (
                  <div className="p-4 bg-muted/50 rounded-lg border text-sm text-text-secondary">
                    <Info className="w-4 h-4 inline-block mr-2" />
                    Unbudgeted lines do not allocate from a specific budget line. This will be routed to HR and Finance.
                    {/* No meter, no picker */}
                  </div>
                ) : (
                  <>
                    <BudgetMeter 
                      committed={preview.preview?.budget?.committed || 0}
                      thisLine={preview.preview?.budget?.thisLine || 0}
                      available={preview.preview?.budget?.available || 0}
                      over={preview.preview?.budget?.overBy ? preview.preview.budget.overBy > 0 : false}
                      overBy={preview.preview?.budget?.overBy || 0}
                      suggestedEstimate={preview.preview?.suggestions?.estimate}
                      onApplySuggestedEstimate={handleApplyBudget}
                      budgetLineName={fundingRoute === "unallocated" ? "Unallocated Funds" : "BL-001 (Default)"}
                    />
                    
                    {/* Sentence from 3.4 when over budget */}
                    {(preview.preview?.budget?.overBy || 0) > 0 && (
                      <div className="flex items-start gap-2 bg-warning/10 p-3 rounded-lg border border-warning/20 text-warning-strong text-sm">
                        <FlagBadge />
                        <span>
                          Over the available budget by AED {formatAmount(preview.preview?.budget?.overBy || 0)}. You can still send this. It will be flagged for review.
                        </span>
                      </div>
                    )}
                    
                    {/* Money Input MASKED */}
                    <div className="space-y-1 mt-4">
                      <label className="text-sm font-semibold">Estimated Monthly Rate</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-text-secondary font-medium">AED</span>
                        <Input 
                          className="pl-12 tabular-nums font-medium text-right"
                          placeholder="0.00"
                          value={draft.commercials?.estimatedMonthlyRate ? formatAmount(draft.commercials.estimatedMonthlyRate) : ""}
                          onChange={(e) => {
                            // Strip non-digits
                            const digits = e.target.value.replace(/[^0-9]/g, '');
                            const num = digits ? parseInt(digits, 10) : 0;
                            updateDraft("commercials", { ...draft.commercials, estimatedMonthlyRate: num });
                          }}
                        />
                      </div>
                    </div>
                  </>
                )}
                <Button className="mt-4" variant="secondary" onClick={() => handleNextSection("note")}>Continue</Button>
              </AccordionContent>
            </AccordionItem>

            {/* 8. Note */}
            <AccordionItem value="note" className="bg-surface rounded-lg border px-4 py-2">
              <AccordionTrigger className="text-base font-bold">Note (Optional)</AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                <Input 
                  placeholder="Add a note to the approver..." 
                  value={draft.justification || draft.lineJustification || ""}
                  onChange={(e) => updateDraft("lineJustification", e.target.value)}
                />
              </AccordionContent>
            </AccordionItem>

          </Accordion>

          {/* Sticky Drawer Footer Action Bar */}
          <div className="sticky bottom-0 -mx-6 -mb-6 p-4 bg-surface border-t border-border mt-6 flex flex-col gap-3 shadow-lg z-10">
            {isSentBack && isMaterial && (
              <div className="p-3 bg-warning/10 border border-warning/20 rounded text-xs text-warning-strong font-medium flex items-center gap-2">
                <FlagBadge />
                <span>
                  {changedFields.map(formatMaterialFieldLabel).join(" and ")} changed. This restarts approval from Line Manager.
                </span>
              </div>
            )}
            {isSentBack && !isMaterial && (
              <div className="p-2.5 bg-surface-2 border border-border/60 rounded text-xs text-text-secondary">
                Nothing material changed. Returns directly to HR.
              </div>
            )}
            {isHandedOver && (
              <div className="p-3 bg-surface-2 border border-border rounded text-xs text-text-secondary">
                Approved by HR. Changes after approval are not part of this request.
              </div>
            )}

            {!isHandedOver ? (
              <div className="flex items-center justify-end gap-3">
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    onSaveLine(draft as RequestLine);
                    onClose();
                  }}
                >
                  {isSentBack
                    ? isMaterial
                      ? "Resend for approval"
                      : "Resend to HR"
                    : "Save line"}
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary">Read-only (Handed over)</span>
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
