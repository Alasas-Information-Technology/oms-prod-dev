"use client";

import { NumberFlowInput } from "@/components/oms/requests/ui/NumberFlowInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MagicCard } from "@/components/ui/magic-card";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { REQUISITION_SETTINGS } from "@/lib/requisition/settings";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  Info,
  Lightbulb,
  Plus,
  RotateCcw,
  Save,
  SendHorizontal,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  UserCheck,
  Users
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

const STORAGE_KEY = "diez_requisition_settings_custom_v1";

const DEFAULT_SETTINGS = {
  includeFinance: true,
  maxResources: REQUISITION_SETTINGS.maxResources,
  maxMonths: REQUISITION_SETTINGS.maxMonths,
  draftRetentionDays: REQUISITION_SETTINGS.draftRetentionDays,
  minJustification: 30,
  starterSentences: [...REQUISITION_SETTINGS.starterSentences],
  // ADVICE settings (Spec 9.5)
  adviceEnabled: true,
  advisorDisplayName: "FLEXIS",
  adviceCacheMinutes: 10,
  adviceRatePerMinute: 10,
  adviceDailyLimitPerUser: 30,
  adviceModelTimeoutSeconds: 25,
};

export default function RequisitionSettingsPage() {
  const [isPending, startTransition] = useTransition();

  // State initialized with defaults
  const [includeFinance, setIncludeFinance] = useState(DEFAULT_SETTINGS.includeFinance);
  const [maxResources, setMaxResources] = useState(DEFAULT_SETTINGS.maxResources);
  const [maxMonths, setMaxMonths] = useState(DEFAULT_SETTINGS.maxMonths);
  const [retentionDays, setRetentionDays] = useState(DEFAULT_SETTINGS.draftRetentionDays);
  const [minJustification, setMinJustification] = useState(DEFAULT_SETTINGS.minJustification);
  const [starterSentences, setStarterSentences] = useState<string[]>(DEFAULT_SETTINGS.starterSentences);

  // ADVICE settings state (Spec 9.5)
  const [adviceEnabled, setAdviceEnabled] = useState(DEFAULT_SETTINGS.adviceEnabled);
  const [advisorDisplayName, setAdvisorDisplayName] = useState(DEFAULT_SETTINGS.advisorDisplayName);
  const [adviceCacheMinutes, setAdviceCacheMinutes] = useState(DEFAULT_SETTINGS.adviceCacheMinutes);
  const [adviceRatePerMinute, setAdviceRatePerMinute] = useState(DEFAULT_SETTINGS.adviceRatePerMinute);
  const [adviceDailyLimitPerUser, setAdviceDailyLimitPerUser] = useState(DEFAULT_SETTINGS.adviceDailyLimitPerUser);
  const [adviceModelTimeoutSeconds, setAdviceModelTimeoutSeconds] = useState(DEFAULT_SETTINGS.adviceModelTimeoutSeconds);

  // Baseline snapshot for dirty detection
  const [savedBaseline, setSavedBaseline] = useState(DEFAULT_SETTINGS);
  const [newStarterInput, setNewStarterInput] = useState("");

  // Load persisted preferences from localStorage or API on mount
  useEffect(() => {
    let isMounted = true;

    async function initSettings() {
      let resolved = { ...DEFAULT_SETTINGS };

      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          resolved = {
            ...resolved,
            includeFinance: parsed.includeFinance ?? DEFAULT_SETTINGS.includeFinance,
            maxResources: Number(parsed.maxResources) || DEFAULT_SETTINGS.maxResources,
            maxMonths: Number(parsed.maxMonths) || DEFAULT_SETTINGS.maxMonths,
            draftRetentionDays: Number(parsed.draftRetentionDays) || DEFAULT_SETTINGS.draftRetentionDays,
            minJustification: Number(parsed.minJustification) || DEFAULT_SETTINGS.minJustification,
            starterSentences:
              Array.isArray(parsed.starterSentences) && parsed.starterSentences.length > 0
                ? parsed.starterSentences
                : DEFAULT_SETTINGS.starterSentences,
            adviceEnabled: parsed.adviceEnabled ?? DEFAULT_SETTINGS.adviceEnabled,
            advisorDisplayName: parsed.advisorDisplayName ?? DEFAULT_SETTINGS.advisorDisplayName,
            adviceCacheMinutes: Number(parsed.adviceCacheMinutes) ?? DEFAULT_SETTINGS.adviceCacheMinutes,
            adviceRatePerMinute: Number(parsed.adviceRatePerMinute) ?? DEFAULT_SETTINGS.adviceRatePerMinute,
            adviceDailyLimitPerUser: Number(parsed.adviceDailyLimitPerUser) ?? DEFAULT_SETTINGS.adviceDailyLimitPerUser,
            adviceModelTimeoutSeconds: Number(parsed.adviceModelTimeoutSeconds) ?? DEFAULT_SETTINGS.adviceModelTimeoutSeconds,
          };
        }
      } catch {
        // Fallback silently
      }

      // Try fetching server-side ADVICE settings if available
      try {
        const res = await fetch("/api/requisition/settings");
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.ADVICE)) {
            const adviceMap = new Map(data.ADVICE.map((item: { key: string; value: unknown }) => [item.key, item.value]));
            if (adviceMap.has("advice_enabled")) resolved.adviceEnabled = Boolean(adviceMap.get("advice_enabled"));
            if (adviceMap.has("advisor_display_name")) resolved.advisorDisplayName = String(adviceMap.get("advisor_display_name"));
            if (adviceMap.has("advice_cache_minutes")) resolved.adviceCacheMinutes = Number(adviceMap.get("advice_cache_minutes"));
            if (adviceMap.has("advice_rate_per_minute")) resolved.adviceRatePerMinute = Number(adviceMap.get("advice_rate_per_minute"));
            if (adviceMap.has("advice_daily_limit_per_user")) resolved.adviceDailyLimitPerUser = Number(adviceMap.get("advice_daily_limit_per_user"));
            if (adviceMap.has("advice_model_timeout_seconds")) resolved.adviceModelTimeoutSeconds = Number(adviceMap.get("advice_model_timeout_seconds"));
          }
        }
      } catch {
        // Ignore API error on mount
      }

      if (isMounted) {
        setIncludeFinance(resolved.includeFinance);
        setMaxResources(resolved.maxResources);
        setMaxMonths(resolved.maxMonths);
        setRetentionDays(resolved.draftRetentionDays);
        setMinJustification(resolved.minJustification);
        setStarterSentences(resolved.starterSentences);
        setAdviceEnabled(resolved.adviceEnabled);
        setAdvisorDisplayName(resolved.advisorDisplayName);
        setAdviceCacheMinutes(resolved.adviceCacheMinutes);
        setAdviceRatePerMinute(resolved.adviceRatePerMinute);
        setAdviceDailyLimitPerUser(resolved.adviceDailyLimitPerUser);
        setAdviceModelTimeoutSeconds(resolved.adviceModelTimeoutSeconds);
        setSavedBaseline(resolved);
      }
    }

    initSettings();

    return () => {
      isMounted = false;
    };
  }, []);

  // Compute dirty changes
  const dirtyChanges = useMemo(() => {
    const changes: string[] = [];
    if (includeFinance !== savedBaseline.includeFinance) {
      changes.push("Finance Review");
    }
    if (maxResources !== savedBaseline.maxResources) {
      changes.push("Maximum Positions");
    }
    if (maxMonths !== savedBaseline.maxMonths) {
      changes.push("Contract Tenure");
    }
    if (retentionDays !== savedBaseline.draftRetentionDays) {
      changes.push("Draft Retention");
    }
    if (minJustification !== savedBaseline.minJustification) {
      changes.push("Justification Length");
    }
    if (JSON.stringify(starterSentences) !== JSON.stringify(savedBaseline.starterSentences)) {
      changes.push("Starter Prompts");
    }
    if (adviceEnabled !== savedBaseline.adviceEnabled) {
      changes.push("Advisor Status");
    }
    if (advisorDisplayName !== savedBaseline.advisorDisplayName) {
      changes.push("Advisor Name");
    }
    if (adviceCacheMinutes !== savedBaseline.adviceCacheMinutes) {
      changes.push("Advisor Cache");
    }
    if (adviceRatePerMinute !== savedBaseline.adviceRatePerMinute) {
      changes.push("Advisor Rate Limit");
    }
    if (adviceDailyLimitPerUser !== savedBaseline.adviceDailyLimitPerUser) {
      changes.push("Advisor Daily Limit");
    }
    if (adviceModelTimeoutSeconds !== savedBaseline.adviceModelTimeoutSeconds) {
      changes.push("Advisor Timeout");
    }
    return changes;
  }, [
    includeFinance,
    maxResources,
    maxMonths,
    retentionDays,
    minJustification,
    starterSentences,
    adviceEnabled,
    advisorDisplayName,
    adviceCacheMinutes,
    adviceRatePerMinute,
    adviceDailyLimitPerUser,
    adviceModelTimeoutSeconds,
    savedBaseline,
  ]);

  const isDirty = dirtyChanges.length > 0;

  // Handlers
  const handleSave = () => {
    // Validate ADVICE settings ranges
    const cleanAdvisorName = advisorDisplayName.trim();
    if (cleanAdvisorName.length < 2 || cleanAdvisorName.length > 20) {
      toast.error("Advisor Display Name must be between 2 and 20 characters.");
      return;
    }
    if (adviceCacheMinutes < 0 || adviceCacheMinutes > 120) {
      toast.error("Advice Cache must be between 0 and 120 minutes.");
      return;
    }
    if (adviceRatePerMinute < 1 || adviceRatePerMinute > 60) {
      toast.error("Advice Rate Limit must be between 1 and 60 requests per minute.");
      return;
    }
    if (adviceDailyLimitPerUser < 1 || adviceDailyLimitPerUser > 500) {
      toast.error("Advice Daily Limit must be between 1 and 500 requests per day.");
      return;
    }
    if (adviceModelTimeoutSeconds < 5 || adviceModelTimeoutSeconds > 60) {
      toast.error("Advice Model Timeout must be between 5 and 60 seconds.");
      return;
    }

    startTransition(async () => {
      const payload = {
        includeFinance,
        maxResources,
        maxMonths,
        draftRetentionDays: retentionDays,
        minJustification,
        starterSentences,
        adviceEnabled,
        advisorDisplayName: cleanAdvisorName,
        adviceCacheMinutes,
        adviceRatePerMinute,
        adviceDailyLimitPerUser,
        adviceModelTimeoutSeconds,
      };

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));

        // Sync ADVICE settings with backend API if accessible
        try {
          await fetch("/api/requisition/settings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              settings: [
                { key: "advice_enabled", value: adviceEnabled },
                { key: "advisor_display_name", value: cleanAdvisorName },
                { key: "advice_cache_minutes", value: adviceCacheMinutes },
                { key: "advice_rate_per_minute", value: adviceRatePerMinute },
                { key: "advice_daily_limit_per_user", value: adviceDailyLimitPerUser },
                { key: "advice_model_timeout_seconds", value: adviceModelTimeoutSeconds },
              ],
            }),
          });
        } catch {
          // Local fallback succeeded even if proxy failed
        }

        setSavedBaseline(payload);
        toast.success("Settings saved successfully", {
          description: "New requisition rules and advisor policies are now in effect.",
        });
      } catch {
        toast.error("Could not save settings", {
          description: "Please check your browser storage permissions and try again.",
        });
      }
    });
  };

  const handleResetToBaseline = () => {
    setIncludeFinance(savedBaseline.includeFinance);
    setMaxResources(savedBaseline.maxResources);
    setMaxMonths(savedBaseline.maxMonths);
    setRetentionDays(savedBaseline.draftRetentionDays);
    setMinJustification(savedBaseline.minJustification);
    setStarterSentences(savedBaseline.starterSentences);
    setAdviceEnabled(savedBaseline.adviceEnabled);
    setAdvisorDisplayName(savedBaseline.advisorDisplayName);
    setAdviceCacheMinutes(savedBaseline.adviceCacheMinutes);
    setAdviceRatePerMinute(savedBaseline.adviceRatePerMinute);
    setAdviceDailyLimitPerUser(savedBaseline.adviceDailyLimitPerUser);
    setAdviceModelTimeoutSeconds(savedBaseline.adviceModelTimeoutSeconds);
    toast.info("Changes discarded", {
      description: "Restored your previously saved configuration.",
    });
  };

  const handleRestoreSystemDefaults = () => {
    setIncludeFinance(DEFAULT_SETTINGS.includeFinance);
    setMaxResources(DEFAULT_SETTINGS.maxResources);
    setMaxMonths(DEFAULT_SETTINGS.maxMonths);
    setRetentionDays(DEFAULT_SETTINGS.draftRetentionDays);
    setMinJustification(DEFAULT_SETTINGS.minJustification);
    setStarterSentences([...DEFAULT_SETTINGS.starterSentences]);
    setAdviceEnabled(DEFAULT_SETTINGS.adviceEnabled);
    setAdvisorDisplayName(DEFAULT_SETTINGS.advisorDisplayName);
    setAdviceCacheMinutes(DEFAULT_SETTINGS.adviceCacheMinutes);
    setAdviceRatePerMinute(DEFAULT_SETTINGS.adviceRatePerMinute);
    setAdviceDailyLimitPerUser(DEFAULT_SETTINGS.adviceDailyLimitPerUser);
    setAdviceModelTimeoutSeconds(DEFAULT_SETTINGS.adviceModelTimeoutSeconds);
    toast.info("Defaults loaded", {
      description: "Standard values loaded. Click 'Save Preferences' in the bottom toolbar to apply.",
    });
  };

  const handleAddStarter = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStarterInput.trim();
    if (!trimmed) return;
    if (starterSentences.includes(trimmed)) {
      toast.warning("This phrase already exists in your starter list.");
      return;
    }
    setStarterSentences((prev) => [...prev, trimmed]);
    setNewStarterInput("");
  };

  const handleRemoveStarter = (indexToRemove: number) => {
    setStarterSentences((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const yearsEquivalent = (maxMonths / 12).toFixed(1).replace(/\.0$/, "");

  return (
    <div className="flex flex-col min-h-screen bg-card  dark:bg-background">

      <div className="sticky top-0 z-20 w-full border-b border-border/80 bg-card/95 dark:bg-background backdrop-blur-md shadow-2xs">
        <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between px-4 sm:px-6 lg:px-8 py-2">
          <h1 className="text-xl sm:text-xl font-extrabold text-foreground tracking-tight uppercase">
            Requisition Settings
          </h1>

          <div className="flex items-center gap-2">
            {isDirty ? (
              <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-semibold px-2.5 py-1">
                <span className="size-1.5 rounded-full bg-amber-500 mr-1.5 animate-pulse" />
                {dirtyChanges.length} unsaved {dirtyChanges.length === 1 ? "change" : "changes"}
              </Badge>
            ) : (
              <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold px-2.5 py-1">
                <Check className="size-3 mr-1" />
                All policies active
              </Badge>
            )}
          </div>
        </div>
      </div>


      {/* ─── Main Content Container (No Top Bar) ─────────────────────────── */}
      <main className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-8 space-y-8 flex-1">

        {/* Clean Page Title Header */}



        {/* ─── Policy Overview Strip (Standardized MagicCards) ────────── */}
        <section aria-labelledby="policy-summary-title">
          <div className="flex items-center justify-between mb-3">
            <h2 id="policy-summary-title" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Current Policy Overview
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Headcount Cap */}
            <MagicCard
              gradientColor="#262C5035"
              gradientFrom="#4AB7B690"
              gradientTo="#262C5090"
              className="p-4.5 rounded-lg border border-border/80 bg-card min-h-[115px] flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Headcount Limit
                </span>
                <span className="size-8 rounded-md flex items-center justify-center bg-primary/10 text-primary shrink-0 shadow-2xs">
                  <Users className="size-4" />
                </span>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {maxResources}
                  <span className="text-sm font-normal text-muted-foreground ml-1.5">positions</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Max requested per requisition
                </p>
              </div>
            </MagicCard>

            {/* Card 2: Engagement Tenure */}
            <MagicCard
              gradientColor="#4AB7B635"
              gradientFrom="#262C5090"
              gradientTo="#4AB7B690"
              className="p-4.5 rounded-lg border border-border/80 bg-card min-h-[115px] flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Contract Duration
                </span>
                <span className="size-8 rounded-md flex items-center justify-center bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0 shadow-2xs">
                  <Calendar className="size-4" />
                </span>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {maxMonths}
                  <span className="text-sm font-normal text-muted-foreground ml-1.5">months</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Up to {yearsEquivalent} years continuous term
                </p>
              </div>
            </MagicCard>

            {/* Card 3: Draft Housekeeping */}
            <MagicCard
              gradientColor="#7474C135"
              gradientFrom="#4AB7B690"
              gradientTo="#7474C190"
              className="p-4.5 rounded-lg border border-border/80 bg-card min-h-[115px] flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Draft Retention
                </span>
                <span className="size-8 rounded-md flex items-center justify-center bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0 shadow-2xs">
                  <Clock className="size-4" />
                </span>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {retentionDays}
                  <span className="text-sm font-normal text-muted-foreground ml-1.5">days</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Automated cleanup for idle drafts
                </p>
              </div>
            </MagicCard>

            {/* Card 4: Finance Sign-off */}
            <MagicCard
              gradientColor={includeFinance ? "#10B98135" : "#64748B35"}
              gradientFrom={includeFinance ? "#05966990" : "#47556990"}
              gradientTo={includeFinance ? "#10B98190" : "#64748B90"}
              className="p-4.5 rounded-lg border border-border/80 bg-card min-h-[115px] flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Finance Sign-off
                </span>
                <span className={cn(
                  "size-8 rounded-md flex items-center justify-center shrink-0 shadow-2xs",
                  includeFinance
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
                )}>
                  <ShieldCheck className="size-4" />
                </span>
              </div>
              <div className="mt-2">
                <div className="text-3xl font-bold tracking-tight text-foreground">
                  {includeFinance ? "Required" : "Bypassed"}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {includeFinance ? "Dedicated budget check step active" : "Advance straight to sourcing"}
                </p>
              </div>
            </MagicCard>
          </div>
        </section>

        {/* ─── Section 1: Approval Workflow & Finance Checkpoint ──────── */}
        <section className="rounded-lg border border-border/80 bg-card p-6 shadow-2xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border/80">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary shrink-0" />
                <h2 className="text-base sm:text-lg font-bold text-foreground">
                  Approval Journey &amp; Financial Review
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Choose whether resource requests must receive dedicated clearance from the Finance team before reaching procurement and recruitment vendors.
              </p>
            </div>

            <Link
              href="/app/settings/approvals"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline shrink-0"
            >
              Configure SLAs &amp; escalations in Approvals Hub →
            </Link>
          </div>

          {/* Interactive Stepper: Live Visual Representation */}
          <div className="rounded-lg bg-surface-2/60 border border-border/80 p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
              Visual Approval Flow Preview
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative">
              {/* Step 1 */}
              <div className="bg-card border border-border/80 rounded-md p-3.5 relative flex flex-col justify-between shadow-2xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="size-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                    1
                  </span>
                  <span className="text-xs font-bold text-foreground">Request Created</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Hiring manager drafts the request with job profiles and budget line items.
                </p>
                <div className="mt-3 pt-2 border-t border-border/60 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" />
                  <span>Standard Stage</span>
                </div>
              </div>

              {/* Step 2 */}
              <div className="bg-card border border-border/80 rounded-md p-3.5 relative flex flex-col justify-between shadow-2xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="size-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                    2
                  </span>
                  <span className="text-xs font-bold text-foreground">Department Review</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Direct Line Manager or Department Head reviews the team staffing necessity.
                </p>
                <div className="mt-3 pt-2 border-t border-border/60 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <UserCheck className="size-3.5" />
                  <span>Required Sign-off</span>
                </div>
              </div>

              {/* Step 3: Finance Step (Dynamically Highlighted) */}
              <div className={cn(
                "rounded-md p-3.5 relative flex flex-col justify-between transition-all duration-300 shadow-2xs",
                includeFinance
                  ? "bg-card border-2 border-primary/60 ring-2 ring-primary/10"
                  : "bg-surface-2/40 border border-dashed border-border/80 opacity-60"
              )}>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "size-6 rounded-full font-bold text-xs flex items-center justify-center",
                        includeFinance ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                      )}>
                        3
                      </span>
                      <span className="text-xs font-bold text-foreground">Finance Clearance</span>
                    </div>
                    {includeFinance ? (
                      <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold">
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] text-muted-foreground">
                        Skipped
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {includeFinance
                      ? "Finance team verifies budget availability and cost allocation before external engagement."
                      : "Bypassed in this configuration. Requisitions skip direct finance gatekeeping."}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-border/60 flex items-center gap-1.5 text-[11px] font-semibold">
                  {includeFinance ? (
                    <span className="text-primary flex items-center gap-1">
                      <ShieldCheck className="size-3.5" />
                      Stage 3 Active
                    </span>
                  ) : (
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Info className="size-3.5" />
                      Stage Bypassed
                    </span>
                  )}
                </div>
              </div>

              {/* Step 4 */}
              <div className="bg-card border border-border/80 rounded-md p-3.5 relative flex flex-col justify-between shadow-2xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="size-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                    4
                  </span>
                  <span className="text-xs font-bold text-foreground">Vendor Sourcing</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Procurement shares the finalized request with authorized staffing vendors.
                </p>
                <div className="mt-3 pt-2 border-t border-border/60 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <SendHorizontal className="size-3.5" />
                  <span>Execution</span>
                </div>
              </div>
            </div>
          </div>

          {/* Toggle Card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4.5 rounded-lg bg-surface-2/40 border border-border/80">
            <div className="space-y-1 pr-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="finance-toggle" className="text-sm font-bold text-foreground cursor-pointer">
                  Require Finance Department Sign-off
                </Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" aria-label="More information on finance sign-off">
                        <HelpCircle className="size-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">
                      When active, all submitted requisitions automatically route to the Finance Team for formal funding approval before vendors receive job specs.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {includeFinance
                  ? "Active: All requisitions will pass through the Finance Team after manager approval."
                  : "Inactive: Requisitions advance directly from department sign-off to vendor sourcing."}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
              <Switch
                id="finance-toggle"
                checked={includeFinance}
                onCheckedChange={setIncludeFinance}
              />
              <span className={cn(
                "text-xs font-bold px-2 py-0.5 rounded-md",
                includeFinance ? "text-emerald-700 bg-emerald-500/10 dark:text-emerald-400" : "text-muted-foreground bg-muted"
              )}>
                {includeFinance ? "Enabled" : "Disabled"}
              </span>
            </div>
          </div>
        </section>

        {/* ─── Section 2: Hiring Guardrails & Limits (NumberFlowInput Fields) ─ */}
        <section className="space-y-4">
          <div className="pb-1">
            <div className="flex items-center gap-2">
              <Sliders className="size-5 text-primary shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                Hiring Guardrails &amp; Safety Limits
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Set reasonable boundaries on candidate headcounts and engagement lengths to protect budgets and maintain policy compliance.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Field 1: Maximum Positions */}
            <div className="p-5 rounded-lg border border-border/80 bg-card shadow-2xs flex flex-col justify-between space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground">
                    Maximum Positions
                  </h3>
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    Per Requisition
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  The maximum number of roles that can be requested in a single requisition.
                </p>
              </div>

              <div className="space-y-3">
                {/* NumberFlowInput component */}
                <div className="w-full flex justify-center">
                  <NumberFlowInput
                    value={maxResources}
                    min={1}
                    max={500}
                    step={10}
                    onChange={setMaxResources}
                    ariaLabel="Maximum Positions"
                    className="w-full justify-between h-14 rounded-lg bg-surface-2/40 border-border/80 text-xl font-bold"
                  />
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-muted-foreground mr-1">Presets:</span>
                  {[25, 50, 100, 200].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMaxResources(preset)}
                      className={cn(
                        "text-xs px-2.5 py-1 rounded-md font-semibold border transition-all cursor-pointer active:scale-95",
                        maxResources === preset
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-surface-2 border-border/80 text-muted-foreground hover:text-foreground hover:bg-surface-3"
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground/90 pt-3 border-t border-border/60 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary shrink-0" />
                <span>Prevents bulk over-commitments while supporting major project surges.</span>
              </p>
            </div>

            {/* Field 2: Contract Tenure */}
            <div className="p-5 rounded-lg border border-border/80 bg-card shadow-2xs flex flex-col justify-between space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground">
                    Contract Tenure
                  </h3>
                  <Badge variant="outline" className="text-[10px] font-semibold">
                    {yearsEquivalent} {Number(yearsEquivalent) === 1 ? "year" : "years"} max
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  The longest allowable duration in months for any contingent staffing contract.
                </p>
              </div>

              <div className="space-y-3">
                {/* NumberFlowInput component */}
                <div className="w-full flex justify-center">
                  <NumberFlowInput
                    value={maxMonths}
                    min={1}
                    max={60}
                    step={6}
                    suffix="mo"
                    onChange={setMaxMonths}
                    ariaLabel="Contract Tenure"
                    className="w-full justify-between h-14 rounded-lg bg-surface-2/40 border-border/80 text-xl font-bold"
                  />
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-muted-foreground mr-1">Presets:</span>
                  {[
                    { label: "12m (1y)", value: 12 },
                    { label: "24m (2y)", value: 24 },
                    { label: "36m (3y)", value: 36 },
                    { label: "48m (4y)", value: 48 },
                  ].map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setMaxMonths(preset.value)}
                      className={cn(
                        "text-xs px-2.5 py-1 rounded-md font-semibold border transition-all cursor-pointer active:scale-95",
                        maxMonths === preset.value
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-surface-2 border-border/80 text-muted-foreground hover:text-foreground hover:bg-surface-3"
                      )}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground/90 pt-3 border-t border-border/60 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary shrink-0" />
                <span>Contracts exceeding {maxMonths} months require executive re-authorization.</span>
              </p>
            </div>

            {/* Field 3: Justification Length */}
            <div className="p-5 rounded-lg border border-border/80 bg-card shadow-2xs flex flex-col justify-between space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground">
                    Justification Length
                  </h3>
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    Minimum Characters
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Ensures managers write an informative business case before submitting.
                </p>
              </div>

              <div className="space-y-3">
                {/* NumberFlowInput component */}
                <div className="w-full flex justify-center">
                  <NumberFlowInput
                    value={minJustification}
                    min={10}
                    max={200}
                    step={10}
                    suffix="chars"
                    onChange={setMinJustification}
                    ariaLabel="Justification Length"
                    className="w-full justify-between h-14 rounded-lg bg-surface-2/40 border-border/80 text-xl font-bold"
                  />
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-muted-foreground mr-1">Presets:</span>
                  {[20, 30, 50, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMinJustification(preset)}
                      className={cn(
                        "text-xs px-2.5 py-1 rounded-md font-semibold border transition-all cursor-pointer active:scale-95",
                        minJustification === preset
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-surface-2 border-border/80 text-muted-foreground hover:text-foreground hover:bg-surface-3"
                      )}
                    >
                      {preset} chars
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground/90 pt-3 border-t border-border/60 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary shrink-0" />
                <span>Prevents vague 1-word justifications like &ldquo;needed&rdquo; or &ldquo;asap&rdquo;.</span>
              </p>
            </div>
          </div>
        </section>

        {/* ─── Section 3: Draft Cleanup & Retention Policy ────────────── */}
        <section className="rounded-lg border border-border/80 bg-card p-6 shadow-2xs space-y-6">
          <div className="pb-4 border-b border-border/80">
            <div className="flex items-center gap-2">
              <Clock className="size-5 text-primary shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                Automated Workspace Housekeeping
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Define how long unsubmitted drafts remain saved before being safely archived, keeping manager dashboards organized and fast.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="p-5 rounded-lg border border-border/80 bg-surface-2/30 space-y-4">
              <div className="space-y-1">
                <Label className="text-sm font-bold text-foreground">
                  Draft Retention Window
                </Label>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Incomplete drafts with no edits for this number of days will be safely cleared from manager workspaces.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <NumberFlowInput
                  value={retentionDays}
                  min={7}
                  max={180}
                  step={15}
                  suffix="days"
                  onChange={setRetentionDays}
                  ariaLabel="Draft retention days"
                  className="w-full sm:w-64 justify-between h-14 rounded-lg bg-surface-2/40 border-border/80 text-xl font-bold"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] text-muted-foreground mr-1">Recommended:</span>
                {[30, 60, 90, 180].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRetentionDays(preset)}
                    className={cn(
                      "text-xs px-3 py-1 rounded-md font-semibold border transition-all cursor-pointer active:scale-95",
                      retentionDays === preset
                        ? "bg-primary text-primary-foreground border-primary shadow-xs"
                        : "bg-card border-border/80 text-muted-foreground hover:text-foreground hover:bg-surface-2"
                    )}
                  >
                    {preset} days {preset === 60 && "(Standard)"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3.5">
              {/* Guarantee alert box */}
              <div className="p-4 rounded-lg bg-emerald-500/5 border border-emerald-500/30 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>Permanent Records Guarantee</span>
                </div>
                <p className="text-muted-foreground leading-relaxed pl-6">
                  Only <em>unsubmitted drafts</em> are subject to cleanup. All submitted, approved, rejected, or closed requisitions are permanently stored in the audit registry.
                </p>
              </div>

              {/* Empty Draft Discard policy */}
              <div className="p-4 rounded-lg bg-surface-2/60 border border-border/80 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold text-foreground">
                  <Sparkles className="size-4 text-primary shrink-0" />
                  <span>Empty Draft Purge (24 Hours)</span>
                </div>
                <p className="text-muted-foreground leading-relaxed pl-6">
                  Drafts left completely blank with no roles, descriptions, or budget lines are cleaned up after 24 hours to prevent workspace clutter.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Section 4: Justification Helper Prompts ─────────────────── */}
        <section className="rounded-lg border border-border/80 bg-card p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/80">
            <div>
              <div className="flex items-center gap-2">
                <Lightbulb className="size-5 text-primary shrink-0" />
                <h2 className="text-base sm:text-lg font-bold text-foreground">
                  Hiring Manager Starter Prompts
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                These one-click starter phrases are suggested to hiring managers when drafting a requisition, speeding up submissions with high-quality justification.
              </p>
            </div>

            <Badge variant="outline" className="text-xs font-semibold self-start sm:self-center">
              {starterSentences.length} Active Prompts
            </Badge>
          </div>

          {/* Add New Starter Input */}
          <form onSubmit={handleAddStarter} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Input
                placeholder="Type a new starter sentence (e.g. 'Interim coverage for specialized project delivery surge')..."
                value={newStarterInput}
                onChange={(e) => setNewStarterInput(e.target.value)}
                className="h-12 text-sm pr-10 rounded-md bg-surface-2/40"
              />
              <Lightbulb className="size-4 text-muted-foreground absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <Button
              type="submit"
              disabled={!newStarterInput.trim()}
              className="h-12 px-5 font-bold text-xs gap-2 shrink-0 rounded-md"
            >
              <Plus className="size-4" />
              <span>Add Prompt</span>
            </Button>
          </form>

          {/* List of Starter Phrases */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {starterSentences.map((sentence, index) => (
              <div
                key={index}
                className="group p-4 bg-surface-2/40 hover:bg-surface-2/80 border border-border/80 rounded-lg text-xs font-medium text-foreground flex items-center justify-between gap-3 transition-colors shadow-2xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="size-4 text-primary shrink-0" />
                  <span className="truncate leading-relaxed">{sentence}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveStarter(index)}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all shrink-0 cursor-pointer"
                  title="Remove this prompt"
                  aria-label={`Remove prompt: ${sentence}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>

          {starterSentences.length === 0 && (
            <div className="p-8 text-center border border-dashed border-border rounded-lg space-y-2">
              <p className="text-sm font-semibold text-muted-foreground">
                No starter prompts configured.
              </p>
              <button
                type="button"
                onClick={() => setStarterSentences([...DEFAULT_SETTINGS.starterSentences])}
                className="text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Restore default recommendations
              </button>
            </div>
          )}
        </section>

        {/* ─── Section 5: Route Advisor Configuration (ADVICE Group, Spec 9.5) ─ */}
        <section className="rounded-lg border border-border/80 bg-card p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/80">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="size-5 text-primary shrink-0" />
                <h2 className="text-base sm:text-lg font-bold text-foreground">
                  Route Advisor Policies (ADVICE)
                </h2>
                <Badge variant="outline" className="text-[10px] font-bold text-primary border-primary/20 bg-primary/10">
                  Spec 9.5
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Configure the route recommendation engine, caching windows, and per-user throttling limits.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Switch
                id="advice-enabled-toggle"
                checked={adviceEnabled}
                onCheckedChange={setAdviceEnabled}
                aria-label="Toggle Route Advisor"
              />
              <Label htmlFor="advice-enabled-toggle" className="text-xs font-bold cursor-pointer">
                {adviceEnabled ? (
                  <span className="text-emerald-700 bg-emerald-500/10 dark:text-emerald-400 px-2 py-0.5 rounded-md">
                    Advisor Active
                  </span>
                ) : (
                  <span className="text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                    Advisor Inactive
                  </span>
                )}
              </Label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Advisor Display Name */}
            <div className="p-5 rounded-lg border border-border/80 bg-surface-2/30 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <Label htmlFor="advisor-name-input" className="text-sm font-bold text-foreground">
                  Advisor Display Name
                </Label>
                <p className="text-xs text-muted-foreground">
                  Public brand name presented to hiring managers in routing cards (2–20 characters).
                </p>
              </div>
              <div className="space-y-2">
                <Input
                  id="advisor-name-input"
                  value={advisorDisplayName}
                  maxLength={20}
                  onChange={(e) => setAdvisorDisplayName(e.target.value)}
                  className="min-h-[44px] rounded-md bg-card border-border/80 text-sm font-semibold"
                  placeholder="FLEXIS"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Default: FLEXIS</span>
                  <span>{advisorDisplayName.length} / 20 chars</span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground/90 pt-2 border-t border-border/60 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary shrink-0" />
                <span>Rendered in catalog and suggestion chips.</span>
              </p>
            </div>

            {/* Advice Cache Minutes */}
            <div className="p-5 rounded-lg border border-border/80 bg-surface-2/30 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <Label className="text-sm font-bold text-foreground">
                  Recommendation Cache TTL
                </Label>
                <p className="text-xs text-muted-foreground">
                  Minutes to retain recommendation answers for identical question payloads (0–120 min).
                </p>
              </div>
              <div className="space-y-2">
                <NumberFlowInput
                  value={adviceCacheMinutes}
                  min={0}
                  max={120}
                  step={5}
                  suffix="min"
                  onChange={setAdviceCacheMinutes}
                  ariaLabel="Recommendation Cache TTL in minutes"
                  className="w-full justify-between min-h-[44px] rounded-lg bg-card border-border/80 text-lg font-bold"
                />
                <p className="text-[11px] text-muted-foreground">0 disables caching (forces live reasoning)</p>
              </div>
              <p className="text-[11px] text-muted-foreground/90 pt-2 border-t border-border/60 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary shrink-0" />
                <span>Default: 10 min. Reduces inference overhead.</span>
              </p>
            </div>

            {/* Rate Limit Per Minute */}
            <div className="p-5 rounded-lg border border-border/80 bg-surface-2/30 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <Label className="text-sm font-bold text-foreground">
                  Rate Limit Per Minute
                </Label>
                <p className="text-xs text-muted-foreground">
                  Maximum advisor requests permitted per user every sixty seconds (1–60 req/min).
                </p>
              </div>
              <div className="space-y-2">
                <NumberFlowInput
                  value={adviceRatePerMinute}
                  min={1}
                  max={60}
                  step={5}
                  suffix="/min"
                  onChange={setAdviceRatePerMinute}
                  ariaLabel="Rate limit per minute"
                  className="w-full justify-between min-h-[44px] rounded-lg bg-card border-border/80 text-lg font-bold"
                />
                <p className="text-[11px] text-muted-foreground">Protects advisor engine from rapid spamming</p>
              </div>
              <p className="text-[11px] text-muted-foreground/90 pt-2 border-t border-border/60 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary shrink-0" />
                <span>Default: 10 / min. Excess requests queued.</span>
              </p>
            </div>

            {/* Daily Limit Per User */}
            <div className="p-5 rounded-lg border border-border/80 bg-surface-2/30 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <Label className="text-sm font-bold text-foreground">
                  Daily Limit Per User
                </Label>
                <p className="text-xs text-muted-foreground">
                  Maximum advisory queries permitted per employee in a single calendar day (1–500).
                </p>
              </div>
              <div className="space-y-2">
                <NumberFlowInput
                  value={adviceDailyLimitPerUser}
                  min={1}
                  max={500}
                  step={10}
                  suffix="/day"
                  onChange={setAdviceDailyLimitPerUser}
                  ariaLabel="Daily limit per user"
                  className="w-full justify-between min-h-[44px] rounded-lg bg-card border-border/80 text-lg font-bold"
                />
                <p className="text-[11px] text-muted-foreground">Resets at midnight UTC</p>
              </div>
              <p className="text-[11px] text-muted-foreground/90 pt-2 border-t border-border/60 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary shrink-0" />
                <span>Default: 30 / day. Ensures fair quota sharing.</span>
              </p>
            </div>

            {/* Model Timeout Seconds */}
            <div className="p-5 rounded-lg border border-border/80 bg-surface-2/30 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <Label className="text-sm font-bold text-foreground">
                  Model Timeout Seconds
                </Label>
                <p className="text-xs text-muted-foreground">
                  Hard cutoff duration before falling back directly to deterministic rules (5–60 sec).
                </p>
              </div>
              <div className="space-y-2">
                <NumberFlowInput
                  value={adviceModelTimeoutSeconds}
                  min={5}
                  max={60}
                  step={5}
                  suffix="sec"
                  onChange={setAdviceModelTimeoutSeconds}
                  ariaLabel="Model timeout seconds"
                  className="w-full justify-between min-h-[44px] rounded-lg bg-card border-border/80 text-lg font-bold"
                />
                <p className="text-[11px] text-muted-foreground">Guarantees UI responsiveness under high load</p>
              </div>
              <p className="text-[11px] text-muted-foreground/90 pt-2 border-t border-border/60 flex items-center gap-1.5">
                <Info className="size-3.5 text-primary shrink-0" />
                <span>Default: 25 seconds (Range: 5–60).</span>
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Persistent Bottom Toolbar (All Actions Consolidated) ────────── */}
      <footer
        role="region"
        aria-label="Requisition settings actions toolbar"
        className="sticky bottom-0 z-30 w-full border-t border-border bg-card/95 backdrop-blur-md px-4 sm:px-6 py-3.5 shadow-xl transition-all duration-200"
      >
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4">

          {/* Left Side: Status & External Navigation */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-2.5">
              {isDirty ? (
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <div className="flex size-7 items-center justify-center rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                    <AlertCircle className="size-4" />
                  </div>
                  <div>
                    <span className="font-bold block sm:inline">Unsaved modifications</span>
                    <span className="text-[11px] text-muted-foreground sm:ml-1.5 hidden md:inline">
                      ({dirtyChanges.join(", ")})
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <div className="flex size-7 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                    <Check className="size-4" />
                  </div>
                  <span>All settings up to date</span>
                </div>
              )}
            </div>

            <div className="h-5 w-px bg-border/80 hidden sm:block mx-1" />

            <Link
              href="/app/settings/approvals"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline py-1 px-2 rounded-md hover:bg-surface-2 transition-colors"
            >
              <Sliders className="size-3.5 text-primary" />
              <span>Approval Workflows</span>
              <ArrowRight className="size-3 text-muted-foreground" />
            </Link>
          </div>

          {/* Right Side: Action Controls */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="ghost"
              size="default"
              onClick={handleRestoreSystemDefaults}
              className="min-h-[44px] text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer px-3"
            >
              <RotateCcw className="size-3.5 mr-1.5" />
              Restore Defaults
            </Button>

            {isDirty && (
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={handleResetToBaseline}
                disabled={isPending}
                className="min-h-[44px] text-xs font-bold px-4 rounded-md cursor-pointer"
              >
                Discard Changes
              </Button>
            )}

            <Button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || isPending}
              className={cn(
                "min-h-[44px] text-xs font-bold px-5 rounded-md gap-2 shadow-xs cursor-pointer transition-all",
                isDirty ? "bg-primary text-primary-foreground hover:bg-primary-dark" : "opacity-60"
              )}
            >
              <Save className="size-4" />
              <span>{isPending ? "Applying..." : "Save Preferences"}</span>
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
