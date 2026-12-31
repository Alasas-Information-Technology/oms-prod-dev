"use client";

import * as React from "react";
import { emailApi, type MailDnsResult, type MailRouteRow, type MailSender } from "@/lib/api/email";

export default function PlatformEmailSendersPage() {
  const [senders, setSenders] = React.useState<MailSender[]>([]);
  const [routes, setRoutes] = React.useState<MailRouteRow[]>([]);
  const [dns, setDns] = React.useState<MailDnsResult | null>(null);
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    name: "",
    kind: "RESEND" as "RESEND" | "SMTP" | "GRAPH",
    fromName: "DIEZ OMS",
    fromAddress: "",
    replyTo: "",
    smtpHost: "",
    smtpPort: 587,
    smtpSecurity: "STARTTLS",
    graphTenantId: "",
    graphClientId: "",
    graphMailbox: "",
    secretEnvName: "RESEND_API_KEY",
  });

  const load = React.useCallback(() => {
    Promise.all([emailApi.listSenders(), emailApi.listRoutes()])
      .then(([s, r]) => {
        setSenders(s);
        setRoutes(r);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await emailApi.createSender(form);
      setStatus("Sender added.");
      setForm({ ...form, name: "", fromAddress: "" });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add sender.");
    }
  };

  return (
    <div className="space-y-6">
      {status && <div role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-foreground">{status}</div>}
      {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      <form onSubmit={handleAdd} className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">Add sender</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          <select
            aria-label="Provider"
            value={form.kind}
            onChange={(e) => {
              const kind = e.target.value as "RESEND" | "SMTP" | "GRAPH";
              setForm({
                ...form,
                kind,
                secretEnvName:
                  kind === "RESEND"
                    ? "RESEND_API_KEY"
                    : kind === "GRAPH"
                      ? "MAIL_GRAPH_CLIENT_SECRET"
                      : "MAIL_SMTP_PASSWORD",
              });
            }}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="RESEND">Resend (HTTPS API)</option>
            <option value="SMTP">SMTP server</option>
            <option value="GRAPH">Microsoft 365 Graph</option>
          </select>
          <input aria-label="Sender name" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
          <input aria-label="From address" placeholder="From address" value={form.fromAddress} onChange={(e) => setForm({ ...form, fromAddress: e.target.value })} required className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
          <input aria-label="Secret env var name" placeholder="Secret env var name" value={form.secretEnvName} onChange={(e) => setForm({ ...form, secretEnvName: e.target.value.toUpperCase() })} required className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
          {form.kind === "SMTP" && (
            <>
              <input aria-label="SMTP host" placeholder="SMTP host" value={form.smtpHost} onChange={(e) => setForm({ ...form, smtpHost: e.target.value })} required className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
              <input aria-label="SMTP port" type="number" placeholder="Port" value={form.smtpPort} onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) })} required className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
            </>
          )}
          {form.kind === "GRAPH" && (
            <>
              <input aria-label="Graph tenant ID" placeholder="Tenant ID" value={form.graphTenantId} onChange={(e) => setForm({ ...form, graphTenantId: e.target.value })} required className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
              <input aria-label="Graph client ID" placeholder="Client ID" value={form.graphClientId} onChange={(e) => setForm({ ...form, graphClientId: e.target.value })} required className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
              <input aria-label="Graph mailbox" placeholder="Mailbox address" value={form.graphMailbox} onChange={(e) => setForm({ ...form, graphMailbox: e.target.value })} required className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
            </>
          )}
          <button type="submit" className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
            Add {form.kind === "RESEND" ? "Resend" : form.kind === "GRAPH" ? "Graph" : "SMTP"} sender
          </button>
        </div>
      </form>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">Configured senders</h2>
        {senders.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No senders configured yet.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {senders.map((s) => (
              <div key={s.senderId} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3">
                <div>
                  <div className="font-medium text-foreground">{s.name} ({s.kind}) {s.isDefault ? "· Default" : ""}</div>
                  <div className="text-xs text-muted-foreground">{s.fromAddress} · Secret var: {s.secretEnvName}</div>
                  {s.lastTestResult && (
                    <div className="text-xs text-muted-foreground">Last test: {s.lastTestResult} — {s.lastTestMessage}</div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => emailApi.testSenderConnection(s.senderId).then((r) => { setStatus(`${r.result}: ${r.message}`); load(); })} className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground">Test connection</button>
                  <button type="button" onClick={() => emailApi.sendSenderTest(s.senderId).then((r) => setStatus(r.message))} className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground">Send test</button>
                  <button type="button" onClick={() => emailApi.senderDns(s.senderId).then(setDns)} className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground">Check DNS</button>
                  {!s.isDefault && (
                    <button type="button" onClick={() => emailApi.setSenderDefault(s.senderId).then(load)} className="min-h-11 rounded-md bg-muted px-3 text-xs font-medium text-foreground">Set default</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {dns && (
        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-base font-semibold text-foreground">DNS checklist for {dns.domain}</h2>
          <ul className="mt-2 space-y-1 text-sm text-foreground">
            <li>SPF: {dns.spf.present ? "Found" : "Missing"}</li>
            <li>DKIM: {dns.dkim.present ? "Found" : "Missing"}</li>
            <li>DMARC: {dns.dmarc.present ? "Found" : "Missing"}</li>
          </ul>
        </section>
      )}

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">Category routes</h2>
        {routes.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">All categories use the default sender.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm text-foreground">
            {routes.map((r) => (
              <li key={r.category}>{r.category} → {r.senderName}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
