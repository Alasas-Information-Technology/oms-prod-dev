"use client";

import * as React from "react";
import {
  CheckCircle2,
  MoreHorizontal,
  Plus,
  X,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  emailApi,
  type MailDnsResult,
  type MailRouteRow,
  type MailSender,
} from "@/lib/api/email";

type ProviderKind = "RESEND" | "SMTP" | "GRAPH";

const PROVIDERS: Array<{
  kind: ProviderKind;
  label: string;
  hint: string;
  defaultEnv: string;
}> = [
  { kind: "RESEND", label: "Resend", hint: "HTTPS API key", defaultEnv: "RESEND_API_KEY" },
  { kind: "SMTP", label: "SMTP server", hint: "Host, port & TLS", defaultEnv: "MAIL_SMTP_PASSWORD" },
  { kind: "GRAPH", label: "Microsoft 365", hint: "Graph mailbox", defaultEnv: "MAIL_GRAPH_CLIENT_SECRET" },
];

const DEFAULT_ENVS = new Set(PROVIDERS.map((p) => p.defaultEnv));

const ROUTE_CATEGORIES: Array<{ code: string; label: string }> = [
  { code: "SECURITY", label: "Security & sign-in codes" },
  { code: "INTAKE", label: "Employee data collection" },
  { code: "SOURCING", label: "Asking vendors for CVs" },
  { code: "VENDOR_PORTAL", label: "Vendor documents" },
  { code: "BROADCAST", label: "Announcements" },
];

const DNS_REMEDIATION: Record<"SPF" | "DKIM" | "DMARC", string> = {
  SPF: "Add a TXT record starting with v=spf1 authorizing your provider.",
  DKIM: "Publish the selector CNAME/TXT record provided by your mail service.",
  DMARC: "Add a _dmarc TXT record (e.g. v=DMARC1; p=quarantine;).",
};

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

const providerLabel = (k: string) =>
  k === "RESEND" ? "Resend" : k === "GRAPH" ? "Microsoft 365" : "SMTP";

const emptyForm = (kind: ProviderKind = "RESEND") => ({
  name: "",
  kind,
  fromName: "DIEZ OMS",
  fromAddress: "",
  replyTo: "",
  smtpHost: "",
  smtpPort: 587,
  smtpSecurity: "STARTTLS" as "NONE" | "STARTTLS" | "TLS",
  smtpUsername: "",
  graphTenantId: "",
  graphClientId: "",
  graphMailbox: "",
  secretEnvName: PROVIDERS.find((p) => p.kind === kind)?.defaultEnv ?? "RESEND_API_KEY",
  isDefault: false,
});

