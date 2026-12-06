"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  UserCheck,
  Plus,
  Calendar,
  User,
  Trash2,
  Edit2,
  Clock,
  Loader2,
  Search,
  Users,
  ShieldCheck,
  Mail,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ColumnDef, DataTable } from "@/components/shared/DataTable";
import {
  useOrgUnitManagers,
  useOrgUnitCurrentHead,
  useOrgUnitMembers,
  useAssignManager,
  useUpdateManager,
  useRemoveManager,
} from "@/hooks/useOrganization";
import { usePermission } from "@/hooks/usePermission";
import {
  OrgUnitManagerDto,
  OrgUnitMemberDto,
  ManagerRoleCode,
  ORG_PERMISSIONS,
} from "@/lib/types/organization.types";
import { cn } from "@/lib/utils";

export interface ManagerAssignmentPanelProps {
  orgUnitId: string;
  unitName: string;
}

function formatDisplayDate(dateStr?: string | Date | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name?: string | null): string {
  if (!name) return "U";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export function ManagerAssignmentPanel({
  orgUnitId,
  unitName,
}: ManagerAssignmentPanelProps) {
  const { can } = usePermission();
  const [activeSubTab, setActiveSubTab] = React.useState<"members" | "leadership" | "timeline">("members");
  const [searchQuery, setSearchQuery] = React.useState("");

  const [isAssignDialogOpen, setIsAssignDialogOpen] = React.useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [selectedManager, setSelectedManager] = React.useState<OrgUnitManagerDto | null>(null);

  // Form states for assignment
  const [userId, setUserId] = React.useState("");
  const [roleCode, setRoleCode] = React.useState<ManagerRoleCode>(ManagerRoleCode.HEAD);
  const [isPrimary, setIsPrimary] = React.useState(true);
  const [effectiveFrom, setEffectiveFrom] = React.useState(
    new Date().toISOString().split("T")[0]
  );
  const [effectiveTo, setEffectiveTo] = React.useState("");
  const [reason, setReason] = React.useState("");

  // Edit states
  const [editEffectiveTo, setEditEffectiveTo] = React.useState("");
  const [managerIdToRemove, setManagerIdToRemove] = React.useState<string | null>(null);

  // Data fetching
  const { data: membersList, isLoading: isLoadingMembers } = useOrgUnitMembers(orgUnitId);
  const { data: managersList, isLoading: isLoadingManagers } = useOrgUnitManagers(orgUnitId);
  const { data: currentHead, isLoading: isLoadingHead } = useOrgUnitCurrentHead(orgUnitId);

  const assignMutation = useAssignManager();
  const updateMutation = useUpdateManager();
  const removeMutation = useRemoveManager();

  // Handlers
  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId.trim() || !effectiveFrom) {
      toast.error("User ID and Effective From date are required.");
      return;
    }

    try {
      await assignMutation.mutateAsync({
        unitId: orgUnitId,
        dto: {
          userId: userId.trim(),
          managerRoleCode: roleCode,
          isPrimary,
          effectiveFrom,
          effectiveTo: effectiveTo || null,
          assignmentReason: reason.trim() || undefined,
        },
      });

      toast.success("Manager assigned successfully.");
      setIsAssignDialogOpen(false);
      setUserId("");
      setReason("");
      setEffectiveTo("");
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to assign manager.";
      toast.error(errorMsg);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedManager) return;

    try {
      await updateMutation.mutateAsync({
        managerId: selectedManager.orgUnitManagerId,
        dto: {
          effectiveTo: editEffectiveTo || null,
        },
      });

      toast.success("Manager tenure updated successfully.");
      setIsEditDialogOpen(false);
      setSelectedManager(null);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to update manager.";
      toast.error(errorMsg);
    }
  };

  const handleConfirmRemove = async () => {
    if (!managerIdToRemove) return;
    try {
      await removeMutation.mutateAsync(managerIdToRemove);
      toast.success("Manager assignment removed successfully.");
      setManagerIdToRemove(null);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Failed to remove manager assignment.";
      toast.error(errorMsg);
    }
  };

  // Filtered members
  const filteredMembers = React.useMemo(() => {
    if (!membersList) return [];
    if (!searchQuery.trim()) return membersList;
    const q = searchQuery.toLowerCase();
    return membersList.filter(
      (m) =>
        m.displayName?.toLowerCase().includes(q) ||
        m.username?.toLowerCase().includes(q) ||
        m.email?.toLowerCase().includes(q) ||
        m.jobTitle?.toLowerCase().includes(q)
    );
  }, [membersList, searchQuery]);

  // Filtered managers
  const filteredManagers = React.useMemo(() => {
    if (!managersList) return [];
    if (!searchQuery.trim()) return managersList;
    const q = searchQuery.toLowerCase();
    return managersList.filter(
      (m) =>
        m.userDisplayName?.toLowerCase().includes(q) ||
        m.username?.toLowerCase().includes(q) ||
        m.userEmail?.toLowerCase().includes(q) ||
        m.managerRoleCode?.toLowerCase().includes(q)
    );
  }, [managersList, searchQuery]);

  // Members Table Columns
  const memberColumns: ColumnDef<OrgUnitMemberDto>[] = [
    {
      key: "displayName",
      header: "Member",
      render: (_, row) => (
        <div className="flex items-center gap-3 py-1">
          <div className="size-8 rounded-full bg-muted/80 border border-border/60 flex items-center justify-center shrink-0 text-foreground font-medium text-xs">
            {getInitials(row.displayName || row.username)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">
              {row.displayName || row.username}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground truncate">
              {row.username}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "jobTitle",
      header: "Job Title",
      render: (_, row) => (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Briefcase className="size-3.5 text-muted-foreground/60 shrink-0" />
          <span className="truncate">{row.jobTitle || "Staff Member"}</span>
        </div>
      ),
    },
    {
      key: "email",
      header: "Contact",
      render: (_, row) =>
        row.email ? (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Mail className="size-3.5 text-muted-foreground/60 shrink-0" />
            <span className="truncate">{row.email}</span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground/50">—</span>
        ),
    },
    {
      key: "roles",
      header: "Role in Unit",
      render: (_, row) => {
        if (row.isHead || row.managerRoleCode) {
          return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
              <ShieldCheck className="size-3" />
              <span>{row.managerRoleCode || "Unit Head"}</span>
            </span>
          );
        }
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground border border-border/50">
            Member
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (_, row) => (
        <StatusBadge
          status={row.isActive ? "active" : "cancelled"}
          label={row.isActive ? "Active" : "Inactive"}
          size="sm"
        />
      ),
    },
  ];

  // Managers Table Columns
  const managerColumns: ColumnDef<OrgUnitManagerDto>[] = [
    {
      key: "userDisplayName",
      header: "Leader",
      render: (_, row) => (
        <div className="flex items-center gap-3 py-1">
          <div className="size-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary font-semibold text-xs">
            {getInitials(row.userDisplayName || row.username)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">
              {row.userDisplayName || row.username}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              {row.userEmail || row.userId}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "managerRoleCode",
      header: "Role",
      render: (_, row) => (
        <div className="flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-muted border border-border/60 text-foreground">
            {row.managerRoleCode}
          </span>
          {row.isPrimary && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              PRIMARY
            </span>
          )}
        </div>
      ),
    },
    {
      key: "tenure",
      header: "Tenure Period",
      render: (_, row) => (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="size-3.5 text-muted-foreground/60 shrink-0" />
          <span>
            {formatDisplayDate(row.effectiveFrom)} →{" "}
            {row.effectiveTo ? formatDisplayDate(row.effectiveTo) : "Present"}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (_, row) => {
        const isActive =
          Boolean(row.isActive) &&
          (!row.effectiveTo || new Date(row.effectiveTo).getTime() >= Date.now()) &&
          (!row.effectiveFrom || new Date(row.effectiveFrom).getTime() <= Date.now());

        return (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border",
              isActive
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                : "bg-muted text-muted-foreground border-border/50"
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                isActive ? "bg-emerald-500" : "bg-muted-foreground"
              )}
            />
            {isActive ? "Active" : "Past"}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (_, row) => (
        can(ORG_PERMISSIONS.MANAGE_MANAGERS) ? (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedManager(row);
                setEditEffectiveTo(
                  row.effectiveTo ? String(row.effectiveTo).split("T")[0] : ""
                );
                setIsEditDialogOpen(true);
              }}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <Edit2 className="size-3 mr-1" />
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setManagerIdToRemove(row.orgUnitManagerId)}
              className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
            >
              <Trash2 className="size-3 mr-1" />
              Remove
            </Button>
          </div>
        ) : null
      ),
    },
  ];

  const hasHead = Boolean(
    currentHead &&
    (currentHead.userDisplayName || currentHead.username) &&
    currentHead.userDisplayName !== "Assigned Head"
  );

  return (
    <div className="space-y-6">
      {/* ── Sub-Navigation & Action Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/50">
        {/* Segmented Tab Buttons */}
        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border border-border/50 shrink-0">
          <button
            type="button"
            onClick={() => setActiveSubTab("members")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
              activeSubTab === "members"
                ? "bg-card text-foreground shadow-2xs font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Users className="size-3.5" />
            <span>Team Members</span>
            <span className="text-[11px] font-normal text-muted-foreground bg-muted px-1.5 py-0.2 rounded">
              {membersList?.length || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("leadership")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
              activeSubTab === "leadership"
                ? "bg-card text-foreground shadow-2xs font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <ShieldCheck className="size-3.5" />
            <span>Leadership & Roles</span>
            <span className="text-[11px] font-normal text-muted-foreground bg-muted px-1.5 py-0.2 rounded">
              {managersList?.length || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("timeline")}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
              activeSubTab === "timeline"
                ? "bg-card text-foreground shadow-2xs font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Clock className="size-3.5" />
            <span>Tenure History</span>
          </button>
        </div>

        {/* Search & Action Controls */}
        <div className="flex items-center gap-2.5 flex-1 max-w-sm sm:justify-end">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people..."
              className="h-8 pl-8 pr-3 text-xs bg-muted/40 border-border/60 rounded-lg focus-visible:ring-1"
            />
          </div>

          {can(ORG_PERMISSIONS.MANAGE_MANAGERS) && (
            <Button
              size="sm"
              onClick={() => setIsAssignDialogOpen(true)}
              className="h-8 px-3 text-xs gap-1.5 rounded-lg shrink-0 font-medium cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Assign Leader</span>
            </Button>
          )}
        </div>
      </div>

      {/* ── Sub-Tab 1: Team Members ── */}
      {activeSubTab === "members" && (
        <div className="space-y-4">
          <div className="border border-border/60 rounded-xl overflow-hidden bg-card shadow-2xs">
            <DataTable
              columns={memberColumns}
              data={filteredMembers}
              keyField="userId"
              loading={isLoadingMembers}
              emptyMessage={
                searchQuery
                  ? "No team members matched your search criteria."
                  : `No team members currently assigned to ${unitName}. Members assigned to this unit appear here automatically.`
              }
            />
          </div>
        </div>
      )}

      {/* ── Sub-Tab 2: Leadership & Roles ── */}
      {activeSubTab === "leadership" && (
        <div className="space-y-6">
          {/* Executive Primary Head Spotlight Card */}
          <div className="p-4 rounded-xl border border-border/70 bg-muted/20 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="size-11 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                  {hasHead ? getInitials(currentHead?.userDisplayName || currentHead?.username) : (
                    <User className="size-5 text-muted-foreground/60" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                      Current Primary Head
                    </span>
                    {hasHead && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        ACTIVE AUTHORITY
                      </span>
                    )}
                  </div>

                  {isLoadingHead ? (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                      <Loader2 className="size-3 animate-spin" />
                      <span>Resolving leadership authority...</span>
                    </div>
                  ) : hasHead ? (
                    <div className="mt-1">
                      <p className="text-sm font-semibold text-foreground">
                        {currentHead?.userDisplayName || currentHead?.username}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {currentHead?.userEmail ? `${currentHead.userEmail} · ` : ""}
                        Effective since {formatDisplayDate(currentHead?.effectiveFrom)}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-1">
                      <p className="text-xs text-muted-foreground">
                        No primary leader currently assigned to this unit.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {can(ORG_PERMISSIONS.MANAGE_MANAGERS) && (
                <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsAssignDialogOpen(true)}
                    className="h-8 px-3 text-xs gap-1.5 rounded-lg cursor-pointer"
                  >
                    <UserCheck className="size-3.5" />
                    <span>{hasHead ? "Change Leader" : "Assign Head"}</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Leadership Roster Table */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold tracking-[0.06em] uppercase text-muted-foreground">
              All Leadership Assignments ({filteredManagers.length})
            </h4>

            <div className="border border-border/60 rounded-xl overflow-hidden bg-card shadow-2xs">
              <DataTable
                columns={managerColumns}
                data={filteredManagers}
                keyField="orgUnitManagerId"
                loading={isLoadingManagers}
                emptyMessage={
                  searchQuery
                    ? "No managers matched your search criteria."
                    : `No manager assignments recorded for ${unitName}.`
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Sub-Tab 3: Tenure History ── */}
      {activeSubTab === "timeline" && (
        <div className="space-y-4">
          <div className="border border-border/60 rounded-xl p-5 bg-card shadow-2xs">
            <h4 className="text-xs font-semibold text-foreground mb-4 flex items-center gap-2">
              <Clock className="size-4 text-muted-foreground" />
              <span>Chronological Leadership Timeline</span>
            </h4>

            {isLoadingManagers ? (
              <div className="py-8 flex items-center justify-center text-xs text-muted-foreground gap-2">
                <Loader2 className="size-4 animate-spin" />
                <span>Loading history...</span>
              </div>
            ) : !managersList || managersList.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No tenure records on file.
              </div>
            ) : (
              <div className="relative pl-2 space-y-6 before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-px before:bg-border/60">
                {managersList.map((mgr) => {
                  const isActive =
                    Boolean(mgr.isActive) &&
                    (!mgr.effectiveTo || new Date(mgr.effectiveTo).getTime() >= Date.now()) &&
                    (!mgr.effectiveFrom || new Date(mgr.effectiveFrom).getTime() <= Date.now());

                  return (
                    <div key={mgr.orgUnitManagerId} className="relative flex items-start gap-3.5 pl-6">
                      <div
                        className={cn(
                          "absolute left-2 top-1 size-3 rounded-full border-2 bg-background -translate-x-1/2",
                          isActive ? "border-emerald-500 bg-emerald-500" : "border-muted-foreground/60"
                        )}
                      />

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-foreground">
                            {mgr.userDisplayName || mgr.username}
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-muted border border-border/50 text-foreground">
                            {mgr.managerRoleCode}
                          </span>
                          {mgr.isPrimary && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                              PRIMARY
                            </span>
                          )}
                          <span className="text-[11px] text-muted-foreground">
                            {formatDisplayDate(mgr.effectiveFrom)} →{" "}
                            {mgr.effectiveTo ? formatDisplayDate(mgr.effectiveTo) : "Present"}
                          </span>
                        </div>

                        {mgr.assignmentReason && (
                          <p className="text-xs text-muted-foreground">
                            Note: {mgr.assignmentReason}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Assign Manager Modal ── */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <UserCheck className="size-4 text-primary" />
              <span>Assign Leader to {unitName}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Designate management roles and primary approval authority.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAssign} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="assignUserId" className="text-xs font-medium">
                User ID / Employee GUID <span className="text-destructive">*</span>
              </Label>
              <Input
                id="assignUserId"
                placeholder="e.g. 1053433E-F36B-1410-85ED-009A959FB122"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
                className="text-xs h-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="roleCode" className="text-xs font-medium">
                  Manager Role <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={roleCode}
                  onValueChange={(val) => setRoleCode(val as ManagerRoleCode)}
                >
                  <SelectTrigger id="roleCode" className="text-xs h-9">
                    <SelectValue placeholder="Select Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ManagerRoleCode.HEAD}>HEAD (Primary Leader)</SelectItem>
                    <SelectItem value={ManagerRoleCode.ACTING_HEAD}>ACTING HEAD</SelectItem>
                    <SelectItem value={ManagerRoleCode.DEPUTY}>DEPUTY</SelectItem>
                    <SelectItem value={ManagerRoleCode.ASSISTANT}>ASSISTANT</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col justify-end pb-1.5">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="isPrimaryCheck"
                    checked={isPrimary}
                    onCheckedChange={(c) => setIsPrimary(Boolean(c))}
                  />
                  <Label htmlFor="isPrimaryCheck" className="text-xs font-medium cursor-pointer">
                    Primary Leader
                  </Label>
                </div>
              </div>
            </div>

            {isPrimary && (
              <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/60 p-2.5 rounded-lg border border-border/60">
                <AlertCircle className="size-4 text-amber-500 shrink-0 mt-0.5" />
                <p>
                  Assigning a new primary leader will automatically conclude the tenure of the previous primary leader on the day prior.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="effectiveFrom" className="text-xs font-medium">
                  Effective From <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="effectiveFrom"
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  required
                  className="text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="effectiveTo" className="text-xs font-medium">
                  Effective To
                </Label>
                <Input
                  id="effectiveTo"
                  type="date"
                  value={effectiveTo}
                  onChange={(e) => setEffectiveTo(e.target.value)}
                  className="text-xs h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reason" className="text-xs font-medium">
                Assignment Reason
              </Label>
              <Input
                id="reason"
                placeholder="e.g. Appointed as Department Director"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAssignDialogOpen(false)}
                disabled={assignMutation.isPending}
                className="text-xs h-8"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={assignMutation.isPending} className="text-xs h-8">
                {assignMutation.isPending ? (
                  <>
                    <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  "Confirm Assignment"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Edit Manager Modal ── */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">Edit Manager Tenure</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Update end date for {selectedManager?.userDisplayName || selectedManager?.username}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdate} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="editEffectiveTo" className="text-xs font-medium">
                Effective To Date
              </Label>
              <Input
                id="editEffectiveTo"
                type="date"
                value={editEffectiveTo}
                onChange={(e) => setEditEffectiveTo(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditDialogOpen(false)}
                disabled={updateMutation.isPending}
                className="text-xs h-8"
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={updateMutation.isPending} className="text-xs h-8">
                {updateMutation.isPending ? (
                  <>
                    <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Tenure"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Confirmation Dialog: Remove Manager Assignment ── */}
      <AlertDialog open={Boolean(managerIdToRemove)} onOpenChange={(o) => !o && setManagerIdToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold">
              Remove manager assignment?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              Are you sure you want to remove this manager assignment? The person will no longer be designated as a manager or head for this organizational unit.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs h-8">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmRemove}
              className="text-xs h-8 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove Manager
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
