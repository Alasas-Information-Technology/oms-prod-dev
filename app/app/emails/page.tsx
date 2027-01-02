"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Lock, Search } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { hrEmailApi, type HrEmailMap, type HrTimingChip } from "@/lib/api/email";

type ListFilter = "ALL" | "VENDORS" | "STAFF" | "DRAFT";

export default function HrAllEmailsPage() {
  const [data, setData] = React.useState<HrEmailMap | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<ListFilter>("ALL");
  const [query, setQuery] = React.useState("");
  const [editingChip, setEditingChip] = React.useState<HrTimingChip | null>(null);
  const [chipDraft, setChipDraft] = React.useState("");
  const [chipSaving, setChipSaving] = React.useState(false);
  const [chipNotice, setChipNotice] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      setError(null);
      setData(await hrEmailApi.getMap());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load emails.");
    }
  }, []);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const saveTiming = async () => {
    if (!editingChip) return;
    const nums = chipDraft
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (!nums.length) {
      setChipNotice("Enter at least one positive number.");
      return;
    }
    setChipSaving(true);
    setChipNotice(null);
    try {
      await hrEmailApi.updateTiming(editingChip.key, nums);
      setEditingChip(null);
      await load();
    } catch (err) {
      setChipNotice(err instanceof Error ? err.message : "Could not save timing.");
    } finally {
      setChipSaving(false);
    }
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription className="flex w-full flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4 min-w-0 space-y-6 p-4 sm:p-6 lg:p-8" aria-busy="true" aria-label="Loading emails">
        <Skeleton className="h-16 w-full rounded-xl" />
        <div className="flex flex-wrap justify-between gap-3">
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20 rounded-md" />
            <Skeleton className="h-9 w-28 rounded-md" />
            <Skeleton className="h-9 w-28 rounded-md" />
          </div>
          <Skeleton className="h-9 w-64 rounded-md" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </div>
    );
  }

  const allEmails = data.areas.flatMap((a) => a.emails);
  const countByFilter = (key: ListFilter) =>
    allEmails.filter((e) => {
      if (key === "VENDORS") return e.who === "To vendors";
      if (key === "STAFF") return e.who === "To DIEZ staff";
      if (key === "DRAFT") return e.status !== "Live" && !e.status.startsWith("Live");
      return true;
    }).length;

  const q = query.trim().toLowerCase();
  const filterMatch = (e: HrEmailMap["areas"][number]["emails"][number]) => {
    const matchesPill =
      filter === "ALL" ||
      (filter === "VENDORS" && e.who === "To vendors") ||
      (filter === "STAFF" && e.who === "To DIEZ staff") ||
      (filter === "DRAFT" && e.status !== "Live" && !e.status.startsWith("Live"));
    const matchesQuery =
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.trigger.toLowerCase().includes(q) ||
      e.who.toLowerCase().includes(q) ||
      (e.layoutName ?? "").toLowerCase().includes(q);
    return matchesPill && matchesQuery;
  };

  const hasFailures = data.deliverySummary.failed24h > 0;
  const totalMatches = data.areas.reduce(
    (sum, a) => sum + a.emails.filter(filterMatch).length,
    0,
  );

  return (
    <div className="space-y-6 min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Atlassian Section Message */}
      <Alert
        variant={hasFailures ? "warning" : "success"}
        role="status"
        className="flex flex-wrap items-start justify-between gap-4 sm:flex-nowrap"
      >
        <div className="flex items-start gap-3">
          {hasFailures ? (
            <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          )}
          <div>
            <AlertTitle className="col-start-auto">
              {hasFailures ? "Some emails couldn't be delivered" : "Emails are being delivered"}
            </AlertTitle>
            <AlertDescription className="col-start-auto mt-0.5 tabular-nums">
              {hasFailures ? (
                <>
                  {data.deliverySummary.sent24h} sent in the last 24 hours.{" "}
                  <Link
                    href="/app/emails/log?status=FAILED"
                    className="font-medium underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {data.deliverySummary.failed24h} couldn&apos;t be delivered: see why
                  </Link>
                </>
              ) : (
                data.deliverySummary.message
              )}
            </AlertDescription>
          </div>
        </div>
        <Badge
          tone={hasFailures ? "warning" : "success"}
          className="shrink-0 bg-card uppercase tracking-wide text-[11px] font-bold"
        >
          {hasFailures ? "Needs attention" : "Healthy"}
        </Badge>
      </Alert>

      {/* Filter Bar + Search */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter email templates">
          {(
            [
              ["ALL", "All"],
              ["VENDORS", "To vendors"],
              ["STAFF", "To DIEZ staff"],
              ["DRAFT", "Not live yet"],
            ] as Array<[ListFilter, string]>
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <Button
                key={key}
                variant={active ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={active}
                onClick={() => setFilter(key)}
                className={
                  active
                    ? "border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
                    : "text-foreground"
                }
              >
                {label}
                <span className="tabular-nums opacity-75">({countByFilter(key)})</span>
              </Button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 sm:w-64">
            <Input
              type="text"
              inputSize="md"
              startIcon={<Search aria-hidden="true" />}
              placeholder="Filter templates..."
              aria-label="Filter email templates"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <span className="whitespace-nowrap text-xs font-medium text-muted-foreground tabular-nums">
            {totalMatches} {totalMatches === 1 ? "template" : "templates"}
          </span>
        </div>
      </div>

      {totalMatches === 0 ? (
        <Card surface="bordered" className="items-center p-10 text-center">
          <h2 className="text-sm font-semibold text-foreground">No matching email templates</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Clear your filters or search to view all {allEmails.length} email templates.
          </p>
          <Button
            size="sm"
            className="mt-3"
            onClick={() => {
              setFilter("ALL");
              setQuery("");
            }}
          >
            Show all templates
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {data.areas.map((area) => {
            const emails = area.emails.filter(filterMatch);
            if (emails.length === 0) return null;
            return (
              <section
                key={area.areaKey}
                aria-labelledby={`area-${area.areaKey}`}
                className="space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <h2
                    id={`area-${area.areaKey}`}
                    className="text-base font-semibold text-foreground"
                  >
                    {area.areaName}
                  </h2>
                  <Badge tone="neutral" className="rounded-full font-bold tabular-nums text-[11px]">
                    {emails.length}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {emails.map((email) => (
                    <Card
                      key={email.code}
                      padding="sm"
                      surface="bordered"
                      className="h-full justify-between gap-0 bg-card shadow-xs transition-shadow hover:shadow-md"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge
                            tone={
                              email.status === "Off"
                                ? "neutral"
                                : email.status.startsWith("Live")
                                  ? "success"
                                  : "warning"
                            }
                            className="text-[11px] font-bold uppercase tracking-wide"
                          >
                            {email.status}
                          </Badge>
                          {email.isSecurity && (
                            <Badge
                              tone="neutral"
                              className="text-[10px] font-bold uppercase tracking-wide"
                            >
                              <Lock aria-hidden="true" />
                              Security
                            </Badge>
                          )}
                        </div>

                        <div>
                          <Link
                            href={`/app/emails/${encodeURIComponent(email.code)}`}
                            className="block break-words rounded text-sm font-semibold leading-snug text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                          >
                            {email.name}
                          </Link>
                          <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                            {email.trigger}
                          </p>
                        </div>

                        {(email.layoutName || email.differentVersionCount > 0 || email.timingChip) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {email.layoutName && (
                              <Badge tone="neutral" className="text-[11px] font-normal text-foreground">
                                {email.layoutName}
                              </Badge>
                            )}
                            {email.differentVersionCount > 0 && (
                              <Badge tone="info" className="text-[11px] font-normal">
                                {email.differentVersionCount} custom{" "}
                                {email.differentVersionCount === 1 ? "group" : "groups"}
                              </Badge>
                            )}
                            {email.timingChip &&
                              (email.timingChip.canEdit ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 px-2 text-[11px]"
                                  icon={Clock}
                                  onClick={() => {
                                    setChipNotice(null);
                                    setEditingChip(email.timingChip);
                                    setChipDraft(email.timingChip!.value.join(", "));
                                  }}
                                >
                                  {email.timingChip.displayText}
                                </Button>
                              ) : (
                                <Badge tone="neutral" className="text-[11px] font-normal">
                                  <Clock aria-hidden="true" />
                                  {email.timingChip.displayText}
                                </Badge>
                              ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                        <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="truncate font-medium text-foreground/80">
                            {email.who}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {email.languages.length
                              ? email.languages
                                .map((l) => (l === "ar" ? "Arabic" : "English"))
                                .join(", ")
                              : "English"}
                          </span>
                        </div>
                        <Button asChild variant="ghost" size="sm" className="shrink-0">
                          <Link href={`/app/emails/${encodeURIComponent(email.code)}`}>
                            Edit
                          </Link>
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(editingChip)}
        onOpenChange={(open) => {
          if (!open) setEditingChip(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingChip?.label}</DialogTitle>
            <DialogDescription>
              Enter numbers separated by commas ({editingChip?.unit}).
            </DialogDescription>
          </DialogHeader>
          <Input
            type="text"
            inputSize="lg"
            aria-label={editingChip?.label ?? "Timing"}
            value={chipDraft}
            onChange={(e) => setChipDraft(e.target.value)}
            error={chipNotice ?? undefined}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingChip(null)}>
              Cancel
            </Button>
            <Button loading={chipSaving} onClick={() => void saveTiming()}>
              {chipSaving ? "Saving…" : "Save timing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
