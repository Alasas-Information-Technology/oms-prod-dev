"use client";

import { isAxiosError } from "axios";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlignLeft,
  Building2,
  Calendar,
  History,
  Lock,
  Minus,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  departmentGroupsKey,
  findAvailableVendors,
  getDepartmentGroup,
  listDepartmentGroups,
  saveDepartmentGroup,
  vendorErrors,
  type VendorChoice,
} from "@/lib/api/vendor-groups";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "DP";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function GroupEditor({ id, userId }: { id: string; userId?: string }) {
  const cache = useQueryClient();
  const groupKey = [...departmentGroupsKey, userId, id];
  const read = useQuery({
    queryKey: groupKey,
    queryFn: () => getDepartmentGroup(id),
    retry: false,
  });

  const [innerTab, setInnerTab] = useState<"assigned" | "history">("assigned");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [choices, setChoices] = useState<VendorChoice[]>([]);
  const [addReason, setAddReason] = useState("");

  const [removeTarget, setRemoveTarget] = useState<{
    vendorId: string;
    name: string;
  } | null>(null);
  const [removeReason, setRemoveReason] = useState("");

  const [saved, setSaved] = useState(false);
  const errorsSummary = useRef<HTMLDivElement>(null);
  const deferred = useDeferredValue(search.trim());
  const available = useQuery({
    queryKey: [...groupKey, "available", deferred],
    queryFn: () => findAvailableVendors(id, deferred),
    enabled: open && read.data?.canManage === true,
  });

  const save = useMutation({
    mutationFn: (payload: { add: string[]; remove: string[]; reason: string }) =>
      saveDepartmentGroup(id, payload),
    onSuccess: (data) => {
      cache.setQueryData(groupKey, data);
      void cache.invalidateQueries({
        queryKey: [...departmentGroupsKey, userId],
        exact: true,
      });
      void cache.invalidateQueries({ queryKey: [...groupKey, "available"] });
      setChoices([]);
      setAddReason("");
      setOpen(false);
      setRemoveTarget(null);
      setRemoveReason("");
      setSaved(true);
    },
    onError: () => requestAnimationFrame(() => errorsSummary.current?.focus()),
  });

  const errors = vendorErrors(save.error);

  if (read.isPending) {
    return (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        Loading vendor group…
      </p>
    );
  }
  if (!read.data) {
    return (
      <div role="alert" className="space-y-3 p-6">
        <p className="text-sm font-medium">Couldn’t open this vendor group.</p>
        <Button variant="outline" size="sm" onClick={() => void read.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { department, vendors, history, canManage } = read.data;
  const accreditedCount = vendors.filter((v) => v.eligible).length;

  function changeOpen(next: boolean) {
    if (next) {
      setSearch("");
      setChoices([]);
      setAddReason("");
      setSaved(false);
    }
    setOpen(next);
  }

  return (
    <section
      aria-labelledby="group-title"
      className="flex min-h-0 min-w-0 flex-col bg-card md:h-full"
    >
      {/* Department Header */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-white">
            <Building2 className="size-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <h2
              id="group-title"
              className="truncate text-base font-bold text-foreground"
            >
              {department.name}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>
                {vendors.length}{" "}
                {vendors.length === 1 ? "vendor" : "vendors"} assigned ·{" "}
                {accreditedCount} accredited
              </span>
              {vendors.length > 0 && accreditedCount === 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  <Lock className="size-3" aria-hidden />
                  Selection locked
                </span>
              )}
            </div>
          </div>
        </div>

        {canManage && (
          <Dialog open={open} onOpenChange={changeOpen}>
            <DialogTrigger asChild>
              <Button
                size="sm"
                className="h-9 gap-1.5 rounded-xl px-4 text-xs font-semibold"
                disabled={save.isPending}
              >
                <Plus className="size-3.5" aria-hidden />
                Add vendors
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add vendors</DialogTitle>
                <DialogDescription>
                  Choose vendors to assign to {department.name} and enter a
                  reason for the allocation.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="available-vendors"
                    className="text-xs font-medium text-foreground"
                  >
                    Search vendors
                  </label>
                  <Input
                    id="available-vendors"
                    className="h-9 text-xs"
                    placeholder="Search by vendor name or code..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-xl border border-border">
                  {available.isPending ? (
                    <p
                      role="status"
                      className="p-4 text-xs text-muted-foreground"
                    >
                      Loading vendors…
                    </p>
                  ) : available.isError ? (
                    <p role="alert" className="p-4 text-xs text-destructive">
                      Couldn’t load available vendors.
                    </p>
                  ) : !available.data?.length ? (
                    <p className="p-4 text-xs text-muted-foreground">
                      No vendors found.
                    </p>
                  ) : (
                    available.data.map((vendor) => (
                      <label
                        key={vendor.vendorId}
                        className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-xs hover:bg-muted/40"
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked={choices.some(
                            (v) => v.vendorId === vendor.vendorId,
                          )}
                          onChange={(event) =>
                            setChoices(
                              event.target.checked
                                ? [...choices, vendor]
                                : choices.filter(
                                  (v) => v.vendorId !== vendor.vendorId,
                                ),
                            )
                          }
                        />
                        <span className="min-w-0 break-words">
                          <span className="font-medium text-foreground">
                            <bdi>{vendor.name}</bdi>
                          </span>{" "}
                          <span className="text-muted-foreground">
                            · <bdi>{vendor.code}</bdi>
                          </span>
                          {!vendor.eligible && vendor.reasonText && (
                            <span className="block text-[11px] text-rose-600 dark:text-rose-400">
                              Can’t be picked: {vendor.reasonText}
                            </span>
                          )}
                        </span>
                      </label>
                    ))
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="vendor-add-reason"
                    className="text-xs font-medium text-foreground"
                  >
                    Reason & allocation note{" "}
                    <span className="text-destructive">*</span>
                  </label>
                  <Textarea
                    id="vendor-add-reason"
                    rows={3}
                    required
                    disabled={save.isPending}
                    placeholder="Explain why these vendors are being assigned to this department..."
                    value={addReason}
                    onChange={(event) => setAddReason(event.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-xl px-4 text-xs"
                    onClick={() => setOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-9 rounded-xl px-4 text-xs font-semibold"
                    disabled={
                      !choices.length || !addReason.trim() || save.isPending
                    }
                    onClick={() =>
                      save.mutate({
                        add: choices.map((v) => v.vendorId),
                        remove: [],
                        reason: addReason.trim(),
                      })
                    }
                  >
                    {save.isPending
                      ? "Saving…"
                      : `Add selected (${choices.length})`}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </header>

      {/* Inner Tabs Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-2.5">
        <div
          role="tablist"
          aria-label="Department vendor views"
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/40 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={innerTab === "assigned"}
            onClick={() => setInnerTab("assigned")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors",
              innerTab === "assigned"
                ? "bg-card font-semibold text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Users className="size-3.5" aria-hidden />
            <span>Assigned vendors</span>
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] tabular-nums">
              {vendors.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={innerTab === "history"}
            onClick={() => setInnerTab("history")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors",
              innerTab === "history"
                ? "bg-card font-semibold text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <History className="size-3.5" aria-hidden />
            <span>History</span>
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] tabular-nums">
              {history.length}
            </span>
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Section heads pick from accredited vendors only
        </p>
      </div>

      {/* Feedback Alerts */}
      {save.isError && (
        <div
          role="alert"
          tabIndex={-1}
          ref={errorsSummary}
          className="mx-5 mt-4 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive"
        >
          <p className="font-semibold">Couldn’t save the vendor group.</p>
          {errors.map((error, i) => (
            <p key={i} className="mt-1">
              {error.vendorId ? (
                <a href={`#vendor-${error.vendorId}`} className="underline">
                  {error.message}
                </a>
              ) : (
                error.message
              )}
            </p>
          ))}
        </div>
      )}
      {saved && (
        <p
          role="status"
          className="mx-5 mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          Vendor group saved.
        </p>
      )}

      {/* Content */}
      <div className="min-h-0 max-h-[calc(100vh-250px)] flex-1 overflow-y-auto ">
        {innerTab === "assigned" ? (
          !vendors.length ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-foreground">
                No vendors assigned yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Section heads in this department can&apos;t pick vendors until
                some are added.
              </p>
            </div>
          ) : (
            <Table scrollLabel="Assigned vendors" className="w-full text-xs">
              <TableHeader className="border-b border-border bg-muted/30 text-muted-foreground">
                <TableRow>
                  <TableHead className="px-5 py-2.5 text-start font-medium normal-case tracking-normal">
                    Vendor
                  </TableHead>
                  <TableHead className="px-4 py-2.5 text-start font-medium normal-case tracking-normal">
                    Code &amp; Expiry
                  </TableHead>
                  <TableHead className="px-4 py-2.5 text-start font-medium normal-case tracking-normal">
                    Eligibility
                  </TableHead>
                  {canManage && (
                    <TableHead className="px-5 py-2.5 text-end font-medium normal-case tracking-normal">
                      Action
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border">
                {vendors.map((vendor) => (
                  <TableRow
                    key={vendor.vendorId}
                    id={`vendor-${vendor.vendorId}`}
                    tabIndex={-1}
                    className="hover:bg-muted/20"
                  >
                    <TableCell className="px-5 py-3 align-middle">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-[11px] font-bold text-foreground"
                        >
                          {getInitials(vendor.name)}
                        </span>
                        <span className="font-medium text-foreground">
                          <bdi>{vendor.name}</bdi>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 align-middle">
                      <div className="font-medium text-foreground" dir="ltr">
                        <bdi>{vendor.code}</bdi>
                      </div>
                      {vendor.licenceText && (
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {vendor.licenceText}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3 align-middle">
                      <Badge
                        tone={vendor.eligible ? "success" : "danger"}
                        className="rounded-full border-transparent px-2.5 py-0.5 text-[11px] font-semibold uppercase"
                      >
                        {vendor.eligible
                          ? vendor.accreditationText || "Accredited"
                          : vendor.accreditationText || "Suspended"}
                      </Badge>
                      {!vendor.eligible && vendor.reasonText && (
                        <p className="mt-1 text-[11px] text-rose-700 dark:text-rose-400">
                          Can’t be picked: {vendor.reasonText}
                        </p>
                      )}
                      {errors
                        .filter((e) => e.vendorId === vendor.vendorId)
                        .map((error, i) => (
                          <p key={i} className="mt-1 text-[11px] text-destructive">
                            {error.message}
                          </p>
                        ))}
                    </TableCell>
                    {canManage && (
                      <TableCell className="px-5 py-3 text-end align-middle">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={save.isPending}
                          className="h-8 rounded-lg px-3 text-xs"
                          onClick={() => {
                            setRemoveReason("");
                            setSaved(false);
                            setRemoveTarget({
                              vendorId: vendor.vendorId,
                              name: vendor.name,
                            });
                          }}
                        >
                          Remove
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        ) : (
          <div className="p-5">
            {!history.length ? (
              <p className="text-xs text-muted-foreground">
                No changes recorded.
              </p>
            ) : (
              <div className="space-y-6">
                {Array.from(
                  history.reduce((map, entry) => {
                    const dateKey = entry.atText || "Recent";
                    const group = map.get(dateKey) ?? [];
                    group.push(entry);
                    map.set(dateKey, group);
                    return map;
                  }, new Map<string, typeof history>()),
                ).map(([dateLabel, entries]) => (
                  <div key={dateLabel} className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground">
                        <Calendar className="size-3.5 text-muted-foreground" aria-hidden />
                        <span>{dateLabel}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {entries.length}{" "}
                        {entries.length === 1 ? "event" : "events"}
                      </span>
                    </div>

                    <ol className="relative ml-3 space-y-3 border-l border-border pl-6">
                      {entries.map((entry, i) => {
                        const isAdded = entry.action === "ADDED";
                        return (
                          <li key={`${dateLabel}-${i}`} className="relative">
                            <span
                              aria-hidden
                              className={cn(
                                "absolute -left-[37px] top-4 flex size-6 items-center justify-center rounded-full border bg-card",
                                isAdded
                                  ? "border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-400"
                                  : "border-rose-300 text-rose-700 dark:border-rose-800 dark:text-rose-400",
                              )}
                            >
                              {isAdded ? (
                                <Plus className="size-3" />
                              ) : (
                                <Minus className="size-3" />
                              )}
                            </span>

                            <div className="rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex min-w-0 flex-wrap items-center gap-2">
                                  <span
                                    className={cn(
                                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                                      isAdded
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                                        : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300",
                                    )}
                                  >
                                    {isAdded ? "Added" : "Removed"}
                                  </span>
                                  <span className="truncate text-sm font-medium text-foreground">
                                    <bdi>{entry.vendorName}</bdi>
                                  </span>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                  <span
                                    aria-hidden
                                    className="flex size-6 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground"
                                  >
                                    {getInitials(entry.by)}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    <bdi>{entry.by}</bdi>
                                  </span>
                                </div>
                              </div>

                              {entry.reason && (
                                <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                                  <AlignLeft
                                    className="mt-0.5 size-3.5 shrink-0"
                                    aria-hidden
                                  />
                                  <span className="leading-snug [overflow-wrap:anywhere]">
                                    {entry.reason}
                                  </span>
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Remove Vendor Reason Dialog */}
      <Dialog
        open={Boolean(removeTarget)}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setRemoveTarget(null);
            setRemoveReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove vendor</DialogTitle>
            <DialogDescription>
              Provide a reason for removing {removeTarget?.name} from{" "}
              {department.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="vendor-remove-reason"
                className="text-xs font-medium text-foreground"
              >
                Reason <span className="text-destructive">*</span>
              </label>
              <Textarea
                id="vendor-remove-reason"
                rows={3}
                required
                disabled={save.isPending}
                placeholder="Reason for removing this vendor..."
                value={removeReason}
                onChange={(event) => setRemoveReason(event.target.value)}
                className="text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-xl px-4 text-xs"
                onClick={() => {
                  setRemoveTarget(null);
                  setRemoveReason("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="h-9 rounded-xl px-4 text-xs font-semibold"
                disabled={!removeReason.trim() || save.isPending}
                onClick={() => {
                  if (!removeTarget) return;
                  save.mutate({
                    add: [],
                    remove: [removeTarget.vendorId],
                    reason: removeReason.trim(),
                  });
                }}
              >
                {save.isPending ? "Removing…" : "Confirm remove"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export default function DepartmentVendorsPage({
  selectedGroupId,
  onSelectGroup,
}: {
  selectedGroupId?: string;
  onSelectGroup?: (groupId: string) => void;
} = {}) {
  const { user } = useAuth();
  const list = useQuery({
    queryKey: [...departmentGroupsKey, user?.userId],
    queryFn: listDepartmentGroups,
    staleTime: 30000,
    enabled: Boolean(user),
    retry: false,
  });
  const [chosen, setChosen] = useState<string>();
  const [deptFilter, setDeptFilter] = useState("");

  const departments = useMemo(() => list.data ?? [], [list.data]);
  const activeChoice = selectedGroupId ?? chosen;
  const selected =
    activeChoice && departments.some((d) => d.orgUnitId === activeChoice)
      ? activeChoice
      : departments[0]?.orgUnitId;

  const filteredDepartments = useMemo(() => {
    const q = deptFilter.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q),
    );
  }, [departments, deptFilter]);

  const totalAssigned = useMemo(
    () => departments.reduce((sum, d) => sum + d.vendorCount, 0),
    [departments],
  );

  return (
    <div className="w-full overflow-hidden space-y-4 bg-background pb-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Department vendors
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Assign approved suppliers to each business unit or sector and log
            allocation decisions.
          </p>
        </div>

        {departments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 font-medium text-foreground">
              <span className="size-2 rounded-full bg-secondary" />
              {departments.length} Departments
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-medium text-primary">
              <span className="size-2 rounded-full bg-primary" />
              {totalAssigned} Assigned
            </span>
          </div>
        )}
      </header>

      {list.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading departments…
        </p>
      ) : list.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {isAxiosError(list.error) && list.error.response?.status === 403
            ? "You don’t have access to department vendors."
            : "Couldn’t load departments."}
        </p>
      ) : !departments.length ? (
        <p className="text-sm text-muted-foreground">
          No department groups are available.
        </p>
      ) : (
          <div className="grid items-stretch rounded-2xl border-border bg-card md:grid-cols-[270px_minmax(0,1fr)]">
            <aside className="flex min-h-0 max-h-[calc(100vh-100px)] overflow-y-auto flex-col border-b border-border md:border-b-0 md:border-r">
              <div className="space-y-2.5 border-b border-border p-3.5">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <span>Business Units &amp; Sectors</span>
                  <span>{departments.length} total</span>
                </div>
                <Input
                  type="search"
                  inputSize="sm"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  placeholder="Filter departments..."
                  aria-label="Filter departments"
                  startIcon={<Search className="size-3.5" aria-hidden />}
                  className="h-8 min-h-8 rounded-lg text-xs"
                />
              </div>

              <nav
                aria-label="Departments"
                className="min-h-0 flex-1 divide-y divide-border overflow-y-auto"
              >
                {filteredDepartments.map((item) => {
                  const isSelected = item.orgUnitId === selected;
                  return (
                    <button
                      key={item.orgUnitId}
                      type="button"
                      aria-current={isSelected}
                      onClick={() => {
                        setChosen(item.orgUnitId);
                        onSelectGroup?.(item.orgUnitId);
                      }}
                      className={cn(
                        "flex min-h-11 w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-start text-xs transition-colors hover:bg-muted/40",
                        isSelected
                          ? "border-l-2 border-primary bg-primary/5 font-semibold text-foreground"
                          : "text-foreground",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold",
                            isSelected
                              ? "bg-primary/15 text-primary"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {getInitials(item.name)}
                        </span>
                        <span className="min-w-0 break-words leading-snug">
                          <bdi>{item.name}</bdi>
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                          isSelected
                            ? "bg-primary text-secondary"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {item.vendorCount}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {selected && (
              <GroupEditor key={selected} id={selected} userId={user?.userId} />
            )}
          </div>
      )}
    </div>
  );
}
