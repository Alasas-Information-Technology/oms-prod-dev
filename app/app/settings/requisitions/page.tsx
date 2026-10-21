"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { REQUISITION_SETTINGS } from "@/lib/requisition/settings";
import {
  FileText,
  Sliders,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Users,
  Calendar,
  Layers,
  ArrowRight,
  Info,
} from "lucide-react";

export default function RequisitionSettingsPage() {
  const [includeFinance, setIncludeFinance] = useState(true);
  const [maxResources, setMaxResources] = useState(REQUISITION_SETTINGS.maxResources);
  const [maxMonths, setMaxMonths] = useState(REQUISITION_SETTINGS.maxMonths);
  const [retentionDays, setRetentionDays] = useState(REQUISITION_SETTINGS.draftRetentionDays);

  return (
    <div className="flex flex-col min-h-screen bg-background pb-20">
      {/* ─── Page Header ─────────────────────────────────────────────── */}
      <div className="border-b border-border bg-card px-6 py-6 shadow-2xs">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Platform Administration
              </span>
              <span className="text-muted-foreground">/</span>
              <span className="text-xs font-semibold text-foreground">
                Requisition Parameters
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              Requisition Settings
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Resource intake limits, maximum engagement tenures, draft retention thresholds, and financial routing flags.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/app/settings/approvals"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary-dark px-4 py-2.5 rounded-lg text-xs font-bold shadow-xs transition-colors min-h-[44px]"
            >
              <Sliders className="size-4" />
              <span>Open Approval Workflow Settings</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* ─── Prominent Link & Finance Notice Card ─────────────────────── */}
      <div className="mx-auto max-w-7xl w-full px-6 pt-6">
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs">
                <Info className="size-3.5" />
              </span>
              <h3 className="font-bold text-foreground text-sm">
                Approval Workflow Configuration Notice
              </h3>
            </div>
            <p className="text-xs text-muted-foreground max-w-3xl leading-relaxed">
              Stage SLAs, escalation timeouts, and approver resolvers are centrally governed in{" "}
              <strong>Approval Settings</strong>. Note that the <strong>Finance step is managed conditionally in Requisition settings</strong>{" "}
              via the parameter below (<code>approval_include_finance</code>).
            </p>
          </div>

          <Link
            href="/app/settings/approvals"
            className="inline-flex items-center gap-1.5 bg-card border border-primary/30 text-primary font-bold text-xs px-4 py-2.5 rounded-md hover:bg-surface-2 transition-colors shrink-0 min-h-[44px]"
          >
            <span>Manage Approvals Hub →</span>
          </Link>
        </div>
      </div>

      {/* ─── Settings Grid ───────────────────────────────────────────── */}
      <main className="mx-auto max-w-7xl w-full px-6 py-6 space-y-6">
        {/* Financial Approval Workflow Trigger */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />
                Workflow Branching: Finance Approval Step
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Maps to database key <code>approval_include_finance</code> in <code>requisition.tbl_Requisition_Settings</code>.
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-mono font-semibold">
              approval_include_finance
            </Badge>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-surface-2/50 border border-border/80">
            <div>
              <span className="font-bold text-foreground text-sm block">
                Include Dedicated Finance Approval Stage
              </span>
              <span className="text-xs text-muted-foreground">
                When active, requisition lines automatically evaluate the Finance Team approval stage (Stage 3) before procurement.
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Switch
                checked={includeFinance}
                onCheckedChange={setIncludeFinance}
              />
              <span className="text-sm font-bold text-foreground w-12">
                {includeFinance ? "Yes" : "No"}
              </span>
            </div>
          </div>
        </div>

        {/* Global Limits */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Sliders className="size-5 text-primary" />
                Intake Limits &amp; Engagement Constraints
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Parameters applied during requisition draft creation and line validation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="space-y-2">
              <Label className="text-xs font-bold text-foreground">
                Maximum Resources Per Requisition
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Cap on aggregate candidate headcounts in a single submission.
              </p>
              <Input
                type="number"
                min={1}
                max={500}
                value={maxResources}
                onChange={(e) => setMaxResources(Number(e.target.value))}
                className="min-h-[44px] bg-surface-2 font-semibold"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold text-foreground">
                Maximum Engagement Tenure (Months)
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Upper bound duration for staff augmentation engagements.
              </p>
              <Input
                type="number"
                min={1}
                max={60}
                value={maxMonths}
                onChange={(e) => setMaxMonths(Number(e.target.value))}
                className="min-h-[44px] bg-surface-2 font-semibold"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold text-foreground">
                Draft Auto-Retention Threshold (Days)
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Days unsubmitted drafts are preserved before automated archival.
              </p>
              <Input
                type="number"
                min={7}
                max={180}
                value={retentionDays}
                onChange={(e) => setRetentionDays(Number(e.target.value))}
                className="min-h-[44px] bg-surface-2 font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Business Justification Starters */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2 pb-3 border-b border-border">
            <FileText className="size-5 text-primary" />
            Curated Justification Suggestions
          </h3>
          <p className="text-xs text-muted-foreground">
            Quick-pick starter rationale phrases suggested to hiring managers during draft composition:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {REQUISITION_SETTINGS.starterSentences.map((sentence, idx) => (
              <div
                key={idx}
                className="p-3 bg-surface-2/40 border border-border/80 rounded-lg text-xs font-medium text-foreground flex items-center gap-2"
              >
                <CheckCircle2 className="size-4 text-primary shrink-0" />
                <span>{sentence}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
