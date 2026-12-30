"use client";

import * as React from "react";
import { emailApi, hrEmailApi } from "@/lib/api/email";

type AudienceOption =
  | "ALL_VENDORS"
  | "VENDOR_GROUP"
  | "CHOSEN_VENDORS"
  | "DEPARTMENT"
  | "ROLE"
  | "CHOSEN_PEOPLE";

const AUDIENCE_LABELS: Array<{ value: AudienceOption; label: string }> = [
  { value: "ALL_VENDORS", label: "All accredited vendors" },
  { value: "VENDOR_GROUP", label: "Vendors in a group" },
  { value: "CHOSEN_VENDORS", label: "Chosen vendors" },
  { value: "DEPARTMENT", label: "DIEZ staff in a department" },
  { value: "ROLE", label: "People with a role" },
  { value: "CHOSEN_PEOPLE", label: "Chosen people" },
];

const STATUS_WORDS: Record<string, string> = {
  DRAFT: "Changes not live yet",
  SCHEDULED: "Scheduled",
  SENDING: "Sending",
  SENT: "Sent",
  COMPLETED: "Sent",
  CANCELLED: "Stopped",
};

export default function HrAnnouncementsPage() {
  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(1);
  const [list, setList] = React.useState<
    Array<{
      broadcastId: string;
      title: string;
      recipientCount: number | null;
      status: string;
      throttlePerMinute: number;
      scheduledFor: string | null;
    }>
  >([]);

  // Step 1
  const [title, setTitle] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [heading, setHeading] = React.useState("");
  const [bodyText, setBodyText] = React.useState("");

  // Step 2
  const [audienceKind, setAudienceKind] = React.useState<AudienceOption>("ALL_VENDORS");
  const [audienceFilter, setAudienceFilter] = React.useState("");
  const [preview, setPreview] = React.useState<{
    count: number;
    sample: Array<{ userId: string; name: string; maskedEmail: string }>;
  } | null>(null);

  // Step 3
  const [whenMode, setWhenMode] = React.useState<"NOW" | "LATER">("NOW");
  const [scheduledFor, setScheduledFor] = React.useState("");

  // Step 4
  const [confirmText, setConfirmText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [activeSend, setActiveSend] = React.useState<{
    broadcastId: string;
    status: string;
    progress: Record<string, number>;
    total: number;
  } | null>(null);

  const loadList = React.useCallback(async () => {
    try {
      setList(await hrEmailApi.listAnnouncements());
    } catch {
      // Non-fatal
    }
  }, []);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void loadList();
    }, 0);
    return () => clearTimeout(t);
  }, [loadList]);

  const buildAudience = (): Record<string, unknown> => {
    const val = audienceFilter.trim();
    switch (audienceKind) {
      case "ALL_VENDORS":
        return { userTypes: ["VENDOR"] };
      case "VENDOR_GROUP":
        return { userTypes: ["VENDOR"], vendorGroupIds: val ? val.split(",").map((s) => s.trim()).filter(Boolean) : [] };
      case "CHOSEN_VENDORS":
        return { userTypes: ["VENDOR"], vendorIds: val ? val.split(",").map((s) => s.trim()).filter(Boolean) : [] };
      case "DEPARTMENT":
        return { userTypes: ["INTERNAL"], orgUnitIds: val ? val.split(",").map((s) => s.trim()).filter(Boolean) : [] };
      case "ROLE":
        return { roleCodes: val ? val.split(",").map((s) => s.trim()).filter(Boolean) : [] };
      case "CHOSEN_PEOPLE":
        return { userIds: val ? val.split(",").map((s) => s.trim()).filter(Boolean) : [] };
    }
  };

  const checkAudience = async () => {
    setError(null);
    setBusy(true);
    try {
      const p = await emailApi.previewAudience(buildAudience());
      setPreview(p);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not count people.");
    } finally {
      setBusy(false);
    }
  };

  const sendAnnouncement = async () => {
    if (!preview) return;
    if (Number(confirmText) !== preview.count) {
      setError(`Type ${preview.count} to confirm.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await hrEmailApi.createAnnouncement({
        title: title.trim() || "Announcement",
        subject: subject.trim() || title.trim() || "Announcement",
        blocks: [
          { type: "heading", text: heading.trim() || title.trim() || "Announcement" },
          { type: "text", text: bodyText.trim() },
        ],
        audience: buildAudience(),
      });
      const sent = await emailApi.sendBroadcast(created.broadcastId, {
        confirmCount: Number(confirmText),
        throttlePerMinute: 60,
        scheduledFor: whenMode === "LATER" && scheduledFor ? scheduledFor : null,
      });
      setActiveSend({
        broadcastId: created.broadcastId,
        status: sent.status,
        progress: sent.progress || {},
        total: preview.count,
      });
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send announcement.");
    } finally {
      setBusy(false);
    }
  };

  const stopSending = async (id: string) => {
    try {
      const res = await emailApi.cancelBroadcast(id);
      if (activeSend && activeSend.broadcastId === id) {
        setActiveSend({ ...activeSend, status: res.status, progress: res.progress || {} });
      }
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not stop sending.");
    }
  };

  const sentCount = activeSend ? Number(activeSend.progress.SENT || 0) : 0;
  const failedCount = activeSend ? Number(activeSend.progress.FAILED || 0) : 0;
  const skippedCount = activeSend
    ? Number(activeSend.progress.SKIPPED_NOT_ALLOWED || 0) +
      Number(activeSend.progress.SKIPPED_DISABLED || 0) +
      Number(activeSend.progress.CANCELLED || 0)
    : 0;

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <ol className="flex flex-wrap gap-2" aria-label="Announcement steps">
        {[
          [1, "1. What to say"],
          [2, "2. Who gets it"],
          [3, "3. When"],
          [4, "4. Check and send"],
        ].map(([n, label]) => (
          <li key={String(n)}>
            <button
              type="button"
              onClick={() => setStep(n as 1 | 2 | 3 | 4)}
              aria-current={step === n ? "step" : undefined}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                step === n
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              }`}
            >
              {label}
            </button>
          </li>
        ))}
      </ol>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {activeSend && (
        <div className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Sending progress: {STATUS_WORDS[activeSend.status] || activeSend.status}
              </h2>
              <p className="text-xs text-muted-foreground">
                {sentCount} sent · {failedCount} couldn&apos;t be delivered · {skippedCount} not sent
              </p>
            </div>
            {(activeSend.status === "SENDING" || activeSend.status === "SCHEDULED") && (
              <button
                type="button"
                onClick={() => void stopSending(activeSend.broadcastId)}
                className="min-h-11 rounded-md border border-destructive/50 px-4 text-sm font-medium text-destructive hover:bg-destructive/10"
              >
                Stop sending
              </button>
            )}
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={sentCount} aria-valuemin={0} aria-valuemax={Math.max(1, activeSend.total)}>
            <div
              className="h-full bg-primary transition-all"
              style={{
                width: `${Math.min(100, Math.round(((sentCount + failedCount + skippedCount) / Math.max(1, activeSend.total)) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Step panels */}
      <div className="space-y-4 rounded-xl border border-border bg-card p-5">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">What to say</h2>
            <p className="text-xs text-muted-foreground">
              Give your announcement a clear title. Its reference is created automatically.
            </p>
            <div className="space-y-2">
              <label htmlFor="ann-title" className="block text-sm font-medium text-foreground">Title</label>
              <input
                id="ann-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Eid holiday hours"
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="ann-subject" className="block text-sm font-medium text-foreground">Subject line</label>
              <input
                id="ann-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Office hours during Eid"
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="ann-heading" className="block text-sm font-medium text-foreground">Heading</label>
              <input
                id="ann-heading"
                type="text"
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                placeholder="Holiday schedule"
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="ann-body" className="block text-sm font-medium text-foreground">Message</label>
              <textarea
                id="ann-body"
                rows={5}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder="Write your message here…"
                className="w-full rounded-md border border-input bg-background p-3 text-sm text-foreground"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground"
              >
                Next: Who gets it
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Who gets it</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {AUDIENCE_LABELS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={audienceKind === opt.value}
                  onClick={() => {
                    setAudienceKind(opt.value);
                    setPreview(null);
                  }}
                  className={`min-h-11 rounded-md border px-4 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    audienceKind === opt.value
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {audienceKind !== "ALL_VENDORS" && (
              <div className="space-y-1.5">
                <label htmlFor="ann-filter" className="block text-sm font-medium text-foreground">
                  Which ones (comma-separated)
                </label>
                <input
                  id="ann-filter"
                  type="text"
                  value={audienceFilter}
                  onChange={(e) => setAudienceFilter(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                />
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => void checkAudience()}
              className="min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted"
            >
              {busy ? "Counting…" : "Count people"}
            </button>

            {preview && (
              <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
                <p className="text-sm font-semibold text-foreground">
                  {preview.count} {preview.count === 1 ? "person" : "people"} will receive this announcement.
                </p>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {preview.sample.map((s) => (
                    <li key={s.userId}>
                      {s.name} — {s.maskedEmail}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(1)} className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground">
                Back
              </button>
              <button type="button" onClick={() => setStep(3)} className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground">
                Next: When
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">When</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={whenMode === "NOW"}
                onClick={() => setWhenMode("NOW")}
                className={`min-h-11 rounded-md border px-4 text-sm font-medium ${
                  whenMode === "NOW" ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground"
                }`}
              >
                Now
              </button>
              <button
                type="button"
                aria-pressed={whenMode === "LATER"}
                onClick={() => setWhenMode("LATER")}
                className={`min-h-11 rounded-md border px-4 text-sm font-medium ${
                  whenMode === "LATER" ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground"
                }`}
              >
                Pick a date and time (Dubai)
              </button>
            </div>

            {whenMode === "LATER" && (
              <input
                type="datetime-local"
                aria-label="Date and time in Dubai"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            )}

            <p className="text-sm text-muted-foreground">
              Sending speed: 60 a minute (set automatically).
            </p>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(2)} className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground">
                Back
              </button>
              <button type="button" onClick={() => setStep(4)} className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground">
                Next: Check and send
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Check and send</h2>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Title</dt>
                <dd className="font-medium text-foreground">{title || "Not set"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Subject</dt>
                <dd className="font-medium text-foreground">{subject || title || "Not set"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">People</dt>
                <dd className="font-medium text-foreground">
                  {preview ? `${preview.count} people` : "Count people in step 2 first"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">When</dt>
                <dd className="font-medium text-foreground">
                  {whenMode === "NOW" ? "Now" : scheduledFor || "Pick a date in step 3"}
                </dd>
              </div>
            </dl>

            <div className="space-y-1.5">
              <label htmlFor="ann-confirm" className="block text-sm font-medium text-foreground">
                Type {preview ? preview.count : "the count"} to confirm
              </label>
              <input
                id="ann-confirm"
                type="text"
                inputMode="numeric"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                className="min-h-11 w-40 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </div>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(3)} className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground">
                Back
              </button>
              <button
                type="button"
                disabled={busy || !preview}
                onClick={() => void sendAnnouncement()}
                className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Sending…" : "Send announcement"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Previous announcements */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold text-foreground">Earlier announcements</h2>
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">No announcements sent yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4 font-medium">Title</th>
                  <th className="py-2 pr-4 font-medium">People</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {list.map((a) => (
                  <tr key={a.broadcastId}>
                    <td className="py-2.5 pr-4 font-medium text-foreground">{a.title}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">{a.recipientCount ?? 0}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">{STATUS_WORDS[a.status] || a.status}</td>
                    <td className="py-2.5">
                      {(a.status === "SENDING" || a.status === "SCHEDULED") && (
                        <button
                          type="button"
                          onClick={() => void stopSending(a.broadcastId)}
                          className="min-h-9 rounded border border-destructive/50 px-3 text-xs font-medium text-destructive hover:bg-destructive/10"
                        >
                          Stop sending
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
