"use client";

import * as React from "react";
import Link from "next/link";
import { emailApi, type MailTemplateSummary } from "@/lib/api/email";

export default function PlatformEmailTemplatesPage() {
  const [templates, setTemplates] = React.useState<MailTemplateSummary[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [newCode, setNewCode] = React.useState("");
  const [newName, setNewName] = React.useState("");
  const [newSubject, setNewSubject] = React.useState("");

  const load = React.useCallback(() => {
    emailApi
      .listTemplates()
      .then(setTemplates)
      .catch((e: Error) => setError(e.message));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, MailTemplateSummary[]>();
    for (const t of templates) {
      const list = map.get(t.category) ?? [];
      list.push(t);
      map.set(t.category, list);
    }
    return Array.from(map.entries());
  }, [templates]);

  const toggleEnabled = async (t: MailTemplateSummary) => {
    setError(null);
    try {
      await emailApi.setTemplateEnabled(t.code, !t.isEnabled);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update template.");
    }
  };

  const createBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await emailApi.createBroadcastTemplate({
        code: newCode,
        name: newName,
        subject: newSubject,
        blocks: [{ type: "heading", text: newName }, { type: "text", text: "Write your message here." }],
      });
      setNewCode("");
      setNewName("");
      setNewSubject("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create template.");
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={createBroadcast} className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">New broadcast template</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            aria-label="Template code"
            placeholder="Code (e.g. MONTHLY_UPDATE)"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            required
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <input
            aria-label="Template name"
            placeholder="Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <input
            aria-label="Subject"
            placeholder="Subject"
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            required
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <button
            type="submit"
            className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Create template
          </button>
        </div>
      </form>

      {grouped.map(([category, items]) => (
        <section key={category} className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-base font-semibold text-foreground">{category}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Template</th>
                  <th className="py-2 pr-4">Variants</th>
                  <th className="py-2 pr-4">Languages</th>
                  <th className="py-2 pr-4">Published</th>
                  <th className="py-2 pr-4">Published by</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.templateId} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4">
                      <div className="font-medium text-foreground">{t.name}</div>
                      <div className="text-xs text-muted-foreground">{t.code}</div>
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">{t.variantCount}</td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {t.languages.length ? t.languages.join(", ") : "default"}
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {t.publishedVersionNo ? `v${t.publishedVersionNo}` : "App default"}
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {t.publishedByName ? `Published by ${t.publishedByName}` : "—"}
                    </td>
                    <td className="py-2 pr-4">
                      <button
                        type="button"
                        disabled={t.isSecurity}
                        onClick={() => toggleEnabled(t)}
                        className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground disabled:opacity-50"
                      >
                        {t.isSecurity ? "Required" : t.isEnabled ? "On" : "Off"}
                      </button>
                    </td>
                    <td className="py-2 text-right">
                      <Link
                        href={`/app/platform/email/templates/${encodeURIComponent(t.code)}`}
                        className="inline-flex min-h-11 items-center rounded-md bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted/80"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
