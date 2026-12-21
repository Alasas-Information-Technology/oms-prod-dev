import { vendorDate } from "./vendorDates";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { DocumentUpload } from "./DocumentUpload";
import { Building2, FileText, Search, Plus, Minus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useVendorDocuments } from "./Compliance";
import { failure } from "@/lib/api/vendors";
import {
  departmentGroupsKey,
  listDepartmentGroups,
  getDepartmentGroup,
  saveDepartmentGroup,
} from "@/lib/api/vendor-groups";

import Review from "./Review";

export function Documents({
  id,
  manage,
  review,
}: {
  id: string;
  manage: boolean;
  review: boolean;
}) {
  const result = useVendorDocuments(id);
  const client = useQueryClient();
  const [urgentOnly, filter] = useState(false);
  const order = {
    EXPIRED: 0,
    REJECTED: 1,
    MISSING: 2,
    EXPIRING: 3,
    WAITING_FOR_HR: 4,
    ACCEPTED: 5,
  };
  const rows = [...(result.data ?? [])].sort(
    (a, b) =>
      Number(a.noLongerRequired) - Number(b.noLongerRequired) ||
      order[a.state] - order[b.state] ||
      Number(b.mandatory) - Number(a.mandatory),
  );
  const urgent = rows.filter(
    (d) =>
      !d.noLongerRequired &&
      (d.state === "EXPIRED" ||
        d.state === "REJECTED" ||
        d.state === "EXPIRING" ||
        (d.state === "MISSING" && d.mandatory) ||
        (review && d.state === "WAITING_FOR_HR")),
  );
  const refresh = () =>
    void client.invalidateQueries({ queryKey: ["vendors"] });
  return (
    <div className="divide-y px-4 text-sm sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-2 py-2.5">
        <h2 className="flex text-sm items-center gap-2 font-semibold">
          <FileText
            aria-hidden
            className="size-4 text-secondary dark:text-primary"
          />
          Company documents
        </h2>
        {rows.length > 0 && (
          <Button
            variant={urgentOnly ? "default" : "outline"}
            size="sm"
            className="max-md:min-h-11"
            aria-pressed={urgentOnly}
            onClick={() => filter(!urgentOnly)}
          >
            Needs attention ({urgent.length})
          </Button>
        )}
      </header>
      {result.isPending && (
        <p role="status" className="py-3">
          Loading documents…
        </p>
      )}
      {result.isError && (
        <p role="alert" className="py-3">
          Document list unavailable.{" "}
          <Button variant="outline" size="sm" onClick={() => result.refetch()}>
            Try again
          </Button>
        </p>
      )}
      {result.isSuccess && (!rows.length || (urgentOnly && !urgent.length)) && (
        <p role="status" className="py-3 text-muted-foreground">
          {urgentOnly
            ? "No documents need attention."
            : "No document requirements."}
        </p>
      )}
      {(urgentOnly ? urgent : rows).map((d) => (
        <article
          key={d.requirementId}
          className="grid min-w-0 items-center gap-x-4 gap-y-2 py-3 md:grid-cols-[minmax(0,1fr)_auto] [&>p]:col-span-full"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold">{d.name}</h3>
            <Badge
              tone={
                d.noLongerRequired
                  ? "neutral"
                  : d.state === "ACCEPTED"
                    ? "success"
                    : ["EXPIRED", "REJECTED"].includes(d.state)
                      ? "danger"
                      : d.state === "WAITING_FOR_HR"
                        ? "accent"
                        : d.state === "MISSING" && !d.mandatory
                          ? "neutral"
                          : "warning"
              }
            >
              {d.stateText}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {d.noLongerRequired
                ? "No longer required"
                : d.mandatory
                  ? "Required"
                  : "Optional"}
            </span>
          </div>
          {d.description && (
            <p className="text-xs text-muted-foreground">{d.description}</p>
          )}
          {d.expiryDate && (
            <p className="text-xs">Expiry date · {vendorDate(d.expiryDate)}</p>
          )}
          {d.latest?.rejectReason && (
            <p className="text-sm text-destructive">
              Reason · {d.latest.rejectReason}
            </p>
          )}
          {d.versions.map((v) => (
            <p
              className="flex flex-wrap items-center gap-2 rounded-md bg-muted/40 px-3 py-1 text-xs"
              key={v.documentId}
            >
              {v.versionText} · <bdi>{v.fileName}</bdi>{" "}
              <Button
                asChild
                variant="link"
                size="sm"
                className="ms-auto max-md:min-h-11 text-secondary underline dark:text-primary"
              >
                <a
                  aria-label={`Open file ${v.fileName} in a new tab`}
                  href={
                    "/api/vendor-compliance/review/" +
                    encodeURIComponent(v.documentId) +
                    "/file"
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Open file
                </a>
              </Button>
            </p>
          ))}
          {manage && d.canUpload && !d.noLongerRequired && (
            <DocumentUpload doc={d} id={id} refresh={refresh} />
          )}
          {review && d.latest?.reviewState === "PENDING_REVIEW" && (
            <div className="col-span-full min-w-0">
              <Review
                key={d.latest.documentId}
                documentId={d.latest.documentId}
                onReviewed={refresh}
              />
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
export function Departments({ id, manage }: { id: string; manage: boolean }) {
  const client = useQueryClient();
  const groups = useQuery({
    queryKey: [...departmentGroupsKey, "vendor", id],
    queryFn: async () => {
      const all = await listDepartmentGroups();
      return Promise.all(
        all.map(async (g) => {
          const group = await getDepartmentGroup(g.orgUnitId);
          return { ...g, member: group.vendors.some((v) => v.vendorId === id) };
        }),
      );
    },
  });
  const [error, show] = useState("");
  const [saving, busy] = useState(false);
  const [query, search] = useState("");
  const [scope, filter] = useState("All");
  const [notice, notify] = useState("");
  const [target, select] = useState<{
    orgUnitId: string;
    name: string;
    member: boolean;
  }>();
  const [reason, explain] = useState("");
  const available = (groups.data ?? []).filter(
    (g) => g.member || (manage && g.canManage),
  );
  const visible = available
    .filter(
      (g) =>
        (scope === "All" || g.member === (scope === "Assigned")) &&
        [g.name, g.code]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.member) - Number(a.member) || a.name.localeCompare(b.name),
    );
  const assigned = available.filter((g) => g.member).length;
  return (
    <div className="divide-y px-4 text-sm sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-2 py-2.5">
        <h2 className="flex text-sm flex-wrap items-center gap-2 font-semibold">
          <Building2
            className="size-4 text-secondary dark:text-primary"
            aria-hidden
          />
          Department membership{" "}
          {groups.isSuccess && <Badge tone="accent">{assigned} assigned</Badge>}
        </h2>
        {available.length > 0 && (
          <div className="flex min-w-0 flex-wrap gap-2">
            <div className="w-full sm:w-56">
              <Input
                type="search"
                inputSize="sm"
                className="max-md:h-11 max-md:text-base placeholder:text-muted-foreground"
                startIcon={<Search aria-hidden />}
                aria-label="Find a department"
                placeholder="Department name or code"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            {manage && (
              <div
                role="group"
                aria-label="Department membership filter"
                className="flex flex-wrap gap-1"
              >
                {["All", "Assigned", "Available"].map((label) => (
                  <Button
                    key={label}
                    size="sm"
                    variant={scope === label ? "default" : "ghost"}
                    className="max-md:min-h-11"
                    aria-pressed={scope === label}
                    onClick={() => filter(label)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
      </header>
      {groups.isPending && (
        <p role="status" className="py-4">
          Loading departments…
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="py-2 text-xs text-emerald-800 dark:text-emerald-300"
        >
          {notice}
        </p>
      )}
      {groups.isError && (
        <p role="alert">
          Could not load departments.{" "}
          <Button variant="outline" size="sm" onClick={() => groups.refetch()}>
            Try again
          </Button>
        </p>
      )}
      {groups.isSuccess && !visible.length && (
        <p className="py-4 text-muted-foreground">
          {available.length
            ? "No matching departments."
            : "No departments to display."}{" "}
          {available.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                filter("All");
                search("");
              }}
            >
              Clear filters
            </Button>
          )}
        </p>
      )}
      {visible.map((g) => (
        <div
          key={g.orgUnitId}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_7rem_6rem]"
        >
          <div className="min-w-0">
            <h3 className="text-sm font-medium">{g.name}</h3>
            <bdi className="text-xs text-muted-foreground">{g.code}</bdi>
          </div>
          <Badge
            className="max-sm:col-start-1"
            tone={g.member ? "success" : "neutral"}
          >
            {g.member ? "Assigned" : "Not assigned"}
          </Badge>
          {manage && g.canManage && (
            <Button
              size="sm"
              variant={g.member ? "outline" : "default"}
              className="w-24 max-md:min-h-11 max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1"
              aria-label={
                g.member ? `Remove from ${g.name}` : `Add to ${g.name}`
              }
              onClick={() => {
                select(g);
                explain("");
                show("");
                notify("");
              }}
            >
              {g.member ? <Minus aria-hidden /> : <Plus aria-hidden />}
              {g.member ? "Remove" : "Add"}
            </Button>
          )}
        </div>
      ))}
      <Dialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open && !saving) select(undefined);
        }}
      >
        {target && (
          <DialogContent className="max-w-md">
            <DialogTitle>
              {target.member ? "Remove from" : "Add to"}{" "}
              <bdi>{target.name}</bdi>?
            </DialogTitle>
            <DialogDescription>
              The reason will be saved in department history.
            </DialogDescription>
            <form
              className="grid gap-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (saving || reason.trim().length < 3) return;
                busy(true);
                show("");
                try {
                  await saveDepartmentGroup(target.orgUnitId, {
                    add: target.member ? [] : [id],
                    remove: target.member ? [id] : [],
                    reason: reason.trim(),
                  });
                  await client.invalidateQueries({
                    queryKey: departmentGroupsKey,
                  });
                  void client.invalidateQueries({ queryKey: ["vendors"] });
                  notify(
                    `${target.member ? "Removed from" : "Added to"} ${target.name}.`,
                  );
                  select(undefined);
                } catch (err) {
                  show(failure(err));
                } finally {
                  busy(false);
                }
              }}
            >
              <Label className="grid gap-1.5 text-sm">
                Reason
                <Textarea
                  value={reason}
                  disabled={saving}
                  placeholder="Enter at least 3 characters"
                  onChange={(e) => explain(e.target.value)}
                  required
                  minLength={3}
                  maxLength={400}
                />
              </Label>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => select(undefined)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={target.member ? "destructive" : "default"}
                  disabled={saving || reason.trim().length < 3}
                >
                  {saving ? "Saving…" : target.member ? "Remove" : "Add"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
