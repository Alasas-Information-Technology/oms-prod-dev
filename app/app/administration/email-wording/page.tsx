"use client";

import * as React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { emailApi, type MailTemplateSummary } from "@/lib/api/email";

export default function AdminEmailWordingPage() {
  const { user, isLoading } = useAuth();
  const [templates, setTemplates] = React.useState<MailTemplateSummary[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const canEdit = Boolean(user?.permissions?.includes("EMAIL_TEMPLATE_EDIT"));

  React.useEffect(() => {
    if (!canEdit) return;
    emailApi
      .listTemplates("SYSTEM")
      .then(setTemplates)
      .catch((e: Error) => setError(e.message));
  }, [canEdit]);

  if (isLoading) {
    return <p className="p-6 text-sm text-muted-foreground">Loading email wording…</p>;
  }
  if (!canEdit) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Email wording</h1>
        <p className="text-sm text-muted-foreground">
          Edit headings, body text, button labels, and subjects for system emails.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-card p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Category</th>
              <th className="py-2 pr-4">Mode</th>
              <th className="py-2 pr-4">Published</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t.templateId} className="border-b border-border last:border-0">
                <td className="py-2 pr-4">
                  <div className="font-medium text-foreground">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.code}</div>
                </td>
                <td className="py-2 pr-4 text-muted-foreground">{t.category}</td>
                <td className="py-2 pr-4 text-muted-foreground">{t.editorMode || "BLOCKS"}</td>
                <td className="py-2 pr-4 text-muted-foreground">
                  {t.publishedVersionNo ? `v${t.publishedVersionNo}` : "App default"}
                </td>
                <td className="py-2 text-right">
                  <Link
                    href={`/app/administration/email-wording/${encodeURIComponent(t.code)}`}
                    className="inline-flex min-h-11 items-center rounded-md bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted/80"
                  >
                    Edit wording
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
