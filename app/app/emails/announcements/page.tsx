"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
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

function statusTone(status: string): "success" | "warning" | "neutral" | "danger" {
  if (status === "SENT" || status === "COMPLETED") return "success";
  if (status === "SENDING" || status === "SCHEDULED") return "warning";
  if (status === "CANCELLED") return "danger";
  return "neutral";
}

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
  const progressPct = activeSend
    ? Math.min(100, Math.round(((sentCount + failedCount + skippedCount) / Math.max(1, activeSend.total)) * 100))
    : 0;

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {activeSend && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>
                Sending progress: {STATUS_WORDS[activeSend.status] || activeSend.status}
              </CardTitle>
              <CardDescription>
                {sentCount} sent · {failedCount} couldn&apos;t be delivered · {skippedCount} not sent
              </CardDescription>
            </div>
            {(activeSend.status === "SENDING" || activeSend.status === "SCHEDULED") && (
              <Button variant="destructive" size="sm" onClick={() => void stopSending(activeSend.broadcastId)}>
                Stop sending
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <Progress value={progressPct} aria-label="Announcement sending progress" />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Send an announcement</CardTitle>
            <CardDescription>
              Write your message, choose who gets it, check the count, and send. References are created automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="ann-title"
                label="Title"
                inputSize="lg"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Eid holiday hours"
              />
              <Input
                id="ann-subject"
                label="Subject line"
                inputSize="lg"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Office hours during Eid"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ann-body" className="text-sm font-medium">
                Message
              </Label>
              <Textarea
                id="ann-body"
                rows={6}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder="Write your message here…"
                className="text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ann-audience" className="text-sm font-medium">
                  Who gets it
                </Label>
                <Select
                  value={audienceKind}
                  onValueChange={(v) => {
                    setAudienceKind(v as AudienceOption);
                    setPreview(null);
                  }}
                >
                  <SelectTrigger id="ann-audience" size="lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AUDIENCE_LABELS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ann-when" className="text-sm font-medium">
                  When
                </Label>
                <Select
                  value={whenMode}
                  onValueChange={(v) => setWhenMode(v as "NOW" | "LATER")}
                >
                  <SelectTrigger id="ann-when" size="lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NOW">Send now</SelectItem>
                    <SelectItem value="LATER">Pick a date and time (Dubai, UTC+4)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {audienceKind !== "ALL_VENDORS" && (
              <Input
                id="ann-filter"
                label={selectedAudienceMeta?.hint || "Filter"}
                inputSize="lg"
                description='Click "Count recipients" to confirm the exact people matched before sending.'
                value={audienceFilter}
                onChange={(e) => {
                  setAudienceFilter(e.target.value);
                  setPreview(null);
                }}
              />
            )}

            {whenMode === "LATER" && (
              <Input
                id="ann-date"
                type="datetime-local"
                label="Date and time (Dubai, UTC+4)"
                inputSize="lg"
                description="Always interpreted in Dubai time (UTC+04:00), regardless of your computer clock."
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
              />
            )}

            <p className="text-xs text-muted-foreground">
              Sending speed: 60 a minute (set automatically). Inactive accounts and platform accounts are always left out.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Check and send</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              variant="outline"
              size="lg"
              className="w-full text-sm"
              loading={busy}
              onClick={() => void checkAudience()}
            >
              {busy ? "Counting…" : "Count recipients"}
            </Button>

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

            <Input
              id="ann-confirm"
              label={`Type ${preview ? preview.count : "the count"} to confirm`}
              inputSize="lg"
              inputMode="numeric"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
            />

            <Button
              size="lg"
              className="w-full text-sm"
              disabled={!preview}
              loading={busy}
              onClick={() => void sendAnnouncement()}
            >
              {busy ? "Sending…" : "Send announcement"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2">
          <CardTitle>Earlier announcements</CardTitle>
          <Button variant="outline" size="sm" onClick={() => void loadList()}>
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {listError ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription className="flex w-full flex-wrap items-center justify-between gap-3">
                <span>{listError}</span>
                <Button variant="outline" size="sm" onClick={() => void loadList()}>
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          ) : list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No announcements sent yet.</p>
          ) : (
            <Table scrollLabel="Earlier announcements">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Title</TableHead>
                  <TableHead scope="col">People</TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((a) => (
                  <TableRow key={a.broadcastId}>
                    <TableCell className="whitespace-normal break-words font-medium text-foreground">
                      {a.title}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {a.recipientCount ?? 0}
                    </TableCell>
                    <TableCell>
                      <Badge tone={statusTone(a.status)}>
                        {STATUS_WORDS[a.status] || a.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {(a.status === "SENDING" || a.status === "SCHEDULED") && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => void stopSending(a.broadcastId)}
                        >
                          Stop sending
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
