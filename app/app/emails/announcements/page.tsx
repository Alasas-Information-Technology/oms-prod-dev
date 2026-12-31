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

const AUDIENCE_LABELS: Array<{ value: AudienceOption; label: string; hint?: string }> = [
  { value: "ALL_VENDORS", label: "All accredited vendors" },
  { value: "VENDOR_GROUP", label: "Vendors in a group", hint: "Enter group ID(s), comma-separated" },
  { value: "CHOSEN_VENDORS", label: "Chosen vendors", hint: "Enter vendor ID(s), comma-separated" },
  { value: "DEPARTMENT", label: "DIEZ staff in a department", hint: "Enter department ID(s), comma-separated" },
  { value: "ROLE", label: "People with a role", hint: "e.g. HR, FINANCE_APPROVER" },
  { value: "CHOSEN_PEOPLE", label: "Chosen people", hint: "Enter user ID(s), comma-separated" },
];

const STATUS_WORDS: Record<string, string> = {
  DRAFT: "Changes not live yet",
  SCHEDULED: "Scheduled",
  SENDING: "Sending",
  SENT: "Sent",
  COMPLETED: "Sent",
  CANCELLED: "Stopped",
};

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

function toDubaiIso(localDateTime: string): string | null {
  if (!localDateTime) return null;
  // Dubai is UTC+04:00 year-round (no DST).
  const withOffset = localDateTime.length === 16 ? `${localDateTime}:00+04:00` : `${localDateTime}+04:00`;
  const d = new Date(withOffset);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export default function HrAnnouncementsPage() {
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
  const [listError, setListError] = React.useState<string | null>(null);

  const [title, setTitle] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [bodyText, setBodyText] = React.useState("");
  const [audienceKind, setAudienceKind] = React.useState<AudienceOption>("ALL_VENDORS");
  const [audienceFilter, setAudienceFilter] = React.useState("");
  const [whenMode, setWhenMode] = React.useState<"NOW" | "LATER">("NOW");
  const [scheduledFor, setScheduledFor] = React.useState("");
  const [preview, setPreview] = React.useState<{
    count: number;
    sample: Array<{ userId: string; name: string; maskedEmail: string }>;
  } | null>(null);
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
    setListError(null);
    try {
      setList(await hrEmailApi.listAnnouncements());
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Could not load earlier announcements.");
    }
  }, []);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void loadList();
    }, 0);
    return () => clearTimeout(t);
  }, [loadList]);

  // Poll announcement list while an active send is in flight.
  React.useEffect(() => {
    if (!activeSend || (activeSend.status !== "SENDING" && activeSend.status !== "SCHEDULED")) {
      return;
    }
    const iv = setInterval(() => {
      void loadList();
    }, 5000);
    return () => clearInterval(iv);
  }, [activeSend, loadList]);

  const buildAudience = (): Record<string, unknown> => {
    const vals = audienceFilter
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    switch (audienceKind) {
      case "ALL_VENDORS":
        return { userTypes: ["VENDOR"] };
      case "VENDOR_GROUP":
        return { userTypes: ["VENDOR"], vendorGroupIds: vals };
      case "CHOSEN_VENDORS":
        return { userTypes: ["VENDOR"], vendorIds: vals };
      case "DEPARTMENT":
        return { userTypes: ["INTERNAL"], orgUnitIds: vals };
      case "ROLE":
        return { roleCodes: vals };
      case "CHOSEN_PEOPLE":
        return { userIds: vals };
    }
  };

  const checkAudience = async () => {
    setError(null);
    setBusy(true);
    try {
      setPreview(await emailApi.previewAudience(buildAudience()));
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
    const scheduleIso = whenMode === "LATER" ? toDubaiIso(scheduledFor) : null;
    if (whenMode === "LATER" && !scheduleIso) {
      setError("Pick a valid Dubai date and time before sending.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await hrEmailApi.createAnnouncement({
        title: title.trim() || "Announcement",
        subject: subject.trim() || title.trim() || "Announcement",
        blocks: [
          { type: "heading", text: title.trim() || "Announcement" },
          { type: "text", text: bodyText.trim() },
        ],
        audience: buildAudience(),
      });
      const sent = await emailApi.sendBroadcast(created.broadcastId, {
        confirmCount: Number(confirmText),
        throttlePerMinute: 60,
        scheduledFor: scheduleIso,
      });
      setActiveSend({
        broadcastId: created.broadcastId,
        status: sent.status,
        progress: sent.progress || {},
        total: preview.count,
      });
      setConfirmText("");
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send announcement.");
    } finally {
      setBusy(false);
    }
  };

  const stopSending = async (id: string) => {
    setError(null);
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

  const selectedAudienceMeta = AUDIENCE_LABELS.find((a) => a.value === audienceKind);
  const sentCount = activeSend ? Number(activeSend.progress.SENT || 0) : 0;
  const failedCount = activeSend ? Number(activeSend.progress.FAILED || 0) : 0;
  const skippedCount = activeSend
    ? Number(activeSend.progress.SKIPPED_NOT_ALLOWED || 0) +
      Number(activeSend.progress.SKIPPED_DISABLED || 0) +
      Number(activeSend.progress.CANCELLED || 0)
    : 0;

  return (
    <div className="space-y-6">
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
                className={`min-h-11 rounded-md border border-destructive/50 px-4 text-sm font-medium text-destructive hover:bg-destructive/10 ${FOCUS}`}
              >
                Stop sending
              </button>
            )}
          </div>
          <div
            className="h-3 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={sentCount}
            aria-valuemin={0}
            aria-valuemax={Math.max(1, activeSend.total)}
          >
            <div
              className="h-full bg-primary transition-all"
              style={{
                width: `${Math.min(100, Math.round(((sentCount + failedCount + skippedCount) / Math.max(1, activeSend.total)) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold text-foreground">Send an announcement</h2>
          <p className="text-xs text-muted-foreground">
            Write your message, choose who gets it, check the count, and send. References are created automatically.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ann-title" className="block text-sm font-medium text-foreground">
                Title
              </label>
              <input
                id="ann-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Eid holiday hours"
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ann-subject" className="block text-sm font-medium text-foreground">
                Subject line
              </label>
              <input
                id="ann-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Office hours during Eid"
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ann-body" className="block text-sm font-medium text-foreground">
              Message
            </label>
            <textarea
              id="ann-body"
              rows={6}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="Write your message here…"
              className={`w-full rounded-md border border-input bg-background p-3 text-sm text-foreground ${FOCUS}`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ann-audience" className="block text-sm font-medium text-foreground">
                Who gets it
              </label>
              <select
                id="ann-audience"
                value={audienceKind}
                onChange={(e) => {
                  setAudienceKind(e.target.value as AudienceOption);
                  setPreview(null);
                }}
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              >
                {AUDIENCE_LABELS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ann-when" className="block text-sm font-medium text-foreground">
                When
              </label>
              <select
                id="ann-when"
                value={whenMode}
                onChange={(e) => setWhenMode(e.target.value as "NOW" | "LATER")}
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              >
                <option value="NOW">Send now</option>
                <option value="LATER">Pick a date and time (Dubai, UTC+4)</option>
              </select>
            </div>
          </div>

          {audienceKind !== "ALL_VENDORS" && (
            <div className="space-y-1.5">
              <label htmlFor="ann-filter" className="block text-sm font-medium text-foreground">
                {selectedAudienceMeta?.hint || "Filter"}
              </label>
              <input
                id="ann-filter"
                type="text"
                aria-describedby="ann-filter-help"
                value={audienceFilter}
                onChange={(e) => {
                  setAudienceFilter(e.target.value);
                  setPreview(null);
                }}
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
              <p id="ann-filter-help" className="text-[11px] text-muted-foreground">
                Click &ldquo;Count recipients&rdquo; to confirm the exact people matched before sending.
              </p>
            </div>
          )}

          {whenMode === "LATER" && (
            <div className="space-y-1.5">
              <label htmlFor="ann-date" className="block text-sm font-medium text-foreground">
                Date and time (Dubai, UTC+4)
              </label>
              <input
                id="ann-date"
                type="datetime-local"
                aria-describedby="ann-date-help"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className={`min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
              <p id="ann-date-help" className="text-[11px] text-muted-foreground">
                Always interpreted in Dubai time (UTC+04:00), regardless of your computer clock.
              </p>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Sending speed: 60 a minute (set automatically). Inactive accounts and platform accounts are always left out.
          </p>
        </div>

        <aside className="space-y-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">Check and send</h2>

          <button
            type="button"
            disabled={busy}
            onClick={() => void checkAudience()}
            className={`min-h-11 w-full rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50 ${FOCUS}`}
          >
            {busy ? "Counting…" : "Count recipients"}
          </button>

          {preview ? (
            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-sm font-semibold text-foreground">
                {preview.count} {preview.count === 1 ? "person" : "people"} will get this email.
              </p>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {preview.sample.map((s) => (
                  <li key={s.userId} className="break-all">
                    {s.name} — {s.maskedEmail}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Click &ldquo;Count recipients&rdquo; to preview who will receive this email before sending.
            </p>
          )}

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
              className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
            />
          </div>

          <button
            type="button"
            disabled={busy || !preview}
            onClick={() => void sendAnnouncement()}
            className={`min-h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 ${FOCUS}`}
          >
            {busy ? "Sending…" : "Send announcement"}
          </button>
        </aside>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">Earlier announcements</h2>
          <button
            type="button"
            onClick={() => void loadList()}
            className={`min-h-10 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
          >
            Refresh
          </button>
        </div>

        {listError ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <span>{listError}</span>
            <button
              type="button"
              onClick={() => void loadList()}
              className={`min-h-10 rounded-md border border-destructive/40 bg-background px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
            >
              Retry
            </button>
          </div>
        ) : list.length === 0 ? (
          <p className="text-sm text-muted-foreground">No announcements sent yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="py-2 pe-4 font-medium">Title</th>
                  <th scope="col" className="py-2 pe-4 font-medium">People</th>
                  <th scope="col" className="py-2 pe-4 font-medium">Status</th>
                  <th scope="col" className="py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {list.map((a) => (
                  <tr key={a.broadcastId}>
                    <td className="break-words py-2.5 pe-4 font-medium text-foreground">{a.title}</td>
                    <td className="py-2.5 pe-4 text-muted-foreground tabular-nums">{a.recipientCount ?? 0}</td>
                    <td className="py-2.5 pe-4 text-muted-foreground">{STATUS_WORDS[a.status] || a.status}</td>
                    <td className="py-2.5">
                      {(a.status === "SENDING" || a.status === "SCHEDULED") && (
                        <button
                          type="button"
                          onClick={() => void stopSending(a.broadcastId)}
                          className={`min-h-11 rounded border border-destructive/50 px-3 text-xs font-medium text-destructive hover:bg-destructive/10 ${FOCUS}`}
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
