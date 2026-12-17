"use client";

import { Building2, ChevronsDown, Download, Layers, List, Network, Plus, RefreshCw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { AddOrgUnitWizard } from "@/components/organization/AddOrgUnitWizard";
import { ArchiveUnitDialog } from "@/components/organization/ArchiveUnitDialog";
import { DeleteUnitDialog } from "@/components/organization/DeleteUnitDialog";
import { MoveUnitDialog } from "@/components/organization/MoveUnitDialog";
import { OrgChartCanvas } from "@/components/organization/OrgChartCanvas";
import { OrgGroupedView } from "@/components/organization/OrgGroupedView";
import { OrgTree } from "@/components/organization/OrgTree";
import { OrgUnitDetailView } from "@/components/organization/OrgUnitDetailView";
import { cn } from "@/lib/utils";

import {
  useAssignManager,
  useCreateOrgUnit,
} from "@/hooks/useOrganization";
import { usePermission } from "@/hooks/usePermission";
import { orgUnitsApi } from "@/lib/api/organization";
import {
  CreateOrgUnitDto,
  ORG_PERMISSIONS,
  OrgUnitDetailDto,
  OrgUnitEntity,
  OrgUnitSummaryDto,
} from "@/lib/types/organization.types";

const toolbarButton = "h-9 gap-1.5 rounded-lg px-2 text-xs font-semibold motion-safe:transition-[transform,background-color,box-shadow,color] motion-safe:duration-150 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-95 sm:px-3";

const STORAGE_KEY_VIEW_MODE = "oms_org_view_mode_v2";

const organizationViews = [
  { value: "chart", label: "Chart", icon: Network },
  { value: "list", label: "List", icon: List },
  { value: "grouped", label: "Grouped", icon: Layers },
] as const;

type ViewMode = (typeof organizationViews)[number]["value"];

function isViewMode(value: string | null): value is ViewMode {
  return organizationViews.some((view) => view.value === value);
}

export default function OrganizationPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading organization...</div>}>
      <OrganizationPageContent />
    </React.Suspense>
  );
}

