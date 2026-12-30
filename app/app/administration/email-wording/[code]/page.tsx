"use client";

import * as React from "react";
import { notFound, useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  emailApi,
  type EmailBlock,
  type MailTemplateDetail,
  type MailTemplateVersion,
} from "@/lib/api/email";

export default function AdminEmailWordingEditorPage() {
  const { user, isLoading } = useAuth();
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);
  const canEdit = Boolean(user?.permissions?.includes("EMAIL_TEMPLATE_EDIT"));

  const [detail, setDetail] = React.useState<MailTemplateDetail | null>(null);
  const [variantId, setVariantId] = React.useState("");
  const [draftId, setDraftId] = React.useState<string | null>(null);
  const [editorMode, setEditorMode] = React.useState<"BLOCKS" | "HTML">("BLOCKS");
  const [subject, setSubject] = React.useState("");
  const [blocks, setBlocks] = React.useState<EmailBlock[]>([]);
  const [previewHtml, setPreviewHtml] = React.useState("");
  const [changeNote, setChangeNote] = React.useState("");
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const d = await emailApi.getTemplate(code);
      setDetail(d);
      const vid = d.variants?.[0]?.variantId || "";
      setVariantId(vid);
      const ver = (d.versions ?? []).find(
        (x: MailTemplateVersion) => x.variantId === vid && x.language === "en" && x.status === "DRAFT",
      ) ?? (d.versions ?? []).find(
        (x: MailTemplateVersion) => x.variantId === vid && x.language === "en" && x.status === "PUBLISHED",
      );
      if (ver) {
        setDraftId(ver.status === "DRAFT" ? ver.versionId : null);
        setEditorMode(ver.editorMode);
        setSubject(ver.subject);
        setBlocks(ver.blocksJson ? JSON.parse(ver.blocksJson) : []);
      } else {
        const def = d.codeDefault?.en;
        setDraftId(null);
        setEditorMode("BLOCKS");
        setSubject(def?.subject ?? d.name);
        setBlocks(def?.blocks ?? []);
      }
      const p = await emailApi.preview(code, { versionId: ver?.versionId, language: "en" });
      setPreviewHtml(p.html);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load template.");
    }
  }, [code]);

  React.useEffect(() => {
    if (!canEdit) return;
    const t = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(t);
  }, [canEdit, load]);

  if (isLoading) {
    return <p className="p-6 text-sm text-muted-foreground">Loading editor…</p>;
  }
  if (!canEdit) {
    notFound();
  }

  const handlePublish = async () => {
    setError(null);
    setStatus(null);
    try {
      let id = draftId;
      if (!id) {
        const d = await emailApi.createDraft(variantId, { language: "en" });
        id = d.versionId;
        setDraftId(id);
      }
      await emailApi.saveDraft(
        id,
        editorMode === "BLOCKS" ? { subject, blocks } : { subject },
      );
      await emailApi.publishVersion(id, changeNote);
      setChangeNote("");
      setDraftId(null);
      setStatus("Published.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Publish failed.");
    }
  };

  const handleSendTest = async () => {
    setError(null);
    try {
      const res = await emailApi.sendTestTemplate(code, { versionId: draftId ?? undefined, language: "en" });
      setStatus(res.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send test failed.");
    }
  };

  if (!detail) {
    return <p className="p-6 text-sm text-muted-foreground">Loading template…</p>;
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{detail.name}</h1>
          <p className="text-sm text-muted-foreground">Edit wording only. Layouts, senders, and HTML are managed by the platform owner.</p>
        </div>
        <button type="button" onClick={handleSendTest} className="min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground">
          Send test to me
        </button>
      </div>

      {status && <div role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-foreground">{status}</div>}
      {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-border bg-card p-4">
          <label className="block text-xs font-medium text-muted-foreground">
            Subject
            <input
              aria-label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
          </label>

          {editorMode === "HTML" ? (
            <div className="rounded-md border border-border bg-muted p-4 text-sm text-muted-foreground">
              Edited in HTML by the platform owner
            </div>
          ) : (
            <div className="space-y-3">
              {blocks.map((block, idx) => {
                if (block.type === "heading" || block.type === "text" || block.type === "note") {
                  return (
                    <label key={idx} className="block text-xs font-medium text-muted-foreground">
                      {block.type === "heading" ? "Heading" : block.type === "note" ? "Note" : "Text"}
                      <textarea
                        aria-label={`${block.type} block ${idx + 1}`}
                        value={block.text ?? ""}
                        onChange={(e) =>
                          setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, text: e.target.value } : b)))
                        }
                        rows={block.type === "heading" ? 1 : 3}
                        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                      />
                    </label>
                  );
                }
                if (block.type === "button") {
                  return (
                    <label key={idx} className="block text-xs font-medium text-muted-foreground">
                      Button label
                      <input
                        aria-label={`Button label ${idx + 1}`}
                        value={block.label ?? ""}
                        onChange={(e) =>
                          setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...b, label: e.target.value } : b)))
                        }
                        className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                      />
                    </label>
                  );
                }
                return null;
              })}
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
            <input
              aria-label="Change note"
              placeholder="Change note (min 3 characters)"
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              className="min-h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
            <button type="button" onClick={handlePublish} className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
              Publish
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Preview</h2>
          <iframe
            title="Email wording preview"
            sandbox=""
            srcDoc={previewHtml}
            className="h-[420px] w-full rounded border border-border bg-white"
          />
        </div>
      </div>
    </div>
  );
}
