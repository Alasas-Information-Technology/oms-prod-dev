"use client";

import * as React from "react";
import {
  CheckCircle2,
  Globe,
  Mail,
  Plus,
  Send,
  Server,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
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
  {
    kind: "RESEND",
    label: "Resend",
    hint: "HTTPS email API using a server API key",
    defaultEnv: "RESEND_API_KEY",
  },
  {
    kind: "SMTP",
    label: "SMTP server",
    hint: "Standard mail relay (host, port, TLS)",
    defaultEnv: "MAIL_SMTP_PASSWORD",
  },
  {
    kind: "GRAPH",
    label: "Microsoft 365",
    hint: "Microsoft Graph mailbox credentials",
    defaultEnv: "MAIL_GRAPH_CLIENT_SECRET",
  },
];

const PROVIDER_ACCENTS: Record<
  ProviderKind,
  { badge: string; dot: string; cardActive: string; iconBg: string }
> = {
  RESEND: {
    badge: "border border-sky-500/25 bg-sky-500/10 text-sky-800 dark:text-sky-200",
    dot: "bg-sky-600 dark:bg-sky-400",
    cardActive: "border-sky-500/50 bg-sky-500/10 text-foreground",
    iconBg: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  SMTP: {
    badge: "border border-teal-500/25 bg-teal-500/10 text-teal-800 dark:text-teal-200",
    dot: "bg-teal-600 dark:bg-teal-400",
    cardActive: "border-teal-500/50 bg-teal-500/10 text-foreground",
    iconBg: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
  },
  GRAPH: {
    badge: "border border-indigo-500/25 bg-indigo-500/10 text-indigo-800 dark:text-indigo-200",
    dot: "bg-indigo-600 dark:bg-indigo-400",
    cardActive: "border-indigo-500/50 bg-indigo-500/10 text-foreground",
    iconBg: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
};

const ROUTE_CATEGORIES: Array<{ code: string; label: string }> = [
  { code: "SECURITY", label: "Security & sign-in codes" },
  { code: "INTAKE", label: "Employee data collection" },
  { code: "SOURCING", label: "Asking vendors for CVs" },
  { code: "VENDOR_PORTAL", label: "Vendor documents" },
  { code: "BROADCAST", label: "Announcements" },
];

export default function PlatformEmailSendersPage() {
  const [senders, setSenders] = React.useState<MailSender[]>([]);
  const [routes, setRoutes] = React.useState<MailRouteRow[]>([]);
  const [dns, setDns] = React.useState<MailDnsResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [showAdd, setShowAdd] = React.useState(false);
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    name: "",
    kind: "RESEND" as ProviderKind,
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
    secretEnvName: "RESEND_API_KEY",
    isDefault: false,
  });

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
          : "Could not load email senders. Check that the server is running and refresh the page.",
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

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    setBusyId("create");
    try {
      await emailApi.createSender({
        name: form.name.trim(),
        kind: form.kind,
        fromName: form.fromName.trim() || "DIEZ OMS",
        fromAddress: form.fromAddress.trim(),
        replyTo: form.replyTo.trim() || undefined,
        secretEnvName: form.secretEnvName.trim().toUpperCase(),
        isDefault: form.isDefault,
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
      });
      setStatus(`Added sender "${form.name.trim()}".`);
      setForm({
        ...form,
        name: "",
        fromAddress: "",
        replyTo: "",
        smtpHost: "",
        smtpUsername: "",
        graphTenantId: "",
        graphClientId: "",
        graphMailbox: "",
        isDefault: false,
      });
      setShowAdd(false);
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save this sender. Check all required fields and try again.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const defaultSender = senders.find((s) => s.isDefault);
  const routeByCat = new Map(routes.map((r) => [r.category, r]));
  const providerLabel = (k: string) =>
    k === "RESEND" ? "Resend" : k === "GRAPH" ? "Microsoft 365" : "SMTP";

  return (
    <div className="space-y-8">
      {/* Summary bar — bold anchor */}
      <div
        className={`flex flex-col gap-4 rounded-xl border-2 p-5 sm:flex-row sm:items-center sm:justify-between ${
          defaultSender
            ? "border-primary/40 bg-primary/5"
            : "border-amber-500/45 bg-amber-500/10"
        }`}
      >
        <div className="flex flex-wrap items-center gap-3.5 text-sm text-foreground">
          <span
            className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
              defaultSender
                ? "bg-primary text-primary-foreground"
                : "bg-amber-500/20 text-amber-800 dark:text-amber-200"
            }`}
            aria-hidden="true"
          >
            <Server className="h-6 w-6" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  defaultSender ? "bg-emerald-500" : "bg-amber-500"
                }`}
                aria-hidden="true"
              />
              <p className="text-xl font-bold tracking-[-0.02em] text-foreground">
                {defaultSender
                  ? `${defaultSender.name} (${providerLabel(defaultSender.kind)})`
                  : "No default sender configured"}
              </p>
            </div>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">
              {defaultSender
                ? `All unrouted emails send from ${defaultSender.fromAddress} · ${senders.length} ${senders.length === 1 ? "sender" : "senders"} saved`
                : "Emails cannot be routed until you add a sender and mark it as default."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((o) => !o)}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {showAdd ? <X className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          {showAdd ? "Close form" : "Add sender"}
        </button>
      </div>

      {status && (
        <div role="status" aria-live="polite" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          {status}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Collapsible add-sender panel */}
      {showAdd && (
        <form onSubmit={handleAdd} className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">Add an email sender</h2>
            <p className="text-xs text-muted-foreground">
              Enter only the server environment variable name that holds the secret—never paste an API key or password here.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Email provider">
            {PROVIDERS.map((p) => {
              const active = form.kind === p.kind;
              const accent = PROVIDER_ACCENTS[p.kind];
              return (
                <button
                  key={p.kind}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    setForm({ ...form, kind: p.kind, secretEnvName: p.defaultEnv })
                  }
                  className={`flex min-h-11 flex-col items-start gap-0.5 rounded-lg border px-4 py-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? accent.cardActive
                      : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`inline-block h-2.5 w-2.5 rounded-full ${accent.dot}`} aria-hidden="true" />
                    {p.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{p.hint}</span>
                </button>
              );
            })}
          </div>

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
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-env" className="block text-xs font-medium text-foreground">
                Server key name
              </label>
              <input
                id="s-env"
                required
                placeholder="RESEND_API_KEY"
                value={form.secretEnvName}
                onChange={(e) =>
                  setForm({ ...form, secretEnvName: e.target.value.toUpperCase() })
                }
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
              />
              <p className="text-[11px] text-muted-foreground">
                Uppercase letters, numbers, and underscores only.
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
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                    value={form.smtpPort}
                    onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) })}
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground tabular-nums"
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
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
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
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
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
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <label className="inline-flex min-h-11 items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                className="h-4 w-4"
              />
              Set as default sender
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === "create"}
                className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                {busyId === "create" ? "Saving…" : `Add ${providerLabel(form.kind)} sender`}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Configured senders list */}
      <section className="overflow-hidden rounded-xl border-2 border-foreground/15 bg-card">
        <div className="border-b-2 border-foreground/15 bg-muted/40 px-5 py-4">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-foreground">Configured senders</h2>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-muted-foreground" aria-busy="true">
            Loading senders…
          </div>
        ) : senders.length === 0 ? (
          <div className="p-8 text-center">
            <Mail className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-foreground">No senders added yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Click &ldquo;Add sender&rdquo; above to connect Resend, SMTP, or Microsoft 365.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {senders.map((s) => (
              <li key={s.senderId} className="space-y-3 px-5 py-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${PROVIDER_ACCENTS[s.kind].iconBg}`}
                        aria-hidden="true"
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-sm font-semibold text-foreground">{s.name}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${PROVIDER_ACCENTS[s.kind].badge}`}>
                        {providerLabel(s.kind)}
                      </span>
                      {s.isDefault && (
                        <span className="rounded-full border border-primary/25 bg-primary/15 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                          Default
                        </span>
                      )}
                      {s.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:text-emerald-200">
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full border border-amber-500/25 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                          Paused
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      From: <span className="text-foreground">{s.fromName} &lt;{s.fromAddress}&gt;</span>
                      {s.replyTo ? ` · Reply-to: ${s.replyTo}` : ""}
                      {" · "}Secret: <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-foreground">{s.secretEnvName}</code>
                    </p>

                    {s.kind === "SMTP" && s.smtpHost && (
                      <p className="text-xs text-muted-foreground">
                        Server: {s.smtpHost}:{s.smtpPort} ({s.smtpSecurity})
                      </p>
                    )}
                    {s.kind === "GRAPH" && s.graphMailbox && (
                      <p className="text-xs text-muted-foreground">
                        Mailbox: {s.graphMailbox}
                      </p>
                    )}

                    {s.lastTestResult && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs">
                        {s.lastTestResult === "OK" ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                        )}
                        <span className="text-muted-foreground">
                          {s.lastTestMessage || s.lastTestResult}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === s.senderId}
                      onClick={() =>
                        void runAction(s.senderId, async () => {
                          const r = await emailApi.testSenderConnection(s.senderId);
                          setStatus(`${s.name}: ${r.result} — ${r.message}`);
                          await load();
                        })
                      }
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                      title="Checks server credentials without sending an email"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Test connection
                    </button>

                    <button
                      type="button"
                      disabled={busyId === s.senderId}
                      onClick={() =>
                        void runAction(s.senderId, async () => {
                          const r = await emailApi.sendSenderTest(s.senderId);
                          setStatus(r.message);
                        })
                      }
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                      title="Sends a test email to your own address only"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Send test to me
                    </button>

                    <button
                      type="button"
                      disabled={busyId === s.senderId}
                      onClick={() =>
                        void runAction(s.senderId, async () => {
                          setDns(await emailApi.senderDns(s.senderId));
                        })
                      }
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      Check DNS
                    </button>

                    {!s.isDefault && (
                      <button
                        type="button"
                        disabled={busyId === s.senderId}
                        onClick={() =>
                          void runAction(s.senderId, async () => {
                            await emailApi.setSenderDefault(s.senderId);
                            setStatus(`${s.name} is now the default sender.`);
                            await load();
                          })
                        }
                        className="min-h-11 rounded-md bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted/80 disabled:opacity-50"
                      >
                        Set default
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === s.senderId || s.isDefault}
                      onClick={() =>
                        void runAction(s.senderId, async () => {
                          await emailApi.setSenderActive(s.senderId, !s.isActive);
                          await load();
                        })
                      }
                      title={s.isDefault ? "Choose another default sender before pausing this one." : "Stops sending new emails through this sender without deleting it."}
                      className="min-h-11 rounded-md border border-border bg-background px-3 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                    >
                      {s.isActive ? "Pause" : "Resume"}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* DNS checklist */}
      {dns && (
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">
              DNS check for {dns.domain}
            </h2>
            <button
              type="button"
              onClick={() => setDns(null)}
              aria-label="Close DNS check"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border text-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                ["SPF", dns.spf.present],
                ["DKIM", dns.dkim.present],
                ["DMARC", dns.dmarc.present],
              ] as Array<[string, boolean]>
            ).map(([label, ok]) => (
              <div
                key={label}
                className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
                  ok
                    ? "border-emerald-500/30 bg-emerald-500/10"
                    : "border-amber-500/30 bg-amber-500/10"
                }`}
              >
                <span className="font-medium text-foreground">{label}</span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    ok
                      ? "text-emerald-800 dark:text-emerald-200"
                      : "text-amber-800 dark:text-amber-200"
                  }`}
                >
                  {ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {ok ? "Found" : "Missing"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Editable category routing */}
      <section className="overflow-hidden rounded-xl border-2 border-foreground/15 bg-card">
        <div className="border-b-2 border-foreground/15 bg-muted/40 px-5 py-4">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-foreground">Routing by email area</h2>
          <p className="text-xs text-muted-foreground">
            Every area uses your default sender unless you pick a different one below.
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
                <div>
                  <p className="text-sm font-medium text-foreground">{cat.label}</p>
                </div>

                <select
                  aria-label={`Sender for ${cat.label}`}
                  value={assigned?.senderId ?? ""}
                  disabled={senders.length === 0 || busyId === `route-${cat.code}`}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    void runAction(`route-${cat.code}`, async () => {
                      if (!nextId) {
                        await emailApi.deleteRoute(cat.code);
                        setStatus(`${cat.label} now uses the default sender.`);
                      } else {
                        await emailApi.setRoute(cat.code, nextId);
                        setStatus(`Updated sender for ${cat.label}.`);
                      }
                      await load();
                    });
                  }}
                  className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground sm:w-64"
                >
                  <option value="">
                    Use default{defaultSender ? ` (${defaultSender.name})` : ""}
                  </option>
                  {senders.map((s) => (
                    <option key={s.senderId} value={s.senderId}>
                      {s.name} ({providerLabel(s.kind)})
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
