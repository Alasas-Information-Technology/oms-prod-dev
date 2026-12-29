"use client";

import * as React from "react";
import { AlertTriangle, ExternalLink, Pencil, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { usePageBar } from "@/components/ui/layouts/page-bar-context";
import { SettingsHeading } from "@/components/oms/settings/SettingsWorkspace";
import {
  FestivalApiError,
  listAdminFestivals,
  updateAdminFestival,
  type AdminFestival,
  type UpdateAdminFestivalPayload,
} from "@/lib/festival/admin-api";
import { checkFestivalColour } from "@/lib/festival/colour";

type StatusLabel = "Showing now" | "Scheduled" | "Off" | "Needs dates";

function getDubaiTodayIso(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function getFestivalStatus(f: AdminFestival, todayIso: string): StatusLabel {
  if (!f.startsOn || !f.endsOn) return "Needs dates";
  if (!f.isEnabled) return "Off";
  if (!f.repeatsYearly) {
    return todayIso >= f.startsOn && todayIso <= f.endsOn ? "Showing now" : "Scheduled";
  }
  const tMd = todayIso.slice(5);
  const sMd = f.startsOn.slice(5);
  const eMd = f.endsOn.slice(5);
  const active = sMd <= eMd ? tMd >= sMd && tMd <= eMd : tMd >= sMd || tMd <= eMd;
  return active ? "Showing now" : "Scheduled";
}

function formatDateRange(f: AdminFestival): string {
  if (!f.startsOn || !f.endsOn) return "No dates set";
  return `${f.startsOn} to ${f.endsOn}${f.repeatsYearly ? " (every year)" : ""}`;
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return "not yet saved";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString("en-GB", {
    timeZone: "Asia/Dubai",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toPayload(f: AdminFestival): UpdateAdminFestivalPayload {
  return {
    isEnabled: f.isEnabled,
    startsOn: f.startsOn,
    endsOn: f.endsOn,
    repeatsYearly: f.repeatsYearly,
    greetingEn: f.greetingEn,
    greetingAr: f.greetingAr,
    showOnLogin: f.showOnLogin,
    showOnVendor: f.showOnVendor,
    motionAllowed: f.motionAllowed,
    priority: f.priority,
    primaryColor: f.primaryColor,
    onPrimaryColor: f.onPrimaryColor ?? null,
    rowVer: f.rowVer,
  };
}

function mapFieldErrors(messages: string[]): {
  dates?: string;
  greeting?: string;
  colour?: string;
  other: string[];
} {
  const result: { dates?: string; greeting?: string; colour?: string; other: string[] } = {
    other: [],
  };
  for (const msg of messages) {
    const low = msg.toLowerCase();
    if (low.includes("colour") || low.includes("color") || low.includes("hex") || low.includes("text on this")) {
      result.colour = result.colour ? `${result.colour} ${msg}` : msg;
    } else if (low.includes("date") || low.includes("60 days")) {
      result.dates = result.dates ? `${result.dates} ${msg}` : msg;
    } else if (low.includes("greeting")) {
      result.greeting = msg;
    } else {
      result.other.push(msg);
    }
  }
  return result;
}

export function FestivalThemesPage() {
  const { setCustomCrumbs } = usePageBar();
  const [festivals, setFestivals] = React.useState<AdminFestival[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [togglingCode, setTogglingCode] = React.useState<string | null>(null);

  // Two copies of the selected row: saved (server truth) and edited (draft).
  const [saved, setSaved] = React.useState<AdminFestival | null>(null);
  const [edited, setEdited] = React.useState<AdminFestival | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [conflictBanner, setConflictBanner] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<{
    priority?: string;
    dates?: string;
    greeting?: string;
    colour?: string;
    other: string[];
  }>({ other: [] });

  const todayIso = React.useMemo(() => getDubaiTodayIso(), []);

  React.useEffect(() => {
    setCustomCrumbs([
      { label: "Administration", href: "/app/administration" },
      { label: "Festival themes", isCurrent: true },
    ]);
    return () => setCustomCrumbs(null);
  }, [setCustomCrumbs]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const items = await listAdminFestivals();
      setFestivals(items);
      return items;
    } catch (err) {
      const msg = err instanceof FestivalApiError ? err.message : "Could not load festival themes.";
      setLoadError(msg);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    listAdminFestivals(controller.signal)
      .then(items => { if (!controller.signal.aborted) setFestivals(items); })
      .catch(err => { if (!controller.signal.aborted) setLoadError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const [palette, setPalette] = React.useState<{ dark: string; white: string; primary: string }>();
  const sample = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLElement | null>(null);
  const sheet = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const alert = sheet.current?.querySelector<HTMLElement>('[role="alert"]');
    if (alert) {
      alert.tabIndex = -1;
      alert.focus();
      alert.scrollIntoView({ block: "center" });
    }
  }, [conflictBanner, fieldErrors]);

  const openEdit = (f: AdminFestival) => {
    if (sample.current) {
      const tokens = getComputedStyle(sample.current);
      setPalette({
        dark: tokens.getPropertyValue("--fest-label-dark").trim(),
        white: tokens.getPropertyValue("--fest-label-white").trim(),
        primary: tokens.getPropertyValue("--primary").trim(),
      });
    }
    trigger.current = document.activeElement as HTMLElement;
    setSaved({ ...f });
    setEdited({ ...f });
    setConflictBanner(null);
    setFieldErrors({ other: [] });
  };

  const closeEdit = () => {
    if (saving || (JSON.stringify(saved) !== JSON.stringify(edited) &&
      !window.confirm("Discard unsaved changes?"))) return;
    setSaved(null);
    setEdited(null);
    setConflictBanner(null);
    setFieldErrors({ other: [] });
  };

  const handleToggleEnabled = async (f: AdminFestival, next: boolean) => {
    if (next && (!f.startsOn || !f.endsOn)) {
      openEdit(f);
      setEdited({ ...f, isEnabled: true });
      setFieldErrors({
        dates: "Set start and end dates before switching this festival on.",
        other: [],
      });
      return;
    }
    setTogglingCode(f.code);
    try {
      const updated = await updateAdminFestival(f.code, {
        ...toPayload(f),
        isEnabled: next,
      });
      setFestivals((prev) => prev.map((item) => (item.code === updated.code ? updated : item)));
      toast.success(`${updated.displayName} switched ${next ? "on" : "off"}.`);
    } catch (err) {
      if (err instanceof FestivalApiError && err.status === 409) {
        toast.error(err.message);
        void load();
      } else {
        toast.error(err instanceof Error ? err.message : "Could not update festival theme.");
      }
    } finally {
      setTogglingCode(null);
    }
  };

  const handleSave = async () => {
    if (!edited || !saved) return;
    if (!Number.isInteger(edited.priority) || edited.priority < 0) {
      setFieldErrors({ priority: "Enter a whole number of zero or more.", other: [] });
      return;
    }
    setSaving(true);
    setConflictBanner(null);
    setFieldErrors({ other: [] });

    try {
      const updated = await updateAdminFestival(edited.code, toPayload(edited));
      setFestivals((prev) => prev.map((item) => (item.code === updated.code ? updated : item)));
      setSaved({ ...updated });
      setEdited({ ...updated });
      toast.success(`${updated.displayName} saved.`);
    } catch (err) {
      if (err instanceof FestivalApiError) {
        if (err.status === 409 || err.code === "FESTIVAL_CHANGED") {
          setConflictBanner(
            err.message || "Someone else saved this festival theme first. Reload to see their changes.",
          );
        } else if (err.status === 422 || err.code === "FESTIVAL_INVALID") {
          setFieldErrors(mapFieldErrors(err.details.length ? err.details : [err.message]));
        } else {
          toast.error(err.message);
        }
      } else {
        toast.error("Could not save festival theme.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReloadAfterConflict = async () => {
    if (!edited) return;
    const items = await load();
    const fresh = items.find((item) => item.code === edited.code);
    if (fresh) {
      setSaved({ ...fresh });
      setEdited({ ...fresh });
      setConflictBanner(null);
      setFieldErrors({ other: [] });
    }
  };

  const winner = festivals.filter(f => getFestivalStatus(f, todayIso) === "Showing now")
    .sort((a, b) => a.priority - b.priority)[0];
  const colourCheck = palette && edited?.primaryColor
    ? checkFestivalColour(edited.primaryColor, palette.dark, palette.white, edited.onPrimaryColor)
    : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div hidden ref={sample} data-festival="colour-sample" />
      <SettingsHeading
        title="Festival themes"
        description="Schedule seasonal decorations, greetings, and optional primary colours. Changes apply in Asia/Dubai time."
      />

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : loadError ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {loadError}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="divide-y divide-border">
            {festivals.map((f) => {
              const status = getFestivalStatus(f, todayIso) === "Showing now" && f !== winner
                ? "Scheduled" : getFestivalStatus(f, todayIso);
              return (
                <div
                  key={f.code}
                  data-testid={`festival-row-${f.code}`}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">{f.displayName}</h2>
                      <Badge tone={status === "Showing now" ? "success" : status === "Scheduled" ? "info" : "neutral"}>{status}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{formatDateRange(f)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex min-h-11 items-center gap-2">
                      <Switch className="after:absolute after:-inset-x-1.5 after:-inset-y-3.5"
                        checked={f.isEnabled}
                        disabled={Boolean(togglingCode)}
                        onCheckedChange={(checked) => void handleToggleEnabled(f, checked)}
                        aria-label={`Toggle ${f.displayName}`}
                      />
                      <span className="text-sm text-muted-foreground">
                        {f.isEnabled ? "On" : "Off"}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={Boolean(togglingCode)}
                      onClick={() => openEdit(f)}
                      className="min-h-11 gap-2"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      Edit
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Sheet open={Boolean(edited)} onOpenChange={(open) => { if (!open) closeEdit(); }}>
        <SheetContent
          ref={sheet}
          onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus(); }}
          side="right"
          className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl motion-reduce:animate-none motion-reduce:transition-none"
        >
          {edited && saved && (
            <>
              <SheetHeader className="border-b border-border px-6 py-4">
                <SheetTitle>Edit {edited.displayName}</SheetTitle>
                <SheetDescription>
                  {saved.updatedBy
                    ? `Last saved by ${saved.updatedBy}, ${formatTimestamp(saved.updatedAt)}`
                    : "Not yet saved since seeding."}
                </SheetDescription>
              </SheetHeader>

              <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
                {conflictBanner && (
                  <div
                    role="alert"
                    data-testid="festival-conflict-banner"
                    className="flex flex-col gap-3 rounded-lg border border-warning/40 bg-warning/10 p-3.5 text-sm text-foreground"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                      <p>{conflictBanner}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleReloadAfterConflict()}
                      className="min-h-11 self-start gap-2"
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      Reload latest
                    </Button>
                  </div>
                )}

                {fieldErrors.other.length > 0 && (
                  <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                    {fieldErrors.other.join(" ")}
                  </div>
                )}

                {/* Dates */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                      Start date
                      <Input
                        type="date"
                        value={edited.startsOn ?? ""}
                        onChange={(e) =>
                          setEdited({ ...edited, startsOn: e.target.value || null })
                        }
                        className="min-h-11"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                      End date
                      <Input
                        type="date"
                        value={edited.endsOn ?? ""}
                        onChange={(e) =>
                          setEdited({ ...edited, endsOn: e.target.value || null })
                        }
                        className="min-h-11"
                      />
                    </label>
                  </div>
                  {fieldErrors.dates && (
                    <p role="alert" className="text-sm text-destructive">
                      {fieldErrors.dates}
                    </p>
                  )}
                  <div className="flex min-h-11 items-center justify-between gap-4">
                    <span className="text-sm font-medium text-foreground">Repeats every year</span>
                    <Switch className="after:absolute after:-inset-x-1.5 after:-inset-y-3.5"
                      checked={edited.repeatsYearly}
                      onCheckedChange={(checked) =>
                        setEdited({ ...edited, repeatsYearly: checked })
                      }
                      aria-label="Repeats every year"
                    />
                  </div>
                </div>

                {/* Greetings & priority */}
                <div className="space-y-3 border-t border-border pt-4">
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                    Greeting (English)
                    <Input
                      value={edited.greetingEn}
                      onChange={(e) => setEdited({ ...edited, greetingEn: e.target.value })}
                      maxLength={120}
                      className="min-h-11"
                    />
                  </label>
                  {fieldErrors.greeting && (
                    <p role="alert" className="text-sm text-destructive">
                      {fieldErrors.greeting}
                    </p>
                  )}
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                    Greeting (Arabic)
                    <Input
                      dir="rtl"
                      value={edited.greetingAr ?? ""}
                      onChange={(e) =>
                        setEdited({ ...edited, greetingAr: e.target.value || null })
                      }
                      maxLength={120}
                      className="min-h-11"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                    Priority (lower number wins overlaps)
                    <Input
                      type="number"
                      min={0}
                      value={edited.priority}
                      onChange={(e) =>
                        setEdited({ ...edited, priority: Number(e.target.value || 0) })
                      }
                      className="min-h-11 max-w-40"
                    />
                  </label>
                </div>

                {fieldErrors.priority && <p role="alert" className="text-sm text-destructive">{fieldErrors.priority}</p>}
                {/* Primary colour + live FT-10 sample */}
                <div className="space-y-3 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="festival-primary-colour"
                      className="text-sm font-medium text-foreground"
                    >
                      Primary colour
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEdited({ ...edited, primaryColor: null });
                        setFieldErrors((prev) => ({ ...prev, colour: undefined }));
                      }}
                      className="min-h-11 text-xs"
                    >
                      Use the app&apos;s normal colour
                    </Button>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      id="festival-primary-colour-picker"
                      type="color"
                      aria-label="Pick primary colour"
                      value={
                        colourCheck?.isHexValid
                          ? colourCheck.primaryColor
                          : palette?.primary
                      }
                      onChange={(e) =>
                        setEdited({
                          ...edited,
                          primaryColor: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-11 w-14 cursor-pointer rounded-lg border border-border bg-card p-1"
                    />
                    <Input
                      id="festival-primary-colour"
                      placeholder="#RRGGBB"
                      aria-invalid={Boolean(fieldErrors.colour)}
                      value={edited.primaryColor ?? ""}
                      onChange={(e) =>
                        setEdited({
                          ...edited,
                          primaryColor: e.target.value
                            ? e.target.value.toUpperCase()
                            : null,
                        })
                      }
                      className="min-h-11 font-mono"
                    />
                  </div>

                  {fieldErrors.colour && (
                    <p
                      role="alert"
                      data-testid="festival-colour-error"
                      className="text-sm text-destructive"
                    >
                      {fieldErrors.colour}
                    </p>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="festival-label-colour"
                      className="text-sm font-medium text-foreground"
                    >
                      Label colour (optional)
                    </label>
                    <Input
                      id="festival-label-colour"
                      placeholder="Auto (e.g. #FFFFFF)"
                      value={edited.onPrimaryColor ?? ""}
                      onChange={(e) =>
                        setEdited({
                          ...edited,
                          onPrimaryColor: e.target.value
                            ? e.target.value.toUpperCase()
                            : null,
                        })
                      }
                      className="min-h-11 font-mono"
                    />
                  </div>

                  {colourCheck && colourCheck.isHexValid && (
                    <div className="space-y-3 rounded-xl border border-border p-3.5">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {["Light", "Dark"].map(surface => (
                          <div key={surface} className={`space-y-2.5 rounded-lg border border-border p-3 ${surface === "Light" ? "bg-white text-slate-900" : "bg-slate-950 text-slate-100"}`}
                            style={{
                              "--fest-primary": colourCheck.primaryColor,
                              "--fest-on-primary": colourCheck.onPrimary,
                              "--fest-primary-text": surface === "Light" ? colourCheck.primaryText : colourCheck.primaryColor,
                            } as React.CSSProperties}
                          >
                            <p className="text-xs font-medium">{surface} surface</p>
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="inline-flex h-9 items-center rounded-md bg-(--fest-primary) px-3 text-xs font-semibold text-(--fest-on-primary)">Button</span>
                              <span className="text-xs font-medium text-(--fest-primary-text) underline">Link</span>
                              <span aria-hidden="true" className="inline-flex h-5 w-9 items-center justify-end rounded-full bg-(--fest-primary) p-0.5">
                                <span className="size-4 rounded-full bg-white" />
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div aria-live="polite" className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">Fill / borders on white (need 3.0:1)</span>
                          <span className={colourCheck.fillPasses ? "font-medium text-success" : "font-medium text-destructive"}>
                            {colourCheck.fillOnWhite.toFixed(2)}:1 — {colourCheck.fillPasses ? "Passes" : "Too light"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">Label {colourCheck.onPrimary} on fill (need 4.5:1)</span>
                          <span className={colourCheck.onPrimaryPasses ? "font-medium text-success" : "font-medium text-warning"}>
                            {colourCheck.onPrimaryRatio.toFixed(2)}:1 — {colourCheck.onPrimaryPasses ? "Passes" : (colourCheck.onPrimaryWarning || "Harder to read: below 4.5:1")}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">Text {colourCheck.primaryText} on white (need 4.5:1)</span>
                          <span className={colourCheck.primaryTextPasses ? "font-medium text-success" : "font-medium text-destructive"}>
                            {colourCheck.primaryTextOnWhite.toFixed(2)}:1 — {colourCheck.primaryTextPasses ? "Passes" : "Too light"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Switches */}
                <div className="space-y-2 border-t border-border pt-4">
                  <div className="flex min-h-11 items-center justify-between gap-4">
                    <span className="text-sm font-medium text-foreground">Show on the login page</span>
                    <Switch className="after:absolute after:-inset-x-1.5 after:-inset-y-3.5"
                      checked={edited.showOnLogin}
                      onCheckedChange={(checked) => setEdited({ ...edited, showOnLogin: checked })}
                      aria-label="Show on the login page"
                    />
                  </div>
                  <div className="flex min-h-11 items-center justify-between gap-4">
                    <span className="text-sm font-medium text-foreground">Show on vendor pages</span>
                    <Switch className="after:absolute after:-inset-x-1.5 after:-inset-y-3.5"
                      checked={edited.showOnVendor}
                      onCheckedChange={(checked) => setEdited({ ...edited, showOnVendor: checked })}
                      aria-label="Show on vendor pages"
                    />
                  </div>
                  <div className="flex min-h-11 items-center justify-between gap-4">
                    <span className="text-sm font-medium text-foreground">Allow motion</span>
                    <Switch className="after:absolute after:-inset-x-1.5 after:-inset-y-3.5"
                      disabled={edited.code === "RAMADAN"}
                      checked={edited.motionAllowed}
                      onCheckedChange={(checked) => setEdited({ ...edited, motionAllowed: checked })}
                      aria-label="Allow motion"
                    />
                  </div>
                </div>
              </div>

              <SheetFooter className="flex flex-row flex-wrap items-center justify-between gap-2 border-t border-border px-6 py-4">
                <Button asChild variant="outline" className="min-h-11 gap-2">
                  <a
                    href={`/app?festival=${encodeURIComponent(edited.code)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="size-4" aria-hidden="true" />
                    Preview
                  </a>
                </Button>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="ghost" onClick={closeEdit} className="min-h-11">
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="min-h-11"
                  >
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