export default function PlatformEmailSendersPage() {
  const { user } = useAuth();
  const [senders, setSenders] = React.useState<MailSender[]>([]);
  const [routes, setRoutes] = React.useState<MailRouteRow[]>([]);
  const [dnsState, setDnsState] = React.useState<{ senderId: string; result: MailDnsResult } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busyKey, setBusyKey] = React.useState<string | null>(null);
  const [formMode, setFormMode] = React.useState<"CLOSED" | "ADD" | string>("CLOSED");
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);
  const [confirmPauseId, setConfirmPauseId] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [form, setForm] = React.useState(() => emptyForm("RESEND"));

  const load = React.useCallback(async () => {
    setError(null);
    try {
      const [s, r] = await Promise.all([emailApi.listSenders(), emailApi.listRoutes()]);
      setSenders(s);
      setRoutes(r);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load email senders. Check that the backend service is running and refresh.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  // Escape closes transient UI cleanly.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (openMenuId) setOpenMenuId(null);
      else if (confirmPauseId) setConfirmPauseId(null);
      else if (dnsState) setDnsState(null);
      else if (formMode !== "CLOSED") setFormMode("CLOSED");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMenuId, confirmPauseId, dnsState, formMode]);

  const openEdit = (s: MailSender) => {
    setOpenMenuId(null);
    setError(null);
    setStatus(null);
    setForm({
      name: s.name,
      kind: s.kind,
      fromName: s.fromName,
      fromAddress: s.fromAddress,
      replyTo: s.replyTo ?? "",
      smtpHost: s.smtpHost ?? "",
      smtpPort: s.smtpPort ?? 587,
      smtpSecurity: s.smtpSecurity ?? "STARTTLS",
      smtpUsername: s.smtpUsername ?? "",
      graphTenantId: s.graphTenantId ?? "",
      graphClientId: s.graphClientId ?? "",
      graphMailbox: s.graphMailbox ?? "",
      secretEnvName: s.secretEnvName,
      isDefault: s.isDefault,
    });
    setFormMode(s.senderId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    setBusyKey("form");
    const payload = {
      name: form.name.trim(),
      kind: form.kind,
      fromName: form.fromName.trim() || "DIEZ OMS",
      fromAddress: form.fromAddress.trim(),
      replyTo: form.replyTo.trim() || undefined,
      secretEnvName: form.secretEnvName.trim().toUpperCase(),
      ...(formMode === "ADD" ? { isDefault: form.isDefault } : {}),
      ...(form.kind === "SMTP"
        ? {
            smtpHost: form.smtpHost.trim(),
            smtpPort: Number(form.smtpPort),
            smtpSecurity: form.smtpSecurity,
            smtpUsername: form.smtpUsername.trim() || undefined,
          }
        : {}),
      ...(form.kind === "GRAPH"
        ? {
            graphTenantId: form.graphTenantId.trim(),
            graphClientId: form.graphClientId.trim(),
            graphMailbox: form.graphMailbox.trim(),
          }
        : {}),
    };
    try {
      if (formMode === "ADD") {
        await emailApi.createSender(payload);
        setStatus(`Added sender "${payload.name}".`);
        setForm(emptyForm("RESEND"));
      } else {
        await emailApi.updateSender(formMode, payload);
        setStatus(`Updated sender "${payload.name}".`);
      }
      setFormMode("CLOSED");
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save this sender. Check the highlighted fields and try again.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  const runAction = async (key: string, fallback: string, fn: () => Promise<void>) => {
    setBusyKey(key);
    setOpenMenuId(null);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      setBusyKey(null);
    }
  };

  const defaultSender = senders.find((s) => s.isDefault);
  const routeByCat = new Map(routes.map((r) => [r.category, r]));
  const routesForSender = (senderId: string) =>
    routes.filter((r) => r.senderId === senderId);
  const callerEmail = (user as { email?: string } | null)?.email;

  return (
    <div className="space-y-6">
      {/* Status summary */}
      <div
        className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
          defaultSender
            ? "border-border bg-card"
            : "border-amber-500/40 bg-amber-500/10"
        }`}
      >
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                defaultSender ? "bg-emerald-500" : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-foreground">
              {defaultSender
                ? `${defaultSender.name} (${providerLabel(defaultSender.kind)})`
                : "No default sender configured"}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            {defaultSender
              ? `Unrouted emails send from ${defaultSender.fromAddress} · ${senders.length} ${senders.length === 1 ? "sender" : "senders"} saved`
              : "Add a sender and mark it default so emails can be delivered."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (formMode === "CLOSED") {
              setForm(emptyForm("RESEND"));
              setFormMode("ADD");
            } else {
              setFormMode("CLOSED");
            }
          }}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 ${FOCUS}`}
        >
          {formMode !== "CLOSED" ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" aria-hidden="true" />
          )}
          {formMode !== "CLOSED" ? "Close form" : "Add sender"}
        </button>
      </div>

      {status && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
        >
          {status}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {/* Add / Edit sender form */}
      {formMode !== "CLOSED" && (
        <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">
              {formMode === "ADD" ? "Add an email sender" : `Edit ${form.name || "sender"}`}
            </h2>
            <p className="text-xs text-muted-foreground">
              Enter only the server environment variable name that holds the secret—never paste a key or password here.
            </p>
          </div>

          {formMode === "ADD" && (
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-foreground">Provider</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {PROVIDERS.map((p) => {
                  const active = form.kind === p.kind;
                  return (
                    <label
                      key={p.kind}
                      className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                        active
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-background text-foreground hover:bg-muted"
                      }`}
                    >
                      <input
                        type="radio"
                        name="provider-kind"
                        value={p.kind}
                        checked={active}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            kind: p.kind,
                            // Preserve custom secret env var names when switching providers.
                            secretEnvName:
                              !prev.secretEnvName || DEFAULT_ENVS.has(prev.secretEnvName)
                                ? p.defaultEnv
                                : prev.secretEnvName,
                          }))
                        }
                        className="h-4 w-4 accent-primary"
                      />
                      <span className="flex flex-col">
                        <span className="text-sm font-medium">{p.label}</span>
                        <span className="text-xs text-muted-foreground">{p.hint}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="s-name" className="block text-xs font-medium text-foreground">
                Display name
              </label>
              <input
                id="s-name"
                required
                placeholder="e.g. DIEZ Resend"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-from-name" className="block text-xs font-medium text-foreground">
                From name
              </label>
              <input
                id="s-from-name"
                required
                value={form.fromName}
                onChange={(e) => setForm({ ...form, fromName: e.target.value })}
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-from-addr" className="block text-xs font-medium text-foreground">
                From email address
              </label>
              <input
                id="s-from-addr"
                type="email"
                required
                placeholder="noreply@diez.ae"
                value={form.fromAddress}
                onChange={(e) => setForm({ ...form, fromAddress: e.target.value })}
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-reply-to" className="block text-xs font-medium text-foreground">
                Reply-to (optional)
              </label>
              <input
                id="s-reply-to"
                type="email"
                placeholder="hr@diez.ae"
                value={form.replyTo}
                onChange={(e) => setForm({ ...form, replyTo: e.target.value })}
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-env" className="block text-xs font-medium text-foreground">
                Server key name
              </label>
              <input
                id="s-env"
                required
                pattern="^[A-Z][A-Z0-9_]{2,99}$"
                aria-describedby="s-env-help"
                placeholder="RESEND_API_KEY"
                value={form.secretEnvName}
                onChange={(e) =>
                  setForm({ ...form, secretEnvName: e.target.value.toUpperCase() })
                }
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground ${FOCUS}`}
              />
              <p id="s-env-help" className="text-[11px] text-muted-foreground">
                Start with a letter; uppercase letters, numbers, and underscores only.
              </p>
            </div>

            {form.kind === "SMTP" && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="s-host" className="block text-xs font-medium text-foreground">
                    SMTP host
                  </label>
                  <input
                    id="s-host"
                    required
                    placeholder="smtp.office365.com"
                    value={form.smtpHost}
                    onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="s-port" className="block text-xs font-medium text-foreground">
                    SMTP port
                  </label>
                  <input
                    id="s-port"
                    type="number"
                    required
                    min={1}
                    max={65535}
                    value={form.smtpPort}
                    onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) })}
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm tabular-nums text-foreground ${FOCUS}`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="s-sec" className="block text-xs font-medium text-foreground">
                    Encryption
                  </label>
                  <select
                    id="s-sec"
                    value={form.smtpSecurity}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        smtpSecurity: e.target.value as "NONE" | "STARTTLS" | "TLS",
                      })
                    }
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
                  >
                    <option value="STARTTLS">STARTTLS (recommended)</option>
                    <option value="TLS">TLS / SSL</option>
                    <option value="NONE">None</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="s-user" className="block text-xs font-medium text-foreground">
                    SMTP username (optional)
                  </label>
                  <input
                    id="s-user"
                    value={form.smtpUsername}
                    onChange={(e) => setForm({ ...form, smtpUsername: e.target.value })}
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
                  />
                </div>
              </>
            )}

            {form.kind === "GRAPH" && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="s-tenant" className="block text-xs font-medium text-foreground">
                    Tenant ID
                  </label>
                  <input
                    id="s-tenant"
                    required
                    value={form.graphTenantId}
                    onChange={(e) => setForm({ ...form, graphTenantId: e.target.value })}
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground ${FOCUS}`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="s-client" className="block text-xs font-medium text-foreground">
                    Client ID
                  </label>
                  <input
                    id="s-client"
                    required
                    value={form.graphClientId}
                    onChange={(e) => setForm({ ...form, graphClientId: e.target.value })}
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground ${FOCUS}`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="s-mailbox" className="block text-xs font-medium text-foreground">
                    Mailbox address
                  </label>
                  <input
                    id="s-mailbox"
                    type="email"
                    required
                    value={form.graphMailbox}
                    onChange={(e) => setForm({ ...form, graphMailbox: e.target.value })}
                    className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            {formMode === "ADD" ? (
              <label className="inline-flex min-h-11 items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  className={`h-4 w-4 rounded accent-primary ${FOCUS}`}
                />
                Set as default sender
              </label>
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFormMode("CLOSED")}
                className={`min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-muted ${FOCUS}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyKey === "form"}
                className={`min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 ${FOCUS}`}
              >
                {busyKey === "form"
                  ? "Saving…"
                  : formMode === "ADD"
                    ? `Add ${providerLabel(form.kind)} sender`
                    : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Configured senders */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border bg-muted/30 px-5 py-3.5">
          <h2 className="text-base font-semibold text-foreground">Configured senders</h2>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-muted-foreground" aria-busy="true">
            Loading senders…
          </div>
        ) : senders.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-foreground">No senders added yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Click &ldquo;Add sender&rdquo; above to connect Resend, SMTP, or Microsoft 365.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {senders.map((s) => {
              const assigned = routesForSender(s.senderId);
              const testing = busyKey === `${s.senderId}:test`;
              const sending = busyKey === `${s.senderId}:send`;
              const checkingDns = busyKey === `${s.senderId}:dns`;
              const rowBusy = busyKey?.startsWith(`${s.senderId}:`) ?? false;

              return (
                <li key={s.senderId} className="space-y-3 px-5 py-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{s.name}</span>
                        <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                          {providerLabel(s.kind)}
                        </span>
                        {s.isDefault && (
                          <span className="rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                            Default
                          </span>
                        )}
                        {!s.isActive && (
                          <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                            Paused
                          </span>
                        )}
                      </div>

                      <p className="break-words text-xs text-muted-foreground">
                        {s.fromName} &lt;{s.fromAddress}&gt;
                        {s.replyTo ? ` · Reply-to ${s.replyTo}` : ""}
                        {" · "}Key:{" "}
                        <code className="break-all rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                          {s.secretEnvName}
                        </code>
                      </p>

                      {assigned.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Assigned routes:{" "}
                          {assigned
                            .map((r) => ROUTE_CATEGORIES.find((c) => c.code === r.category)?.label ?? r.category)
                            .join(", ")}
                        </p>
                      )}

                      {s.lastTestResult && (
                        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          {s.lastTestResult === "OK" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                          )}
                          <span>{s.lastTestMessage || s.lastTestResult}</span>
                          {s.lastTestAt && (
                            <span className="opacity-75">
                              · {new Date(s.lastTestAt).toLocaleString()}
                            </span>
                          )}
                        </p>
                      )}

                      {s.isDefault && (
                        <p className="text-[11px] text-muted-foreground">
                          Set another sender as default before pausing this one.
                        </p>
                      )}
                    </div>

                    <div className="relative flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() =>
                          void runAction(
                            `${s.senderId}:test`,
                            "Could not test connection. Check server network access and key variable.",
                            async () => {
                              const r = await emailApi.testSenderConnection(s.senderId);
                              setStatus(`${s.name}: ${r.message}`);
                              await load();
                            },
                          )
                        }
                        className={`min-h-11 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 ${FOCUS}`}
                      >
                        {testing ? "Testing…" : "Test connection"}
                      </button>

                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() =>
                          void runAction(
                            `${s.senderId}:send`,
                            "Could not send test email. Verify credentials and your test allowlist.",
                            async () => {
                              const r = await emailApi.sendSenderTest(s.senderId);
                              setStatus(
                                callerEmail ? `${r.message} (${callerEmail})` : r.message,
                              );
                              await load();
                            },
                          )
                        }
                        className={`min-h-11 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 ${FOCUS}`}
                      >
                        {sending ? "Sending…" : "Send test to me"}
                      </button>

                      <button
                        type="button"
                        aria-label={`More actions for ${s.name}`}
                        aria-expanded={openMenuId === s.senderId}
                        onClick={() =>
                          setOpenMenuId((cur) => (cur === s.senderId ? null : s.senderId))
                        }
                        className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted ${FOCUS}`}
                      >
                        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {openMenuId === s.senderId && (
                        <div
                          role="menu"
                          className="absolute end-0 top-12 z-20 min-w-[170px] rounded-lg border border-border bg-card p-1 shadow-md"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => openEdit(s)}
                            className={`flex min-h-10 w-full items-center rounded px-3 text-start text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() =>
                              void runAction(
                                `${s.senderId}:dns`,
                                "Could not look up DNS records for this domain.",
                                async () => {
                                  const result = await emailApi.senderDns(s.senderId);
                                  setDnsState({ senderId: s.senderId, result });
                                },
                              )
                            }
                            className={`flex min-h-10 w-full items-center rounded px-3 text-start text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
                          >
                            {checkingDns ? "Checking DNS…" : "Check DNS"}
                          </button>
                          {!s.isDefault && (
                            <>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() =>
                                  void runAction(
                                    `${s.senderId}:default`,
                                    "Could not change the default sender.",
                                    async () => {
                                      await emailApi.setSenderDefault(s.senderId);
                                      setStatus(`${s.name} is now the default sender.`);
                                      await load();
                                    },
                                  )
                                }
                                className={`flex min-h-10 w-full items-center rounded px-3 text-start text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
                              >
                                Set default
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  if (s.isActive && assigned.length > 0) {
                                    setConfirmPauseId(s.senderId);
                                  } else {
                                    void runAction(
                                      `${s.senderId}:toggle`,
                                      "Could not update sender status.",
                                      async () => {
                                        await emailApi.setSenderActive(s.senderId, !s.isActive);
                                        setStatus(
                                          s.isActive ? `Paused ${s.name}.` : `Resumed ${s.name}.`,
                                        );
                                        await load();
                                      },
                                    );
                                  }
                                }}
                                className={`flex min-h-10 w-full items-center rounded px-3 text-start text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
                              >
                                {s.isActive ? "Pause sender" : "Resume sender"}
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Inline blast-radius confirmation when pausing a routed sender */}
                  {confirmPauseId === s.senderId && (
                    <div
                      role="alertdialog"
                      aria-label={`Confirm pausing ${s.name}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground"
                    >
                      <span>
                        <strong>{s.name}</strong> is routed to{" "}
                        {assigned
                          .map((r) => ROUTE_CATEGORIES.find((c) => c.code === r.category)?.label ?? r.category)
                          .join(", ")}
                        . Pausing stops new emails on those routes until reassigned.
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmPauseId(null)}
                          className={`min-h-10 rounded-md border border-border bg-background px-3 font-medium text-foreground hover:bg-muted ${FOCUS}`}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmPauseId(null);
                            void runAction(
                              `${s.senderId}:toggle`,
                              "Could not pause sender.",
                              async () => {
                                await emailApi.setSenderActive(s.senderId, false);
                                setStatus(`Paused ${s.name}.`);
                                await load();
                              },
                            );
                          }}
                          className={`min-h-10 rounded-md bg-destructive px-3 font-medium text-destructive-foreground hover:opacity-90 ${FOCUS}`}
                        >
                          Pause anyway
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline DNS results anchored directly under the clicked sender */}
                  {dnsState?.senderId === s.senderId && (
                    <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-foreground">
                          DNS records for {dnsState.result.domain}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setDnsState(null)}
                          aria-label="Close DNS check"
                          className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded border border-border bg-background hover:bg-muted ${FOCUS}`}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {(
                          [
                            ["SPF", dnsState.result.spf.present],
                            ["DKIM", dnsState.result.dkim.present],
                            ["DMARC", dnsState.result.dmarc.present],
                          ] as Array<["SPF" | "DKIM" | "DMARC", boolean]>
                        ).map(([label, ok]) => (
                          <div
                            key={label}
                            className={`space-y-1 rounded-md border p-3 text-xs ${
                              ok
                                ? "border-emerald-500/30 bg-emerald-500/10"
                                : "border-amber-500/30 bg-amber-500/10"
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold text-foreground">
                              <span>{label}</span>
                              <span className="inline-flex items-center gap-1">
                                {ok ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                                )}
                                {ok ? "Found" : "Missing"}
                              </span>
                            </div>
                            {!ok && (
                              <p className="text-[11px] text-muted-foreground">
                                {DNS_REMEDIATION[label]}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Routing by email area */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border bg-muted/30 px-5 py-3.5">
          <h2 className="text-base font-semibold text-foreground">Routing by email area</h2>
          <p className="text-xs text-muted-foreground">
            Every area uses your default sender unless you pick a different active sender below.
          </p>
        </div>

        <ul className="divide-y divide-border">
          {ROUTE_CATEGORIES.map((cat) => {
            const assigned = routeByCat.get(cat.code);
            return (
              <li
                key={cat.code}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-sm font-medium text-foreground">{cat.label}</span>
                <select
                  aria-label={`Sender for ${cat.label}`}
                  value={assigned?.senderId ?? ""}
                  disabled={senders.length === 0 || busyKey === `route-${cat.code}`}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    void runAction(
                      `route-${cat.code}`,
                      "Could not update routing for this email area.",
                      async () => {
                        if (!nextId) {
                          await emailApi.deleteRoute(cat.code);
                          setStatus(`${cat.label} now uses the default sender.`);
                        } else {
                          await emailApi.setRoute(cat.code, nextId);
                          setStatus(`Updated sender for ${cat.label}.`);
                        }
                        await load();
                      },
                    );
                  }}
                  className={`min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground sm:w-64 ${FOCUS}`}
                >
                  <option value="">
                    Use default{defaultSender ? ` (${defaultSender.name})` : ""}
                  </option>
                  {senders.map((s) => (
                    <option key={s.senderId} value={s.senderId} disabled={!s.isActive}>
                      {s.name} ({providerLabel(s.kind)})
                      {!s.isActive ? " — Paused" : ""}
                    </option>
                  ))}
                </select>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
