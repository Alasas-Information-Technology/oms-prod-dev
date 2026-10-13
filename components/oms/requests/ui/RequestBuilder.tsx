"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChoiceCard, ChoiceCardGroup } from "./ChoiceCard";
import { SuggestionChips } from "./SuggestionChips";
import { LineCard } from "./LineCard";
import { LineDrawer } from "./LineDrawer";
import { ReviewAndSend } from "./ReviewAndSend";
import { calculateLineTotal } from "@/components/oms/requests/foundation/cost-helpers";
import { ResourceRequest, RequestLine } from "@/components/oms/requests/foundation/requisition.types";
import { saveDraft } from "@/components/oms/requests/foundation/requisition.mock";
import { useMasterOptions } from "@/lib/requisition/api";
import { Building2, Laptop, Globe, Plus, MoreVertical, Edit2, Copy, Trash2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const FREQUENT_DESIGNATIONS = [
  "Cybersecurity Analyst",
  "Cloud Architect",
  "Data Engineer",
  "Product Manager",
];

const STARTER_CHIPS = [
  "New project requirements",
  "Backfill for recent departure",
  "Team expansion",
  "Specialized skills needed"
];

const DEFAULT_WORK_ICONS: Record<string, React.ReactNode> = {
  DIEZ_HQ: <Building2 className="w-4 h-4" />,
  REMOTE: <Laptop className="w-4 h-4" />,
};

export function canContinueBuilder(step: number, linesCount: number): boolean {
  if (step === 1) return true;
  return linesCount > 0;
}

export function isLineComplete(line: RequestLine): boolean {
  return !!(
    line.deployment?.id &&
    line.grade?.code &&
    (line.commercials?.numberOfPeople || line.numberOfPositions) &&
    line.assignment?.expectedStartDate &&
    line.assignment?.durationMonths &&
    line.fundingRoute &&
    (line.fundingRoute.code === "UNBUDGETED" || line.budget?.lineId)
  );
}

export function RequestBuilder({ initialRequest }: { initialRequest?: ResourceRequest }) {
  const router = useRouter();
  
  const [step, setStep] = useState<number>(1);
  const [savedAt, setSavedAt] = useState<string>("");
  
  // State
  const [title, setTitle] = useState(initialRequest?.title || "");
  const [workLocation, setWorkLocation] = useState("hq");
  const [justification, setJustification] = useState("");
  const [lines, setLines] = useState<RequestLine[]>(initialRequest?.lines || []);
  
  // Sheet state
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingLineIndex, setEditingLineIndex] = useState<number | null>(null);
  const [sameFundingRoute, setSameFundingRoute] = useState(false);
  const workLocations = useMasterOptions("work-location");

  // Derived state for Continue button
  const canContinue = canContinueBuilder(step, lines.length);

  // Autosave Draft
  const saveToDraft = useCallback(async () => {
    // mock save draft
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setSavedAt(nowTime);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveToDraft();
    }, 2000);
    return () => clearTimeout(timer);
  }, [title, workLocation, justification, lines, saveToDraft]);

  const insertStarter = (text: string) => {
    setJustification((prev: string) => (prev ? `${prev} ${text}` : text).slice(0, 500));
  };

  const handleAddLine = () => {
    setEditingLineIndex(null);
    setIsSheetOpen(true);
  };

  const handleEditLine = (index: number) => {
    setEditingLineIndex(index);
    setIsSheetOpen(true);
  };

  const handleSaveLine = (savedLine: RequestLine) => {
    if (editingLineIndex !== null) {
      const newLines = [...lines];
      newLines[editingLineIndex] = savedLine;
      setLines(newLines);
    } else {
      setLines([...lines, savedLine]);
    }
  };

  const handleDuplicateLine = (index: number) => {
    const source = lines[index];
    const duplicated = { ...source, lineId: `new-${Date.now()}` };
    setLines([...lines, duplicated]);
  };

  const handleRemoveLine = (index: number) => {
    const newLines = [...lines];
    newLines.splice(index, 1);
    setLines(newLines);
  };

  // 4px progress rail component
  const railSteps = [
    { num: 1, label: "Role" },
    { num: 2, label: "Lines" },
    { num: 3, label: "Review" },
  ];

  return (
    <div className="flex flex-col h-full bg-background min-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-background border-b border-border/50">
        <h1 className="text-xl font-bold">New requisition</h1>
        <div className="flex items-center gap-4">
          <span className="text-xs text-muted-foreground font-medium">
            {savedAt ? `Saved ${savedAt}` : "Saving..."}
          </span>
          <Button variant="outline" size="sm" onClick={() => router.push("/app/requests")}>
            Save draft
          </Button>
          <Button 
            variant="primary" 
            size="sm" 
            disabled={!canContinue}
            onClick={() => setStep(s => Math.min(3, s + 1))}
          >
            Continue
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Progress Rail */}
        <div className="w-64 border-r border-border/50 p-6 hidden md:block shrink-0 bg-surface/30">
          <div className="relative">
            {/* The 4px vertical rail background */}
            <div className="absolute left-[9px] top-2 bottom-2 w-1 bg-muted rounded-full" />
            
            <div className="relative flex flex-col gap-6">
              {railSteps.map((s) => {
                const isPast = step > s.num;
                const isCurrent = step === s.num;
                return (
                  <button
                    key={s.num}
                    onClick={() => setStep(s.num)}
                    disabled={!isPast && !isCurrent}
                    className={cn(
                      "flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md p-1 -ml-1 transition-colors",
                      !isPast && !isCurrent && "opacity-50 cursor-not-allowed hover:bg-transparent",
                      (isPast || isCurrent) && "hover:bg-muted/50 cursor-pointer"
                    )}
                  >
                    <div className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center shrink-0 z-10 transition-colors",
                      isCurrent && "bg-primary text-primary-foreground shadow-sm ring-4 ring-background",
                      isPast && "bg-primary text-primary-foreground shadow-sm ring-4 ring-background",
                      !isCurrent && !isPast && "bg-muted text-muted-foreground ring-4 ring-background"
                    )}>
                      {isPast ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="text-[10px] font-bold">{s.num}</span>}
                    </div>
                    <span className={cn(
                      "text-sm font-semibold",
                      isCurrent ? "text-foreground" : "text-muted-foreground"
                    )}>
                      {s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 md:p-10 overflow-y-auto max-w-4xl">
          {step === 1 && (
            <div className="space-y-8 animate-in fade-in duration-300">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Role details</h2>
                <p className="text-muted-foreground mt-1">Basic information that applies to all lines in this request.</p>
              </div>

              <div className="space-y-6">
                {/* Department & FY (Read-only chips with change link) */}
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 bg-surface-2 border border-border/60 rounded-md text-sm font-medium text-foreground">
                    Digital Security
                  </div>
                  <div className="px-3 py-1.5 bg-surface-2 border border-border/60 rounded-md text-sm font-medium text-foreground">
                    FY2026
                  </div>
                  <button className="text-sm font-semibold text-primary hover:underline px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
                    Change
                  </button>
                </div>

                {/* Title */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-foreground">Request title <span className="text-danger">*</span></label>
                  <Input 
                    placeholder="e.g. Q4 Growth Team Expansion" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="max-w-md h-11"
                  />
                </div>

                {/* Work location */}
                <div className="space-y-3 pt-4">
                  <label className="text-sm font-semibold text-foreground">Work location</label>
                  <ChoiceCardGroup 
                    className="grid grid-cols-1 md:grid-cols-3 gap-3"
                  >
                    {workLocations.map(loc => (
                      <ChoiceCard 
                        key={loc.id}
                        title={loc.label}
                        icon={DEFAULT_WORK_ICONS[loc.code] || <Building2 className="w-4 h-4" />}
                        selected={workLocation === loc.id}
                        onClick={() => setWorkLocation(loc.id)}
                      />
                    ))}
                  </ChoiceCardGroup>
                </div>

                {/* Justification */}
                <div className="space-y-3 pt-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-foreground">Why this is needed</label>
                    <span className="text-xs text-muted-foreground">{justification.length}/500</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pb-1">
                    {STARTER_CHIPS.map(chip => (
                      <SuggestionChips 
                        key={chip} 
                        label={chip}
                        onClick={() => insertStarter(chip)}
                        isSuggested={false}
                      />
                    ))}
                  </div>
                  <Textarea 
                    placeholder="Provide a business justification for this requisition..."
                    className="resize-none h-32"
                    value={justification}
                    onChange={(e) => setJustification(e.target.value.slice(0, 500))}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Request lines</h2>
                  <p className="text-muted-foreground mt-1">Group identical positions into lines. Add a line for each different need.</p>
                </div>
                {lines.length > 0 && (
                  <div className="flex items-center gap-2">
                    <input 
                      type="checkbox" 
                      id="sameFunding" 
                      checked={sameFundingRoute}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setSameFundingRoute(checked);
                        if (checked && lines.length > 0 && lines[0].fundingRoute) {
                          setLines(lines.map(l => ({ ...l, fundingRoute: lines[0].fundingRoute })));
                        }
                      }}
                      className="rounded border-border"
                    />
                    <label htmlFor="sameFunding" className="text-sm font-medium cursor-pointer">Use the same funding route for all lines</label>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4">
                {lines.map((line, idx) => (
                  <div key={line.lineId || idx}>
                    <LineCard 
                      lineNo={line.lineNo || (idx + 1)}
                      designationName={line.designation?.name}
                      deploymentName={line.deployment?.name || "Deployment Model"}
                      gradeCode={line.grade?.code || "—"}
                      numberOfPositions={line.commercials?.numberOfPeople || line.numberOfPositions || 0}
                      estimate={calculateLineTotal(line.commercials?.estimatedMonthlyRate || 0, line.assignment?.durationMonths || 12, line.commercials?.numberOfPeople || 1)}
                      periodLabel={`${line.assignment?.durationMonths || 12} months`}
                      isComplete={isLineComplete(line)}
                      onEdit={() => handleEditLine(idx)}
                      onDuplicate={() => handleDuplicateLine(idx)}
                      onRemove={() => handleRemoveLine(idx)}
                    />
                  </div>
                ))}

                <button
                  onClick={handleAddLine}
                  className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-border/80 rounded-xl bg-surface hover:bg-surface-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary group"
                >
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                    <Plus className="w-6 h-6" />
                  </div>
                  <span className="mt-3 font-semibold text-foreground">Add a line</span>
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <ReviewAndSend
                lines={lines}
                title={title}
                departmentName="Digital Security" // mock
                location={workLocations.find(l => l.id === workLocation)?.label || "Location"}
                fiscalYear="FY2026"
              />
            </div>
          )}
        </div>
      </div>

      {/* Line Drawer */}
      <LineDrawer 
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        line={editingLineIndex !== null ? lines[editingLineIndex] : null}
        onSaveLine={handleSaveLine}
        requestTitle={title}
        departmentId="dept-1"
      />
    </div>
  );
}