function OrganizationPageContent() {
  const searchParams = useSearchParams();
  const { can } = usePermission();

  // Read URL params
  const urlView = searchParams.get("view");
  const urlType = searchParams.get("type");
  const deepLinkUnitId = searchParams.get("unit") || searchParams.get("node");

  const [viewMode, setViewMode] = React.useState<ViewMode>(isViewMode(urlView) ? urlView : "chart");
  const [isViewReady, setIsViewReady] = React.useState(false);

  const [selectedUnitId, setSelectedUnitId] = React.useState<string | null>(deepLinkUnitId || null);
  const [detailPanelUnitId, setDetailPanelUnitId] = React.useState<string | null>(deepLinkUnitId || null);
  const [isDetailOpen, setIsDetailOpen] = React.useState(Boolean(deepLinkUnitId) && urlView !== "list");

  // Dialog states
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [createParentUnit, setCreateParentUnit] = React.useState<OrgUnitSummaryDto | OrgUnitEntity | null>(null);
  const [isMoveOpen, setIsMoveOpen] = React.useState(false);
  const [moveTargetUnit, setMoveTargetUnit] = React.useState<OrgUnitDetailDto | OrgUnitSummaryDto | null>(null);
  const [isArchiveOpen, setIsArchiveOpen] = React.useState(false);
  const [archiveTargetUnit, setArchiveTargetUnit] = React.useState<OrgUnitDetailDto | OrgUnitSummaryDto | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false);
  const [deleteTargetUnit, setDeleteTargetUnit] = React.useState<OrgUnitDetailDto | OrgUnitSummaryDto | null>(null);
  const [isExporting, setIsExporting] = React.useState(false);
  const [treeExpandAll, setTreeExpandAll] = React.useState(true);

  const createMutation = useCreateOrgUnit();
  const assignManagerMutation = useAssignManager();

  React.useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (isViewMode(urlView)) {
        setViewMode(urlView);
      } else {
        let savedView: string | null = null;
        try {
          savedView = sessionStorage.getItem(STORAGE_KEY_VIEW_MODE);
        } catch {
          // Use the default when storage is unavailable.
        }
        setViewMode(isViewMode(savedView) ? savedView : window.matchMedia("(max-width: 767px)").matches ? "list" : "chart");
      }
      setIsViewReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [urlView]);

  React.useEffect(() => {
    if (!isViewReady) return;
    try {
      sessionStorage.setItem(STORAGE_KEY_VIEW_MODE, viewMode);
    } catch {
      // View changes still work when storage is unavailable.
    }
  }, [viewMode, isViewReady]);

  // Open details helper
  const handleOpenDetails = React.useCallback((unit: OrgUnitSummaryDto | OrgUnitEntity) => {
    setSelectedUnitId(unit.orgUnitId);
    setDetailPanelUnitId(unit.orgUnitId);
    setIsDetailOpen(true);
  }, []);

  // Handle Create Submit (Part 4.1 Guided Flow)
  const handleCreateSubmit = async (values: CreateOrgUnitDto, leaderUserId?: string | null) => {
    try {
      const created = await createMutation.mutateAsync(values);

      if (leaderUserId) {
        try {
          await assignManagerMutation.mutateAsync({
            unitId: created.orgUnitId,
            dto: {
              userId: leaderUserId,
              managerRoleCode: "HEAD",
              isPrimary: true,
              effectiveFrom: new Date().toISOString().split("T")[0],
            },
          });
        } catch {
          toast.warning("Unit created, but leader assignment could not be saved.");
        }
      }

      setIsCreateOpen(false);

      const parentName = createParentUnit?.name || "Organization";
      toast.success(`${created.name} added under ${parentName}.`);

      // Open detail panel for newly created unit
      setSelectedUnitId(created.orgUnitId);
      setDetailPanelUnitId(created.orgUnitId);
      setIsDetailOpen(true);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to create unit.";
      toast.error(errorMsg);
    }
  };

  // Export Action (Gated on ORG.EXPORT, rate limit tier 7)
  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const result = await orgUnitsApi.exportUnits({ isActive: true });
      if ("jobId" in result) {
        toast.info(`Export queued (Job #${result.jobId}). You will be notified when ready.`);
      } else {
        const url = window.URL.createObjectURL(result.data);
        const link = document.createElement("a");
        link.href = url;
        link.download = result.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        toast.success("Organization directory exported successfully.");
      }
    } catch (error) {
      const err = error as { status?: number; response?: { status?: number } };
      const status = err?.response?.status || err?.status;
      if (status === 429) {
        toast.error("Export rate limit reached (Tier 7). Please wait a moment before trying again.");
      } else {
        toast.error("Failed to export organization data.");
      }
    } finally {
      setIsExporting(false);
    }
  };

  const canCreate = can(ORG_PERMISSIONS.CREATE);
  const openCreate = (parent: OrgUnitSummaryDto | OrgUnitEntity | null) => {
    setCreateParentUnit(parent);
    setIsCreateOpen(true);
  };
  const ExportIcon = isExporting ? RefreshCw : Download;
  const organizationControls = (
    <div role="group" aria-label="Organization controls" className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border border-border/60 bg-card p-1.5 shadow-sm">
      <div role="group" aria-label="Organization view" className="flex items-center gap-0.5 rounded-lg bg-muted/60 p-0.5">
        {organizationViews.map(({ value, label, icon: ViewIcon }) => (
          <Button
            key={value}
            type="button"
            variant="ghost"
            size="sm"
            aria-label={label}
            aria-pressed={viewMode === value}
            title={label}
            onClick={() => setViewMode(value)}
            className={cn(toolbarButton, "aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs")}
          >
            <ViewIcon aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">{label}</span>
          </Button>
        ))}
      </div>
      {can(ORG_PERMISSIONS.EXPORT) && (
        <Button type="button" variant="ghost" size="sm" onClick={handleExport} disabled={isExporting}
          aria-label={isExporting ? "Exporting organization" : "Export organization"} title="Export organization" className={toolbarButton}>
          <ExportIcon aria-hidden="true"
            className={cn("size-4", isExporting && "motion-safe:animate-spin")} />
          <span className="hidden sm:inline">{isExporting ? "Exporting…" : "Export"}</span>
        </Button>
      )}
      {canCreate && (
        <Button type="button" size="sm" onClick={() => openCreate(null)} className={toolbarButton}>
          <Plus aria-hidden="true" className="size-4" />
          Add unit
        </Button>
      )}
    </div>
  );

  return (
    <>
      <div className={cn("relative", viewMode === "chart" ? "h-full" : "flex min-h-full flex-col")}>
        {viewMode === "chart" && (
          <div className="absolute inset-0 overflow-hidden">
            <OrgChartCanvas
              selectedUnitId={selectedUnitId}
              onSelectUnit={(unit) => setSelectedUnitId(unit.orgUnitId)}
              onOpenDetails={handleOpenDetails}
              onAddUnit={canCreate ? () => openCreate(null) : undefined}
              onAddChild={canCreate ? openCreate : undefined}
              onClearSelection={() => setSelectedUnitId(null)}
              onSwitchToList={() => setViewMode("list")}
              deepLinkUnitId={deepLinkUnitId}
              isLocked={isCreateOpen || isMoveOpen || isArchiveOpen || isDeleteOpen || isDetailOpen}
              className="h-full min-h-0 w-full rounded-none border-none shadow-none"
            />
          </div>
        )}

        {viewMode !== "chart" && (
          <div className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
            <header className="flex items-center gap-3">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary sm:size-12">
                <Building2 aria-hidden="true" className="size-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Organization</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {viewMode === "list" ? "Browse the reporting hierarchy and view unit details." : "Browse units by type, leadership, and status."}
                </p>
              </div>
            </header>
            {viewMode === "list" && (
              <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(20rem,2fr)_minmax(0,3fr)]">
                <section aria-label="Organization hierarchy" className="min-w-0 overflow-hidden rounded-xl border border-border/60 bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/30 px-4 py-2">
                    <h2 className="text-sm font-semibold">Unit hierarchy</h2>
                    <Button type="button" variant="outline" size="sm"
                      className={toolbarButton}
                      onClick={() => setTreeExpandAll((prev) => !prev)}>
                      <ChevronsDown aria-hidden="true" className={cn("size-4 motion-safe:transition-transform", treeExpandAll && "rotate-180")} />
                      {treeExpandAll ? "Collapse all" : "Expand all"}
                    </Button>
                  </div>
                  <div className="h-[clamp(24rem,65dvh,48rem)]">
                    <OrgTree
                      selectedId={selectedUnitId}
                      forceExpandAll={treeExpandAll}
                      onSelectUnit={(unit) => {
                        setSelectedUnitId(unit.orgUnitId);
                        setDetailPanelUnitId(unit.orgUnitId);
                      }}
                      onAddChild={(parent) => {
                        setCreateParentUnit(parent);
                        setIsCreateOpen(true);
                      }}
                      onMoveUnit={(unit) => {
                        setMoveTargetUnit(unit as OrgUnitDetailDto);
                        setIsMoveOpen(true);
                      }}
                      onToggleActiveUnit={(unit) => {
                      setArchiveTargetUnit(unit);
                      setIsArchiveOpen(true);
                    }}
                    onDeleteUnit={(unit) => {
                        setDeleteTargetUnit(unit as OrgUnitDetailDto);
                        setIsDeleteOpen(true);
                      }}
                      className="h-full border-none rounded-none shadow-none"
                    />
                  </div>
                </section>

                <section aria-label="Unit details" className="min-w-0">
                  {selectedUnitId ? (
                    <div className="rounded-xl border border-border/70 shadow-xs bg-card overflow-hidden">
                      <OrgUnitDetailView
                        unitId={selectedUnitId}
                        className="border-none shadow-none rounded-none"
                        onNavigateUnit={(targetId) => setSelectedUnitId(targetId || null)}
                      />
                    </div>
                  ) : (
                    <div className="grid min-h-64 place-content-center justify-items-center gap-2 rounded-xl border border-border/60 bg-card px-6 py-12 text-center">
                      <Network aria-hidden="true" className="mb-1 size-8 text-primary" />
                      <h2 className="text-base font-semibold">Select an organization unit</h2>
                      <p className="text-sm text-muted-foreground">Choose a unit to view its details, leadership, and activity.</p>
                    </div>
                  )}
                </section>
              </div>
            )}

            {viewMode === "grouped" && (
              <OrgGroupedView
                selectedUnitId={selectedUnitId}
                onOpenDetails={handleOpenDetails}
                onMoveUnit={(unit) => {
                  setMoveTargetUnit(unit as OrgUnitDetailDto);
                  setIsMoveOpen(true);
                }}
                onArchiveUnit={(unit) => {
                  setArchiveTargetUnit(unit as OrgUnitDetailDto);
                  setIsArchiveOpen(true);
                }}
                onDeleteUnit={(unit) => {
                  setDeleteTargetUnit(unit as OrgUnitDetailDto);
                  setIsDeleteOpen(true);
                }}
                initialTypeFilter={urlType}
              />
            )}
          </div>
        )}

        <div className={cn(
          "pointer-events-none z-30 flex shrink-0 justify-center px-3 pb-4",
          viewMode === "chart" ? "absolute inset-x-0 bottom-0" : "sticky bottom-0",
        )}>
          {organizationControls}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* Slide-Over Drawer for Details (Mounted on Chart / Grouped views) (Part 3.4) */}
      {/* ========================================================================= */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent
          side="right"
          className="w-full gap-0 overflow-y-auto overscroll-contain border-0 bg-background p-0 dark:bg-background sm:inset-y-3 sm:right-3 sm:h-auto sm:max-w-[min(740px,calc(100%_-_1.5rem))] sm:rounded-2xl sm:border sm:border-border/70 sm:shadow-xl dark:sm:border-border/70 [&>button:last-child]:top-4 [&>button:last-child]:right-3 sm:[&>button:last-child]:top-5 sm:[&>button:last-child]:right-6 [&>button:last-child]:focus-visible:ring-2 [&>button:last-child]:focus-visible:ring-ring motion-reduce:animate-none"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Organization unit details</SheetTitle>
            <SheetDescription>Review unit information, leadership, and activity.</SheetDescription>
          </SheetHeader>
          {detailPanelUnitId && (
            <OrgUnitDetailView
              unitId={detailPanelUnitId}
              presentation="drawer"
              onNavigateUnit={(targetId) => {
                if (targetId) {
                  setSelectedUnitId(targetId);
                  setDetailPanelUnitId(targetId);
                } else {
                  setIsDetailOpen(false);
                }
              }}
            />
          )}
        </SheetContent>
      </Sheet>

      {/* ========================================================================= */}
      {/* Modal Dialogs: Add (4-step wizard), Move (3-step), Archive, Remove        */}
      {/* ========================================================================= */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Add Organization Unit</DialogTitle>
            <DialogDescription className="text-xs">
              Follow the 4-step guided flow to add a department, business unit, or section.
            </DialogDescription>
          </DialogHeader>
          <AddOrgUnitWizard
            initialParent={createParentUnit}
            onSubmit={handleCreateSubmit}
            onCancel={() => setIsCreateOpen(false)}
            isLoading={createMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <MoveUnitDialog
        open={isMoveOpen}
        onOpenChange={setIsMoveOpen}
        unit={moveTargetUnit}
      />

      <ArchiveUnitDialog
        open={isArchiveOpen}
        onOpenChange={setIsArchiveOpen}
        unit={archiveTargetUnit}
      />

      <DeleteUnitDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        unit={deleteTargetUnit}
      />
    </>
  );
}
