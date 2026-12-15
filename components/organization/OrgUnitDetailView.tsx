"use client";

import {
  AlertTriangle,
  Archive,
  ArrowRightLeft,
  ChevronRight,
  Edit2,
  ExternalLink,
  FileQuestion,
  Loader2,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Trash2,
  User,
  UserCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { OrgTypeIcon } from "@/components/organization/OrgTypeIcon";
import { AddOrgUnitWizard } from "@/components/organization/AddOrgUnitWizard";
import { ArchiveUnitDialog } from "@/components/organization/ArchiveUnitDialog";
import { DeleteUnitDialog } from "@/components/organization/DeleteUnitDialog";
import { ManagerAssignmentPanel } from "@/components/organization/ManagerAssignmentPanel";
import { MoveUnitDialog } from "@/components/organization/MoveUnitDialog";
import { TransferEmployeeDialog } from "@/components/organization/TransferEmployeeDialog";
import { OrgUnitForm } from "@/components/organization/OrgUnitForm";
import { ColumnDef, DataTable } from "@/components/shared/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  useApprovalChain,
  useAssignManager,
  useBudgetOwner,
  useCreateOrgUnit,
  useOrgUnit,
  useOrgUnitAncestors,
  useOrgUnitChangeLog,
  useOrgUnitChildren,
  useOrgUnitCurrentHead,
  useOrgUnitMembers,
  useOrgUnitTypes,
  useUpdateOrgUnit,
} from "@/hooks/useOrganization";
import { usePermission } from "@/hooks/usePermission";
import {
  CreateOrgUnitDto,
  ORG_PERMISSIONS,
  OrgUnitSummaryDto,
  OrgUnitTypeDto,
  OrgUnitTypeId,
  UpdateOrgUnitDto,
} from "@/lib/types/organization.types";
import { cn } from "@/lib/utils";

type DetailTab = "overview" | "children" | "people" | "history";

export interface OrgUnitDetailViewProps {
  presentation?: "page" | "drawer";
  unitId: string;
  onNavigateUnit?: (targetUnitId: string) => void;
  onClose?: () => void;
  className?: string;
  showOpenFullPage?: boolean;
}

function pluralizeTypeName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Sub-units";
  if (trimmed === "Executive Chairman" || trimmed === "Chairman") return `${trimmed} offices`;
  if (trimmed.endsWith("s")) return `${trimmed}es`;
  return `${trimmed}s`;
}

/**
 * Derives dynamic child tab and sub-unit terminology from API allowed parent/child rules.
 */
