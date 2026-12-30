"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import CodeMirror from "@uiw/react-codemirror";
import { html as htmlLang } from "@codemirror/lang-html";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { GripVertical, Trash2 } from "lucide-react";
import {
  emailApi,
  type EmailBlock,
  type MailLanguage,
  type MailTemplateDetail,
  type MailTemplateVariant,
  type MailTemplateVersion,
  type MailVariableDef,
} from "@/lib/api/email";

function SortableBlockItem({
  id,
  block,
  onChange,
  onRemove,
}: {
  id: string;
  block: EmailBlock;
  onChange: (next: EmailBlock) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-col gap-2 rounded-md border border-border bg-background p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={`Reorder ${block.type} block`}
          className="inline-flex min-h-11 min-w-11 cursor-grab items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="flex-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {block.type}
        </span>
        <button
          type="button"
          aria-label={`Remove ${block.type} block`}
          onClick={onRemove}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {(block.type === "heading" || block.type === "text" || block.type === "note") && (
        <textarea
          aria-label={`${block.type} content`}
          value={block.text ?? ""}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
          rows={block.type === "heading" ? 1 : 3}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
        />
      )}
      {block.type === "button" && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            aria-label="Button label"
            placeholder="Button label"
            value={block.label ?? ""}
            onChange={(e) => onChange({ ...block, label: e.target.value })}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <input
            aria-label="Link variable"
            placeholder="Link variable name"
            value={block.linkVar ?? ""}
            onChange={(e) => onChange({ ...block, linkVar: e.target.value })}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>
      )}
      {block.type === "raw_html" && (
        <textarea
          aria-label="Raw HTML block"
          value={block.html ?? ""}
          onChange={(e) => onChange({ ...block, html: e.target.value })}
          rows={3}
          className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs text-foreground"
        />
      )}
    </div>
  );
}

export default function PlatformEmailTemplateEditorPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);

  const [detail, setDetail] = React.useState<MailTemplateDetail | null>(null);
  const [variantId, setVariantId] = React.useState<string>("");
  const [language, setLanguage] = React.useState<MailLanguage>("en");
  const [draftId, setDraftId] = React.useState<string | null>(null);
  const [editorMode, setEditorMode] = React.useState<"BLOCKS" | "HTML">("BLOCKS");
  const [subject, setSubject] = React.useState("");
  const [blocks, setBlocks] = React.useState<EmailBlock[]>([]);
  const [html, setHtml] = React.useState("");
  const [removed, setRemoved] = React.useState<string[]>([]);
  const [previewWidth, setPreviewWidth] = React.useState<"desktop" | "phone">("desktop");
  const [preview, setPreview] = React.useState<{ html: string; text: string; dir: string; lang: string; usedFallback: boolean } | null>(null);
  const [sampleValues, setSampleValues] = React.useState<Record<string, string>>({});
  const [changeNote, setChangeNote] = React.useState("");
  const [history, setHistory] = React.useState<MailTemplateVersion[]>([]);
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [confirmSwitch, setConfirmSwitch] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const loadTemplate = React.useCallback(async () => {
    try {
      const d = await emailApi.getTemplate(code);
      setDetail(d);
      const vid = variantId || d.variants?.[0]?.variantId || "";
      if (vid && !variantId) setVariantId(vid);
      const initSamples: Record<string, string> = {};
      for (const v of d.variables ?? []) initSamples[v.name] = v.sampleValue;
      setSampleValues((prev) => (Object.keys(prev).length ? prev : initSamples));

      const ver = (d.versions ?? []).find(
        (x: MailTemplateVersion) => x.variantId === vid && x.language === language && x.status === "DRAFT",
      ) ?? (d.versions ?? []).find(
        (x: MailTemplateVersion) => x.variantId === vid && x.language === language && x.status === "PUBLISHED",
      );
      if (ver) {
        setDraftId(ver.status === "DRAFT" ? ver.versionId : null);
        setEditorMode(ver.editorMode);
        setSubject(ver.subject);
        setHtml(ver.html);
        setBlocks(ver.blocksJson ? JSON.parse(ver.blocksJson) : []);
      } else {
        const def = language === "ar" && d.codeDefault?.ar ? d.codeDefault.ar : d.codeDefault?.en;
        setDraftId(null);
        setEditorMode("BLOCKS");
        setSubject(def?.subject ?? d.name);
        setBlocks(def?.blocks ?? [{ type: "heading", text: d.name }, { type: "text", text: "" }]);
        setHtml(def?.html ?? "");
      }
      if (vid) {
        setHistory(await emailApi.history(vid, language));
      }
      const p = await emailApi.preview(code, {
        versionId: ver?.versionId,
        language,
        sampleValues: initSamples,
      });
      setPreview(p);
      setRemoved(p.removed ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load template.");
    }
  }, [code, variantId, language]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTemplate();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadTemplate]);

  const ensureDraft = async (forceNew = false): Promise<string> => {
    if (draftId && !forceNew) return draftId;
    const d = await emailApi.createDraft(variantId, { language });
    setDraftId(d.versionId);
    setEditorMode(d.editorMode);
    return d.versionId;
  };

  const handleSaveDraft = async () => {
    setError(null);
    setStatus(null);
    try {
      const id = await ensureDraft();
      const saved = await emailApi.saveDraft(
        id,
        editorMode === "BLOCKS" ? { subject, blocks } : { subject, html },
      );
      setRemoved(saved.removed ?? []);
      setHtml(saved.html);
      setStatus("Draft saved.");
      const p = await emailApi.preview(code, { versionId: id, language, sampleValues });
      setPreview(p);
      setHistory(await emailApi.history(variantId, language));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed.");
    }
  };

  const handlePublish = async () => {
    setError(null);
    setStatus(null);
    try {
      const id = await ensureDraft();
      try {
        await emailApi.saveDraft(
          id,
          editorMode === "BLOCKS" ? { subject, blocks } : { subject, html },
        );
      } catch (saveErr) {
        if (saveErr instanceof Error && /published or archived/i.test(saveErr.message)) {
          const freshId = await ensureDraft(true);
          await emailApi.saveDraft(
            freshId,
            editorMode === "BLOCKS" ? { subject, blocks } : { subject, html },
          );
          await emailApi.publishVersion(freshId, changeNote);
          setChangeNote("");
          setDraftId(null);
          setStatus("Published.");
          await loadTemplate();
          return;
        }
        throw saveErr;
      }
      await emailApi.publishVersion(id, changeNote);
      setChangeNote("");
      setDraftId(null);
      setStatus("Published.");
      await loadTemplate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Publish failed.");
    }
  };

  const handleSwitchToHtml = async () => {
    setError(null);
    try {
      const id = await ensureDraft();
      await emailApi.switchToHtml(id, true);
      setEditorMode("HTML");
      setConfirmSwitch(false);
      setStatus("Switched to HTML mode.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not switch mode.");
    }
  };

  const handleRollback = async (versionId: string) => {
    setError(null);
    try {
      await emailApi.rollbackVersion(versionId);
      setStatus("Rolled back to selected version.");
      await loadTemplate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rollback failed.");
    }
  };

  const handleResetDefault = async () => {
    setError(null);
    try {
      const d = await emailApi.createDraft(variantId, { language, fromDefault: true });
      setDraftId(d.versionId);
      setEditorMode("BLOCKS");
      setSubject(d.subject);
      setBlocks(d.blocksJson ? JSON.parse(d.blocksJson) : []);
      setHtml(d.html);
      setStatus("Draft created from app default.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reset to default.");
    }
  };

  const handleSendTest = async () => {
    setError(null);
    try {
      const res = await emailApi.sendTestTemplate(code, {
        versionId: draftId ?? undefined,
        language,
      });
      setStatus(res.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send test failed.");
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = Number(String(active.id).replace("b-", ""));
    const newIndex = Number(String(over.id).replace("b-", ""));
    setBlocks((items) => arrayMove(items, oldIndex, newIndex));
  };

  if (!detail) {
    return <p className="text-sm text-muted-foreground">Loading template…</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">{detail.name}</h2>
          <p className="text-xs text-muted-foreground">{detail.code}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Variant"
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            {(detail.variants ?? []).map((v: MailTemplateVariant) => (
              <option key={v.variantId} value={v.variantId}>
                {v.name} ({v.audienceKind})
              </option>
            ))}
          </select>
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as MailLanguage)}
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="en">English</option>
            <option value="ar">Arabic</option>
          </select>
          <button type="button" onClick={handleSaveDraft} className="min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground">
            Save draft
          </button>
          <button type="button" onClick={handleSendTest} className="min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground">
            Send test to me
          </button>
          <button type="button" onClick={handleResetDefault} className="min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground">
            Reset to app default
          </button>
          {editorMode === "BLOCKS" && (
            <button type="button" onClick={() => setConfirmSwitch(true)} className="min-h-11 rounded-md border border-border bg-muted px-4 text-sm font-medium text-foreground">
              Switch to HTML
            </button>
          )}
        </div>
      </div>

      {confirmSwitch && (
        <div role="alertdialog" aria-label="Confirm switch to HTML" className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-foreground">
            Switching from blocks to HTML is one-way. You cannot switch back to blocks.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={handleSwitchToHtml} className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
              Confirm switch to HTML
            </button>
            <button type="button" onClick={() => setConfirmSwitch(false)} className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground">
              Cancel
            </button>
          </div>
        </div>
      )}

      {status && <div role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-foreground">{status}</div>}
      {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
      {removed.length > 0 && (
        <div className="rounded-md border border-border bg-muted p-3 text-sm text-foreground">
          Removed: {removed.join(", ")}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-border bg-card p-4">
          <div>
            <label htmlFor="email-subject" className="block text-xs font-medium text-muted-foreground">
              Subject
            </label>
            <input
              id="email-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" aria-label="Available variables">
            {(detail.variables ?? []).map((v: MailVariableDef) => (
              <span
                key={v.name}
                className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-mono text-foreground"
              >
                {`{{${v.name}}}`}
              </span>
            ))}
          </div>

          {editorMode === "BLOCKS" ? (
            <div className="space-y-3">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={blocks.map((_, i) => `b-${i}`)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {blocks.map((block, idx) => (
                      <SortableBlockItem
                        key={`b-${idx}`}
                        id={`b-${idx}`}
                        block={block}
                        onChange={(next) =>
                          setBlocks((prev) => prev.map((b, i) => (i === idx ? next : b)))
                        }
                        onRemove={() => setBlocks((prev) => prev.filter((_, i) => i !== idx))}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
              <div className="flex flex-wrap gap-2">
                {(["heading", "text", "button", "note", "divider", "raw_html"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      setBlocks((prev) => [
                        ...prev,
                        t === "button"
                          ? { type: "button", label: "Open", linkVar: "appUrl" }
                          : t === "raw_html"
                            ? { type: "raw_html", html: "<p></p>" }
                            : { type: t, text: "" },
                      ])
                    }
                    className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground"
                  >
                    + {t}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-md border border-input">
              <CodeMirror
                value={html}
                height="320px"
                extensions={[htmlLang()]}
                onChange={(val) => setHtml(val)}
              />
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

        <div className="space-y-4 rounded-lg border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Live preview</h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewWidth("desktop")}
                className={`min-h-11 rounded-md border px-3 text-xs font-medium ${previewWidth === "desktop" ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground"}`}
              >
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewWidth("phone")}
                className={`min-h-11 rounded-md border px-3 text-xs font-medium ${previewWidth === "phone" ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground"}`}
              >
                Phone (390 px)
              </button>
            </div>
          </div>

          {preview?.usedFallback && (
            <p className="text-xs text-muted-foreground">No Arabic version published yet — showing English fallback.</p>
          )}

          <div className="flex justify-center overflow-x-auto rounded-md border border-border bg-muted/40 p-3">
            <iframe
              title="Email preview"
              sandbox=""
              srcDoc={preview?.html ?? ""}
              style={{ width: previewWidth === "phone" ? 390 : "100%", height: 420 }}
              className="rounded border border-border bg-white"
            />
          </div>
        </div>
      </div>

      <section className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-base font-semibold text-foreground">Version history</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Version</th>
                <th className="py-2 pr-4">Mode</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Published by</th>
                <th className="py-2 pr-4">Note</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.versionId} className="border-b border-border last:border-0">
                  <td className="py-2 pr-4 font-medium text-foreground">v{h.versionNo}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{h.editorMode}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{h.status}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{h.publishedByName ? `Published by ${h.publishedByName}` : "—"}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{h.changeNote || "—"}</td>
                  <td className="py-2 text-right">
                    {h.status === "ARCHIVED" && (
                      <button
                        type="button"
                        onClick={() => handleRollback(h.versionId)}
                        className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        Roll back
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
