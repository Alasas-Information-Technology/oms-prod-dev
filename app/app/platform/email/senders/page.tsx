"use client";

import * as React from "react";
import {
  CheckCircle2,
  MoreHorizontal,
  Plus,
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

const PROVIDERS: Array<{ kind: ProviderKind; label: string; defaultEnv: string }> = [
  { kind: "RESEND", label: "Resend", defaultEnv: "RESEND_API_KEY" },
  { kind: "SMTP", label: "SMTP", defaultEnv: "MAIL_SMTP_PASSWORD" },
  { kind: "GRAPH", label: "Microsoft 365", defaultEnv: "MAIL_GRAPH_CLIENT_SECRET" },
];

const ROUTE_CATEGORIES: Array<{ code: string; label: string }> = [
  { code: "SECURITY", label: "Security & sign-in codes" },
  { code: "INTAKE", label: "Employee data collection" },
  { code: "SOURCING", label: "Asking vendors for CVs" },
  { code: "VENDOR_PORTAL", label: "Vendor documents" },
  { code: "BROADCAST", label: "Announcements" },
];

const providerLabel = (k: string) =>
  k === "RESEND" ? "Resend" : k === "GRAPH" ? "Microsoft 365" : "SMTP";

export default function PlatformEmailSendersPage() {
  const [senders, setSenders] = React.useState<MailSender[]>([]);
  const [routes, setRoutes] = React.useState<MailRouteRow[]>([]);
  const [dns, setDns] = React.useState<MailDnsResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);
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
      setError(err instanceof Error ? err.message : "Could not load senders.");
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
      setStatus(`Added ${form.name.trim()}.`);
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
      setError(err instanceof Error ? err.message : "Could not add sender.");
    } finally {
      setBusyId(null);
    }
  };

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    setOpenMenuId(null);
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

  return (
    <div className="max-w-4xl space-y-8">
      {/* Header row — single primary action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Senders</h2>
          <p className="text-sm text-muted-foreground">
            {senders.length === 0
              ? "No outgoing email provider configured yet."
              : `${senders.length} ${senders.length === 1 ? "provider" : "providers"} · secrets read from server environment`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((o) => !o)}
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {showAdd ? <X className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          {showAdd ? "Close" : "Add sender"}
        </button>
      </div>

      {status && (
        <p role="status" aria-live="polite" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      {/* Progressive-disclosure add form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="Provider">
            {PROVIDERS.map((p) => {
              const active = form.kind === p.kind;
              return (
                <button
                  key={p.kind}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setForm({ ...form, kind: p.kind, secretEnvName: p.defaultEnv })}
                  className={`min-h-10 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-foreground">Name</span>
              <input
                required
                placeholder="DIEZ Resend"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-foreground">From address</span>
              <input
                type="email"
                required
                placeholder="noreply@diez.ae"
                value={form.fromAddress}
                onChange={(e) => setForm({ ...form, fromAddress: e.target.value })}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-foreground">From name</span>
              <input
                required
                value={form.fromName}
                onChange={(e) => setForm({ ...form, fromName: e.target.value })}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-medium text-foreground">Secret variable</span>
              <input
                required
                value={form.secretEnvName}
                onChange={(e) => setForm({ ...form, secretEnvName: e.target.value.toUpperCase() })}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
              />
            </label>

            {form.kind === "SMTP" && (
              <>
                <label className="space-y-1.5 text-sm">
                  <span className="font-medium text-foreground">Host</span>
                  <input
                    required
                    placeholder="smtp.office365.com"
                    value={form.smtpHost}
                    onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-foreground">Port</span>
                    <input
                      type="number"
                      required
                      value={form.smtpPort}
                      onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) })}
                      className="min-h-11 w-full rounded-md border border-input bg-background px-3 tabular-nums text-foreground"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="font-medium text-foreground">Security</span>
                    <select
                      value={form.smtpSecurity}
                      onChange={(e) => setForm({ ...form, smtpSecurity: e.target.value as "NONE" | "STARTTLS" | "TLS" })}
                      className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground"
                    >
                      <option value="STARTTLS">STARTTLS</option>
                      <option value="TLS">TLS</option>
                      <option value="NONE">None</option>
                    </select>
                  </label>
                </div>
                <label className="space-y-1.5 text-sm sm:col-span-2">
                  <span className="font-medium text-foreground">Username (optional)</span>
                  <input
                    value={form.smtpUsername}
                    onChange={(e) => setForm({ ...form, smtpUsername: e.target.value })}
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground"
                  />
                </label>
              </>
            )}

            {form.kind === "GRAPH" && (
              <>
                <label className="space-y-1.5 text-sm">
                  <span className="font-medium text-foreground">Tenant ID</span>
                  <input
                    required
                    value={form.graphTenantId}
                    onChange={(e) => setForm({ ...form, graphTenantId: e.target.value })}
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
                  />
                </label>
                <label className="space-y-1.5 text-sm">
                  <span className="font-medium text-foreground">Client ID</span>
                  <input
                    required
                    value={form.graphClientId}
                    onChange={(e) => setForm({ ...form, graphClientId: e.target.value })}
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground"
                  />
                </label>
                <label className="space-y-1.5 text-sm sm:col-span-2">
                  <span className="font-medium text-foreground">Mailbox</span>
                  <input
                    type="email"
                    required
                    value={form.graphMailbox}
                    onChange={(e) => setForm({ ...form, graphMailbox: e.target.value })}
                    className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground"
                  />
                </label>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex min-h-11 items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                className="h-4 w-4"
              />
              Make default
            </label>
            <button
              type="submit"
              disabled={busyId === "create"}
              className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {busyId === "create" ? "Saving…" : "Save sender"}
            </button>
          </div>
        </form>
      )}

      {/* Flat hairline sender list */}
      <div className="divide-y divide-border border-y border-border">
        {loading ? (
          <p className="py-6 text-sm text-muted-foreground" aria-busy="true">
            Loading senders…
          </p>
        ) : senders.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">
            Click &ldquo;Add sender&rdquo; to connect Resend, SMTP, or Microsoft 365.
          </p>
        ) : (
          senders.map((s) => (
            <div
              key={s.senderId}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">{s.name}</span>
                  {s.isDefault ? (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                      Default
                    </span>
                  ) : !s.isActive ? (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                      Paused
                    </span>
                  ) : null}
                </div>

                <p className="text-xs text-muted-foreground">
                  {providerLabel(s.kind)} · {s.fromAddress} ·{" "}
                  <code className="font-mono text-[11px] text-foreground">{s.secretEnvName}</code>
                </p>

                {s.lastTestResult && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    {s.lastTestResult === "OK" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                    )}
                    <span>{s.lastTestMessage || s.lastTestResult}</span>
                  </p>
                )}
              </div>

              <div className="relative flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === s.senderId}
                  onClick={() =>
                    void runAction(s.senderId, async () => {
                      const r = await emailApi.testSenderConnection(s.senderId);
                      setStatus(`${s.name}: ${r.message}`);
                      await load();
                    })
                  }
                  className="min-h-11 rounded-md border border-border px-3.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                >
                  Test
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
                  className="min-h-11 rounded-md border border-border px-3.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                >
                  Send test
                </button>

                <button
                  type="button"
                  aria-label={`More actions for ${s.name}`}
                  aria-expanded={openMenuId === s.senderId}
                  onClick={() => setOpenMenuId((cur) => (cur === s.senderId ? null : s.senderId))}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border text-foreground hover:bg-muted"
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </button>

                {openMenuId === s.senderId && (
                  <div
                    role="menu"
                    className="absolute end-0 top-12 z-20 min-w-[160px] rounded-lg border border-border bg-card p-1 shadow-md"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        void runAction(s.senderId, async () => {
                          setDns(await emailApi.senderDns(s.senderId));
                        })
                      }
                      className="flex min-h-10 w-full items-center rounded px-3 text-start text-xs font-medium text-foreground hover:bg-muted"
                    >
                      Check DNS
                    </button>
                    {!s.isDefault && (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() =>
                            void runAction(s.senderId, async () => {
                              await emailApi.setSenderDefault(s.senderId);
                              setStatus(`${s.name} is now default.`);
                              await load();
                            })
                          }
                          className="flex min-h-10 w-full items-center rounded px-3 text-start text-xs font-medium text-foreground hover:bg-muted"
                        >
                          Set default
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() =>
                            void runAction(s.senderId, async () => {
                              await emailApi.setSenderActive(s.senderId, !s.isActive);
                              await load();
                            })
                          }
                          className="flex min-h-10 w-full items-center rounded px-3 text-start text-xs font-medium text-foreground hover:bg-muted"
                        >
                          {s.isActive ? "Pause" : "Resume"}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Inline DNS results (only when requested) */}
      {dns && (
        <div className="space-y-2 border-b border-border pb-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">DNS for {dns.domain}</h3>
            <button
              type="button"
              onClick={() => setDns(null)}
              aria-label="Close DNS check"
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded hover:bg-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            {(
              [
                ["SPF", dns.spf.present],
                ["DKIM", dns.dkim.present],
                ["DMARC", dns.dmarc.present],
              ] as Array<[string, boolean]>
            ).map(([label, ok]) => (
              <span
                key={label}
                className={`inline-flex items-center gap-1.5 font-medium ${
                  ok ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"
                }`}
              >
                {ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <XCircle className="h-4 w-4" aria-hidden="true" />}
                {label}: {ok ? "Found" : "Missing"}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Routing — flat rows */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Routing</h2>
          <p className="text-sm text-muted-foreground">
            Override the default sender for specific email areas.
          </p>
        </div>

        <ul className="divide-y divide-border border-y border-border">
          {ROUTE_CATEGORIES.map((cat) => {
            const assigned = routeByCat.get(cat.code);
            return (
              <li
                key={cat.code}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-sm text-foreground">{cat.label}</span>
                <select
                  aria-label={`Sender for ${cat.label}`}
                  value={assigned?.senderId ?? ""}
                  disabled={senders.length === 0 || busyId === `route-${cat.code}`}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    void runAction(`route-${cat.code}`, async () => {
                      if (!nextId) {
                        await emailApi.deleteRoute(cat.code);
                        setStatus(`${cat.label} uses default.`);
                      } else {
                        await emailApi.setRoute(cat.code, nextId);
                        setStatus(`Updated ${cat.label}.`);
                      }
                      await load();
                    });
                  }}
                  className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground sm:w-60"
                >
                  <option value="">
                    Default{defaultSender ? ` (${defaultSender.name})` : ""}
                  </option>
                  {senders.map((s) => (
                    <option key={s.senderId} value={s.senderId}>
                      {s.name}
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
