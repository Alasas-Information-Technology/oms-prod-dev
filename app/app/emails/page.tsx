"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, Lock, Mail, Megaphone, Palette } from "lucide-react";
import {
  hrEmailApi,
  type HrEmailMap,
  type HrTimingChip,
} from "@/lib/api/email";

type MapFilter = "ALL" | "VENDORS" | "STAFF" | "DRAFT";

export default function HrEmailMapPage() {
  const [data, setData] = React.useState<HrEmailMap | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<MapFilter>("ALL");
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

  const openTiming = (chip: HrTimingChip) => {
    setChipNotice(null);
    setEditingChip(chip);
    setChipDraft(chip.value.join(", "));
  };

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
      <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-10 text-sm text-muted-foreground" aria-busy="true">
        Loading email map…
      </div>
    );
  }

  const filterMatch = (e: HrEmailMap["areas"][number]["emails"][number]) => {
    if (filter === "VENDORS") return e.who === "To vendors";
    if (filter === "STAFF") return e.who === "To DIEZ staff";
    if (filter === "DRAFT") return e.status !== "Live";
    return true;
  };

  const hasFailures = data.deliverySummary.failed24h > 0;

  return (
    <div className="space-y-6">
      {/* Delivery bar + quick actions */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-sm text-foreground">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              hasFailures ? "bg-amber-500" : "bg-emerald-500"
            }`}
            aria-hidden="true"
          />
          <span>
            {hasFailures ? (
              <>
                {data.deliverySummary.sent24h} sent in the last 24 hours.{" "}
                <Link
                  href="/app/emails/log?status=FAILED"
                  className="font-medium underline underline-offset-4 hover:text-primary"
                >
                  {data.deliverySummary.failed24h} couldn&apos;t be delivered: see why
                </Link>
              </>
            ) : (
              data.deliverySummary.message
            )}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/app/emails/brand"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Palette className="h-4 w-4" aria-hidden="true" />
            Brand and look
          </Link>
          <Link
            href="/app/emails/announcements"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Megaphone className="h-4 w-4" aria-hidden="true" />
            Send an announcement
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter emails">
        {(
          [
            ["ALL", "All"],
            ["VENDORS", "To vendors"],
            ["STAFF", "To DIEZ staff"],
            ["DRAFT", "Not live yet"],
          ] as Array<[MapFilter, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              filter === key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Area sections */}
      <div className="space-y-6">
        {data.areas.map((area) => {
          const emails = area.emails.filter(filterMatch);
          if (emails.length === 0) return null;
          return (
            <section
              key={area.areaKey}
              aria-labelledby={`area-${area.areaKey}`}
              className="rounded-xl border border-border bg-card p-5"
            >
              <h2
                id={`area-${area.areaKey}`}
                className="mb-4 text-lg font-semibold text-foreground"
              >
                {area.areaName}
              </h2>

              <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-stretch">
                {emails.map((email, idx) => (
                  <React.Fragment key={email.code}>
                    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                      {idx > 0 && email.previousCode && (
                        <div className="flex items-center justify-center text-muted-foreground lg:px-1">
                          <ArrowRight className="h-4 w-4 rotate-90 lg:rotate-0" aria-hidden="true" />
                        </div>
                      )}

                      {email.timingChip && (
                        <div className="flex flex-col items-start gap-1">
                          {email.timingChip.canEdit ? (
                            <button
                              type="button"
                              onClick={() => openTiming(email.timingChip!)}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {email.timingChip.displayText}
                            </button>
                          ) : (
                            <span
                              title={email.timingChip.readOnlyHint ?? undefined}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-muted/30 px-3 text-xs text-muted-foreground"
                            >
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{email.timingChip.displayText}</span>
                              {email.timingChip.readOnlyHint && (
                                <span className="ml-1 text-[11px] italic">
                                  ({email.timingChip.readOnlyHint})
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                      )}

                      <Link
                        href={`/app/emails/${encodeURIComponent(email.code)}`}
                        className="group flex min-w-0 flex-1 flex-col justify-between gap-3 rounded-lg border border-border bg-background p-4 transition-colors hover:border-primary/60 hover:bg-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-w-[260px] lg:w-[270px] lg:flex-none"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                              <Mail className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="flex items-center gap-1.5">
                              {email.isSecurity && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground"
                                  title="Always on for security"
                                >
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  Security
                                </span>
                              )}
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                  email.status === "Off"
                                    ? "bg-muted text-muted-foreground"
                                    : email.status.startsWith("Live")
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                                }`}
                              >
                                {email.status}
                              </span>
                            </div>
                          </div>

                          <h3 className="text-sm font-semibold text-foreground group-hover:text-primary">
                            {email.name}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {email.trigger}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-2 text-[11px] text-muted-foreground">
                          <span>{email.who}</span>
                          <span>
                            {email.languages.length
                              ? email.languages.map((l) => (l === "ar" ? "Arabic" : "English")).join(", ")
                              : "English"}
                          </span>
                          {email.differentVersionCount > 0 && (
                            <span>
                              {email.differentVersionCount} different{" "}
                              {email.differentVersionCount === 1 ? "email" : "emails"}
                            </span>
                          )}
                        </div>
                      </Link>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Timing chip editor dialog */}
      {editingChip && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="timing-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-lg">
            <h2 id="timing-dialog-title" className="text-lg font-semibold text-foreground">
              {editingChip.label}
            </h2>
            <p className="text-sm text-muted-foreground">
              Enter numbers separated by commas ({editingChip.unit}).
            </p>
            <input
              type="text"
              aria-label={editingChip.label}
              value={chipDraft}
              onChange={(e) => setChipDraft(e.target.value)}
              className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
            {chipNotice && (
              <p role="alert" className="text-xs text-destructive">
                {chipNotice}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingChip(null)}
                className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={chipSaving}
                onClick={() => void saveTiming()}
                className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                {chipSaving ? "Saving…" : "Save timing"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
