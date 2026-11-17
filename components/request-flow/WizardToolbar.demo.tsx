"use client";

import { useState } from "react";
import { WizardToolbar } from "@/components/request-flow/WizardToolbar";
import { useToast } from "@/hooks/use-toast";
import type { RequisitionDraftItem } from "@/lib/request-flow/api";

const DEMO_DRAFTS: RequisitionDraftItem[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    code: "REQ-2026-0001",
    roleName: "Business Consultant",
    status: "DRAFT",
    routeCode: "DIRECT_HIRE",
    routeName: "Direct Hire",
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    code: "REQ-2026-0002",
    roleName: "Data Analyst",
    status: "DRAFT",
    routeCode: "STATEMENT_OF_WORK",
    routeName: "Statement of Work",
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
];

export default function WizardToolbarDemo() {
  const { toast } = useToast();
  const [step, setStep] = useState(3);
  const [saveStatus, setSaveStatus] = useState<"IDLE" | "SAVING" | "SAVED" | "ERROR" | "CONFLICT">("SAVED");
  const [drafts] = useState<RequisitionDraftItem[]>(DEMO_DRAFTS);
  const [lastSaved] = useState("2 minutes ago");

  return (
    <div className="flex min-h-screen items-center justify-center p-6 bg-muted">
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card p-6 space-y-6">
        <div className="space-y-3 text-center">
          <h1 className="text-xl font-semibold">Wizard toolbar demo</h1>
          <p className="text-sm text-muted-foreground">
            Mirrors old requisition toolbar features adapted to the new wizard flow.
          </p>
        </div>

        <WizardToolbar
          currentStep={step}
          totalSteps={8}
          completedSteps={new Set([1, 2])}
          requisitionNo="REQ-2026-0003"
          savedAt={lastSaved}
          saveStatus={saveStatus}
          onStepClick={(s) => setStep(s)}
          onBack={() => setStep((s) => Math.max(1, s - 1))}
          onContinue={() => setSaveStatus("SAVING")}
          onDiscard={() => toast.success("Draft discarded")}
          otherDrafts={drafts}
          continueDisabled={false}
        />

        <div className="grid gap-3 text-xs text-muted-foreground">
          <fieldset>
            <legend className="px-1 font-semibold text-foreground">Controls</legend>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="rounded-lg border border-border px-3 py-1.5 hover:bg-muted/50 transition-colors"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(8, s + 1))}
                className="rounded-lg border border-border px-3 py-1.5 hover:bg-muted/50 transition-colors"
              >
                Continue
              </button>
            </div>
          </fieldset>
        </div>
      </div>
    </div>
  );
}
