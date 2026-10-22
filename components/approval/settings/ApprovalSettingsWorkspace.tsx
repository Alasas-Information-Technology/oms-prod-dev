"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import {
  getProcesses,
  getProcessVersion,
  getProcessVersions,
  publishProcessVersion,
  ProcessSummaryItem,
  ProcessVersionDetail,
  ProcessVersionHistoryItem,
  ProcessSettingsDetail,
  StepSettingsUpdateInput,
  PublishProcessVersionInput,
  VersionConflictError,
} from "@/lib/approval";
import {
  HUB_PERSONAS,
  HubPersonaSwitcher,
  PersonaDefinition,
} from "@/components/approval/hub/HubPersonaSwitcher";
import { ProcessesTab } from "./ProcessesTab";
import { StepSettingsTab } from "./StepSettingsTab";
import { VersionsTab } from "./VersionsTab";
import { HealthTab } from "./HealthTab";
import { ApprovalSaveBar } from "./ApprovalSaveBar";
import { ApprovalChangeNoteDialog } from "./ApprovalChangeNoteDialog";
import { ApprovalVersionCompareModal } from "./ApprovalVersionCompareModal";
import { ApprovalRoutePreviewModal } from "./ApprovalRoutePreviewModal";
import {
  Sliders,
  Layers,
  History,
  Activity,
  ArrowRight,
  Shield,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

export function ApprovalSettingsWorkspace() {
  const { user } = useAuth();

  // Active Persona (supports local switcher for demonstration & testing)
  const [activePersona, setActivePersona] = useState<PersonaDefinition>(
    HUB_PERSONAS.ADMINISTRATOR,
  );

  // Load persona from localStorage if set
  useEffect(() => {
    const saved = localStorage.getItem("diez_active_persona");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.id && HUB_PERSONAS[parsed.id]) {
          setActivePersona(HUB_PERSONAS[parsed.id]);
        }
      } catch {
        // ignore
      }
    }
  }, []);

  // Determine permissions based on activePersona and auth session
  const effectivePermissions = useMemo(() => {
    const sessionPerms = user?.permissions || [];
    const personaPerms = activePersona.permissions || [];
    return Array.from(new Set([...sessionPerms, ...personaPerms]));
  }, [user, activePersona]);

  const canManage = useMemo(() => {
    if (user?.isSuperAdmin || activePersona.roles.includes("SUPER_ADMIN") || activePersona.roles.includes("SYSTEM_ADMIN")) {
      return true;
    }
    return userHasPermission(effectivePermissions, "APPROVAL_DESIGN_MANAGE");
  }, [user, activePersona, effectivePermissions]);

  // Tab State
  const [activeTab, setActiveTab] = useState<string>("processes");

  // Ensure 'steps' tab is hidden and cannot be active if caller lacks APPROVAL_DESIGN_MANAGE
  useEffect(() => {
    if (!canManage && activeTab === "steps") {
      setActiveTab("processes");
    }
  }, [canManage, activeTab]);

  // Processes State
  const [processes, setProcesses] = useState<ProcessSummaryItem[]>([]);
  const [selectedProcessId, setSelectedProcessId] = useState<string>("");
  const [versionDetail, setVersionDetail] = useState<ProcessVersionDetail | null>(null);
  const [versionsList, setVersionsList] = useState<ProcessVersionHistoryItem[]>([]);

  // Draft Form State for StepSettingsTab
  const [processDraft, setProcessDraft] = useState<ProcessSettingsDetail>({});
  const [stepDrafts, setStepDrafts] = useState<Record<string, StepSettingsUpdateInput>>({});

  // Loading & Error State
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Modals State
  const [isPublishDialogOpen, setIsPublishDialogOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [compareVersionA, setCompareVersionA] = useState<number>(1);
  const [compareVersionB, setCompareVersionB] = useState<number>(1);

  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // Fetch process catalog and select initial process
  const loadProcessesCatalog = useCallback(async () => {
    try {
      setIsLoading(true);
      setPageError(null);
      const procs = await getProcesses();
      setProcesses(procs);

      if (procs.length > 0) {
        const targetId = selectedProcessId || procs[0].processId;
        setSelectedProcessId(targetId);
      }
    } catch (err: any) {
      setPageError(err?.message || "Failed to load approval processes catalog.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedProcessId]);

  useEffect(() => {
    loadProcessesCatalog();
  }, [loadProcessesCatalog]);

  // Fetch version detail and versions history whenever selectedProcessId changes
  const loadProcessDetails = useCallback(async (processId: string) => {
    if (!processId) return;
    try {
      setIsLoading(true);
      setPageError(null);

      // Fetch versions list
      const hist = await getProcessVersions(processId);
      setVersionsList(hist);

      if (hist && hist.length > 1) {
        setCompareVersionA(hist[0].versionNo);
        setCompareVersionB(hist[1].versionNo);
      } else if (hist && hist.length > 0) {
        setCompareVersionA(hist[0].versionNo);
        setCompareVersionB(hist[0].versionNo);
      }

      // Fetch active published version
      const publishedVer = hist.find((v) => v.status === "PUBLISHED")?.versionNo || 1;
      const detail = await getProcessVersion(processId, publishedVer);

      setVersionDetail(detail);

      // Initialize draft values
      setProcessDraft({
        resubmitMode: detail.settings?.resubmitMode || "RESUME_IF_UNCHANGED",
        skipSelf: detail.settings?.skipSelf ?? true,
        skipDuplicates: detail.settings?.skipDuplicates ?? true,
        missingHeadBehavior: detail.settings?.missingHeadBehavior || "BLOCK",
        autoCloseDays: detail.settings?.autoCloseDays ?? 30,
      });

      const initialSteps: Record<string, StepSettingsUpdateInput> = {};
      for (const step of detail.steps) {
        initialSteps[step.stepKey] = {
          stepKey: step.stepKey,
          slaHours: step.slaHours ?? 48,
          reminderAfter: step.reminderAfterHours ?? 24,
          escalateAfter: step.escalateAfterHours ?? 48,
          escalateTo: step.escalateTo || "",
          isEnabled: step.enabled !== false,
          commentRequiredOn: ["REJECT", "SEND_BACK"],
        };
      }
      setStepDrafts(initialSteps);
    } catch (err: any) {
      setPageError(err?.message || "Failed to load process version details.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProcessId) {
      loadProcessDetails(selectedProcessId);
    }
  }, [selectedProcessId, loadProcessDetails]);

  // Dirty Form Tracking
  const dirtyCount = useMemo(() => {
    if (!versionDetail) return 0;
    let count = 0;

    // Check process settings
    if (
      processDraft.resubmitMode &&
      processDraft.resubmitMode !== (versionDetail.settings?.resubmitMode || "RESUME_IF_UNCHANGED")
    ) {
      count++;
    }
    if (
      processDraft.skipSelf !== undefined &&
      processDraft.skipSelf !== (versionDetail.settings?.skipSelf ?? true)
    ) {
      count++;
    }
    if (
      processDraft.skipDuplicates !== undefined &&
      processDraft.skipDuplicates !== (versionDetail.settings?.skipDuplicates ?? true)
    ) {
      count++;
    }
    if (
      processDraft.missingHeadBehavior &&
      processDraft.missingHeadBehavior !== (versionDetail.settings?.missingHeadBehavior || "BLOCK")
    ) {
      count++;
    }
    if (
      processDraft.autoCloseDays !== undefined &&
      processDraft.autoCloseDays !== (versionDetail.settings?.autoCloseDays ?? 30)
    ) {
      count++;
    }

    // Check step settings
    for (const step of versionDetail.steps) {
      const draft = stepDrafts[step.stepKey];
      if (!draft) continue;

      if (draft.slaHours !== undefined && draft.slaHours !== (step.slaHours ?? 48)) {
        count++;
      }
      if (draft.reminderAfter !== undefined && draft.reminderAfter !== (step.reminderAfterHours ?? 24)) {
        count++;
      }
      if (draft.escalateAfter !== undefined && draft.escalateAfter !== (step.escalateAfterHours ?? 48)) {
        count++;
      }
      if (draft.escalateTo !== undefined && draft.escalateTo !== (step.escalateTo || "")) {
        count++;
      }
      if (draft.isEnabled !== undefined && draft.isEnabled !== (step.enabled !== false)) {
        count++;
      }
    }

    return count;
  }, [versionDetail, processDraft, stepDrafts]);

  // Discard draft modifications
  const handleDiscardChanges = () => {
    if (!versionDetail) return;
    setProcessDraft({
      resubmitMode: versionDetail.settings?.resubmitMode || "RESUME_IF_UNCHANGED",
      skipSelf: versionDetail.settings?.skipSelf ?? true,
      skipDuplicates: versionDetail.settings?.skipDuplicates ?? true,
      missingHeadBehavior: versionDetail.settings?.missingHeadBehavior || "BLOCK",
      autoCloseDays: versionDetail.settings?.autoCloseDays ?? 30,
    });

    const initialSteps: Record<string, StepSettingsUpdateInput> = {};
    for (const step of versionDetail.steps) {
      initialSteps[step.stepKey] = {
        stepKey: step.stepKey,
        slaHours: step.slaHours ?? 48,
        reminderAfter: step.reminderAfterHours ?? 24,
        escalateAfter: step.escalateAfterHours ?? 48,
        escalateTo: step.escalateTo || "",
        isEnabled: step.enabled !== false,
        commentRequiredOn: ["REJECT", "SEND_BACK"],
      };
    }
    setStepDrafts(initialSteps);
  };

  // Compile draft for preview or publishing
  const compiledDraft = useMemo<PublishProcessVersionInput | undefined>(() => {
    if (!versionDetail) return undefined;
    return {
      basedOnVersion: versionDetail.versionNo,
      changeNote: "",
      process: processDraft,
      steps: Object.values(stepDrafts),
    };
  }, [versionDetail, processDraft, stepDrafts]);

  // Publish Version n+1
  const handleConfirmPublish = async (changeNote: string) => {
    if (!versionDetail || !selectedProcessId) return;
    setIsPublishing(true);
    setConflictError(null);

    try {
      const newVersion = await publishProcessVersion(selectedProcessId, {
        basedOnVersion: versionDetail.versionNo,
        changeNote,
        process: processDraft,
        steps: Object.values(stepDrafts),
      });

      setSuccessToast(
        `Version ${newVersion.versionNo} published successfully! New submissions will use this configuration.`,
      );
      setIsPublishDialogOpen(false);
      await loadProcessDetails(selectedProcessId);
      await loadProcessesCatalog();
    } catch (err: any) {
      if (err instanceof VersionConflictError || err?.response?.status === 409) {
        setConflictError(
          err.message ||
            "Process version was changed concurrently by another administrator (409 VERSION_CHANGED).",
        );
      } else {
        setPageError(err?.response?.data?.message || err.message || "Failed to publish process version.");
        setIsPublishDialogOpen(false);
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const handleOpenCompare = (vA?: number, vB?: number) => {
    if (vA) setCompareVersionA(vA);
    if (vB) setCompareVersionB(vB);
    setIsCompareModalOpen(true);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* ─── Top Page Header ─────────────────────────────────────────────── */}
      <div className="border-b border-border bg-card px-6 py-6 shadow-2xs">
        <div className="mx-auto max-w-7xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Platform Administration
              </span>
              <span className="text-muted-foreground">/</span>
              <span className="text-xs font-semibold text-foreground">
                Approval Workflows
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              Approval Settings &amp; Governance
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Configure stage SLAs, automated escalation timeouts, skipping rules, and version audit trails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Link to Requisition Settings */}
            <Link
              href="/app/settings/requisitions"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-dark border border-border bg-surface-2/60 hover:bg-surface-2 px-3 py-2 rounded-lg transition-colors min-h-[44px]"
            >
              <span>Requisition Settings</span>
              <ExternalLink className="size-3.5" />
            </Link>

            {/* Persona Switcher */}
            <HubPersonaSwitcher
              onPersonaChange={(p) => {
                setActivePersona(p);
                localStorage.setItem("diez_active_persona", JSON.stringify(p));
              }}
            />
          </div>
        </div>
      </div>

      {/* ─── Cross-Link Banner ───────────────────────────────────────────── */}
      <div className="bg-surface-2/40 border-b border-border px-6 py-2.5">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between text-xs text-muted-foreground gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">Requisition Line Workflow:</span>
            <span>Finance step is managed conditionally via Requisition Settings (<code>approval_include_finance</code>).</span>
          </div>
          <Link
            href="/app/settings/requisitions"
            className="text-primary font-semibold hover:underline flex items-center gap-1"
          >
            <span>Manage Finance Parameter in Requisition Settings</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>

      {/* ─── Main Content Container ──────────────────────────────────────── */}
      <main className="flex-1 mx-auto max-w-7xl w-full px-6 py-6 pb-28">
        {pageError && (
          <div className="mb-6 rounded-lg bg-danger/10 border border-danger/30 p-4 text-danger text-sm flex items-start gap-3">
            <AlertCircle className="size-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Workflow Configuration Error</p>
              <p className="text-xs text-foreground/80 mt-0.5">{pageError}</p>
            </div>
          </div>
        )}

        {successToast && (
          <div className="mb-6 rounded-lg bg-success/10 border border-success/30 p-4 text-success text-sm flex items-center justify-between">
            <div className="flex items-center gap-2.5 font-semibold text-xs">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>{successToast}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSuccessToast(null)}
              className="text-xs h-7 text-success hover:bg-success/20"
            >
              Dismiss
            </Button>
          </div>
        )}

        {isLoading && !versionDetail ? (
          <div className="py-32 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Loading approval configurations...</p>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            {/* Tabs Bar */}
            <div className="border-b border-border">
              <TabsList className="gap-2 sm:gap-6">
                <TabsTrigger value="processes" className="gap-2 text-sm">
                  <Layers className="size-4" />
                  Processes
                </TabsTrigger>

                {/* Step Settings Tab - Hidden without APPROVAL_DESIGN_MANAGE */}
                {canManage && (
                  <TabsTrigger value="steps" className="gap-2 text-sm relative">
                    <Sliders className="size-4" />
                    Step Settings
                    {dirtyCount > 0 && (
                      <span className="flex size-2 rounded-full bg-warning ring-2 ring-background absolute -top-0.5 -right-1" />
                    )}
                  </TabsTrigger>
                )}

                <TabsTrigger value="versions" className="gap-2 text-sm">
                  <History className="size-4" />
                  Versions ({versionsList.length})
                </TabsTrigger>

                <TabsTrigger value="health" className="gap-2 text-sm">
                  <Activity className="size-4" />
                  Health
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab 1: Processes */}
            <TabsContent value="processes" className="focus:outline-none">
              <ProcessesTab
                processes={processes}
                selectedProcessId={selectedProcessId}
                onSelectProcess={setSelectedProcessId}
                currentVersionDetail={versionDetail}
                canManage={canManage}
                onGoToStepSettings={() => setActiveTab("steps")}
              />
            </TabsContent>

            {/* Tab 2: Step Settings (Hidden for Viewers) */}
            {canManage && versionDetail && (
              <TabsContent value="steps" className="focus:outline-none">
                <StepSettingsTab
                  versionDetail={versionDetail}
                  processDraft={processDraft}
                  stepDrafts={stepDrafts}
                  onUpdateProcessSetting={(k, v) =>
                    setProcessDraft((prev) => ({ ...prev, [k]: v }))
                  }
                  onUpdateStepSetting={(stepKey, patch) =>
                    setStepDrafts((prev) => ({
                      ...prev,
                      [stepKey]: { ...(prev[stepKey] || { stepKey }), ...patch },
                    }))
                  }
                />
              </TabsContent>
            )}

            {/* Tab 3: Versions */}
            <TabsContent value="versions" className="focus:outline-none">
              <VersionsTab
                versions={versionsList}
                onOpenCompare={handleOpenCompare}
              />
            </TabsContent>

            {/* Tab 4: Health */}
            <TabsContent value="health" className="focus:outline-none">
              <HealthTab canManage={canManage} />
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* ─── Sticky Dirty Save Bar ──────────────────────────────────────── */}
      {canManage && versionDetail && (
        <ApprovalSaveBar
          dirtyCount={dirtyCount}
          currentVersionNo={versionDetail.versionNo}
          isSaving={isPublishing}
          onDiscard={handleDiscardChanges}
          onPreview={() => setIsPreviewModalOpen(true)}
          onPublish={() => {
            setConflictError(null);
            setIsPublishDialogOpen(true);
          }}
        />
      )}

      {/* ─── Change Note Modal (Publish n+1) ─────────────────────────────── */}
      {versionDetail && (
        <ApprovalChangeNoteDialog
          isOpen={isPublishDialogOpen}
          onClose={() => setIsPublishDialogOpen(false)}
          targetVersionNo={versionDetail.versionNo + 1}
          isPublishing={isPublishing}
          conflictError={conflictError}
          onReloadLatest={async () => {
            setIsPublishDialogOpen(false);
            setConflictError(null);
            await loadProcessDetails(selectedProcessId);
          }}
          onConfirmPublish={handleConfirmPublish}
        />
      )}

      {/* ─── Compare Versions Modal ─────────────────────────────────────── */}
      <ApprovalVersionCompareModal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        processId={selectedProcessId}
        versionsList={versionsList}
        initialVersionA={compareVersionA}
        initialVersionB={compareVersionB}
      />

      {/* ─── Read-Only Route Preview Modal ──────────────────────────────── */}
      <ApprovalRoutePreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        processId={selectedProcessId}
        draftSettings={compiledDraft}
      />
    </div>
  );
}