function getChildTabMeta(
  unitTypeId?: OrgUnitTypeId,
  typeCode?: string,
  allTypesData?: OrgUnitTypeDto[],
): {
  tabLabel: string;
  singularLabel: string;
  emptyPrompt: string;
  targetTypeId?: OrgUnitTypeId;
  hasAllowedChildren: boolean;
} {
  const currentType = allTypesData?.find(
    (t) =>
      (unitTypeId && String(t.orgUnitTypeId) === String(unitTypeId)) ||
      (typeCode && t.code.toUpperCase() === typeCode.toUpperCase()),
  );
  const allowedChildren = (allTypesData ?? [])
    .filter((t) =>
      currentType
        ? t.allowedParentTypeIds?.some((pid) => String(pid) === String(currentType.orgUnitTypeId))
        : false,
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (allowedChildren.length === 1) {
    const child = allowedChildren[0];
    return {
      tabLabel: pluralizeTypeName(child.name),
      singularLabel: child.name,
      emptyPrompt: `No ${pluralizeTypeName(child.name).toLowerCase()} inside this unit yet.`,
      targetTypeId: child.orgUnitTypeId,
      hasAllowedChildren: true,
    };
  }
  if (allowedChildren.length > 1) {
    return {
      tabLabel: "Sub-units",
      singularLabel: "Sub-unit",
      emptyPrompt: "No sub-units inside this unit yet.",
      targetTypeId: undefined,
      hasAllowedChildren: true,
    };
  }
  return {
    tabLabel: "Sub-units",
    singularLabel: "Sub-unit",
    emptyPrompt: "No sub-units inside this unit yet.",
    targetTypeId: undefined,
    hasAllowedChildren: false,
  };
}

/**
 * Formats subordinate counts into a natural plain-language sentence.
 */
function formatCountSentence(
  childCount?: number,
  childTypeWord?: string,
  peopleCount?: number
): string {
  const parts: string[] = [];

  if (childCount !== undefined && childCount > 0) {
    parts.push(`${childCount} ${childTypeWord || "units"}`);
  }

  if (peopleCount !== undefined && peopleCount > 0) {
    parts.push(`${peopleCount} ${peopleCount === 1 ? "person" : "people"}`);
  }

  if (parts.length === 0) {
    return "0 units inside";
  }

  return parts.join(" · ");
}

/**
 * Formats a date string as '31 Dec 2025' per Part 3.5.
 */
function formatDisplayDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

/**
 * Extracts 2 initials from a person's display name.
 */
function getInitials(name?: string | null): string {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function OrgUnitDetailView({
  unitId,
  onNavigateUnit,
  onClose,
  className,
  showOpenFullPage = true,
  presentation = "page",
}: OrgUnitDetailViewProps) {
  const isDrawer = presentation === "drawer";
  const router = useRouter();
  const { can } = usePermission();

  const [activeTab, setActiveTab] = React.useState<DetailTab>("overview");
  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [isMoveOpen, setIsMoveOpen] = React.useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = React.useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false);
  const [isAddChildOpen, setIsAddChildOpen] = React.useState(false);
  const [isTransferOpen, setIsTransferOpen] = React.useState(false);

  // Data Queries
  const {
    data: unit,
    isLoading: isLoadingUnit,
    isError: isErrorUnit,
    refetch: refetchUnit,
  } = useOrgUnit(unitId);

  const { data: ancestorsList } = useOrgUnitAncestors(unitId);
  const { data: childrenList, isLoading: isLoadingChildren } = useOrgUnitChildren(unitId);
  const { data: changeLogsData, isLoading: isLoadingLogs } = useOrgUnitChangeLog(unitId, 1, 50);
  const { data: approvalChain, isLoading: isLoadingChain } = useApprovalChain(unitId);
  const { data: budgetOwner, isLoading: isLoadingBudget } = useBudgetOwner(unitId);
  const { data: currentHead } = useOrgUnitCurrentHead(unitId);
  const { data: membersList } = useOrgUnitMembers(unitId);
  const { data: allTypesData } = useOrgUnitTypes();

  // Mutations
  const updateMutation = useUpdateOrgUnit();
  const createMutation = useCreateOrgUnit();
  const assignMutation = useAssignManager();

  // Derived metadata from API unit types
  const unitTypeId = unit?.type?.orgUnitTypeId ?? unit?.orgUnitType?.orgUnitTypeId ?? unit?.orgUnitTypeId;
  const typeCode = unit?.type?.code || unit?.orgUnitType?.code;
  const childMeta = getChildTabMeta(unitTypeId, typeCode, allTypesData);
  const typeName = unit?.type?.name || unit?.orgUnitType?.name || "Organization unit";
  const typesById = React.useMemo(
    () => new Map((allTypesData ?? []).map((t) => [String(t.orgUnitTypeId), t])),
    [allTypesData],
  );

  // Immediate parent unit from ancestors
  const parentUnit = React.useMemo(() => {
    if (!ancestorsList || ancestorsList.length === 0) return null;
    return ancestorsList[ancestorsList.length - 1];
  }, [ancestorsList]);

  // Loading State: Clean Skeleton Screen
  if (isLoadingUnit) {
    return (
      <div className={cn("space-y-6 p-6 sm:p-8", isDrawer ? "pr-16 sm:pr-20" : "rounded-xl border border-border/60 bg-card", className)} aria-label="Loading details...">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-16 rounded" />
            <Skeleton className="h-4 w-28 rounded" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-16 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
        </div>

        <div className="flex items-start gap-4 pt-2">
          <Skeleton className="size-9 rounded-xl" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-7 w-full max-w-64 rounded-md" />
            <Skeleton className="h-4 w-36 rounded" />
          </div>
        </div>

        <div className="h-10 border-b border-border/60 flex gap-6 pt-2">
          <Skeleton className="h-5 w-20 rounded" />
          <Skeleton className="h-5 w-24 rounded" />
          <Skeleton className="h-5 w-16 rounded" />
          <Skeleton className="h-5 w-16 rounded" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 pt-4">
          <div className="space-y-6">
            <Skeleton className="h-20 rounded-lg" />
            <Skeleton className="h-40 rounded-lg" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-20 rounded-lg" />
            <Skeleton className="h-32 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  // Error State: 404 / Missing
  if (isErrorUnit || !unit) {
    return (
      <div className={cn("flex min-h-[450px] flex-col items-center justify-center space-y-4 p-8 text-center sm:p-12", !isDrawer && "rounded-xl border border-border/60 bg-card", className)}>
        <div className="size-14 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground border border-border/50">
          <FileQuestion className="size-7 text-muted-foreground/60" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h2 className="text-lg font-semibold text-foreground">Organization Unit Not Found</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            This unit is not available, has been removed, or you do not have permission to view its details.
          </p>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetchUnit()}
            className="gap-1.5 text-xs h-8 rounded-lg"
          >
            <RefreshCw className="size-3.5" />
            Retry
          </Button>
          <Button asChild size="sm" className="text-xs h-8 rounded-lg">
            <Link href="/app/administration/master-data/organization">
              Return to Organization
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // Action Handlers
  const handleUpdateSubmit = async (data: UpdateOrgUnitDto) => {
    try {
      await updateMutation.mutateAsync({ id: unit.orgUnitId, dto: data });
      toast.success(`${data.name} updated successfully.`);
      setIsEditOpen(false);
      refetchUnit();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to update.";
      toast.error(errorMsg);
    }
  };

  const handleAddChildSubmit = async (data: CreateOrgUnitDto, leaderUserId?: string | null) => {
    try {
      const created = await createMutation.mutateAsync({ ...data, parentOrgUnitId: unit.orgUnitId });
      if (leaderUserId) {
        try {
          await assignMutation.mutateAsync({
            unitId: created.orgUnitId,
            dto: {
              userId: leaderUserId,
              managerRoleCode: "HEAD",
              isPrimary: true,
              effectiveFrom: new Date().toISOString().split("T")[0],
            },
          });
        } catch {
          // Leadership assignment fallback
        }
      }
      toast.success(`${created.name} added under ${unit.name}.`);
      setIsAddChildOpen(false);
      refetchUnit();
      onNavigateUnit?.(created.orgUnitId);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to add.";
      toast.error(errorMsg);
    }
  };

  // Sub-units table columns
  const childrenColumns: ColumnDef<OrgUnitSummaryDto>[] = [
    {
      key: "name",
      header: "Name",
      render: (_, row) => (
        <div
          className="flex items-center gap-2.5 cursor-pointer group py-1"
          onClick={() => onNavigateUnit?.(row.orgUnitId)}
        >
          <OrgTypeIcon
            type={row.type?.code ?? row.orgUnitType?.code ?? typesById.get(String(row.orgUnitTypeId))?.code}
            size="xs"
          />
          <div className="space-y-0.5 min-w-0">
            <span className="font-semibold text-xs text-foreground group-hover:text-primary group-hover:underline truncate block">
              {row.name}
            </span>
            {row.nameAr && (
              <span dir="rtl" lang="ar" className="text-[11px] text-muted-foreground font-arabic truncate block">
                {row.nameAr}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "code",
      header: "Code",
      render: (_, row) => (
        <span className="font-mono text-[11px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded border border-border/50">
          {row.code}
        </span>
      ),
    },
    {
      key: "head",
      header: "Who's in charge",
      render: (_, row) => {
        const leaderName = row.head?.displayName || row.head?.userDisplayName;
        return leaderName && leaderName !== "Assigned Head" ? (
          <span className="text-xs font-medium text-foreground flex items-center gap-1.5 truncate">
            <User className="size-3 text-muted-foreground" />
            {leaderName}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground font-normal">No one in charge</span>
        );
      },
    },
    {
      key: "counts",
      header: "What's inside",
      render: (_, row) => (
        <span className="text-xs text-muted-foreground">
          {row.childCount || 0} {row.childCount === 1 ? "sub-unit" : "sub-units"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (_, row) => (
        <span
          className={cn(
            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border",
            row.isActive
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
              : "bg-muted text-muted-foreground border-border/60"
          )}
        >
          <span className={cn("size-1.5 rounded-full", row.isActive ? "bg-emerald-500" : "bg-muted-foreground")} />
          {row.isActive ? "Active" : "Archived"}
        </span>
      ),
    },
  ];

  // Leadership resolution
  const headPerson =
    currentHead?.userDisplayName ||
    (currentHead?.username && currentHead?.username !== "Assigned Head" ? currentHead.username : null) ||
    (unit.head?.displayName && unit.head.displayName !== "Assigned Head" ? unit.head.displayName : null) ||
    (unit.head?.userDisplayName && unit.head.userDisplayName !== "Assigned Head" ? unit.head.userDisplayName : null);

  const isHeadAssigned = Boolean(headPerson);
  const effectiveHeadSince = currentHead?.effectiveFrom
    ? String(currentHead.effectiveFrom).split("T")[0]
    : unit.head?.effectiveFrom
      ? String(unit.head.effectiveFrom).split("T")[0]
      : null;
  const headRole = currentHead?.managerRoleCode || "Head";

  const peopleCount = unit.peopleCount ?? (unit as typeof unit & { assignedUserCount?: number }).assignedUserCount;
  const countSentence = formatCountSentence(
    unit.childCount,
    childMeta.tabLabel.toLowerCase(),
    peopleCount
  );

  const status = (
    <Badge tone={unit.isActive ? "success" : "neutral"} className="rounded-full border-transparent dark:border-transparent">
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {unit.isActive ? "Active" : "Archived"}
    </Badge>
  );

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => setActiveTab(value as DetailTab)}
      className={cn(
        isDrawer ? "min-w-0 gap-0" : "p-6 sm:p-8 gap-6 bg-card rounded-xl border border-border/60 shadow-xs",
        className
      )}
    >
      <div className={cn("space-y-5", isDrawer && "space-y-3 px-4 pb-4 pt-4 sm:space-y-4 sm:px-6 sm:pt-5")}>
        {/* ── 1. IDENTITY & ACTION ROW (§3.1) ── */}
        <div className={cn("flex items-center justify-between gap-2", isDrawer && "min-h-11 pr-12")}>
          {/* Code chip · Type */}
          <div className={cn("flex min-w-0 items-center gap-2 text-xs text-muted-foreground", isDrawer && "hidden sm:flex")}>
            <span className={cn("truncate font-mono text-xs font-medium", isDrawer ? "text-muted-foreground" : "rounded-md bg-muted/60 px-2 py-1 text-foreground")} title={unit.code}>
              {unit.code}
            </span>
            <span className="text-muted-foreground/40">·</span>
            <span className="truncate text-xs font-medium text-muted-foreground">
              {typeName}
            </span>
          </div>

          {/* Action Controls (32px tall, 8px radius) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {showOpenFullPage && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className={cn("rounded-lg text-muted-foreground hover:text-foreground", isDrawer ? "size-11 sm:size-9" : "size-8")}
                    >
                      <Link href={`/app/administration/master-data/organization/${unit.orgUnitId}`} aria-label="Open full page">
                        <ExternalLink className="size-3.5" />
                      </Link>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    Open full page
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}

            {can(ORG_PERMISSIONS.UPDATE) && (
              <Button
                variant={isDrawer ? "outline" : "ghost"}
                size="sm"
                onClick={() => setIsEditOpen(true)}
                className={cn("gap-1.5 rounded-lg", isDrawer ? "h-11 border-transparent bg-primary/15 text-foreground hover:bg-primary/25 sm:h-9 dark:border-transparent dark:bg-primary/15 dark:hover:bg-primary/25" : "h-8 text-xs text-muted-foreground")}
              >
                <Edit2 className="size-3.5" />
                <span>Edit</span>
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn("rounded-lg text-muted-foreground hover:text-foreground", isDrawer ? "size-11 sm:size-9" : "size-8")}
                  aria-label="More actions"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 p-1 rounded-xl shadow-lg border-border">
                <DropdownMenuItem
                  onClick={() => setActiveTab("people")}
                  className="gap-2 text-xs font-medium cursor-pointer rounded-lg py-2"
                >
                  <UserCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Assign / Change leader</span>
                </DropdownMenuItem>
                {can(ORG_PERMISSIONS.MOVE) && (
                  <DropdownMenuItem
                    onClick={() => setIsMoveOpen(true)}
                    className="gap-2 text-xs font-medium cursor-pointer rounded-lg py-2"
                  >
                    <ArrowRightLeft className="size-4 text-blue-600 dark:text-blue-400" />
                    <span>Move {typeName.toLowerCase()}</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={() => setIsTransferOpen(true)}
                  className="gap-2 text-xs font-medium cursor-pointer rounded-lg py-2"
                  data-testid="transfer-member-action"
                >
                  <ArrowRightLeft className="size-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Transfer employee (preview effects)</span>
                </DropdownMenuItem>
                {can(ORG_PERMISSIONS.UPDATE) && (
                  <DropdownMenuItem
                    onClick={() => setIsArchiveOpen(true)}
                    className="gap-2 text-xs font-medium cursor-pointer rounded-lg py-2"
                  >
                    <Archive className="size-4 text-amber-600 dark:text-amber-400" />
                    <span>{unit.isActive ? `Archive ${typeName.toLowerCase()}` : `Restore ${typeName.toLowerCase()}`}</span>
                  </DropdownMenuItem>
                )}
                {can(ORG_PERMISSIONS.DELETE) && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setIsDeleteOpen(true)}
                      className="gap-2 text-xs font-medium text-destructive focus:text-destructive cursor-pointer rounded-lg py-2"
                    >
                      <Trash2 className="size-4" />
                      <span>Remove {typeName.toLowerCase()}</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {onClose && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="size-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Close"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        </div>

        {/* ── 2. TITLE BLOCK (§3.2) ── */}
        <div className={cn("flex items-start gap-3.5 pt-1", isDrawer && "gap-3")}>
          <div className={cn("grid shrink-0 place-items-center rounded-xl", isDrawer ? "size-10 bg-primary/10 sm:size-11" : "size-9 border border-border/60 bg-muted/30")}>
            <OrgTypeIcon type={typeCode || "DEPARTMENT"} size="sm" className="size-5" />
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <h1 className={cn("font-semibold tracking-tight text-foreground leading-tight", isDrawer ? "break-words text-xl sm:text-2xl" : "truncate text-2xl")}>
              {unit.name}
            </h1>
            {isDrawer && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
                {status}
                <span className="text-xs text-muted-foreground sm:hidden">{typeName}</span>
              </div>
            )}
            {unit.nameAr && (
              <p dir="rtl" lang="ar" className={cn("text-xs text-muted-foreground font-arabic", isDrawer ? "w-fit break-words" : "truncate")}>
                {unit.nameAr}
              </p>
            )}
            <div className="flex flex-wrap items-baseline gap-1.5 text-xs text-muted-foreground pt-0.5">
              <span>Part of</span>
              {parentUnit ? (
                <button
                  type="button"
                  onClick={() => onNavigateUnit?.(parentUnit.orgUnitId)}
                  className="inline-flex items-center gap-1 font-medium text-foreground hover:text-primary transition-colors cursor-pointer group"
                >
                  <span className="group-hover:underline">{parentUnit.name}</span>
                  <ChevronRight className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
                </button>
              ) : (
                <span className="font-medium text-foreground flex items-center gap-1.5">
                  <span>DIEZ</span>
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider bg-muted/60 px-1.5 py-0.5 rounded border border-border/40">
                    Top level
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

      </div>
      <div className={cn(isDrawer && "sticky top-0 z-20 border-b border-border/50 bg-background px-4 sm:px-6")}>
        <TabsList
          aria-label="Organization unit details"
          className={cn("gap-4 sm:gap-7", isDrawer && "gap-1 border-0 py-1 sm:gap-2")}
        >
          {[
            { id: "overview", label: "Overview" },
            { id: "children", label: childMeta.tabLabel, count: childrenList?.length },
            { id: "people", label: "People", count: membersList?.length ?? peopleCount },
            { id: "history", label: "History", count: changeLogsData?.total },
          ].map(({ id, label, count }) => (
            <TabsTrigger key={id} value={id} className={cn(
              "min-h-10 shrink-0 gap-1.5 px-1 text-xs text-muted-foreground focus-visible:ring-inset",
              isDrawer && "min-h-11 rounded-lg px-2.5 after:hidden hover:bg-muted/50 data-[state=active]:bg-muted/80 sm:min-h-9 sm:px-3 sm:text-sm"
            )}>
              {label}
              {count !== undefined && count > 0 && (
                <span className={cn("text-[11px] leading-tight tabular-nums", isDrawer ? "text-muted-foreground" : "rounded-md bg-muted/70 px-1.5 py-0.5")}>
                  {count}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      <div className={cn(isDrawer && "px-4 py-4 sm:px-6 sm:py-5")}>
        <TabsContent value="overview">
          <div className={cn(!isDrawer && "pt-2")}>
            <div className={cn("grid items-start gap-6", isDrawer ? "sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)_300px]")}>
              {/* ── Main Column ── */}
              <div className={cn("min-w-0", isDrawer ? "space-y-6" : "space-y-8")}>
                {/* Section 1: Who's in Charge (§3.5) */}
                <section className={cn(isDrawer && "rounded-xl bg-card px-4 py-3")}>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className={cn("font-semibold", isDrawer ? "text-sm text-foreground" : "text-xs text-muted-foreground")}>
                      Leadership
                    </h2>
                    <Button variant="ghost" size="sm" onClick={() => setActiveTab("people")}>
                      {isHeadAssigned ? "Manage" : "Assign leader"}
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-8 rounded-full bg-muted/80 border border-border/60 flex items-center justify-center shrink-0 text-foreground font-medium text-xs">
                        {isHeadAssigned ? getInitials(headPerson) : <User className="size-4 text-muted-foreground" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        {isHeadAssigned ? (
                          <div data-testid="unit-head-card">
                            <p className="text-sm font-semibold text-foreground truncate" data-testid="unit-head-name">
                              {headPerson}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              {headRole} · Since {formatDisplayDate(effectiveHeadSince) || "Active"}
                            </p>
                          </div>
                        ) : (
                          <div data-testid="unit-vacancy-banner">
                            <p className="flex items-center gap-1.5 text-sm font-medium text-amber-800 dark:text-amber-300">
                              <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                              Position vacant
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">No active leader assigned.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Section 2: Details (§3.6) */}
                <div>
                  <h2 className="text-[11px] font-semibold tracking-[0.06em] uppercase text-muted-foreground mb-3">
                    Details
                  </h2>

                  <div className={cn("grid items-baseline gap-x-3 gap-y-3.5 text-xs", isDrawer ? "grid-cols-[minmax(5.5rem,0.7fr)_minmax(0,1fr)] sm:text-sm" : "grid-cols-1 sm:grid-cols-[140px_1fr]")}>
                    <span className="text-muted-foreground font-medium">Code</span>
                    <div className="w-fit max-w-full break-all rounded bg-muted/40 px-2 py-0.5 font-mono text-xs text-foreground">
                      {unit.code}
                    </div>

                    <span className="text-muted-foreground font-medium">Cost centre</span>
                    <div className="w-fit max-w-full break-all rounded bg-muted/40 px-2 py-0.5 font-mono text-xs text-foreground">
                      {unit.costCenterCode || "None"}
                    </div>

                    <span className="text-muted-foreground font-medium">Part of</span>
                    <div className="flex items-center gap-2 text-foreground">
                      {parentUnit ? (
                        <button
                          type="button"
                          onClick={() => onNavigateUnit?.(parentUnit.orgUnitId)}
                          className="font-medium text-foreground hover:text-primary transition-colors cursor-pointer hover:underline"
                        >
                          {parentUnit.name}
                        </button>
                      ) : (
                        <span className="font-medium text-foreground flex items-center gap-1.5">
                          <span>DIEZ</span>
                          <span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider bg-muted/60 px-1.5 py-0.5 rounded border border-border/40">
                            Top level
                          </span>
                        </span>
                      )}
                    </div>

                    {!isDrawer && (
                      <>
                        <span className="text-muted-foreground font-medium">Status</span>
                        <div>{status}</div>
                      </>
                    )}

                    <span className="text-muted-foreground font-medium">What&apos;s inside</span>
                    <div className="text-foreground font-medium">
                      {countSentence}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Aside Column (§3.7) ── */}
              <div className={cn("min-w-0 space-y-6", isDrawer ? "rounded-xl bg-card p-4" : "lg:border-l lg:border-border/50 lg:pl-8")}>
                {/* Budget held by */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-[11px] font-semibold tracking-[0.06em] uppercase text-muted-foreground">
                      Budget held by
                    </h2>

                  </div>

                  <div>
                    {isLoadingBudget ? (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>Checking...</span>
                      </div>
                    ) : budgetOwner ? (
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          aria-label={`Open department ${budgetOwner.name || budgetOwner.code}`}
                          onClick={() => onNavigateUnit?.(budgetOwner.orgUnitId)}
                          className="text-xs font-semibold text-foreground hover:text-primary transition-colors hover:underline text-left"
                        >
                          {budgetOwner.name || budgetOwner.code || "Department"}
                        </button>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {budgetOwner.code}
                        </p>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-normal">Not assigned</span>
                        {can(ORG_PERMISSIONS.UPDATE) && (
                          <button
                            type="button"
                            onClick={() => setIsEditOpen(true)}
                            className="text-xs font-medium text-primary hover:underline cursor-pointer"
                          >
                            Assign department
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-b border-border/50" />

                {/* Sign-off chain */}
                <div>
                  <h2 className="text-[11px] font-semibold tracking-[0.06em] uppercase text-muted-foreground mb-4">
                    Sign-off chain
                  </h2>

                  <div>
                    {isLoadingChain ? (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>Loading chain...</span>
                      </div>
                    ) : approvalChain && approvalChain.length > 0 ? (
                      <div className="relative space-y-3">
                        {approvalChain.map((node, idx) => {
                          const isLast = idx === approvalChain.length - 1;
                          const nodeHead = node.head?.displayName;
                          const hasHead = Boolean(nodeHead && nodeHead !== "Assigned Head");

                          return (
                            <div key={node.orgUnitId || idx} className="relative flex items-start gap-3 pb-2 last:pb-0">
                              {/* Step Number & Connector */}
                              <div className="flex flex-col items-center shrink-0">
                                <div className="relative z-10 grid size-6 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                                  {idx + 1}
                                </div>
                                {!isLast && (
                                  <div className="absolute top-6 -bottom-3 w-px bg-primary/25" aria-hidden="true" />
                                )}
                              </div>

                              {/* Node Information */}
                              <div className="min-w-0 flex-1 pt-0.5">
                                <div className="flex items-start gap-1.5">
                                  <button
                                    type="button"
                                    aria-label={`Open unit ${node.name || node.code || node.orgUnitId}`}
                                    onClick={() => onNavigateUnit?.(node.orgUnitId)}
                                    className="text-xs font-semibold text-foreground hover:text-primary transition-colors hover:underline text-left leading-snug"
                                  >
                                    {node.name || node.code || "Organization Unit"}
                                  </button>
                                  {!hasHead && (
                                    <span
                                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500"
                                      title="No active head assigned"
                                    />
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5 leading-snug truncate">
                                  {hasHead ? nodeHead : "No one in charge"}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground font-normal">
                        No sign-off route required.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="children">
          <div className="pt-2 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">{childMeta.tabLabel}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Direct sub-units and divisions reporting under {unit.name}.
                </p>
              </div>
              {can(ORG_PERMISSIONS.CREATE) && childMeta.hasAllowedChildren && (
                <Button
                  size="sm"
                  onClick={() => setIsAddChildOpen(true)}
                  className="gap-1.5 text-xs h-8 px-3 rounded-lg font-medium cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Add {childMeta.singularLabel}
                </Button>
              )}
            </div>

            <div className={cn("overflow-hidden rounded-xl bg-card", !isDrawer && "border border-border/60 shadow-2xs")}>
              <DataTable
                columns={childrenColumns}
                data={childrenList || []}
                keyField="orgUnitId"
                loading={isLoadingChildren}
                onRowClick={(row) => onNavigateUnit?.(row.orgUnitId)}
                emptyMessage={`No ${childMeta.tabLabel.toLowerCase()} added under ${unit.name} yet.`}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="people">
          <div className="pt-2">
            <ManagerAssignmentPanel orgUnitId={unit.orgUnitId} unitName={unit.name} />
          </div>
        </TabsContent>

        <TabsContent value="history">
          <div className="pt-2 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Change Log</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Audit record of reporting changes, leader assignments, and structural updates.
              </p>
            </div>

            <div className={cn("overflow-hidden rounded-xl bg-card p-4 sm:p-6", !isDrawer && "border border-border/60 shadow-2xs")}>
              {isLoadingLogs ? (
                <div className="py-8 text-center flex flex-col items-center justify-center space-y-2 text-xs text-muted-foreground">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  <span>Loading history records...</span>
                </div>
              ) : changeLogsData?.data && changeLogsData.data.length > 0 ? (
                <div className="space-y-4 divide-y divide-border/50">
                  {changeLogsData.data.map((log) => {
                    const isMove = log.changeType === "MOVED" || log.changeType === "REPARENT";
                    const oldParent = log.oldValues?.parentName || log.oldValues?.parentOrgUnitId || "DIEZ";
                    const newParent = log.newValues?.parentName || log.newValues?.parentOrgUnitId || "DIEZ";
                    const operator = log.performedByDisplayName || log.performedBy || "Administrator";
                    const formattedDate = log.performedAt
                      ? new Date(log.performedAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "Recently";

                    let sentence = `${unit.name} updated — ${operator}, ${formattedDate}`;
                    if (isMove) {
                      sentence = `Moved from ${oldParent} to ${newParent} — ${operator}, ${formattedDate}`;
                    } else if (log.changeType === "MANAGER_ASSIGNED") {
                      sentence = `Assigned leader — ${operator}, ${formattedDate}`;
                    } else if (log.changeType === "CREATED") {
                      sentence = `Created under ${newParent} — ${operator}, ${formattedDate}`;
                    } else if (log.changeType === "DEACTIVATED") {
                      sentence = `Archived — ${operator}, ${formattedDate}`;
                    } else if (log.changeType === "ACTIVATED") {
                      sentence = `Restored — ${operator}, ${formattedDate}`;
                    }

                    const friendlyTag =
                      isMove ? "Move" :
                      log.changeType === "CREATED" ? "Created" :
                      log.changeType === "DEACTIVATED" ? "Archived" :
                      log.changeType === "ACTIVATED" ? "Restored" :
                      log.changeType === "MANAGER_ASSIGNED" ? "Leadership" : "Update";

                    return (
                      <div key={log.changeLogId} className="pt-4 first:pt-0 flex flex-col gap-1.5 text-xs">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-foreground leading-snug">
                            {sentence}
                          </p>
                          <Badge
                            variant="secondary"
                            className="text-[10px] font-medium px-2 py-0.5 rounded bg-muted/60 text-muted-foreground border border-border/50 shadow-none"
                          >
                            {friendlyTag}
                          </Badge>
                        </div>
                        {isMove && log.affectedNodeCount !== undefined && log.affectedNodeCount > 0 && (
                          <p className="text-muted-foreground">
                            {log.affectedNodeCount} teams inside moved with it.
                          </p>
                        )}
                        {log.reason && (
                          <p className="text-muted-foreground italic">
                            Reason: {log.reason}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No history records logged for this {typeName.toLowerCase()} yet.
                </div>
              )}
            </div>
          </div>
        </TabsContent>
      </div>

      {/* ── MODALS & DIALOGS ── */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Edit {typeName}</DialogTitle>
            <DialogDescription className="text-xs">
              Update properties for <span className="font-medium text-foreground">{unit.name}</span>.
            </DialogDescription>
          </DialogHeader>
          <OrgUnitForm
            initialData={unit}
            onSubmit={handleUpdateSubmit}
            onCancel={() => setIsEditOpen(false)}
            isLoading={updateMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={isAddChildOpen} onOpenChange={setIsAddChildOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Add {childMeta.singularLabel}</DialogTitle>
            <DialogDescription className="text-xs">
              Add a new {childMeta.singularLabel.toLowerCase()} under{" "}
              <span className="font-medium text-foreground">{unit.name}</span>.
            </DialogDescription>
          </DialogHeader>
          <AddOrgUnitWizard
            initialParent={unit}
            targetTypeId={childMeta.targetTypeId}
            onSubmit={handleAddChildSubmit}
            onCancel={() => setIsAddChildOpen(false)}
            isLoading={createMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <MoveUnitDialog
        open={isMoveOpen}
        onOpenChange={setIsMoveOpen}
        unit={unit}
        onSuccess={() => refetchUnit()}
      />

      <ArchiveUnitDialog
        open={isArchiveOpen}
        onOpenChange={setIsArchiveOpen}
        unit={unit}
        onSuccess={() => refetchUnit()}
      />

      <DeleteUnitDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        unit={unit}
        onNavigateToTab={(tab) => setActiveTab(tab as DetailTab)}
        onOpenMove={() => setIsMoveOpen(true)}
        onSuccess={() => {
          if (onNavigateUnit) {
            onNavigateUnit("");
          } else {
            router.push("/app/administration/master-data/organization");
          }
        }}
      />

      <TransferEmployeeDialog
        open={isTransferOpen}
        onOpenChange={setIsTransferOpen}
        employeeId={membersList?.[0]?.userId || ""}
        employeeName={membersList?.[0]?.displayName}
        currentUnitId={unit.orgUnitId}
        currentUnitName={unit.name}
        onSuccess={() => {
          refetchUnit();
        }}
      />
    </Tabs>
  );
}
