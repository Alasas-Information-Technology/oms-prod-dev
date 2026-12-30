"use client";

import * as React from "react";
import { emailApi, type MailTemplateSummary } from "@/lib/api/email";

export default function PlatformEmailBroadcastsPage() {
  const [broadcasts, setBroadcasts] = React.useState<Array<{
    broadcastId: string;
    title: string;
    templateCode: string;
    recipientCount: number | null;
    status: string;
    throttlePerMinute: number;
    scheduledFor: string | null;
  }>>([]);
  const [templates, setTemplates] = React.useState<MailTemplateSummary[]>([]);
  const [title, setTitle] = React.useState("");
  const [templateId, setTemplateId] = React.useState("");
  const [roleCodes, setRoleCodes] = React.useState("");
  const [throttle, setThrottle] = React.useState(60);
  const [scheduledFor, setScheduledFor] = React.useState("");
  const [preview, setPreview] = React.useState<{ count: number; sample: Array<{ userId: string; name: string; maskedEmail: string }> } | null>(null);
  const [confirmCount, setConfirmCount] = React.useState("");
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    Promise.all([emailApi.listBroadcasts(), emailApi.listTemplates("BROADCAST")])
      .then(([b, t]) => {
        setBroadcasts(b);
        setTemplates(t);
        if (!templateId && t[0]) setTemplateId(t[0].templateId);
      })
      .catch((e: Error) => setError(e.message));
  }, [templateId]);

  React.useEffect(() => {
    load();
  }, [load]);

  const audience = () => ({
    roleCodes: roleCodes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  });

  const handlePreview = async () => {
    setError(null);
    try {
      setPreview(await emailApi.previewAudience(audience()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not preview audience.");
    }
  };

  const handleCreateAndSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    try {
      const bc = await emailApi.createBroadcast({
        title,
        templateId,
        audience: audience(),
        throttlePerMinute: throttle,
        scheduledFor: scheduledFor || null,
      });
      await emailApi.sendBroadcast(bc.broadcastId, {
        confirmCount: Number(confirmCount),
        throttlePerMinute: throttle,
        scheduledFor: scheduledFor || null,
      });
      setStatus("Broadcast queued.");
      setTitle("");
      setConfirmCount("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send broadcast.");
    }
  };

  return (
    <div className="space-y-6">
      {status && <div role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-foreground">{status}</div>}
      {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      <form onSubmit={handleCreateAndSend} className="space-y-4 rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">New broadcast</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <input
            aria-label="Broadcast title"
            placeholder="Title (e.g. Monthly update)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <select
            aria-label="Broadcast template"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            required
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="">Select broadcast template</option>
            {templates.map((t) => (
              <option key={t.templateId} value={t.templateId}>{t.name} ({t.code})</option>
            ))}
          </select>
          <input
            aria-label="Role codes"
            placeholder="Audience role codes (comma separated)"
            value={roleCodes}
            onChange={(e) => setRoleCodes(e.target.value)}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <input
            aria-label="Throttle per minute"
            type="number"
            min={1}
            max={600}
            value={throttle}
            onChange={(e) => setThrottle(Number(e.target.value))}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <input
            aria-label="Schedule time (Dubai)"
            type="datetime-local"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <div className="flex gap-2">
            <button type="button" onClick={handlePreview} className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground">
              Preview count
            </button>
          </div>
        </div>

        {preview && (
          <div className="rounded-md border border-border bg-muted/50 p-3 text-sm">
            <p className="font-medium text-foreground">Eligible recipients: {preview.count}</p>
            <p className="text-xs text-muted-foreground">Inactive users, platform accounts, and users without an email address are excluded.</p>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {preview.sample.map((s) => (
                <li key={s.userId}>{s.name} ({s.maskedEmail})</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <input
            aria-label="Confirm recipient count"
            type="number"
            placeholder="Type recipient count to confirm"
            value={confirmCount}
            onChange={(e) => setConfirmCount(e.target.value)}
            required
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <button type="submit" className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
            Send broadcast
          </button>
        </div>
      </form>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">Broadcasts</h2>
        {broadcasts.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No broadcasts yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Template</th>
                  <th className="py-2 pr-4">Recipients</th>
                  <th className="py-2 pr-4">Throttle</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {broadcasts.map((b) => (
                  <tr key={b.broadcastId} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4 font-medium text-foreground">{b.title}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{b.templateCode}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{b.recipientCount ?? 0}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{b.throttlePerMinute}/min</td>
                    <td className="py-2 pr-4 text-muted-foreground">{b.status}</td>
                    <td className="py-2 text-right">
                      {(b.status === "SENDING" || b.status === "SCHEDULED") && (
                        <button
                          type="button"
                          onClick={() => emailApi.cancelBroadcast(b.broadcastId).then(load)}
                          className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
