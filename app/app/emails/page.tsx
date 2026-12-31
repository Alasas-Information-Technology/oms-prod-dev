"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, Clock, Lock } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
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
      <div className="space-y-4" aria-busy="true" aria-label="Loading emails">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-20 rounded-md" />
          <Skeleton className="h-10 w-28 rounded-md" />
          <Skeleton className="h-10 w-28 rounded-md" />
        </div>
        <Skeleton className="h-48 w-full rounded-2xl" />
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
  const totalMatches = data.areas.reduce(
    (sum, a) => sum + a.emails.filter(filterMatch).length,
    0,
  );

  return (
    <div className="space-y-6">
      <Card padding="sm" className="flex-row flex-wrap items-center gap-2.5 text-sm text-foreground">
        <span
          className={`inline-block size-2.5 shrink-0 rounded-full ${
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
                className="rounded font-medium underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {data.deliverySummary.failed24h} couldn&apos;t be delivered: see why
              </Link>
            </>
          ) : (
            data.deliverySummary.message
          )}
        </span>
      </Card>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter emails">
        {(
          [
            ["ALL", "All"],
            ["VENDORS", "To vendors"],
            ["STAFF", "To DIEZ staff"],
            ["DRAFT", "Not live yet"],
          ] as Array<[ListFilter, string]>
        ).map(([key, label]) => (
          <Button
            key={key}
            variant={filter === key ? "default" : "outline"}
            size="lg"
            className="rounded-full text-sm"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {totalMatches === 0 ? (
        <Card className="flex-row flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground">No emails match this filter.</p>
          <Button variant="outline" onClick={() => setFilter("ALL")}>
            Show all
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {data.areas.map((area) => {
            const emails = area.emails.filter(filterMatch);
            if (emails.length === 0) return null;
            return (
              <Card
                key={area.areaKey}
                padding="none"
                className="gap-0 overflow-hidden"
                aria-labelledby={`area-${area.areaKey}`}
              >
                <CardHeader className="border-b border-border/70 bg-muted/30 px-5 py-3.5">
                  <CardTitle id={`area-${area.areaKey}`}>{area.areaName}</CardTitle>
                </CardHeader>

                <ul className="divide-y divide-border/70">
                  {emails.map((email) => (
                    <li
                      key={email.code}
                      className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/20 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/app/emails/${encodeURIComponent(email.code)}`}
                            className="break-words rounded text-sm font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                          >
                            {email.name}
                          </Link>
                          {email.isSecurity && (
                            <Badge tone="neutral">
                              <Lock aria-hidden="true" />
                              Always on for security
                            </Badge>
                          )}
                          <Badge
                            tone={
                              email.status === "Off"
                                ? "neutral"
                                : email.status.startsWith("Live")
                                  ? "success"
                                  : "warning"
                            }
                          >
                            {email.status}
                          </Badge>
                        </div>

                        <p className="break-words text-xs text-muted-foreground">
                          {email.trigger}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                          <span>{email.who}</span>
                          <span>
                            {email.languages.length
                              ? email.languages.map((l) => (l === "ar" ? "Arabic" : "English")).join(", ")
                              : "English"}
                          </span>
                          {email.layoutName && (
                            <Badge tone="neutral" className="text-[11px] font-normal text-foreground">
                              Brand style: {email.layoutName}
                            </Badge>
                          )}
                          {email.differentVersionCount > 0 && (
                            <span>
                              {email.differentVersionCount} custom{" "}
                              {email.differentVersionCount === 1 ? "group" : "groups"}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {email.timingChip &&
                          (email.timingChip.canEdit ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="min-h-11 rounded-full"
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
                            <Badge tone="neutral" className="min-h-11 rounded-full px-3 font-normal">
                              <Clock aria-hidden="true" />
                              <span>{email.timingChip.displayText}</span>
                              {email.timingChip.readOnlyHint && (
                                <span className="ms-1 text-[11px] italic">
                                  ({email.timingChip.readOnlyHint})
                                </span>
                              )}
                            </Badge>
                          ))}

                        <Button asChild variant="outline" size="lg" className="text-sm">
                          <Link href={`/app/emails/${encodeURIComponent(email.code)}`}>
                            Edit
                          </Link>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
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
