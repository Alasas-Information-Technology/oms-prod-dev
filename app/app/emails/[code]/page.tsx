"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Eye,
  GripVertical,
  Image as ImageIcon,
  Lock,
  Monitor,
  Redo2,
  Send,
  Smartphone,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import {
  emailApi,
  hrEmailApi,
  type EmailBlock,
  type HrBrandStyle,
  type HrVersionChanges,
  type MailAssetRow,
  type MailLanguage,
  type MailTemplateDetail,
  type MailTemplateVersion,
  type MailVariableDef,
} from "@/lib/api/email";

type HrBlock = EmailBlock & { id: string; translate?: boolean };

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

function withIds(blocks: EmailBlock[]): HrBlock[] {
  return blocks.map((b, i) => ({
    ...b,
    id: `b-${i}-${b.type}`,
    translate: (b as HrBlock).translate,
  }));
}

function stripIds(blocks: HrBlock[]): EmailBlock[] {
  return blocks.map((b) => {
    const copy: Partial<HrBlock> = { ...b };
    delete copy.id;
    return copy as EmailBlock;
  });
}

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapePreviewInline(value: string): string {
  return escapeHtml(value).replace(
    /&lt;(\/?)(strong|em|b|i|u|br)\s*\/?&gt;/gi,
    "<$1$2>",
  );
}

function applySampleValues(text: string, vars: MailVariableDef[], showExample: boolean): string {
  if (!showExample) return text;
  let out = text;
  for (const v of vars) out = out.replaceAll(`{{${v.name}}}`, v.sampleValue);
  return out;
}

function findMissingRequired(
  subject: string,
  blocks: HrBlock[],
  vars: MailVariableDef[],
): MailVariableDef[] {
  const combined = [
    subject,
    ...blocks.map((b) =>
      [
        b.text,
        b.label,
        b.linkVar ? `{{${b.linkVar}}}` : "",
        b.codeVar ? `{{${b.codeVar}}}` : "",
        ...(b.rows ?? []).map((r) => `${r.label} ${r.value}`),
      ].join(" "),
    ),
  ].join(" ");
  return vars.filter((v) => v.required && !combined.includes(`{{${v.name}}}`));
}

function buildLivePreviewHtml(opts: {
  blocks: HrBlock[];
  vars: MailVariableDef[];
  showExample: boolean;
  brand: HrBrandStyle | null;
  lang: MailLanguage;
}): string {
  const color = opts.brand?.branding.primaryColor || "#0f2942";
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#0f2942";
  const footerEn = escapeHtml(opts.brand?.branding.footerEn || "Dubai Integrated Economic Zones Authority");
  const footerAr = opts.brand?.branding.footerAr ? escapeHtml(opts.brand.branding.footerAr) : "";
  const showAppName = opts.brand?.branding.showAppName !== false;
  const dir = opts.lang === "ar" ? "rtl" : "ltr";

  const body = opts.blocks
    .map((b) => {
      const txt = escapePreviewInline(applySampleValues(b.text ?? "", opts.vars, opts.showExample));
      switch (b.type) {
        case "heading":
          return `<h2 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">${txt}</h2>`;
        case "text":
          return `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">${txt}</p>`;
        case "note":
          return `<div style="margin:0 0 14px;padding:12px 14px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:6px;font-size:13px;color:#475569;">${txt}</div>`;
        case "details": {
          const rows = (b.rows ?? [])
            .map(
              (r) =>
                `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">${escapeHtml(r.label)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;font-weight:600;color:#0f172a;">${escapePreviewInline(applySampleValues(r.value, opts.vars, opts.showExample))}</td></tr>`,
            )
            .join("");
          return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;border:1px solid #e2e8f0;border-radius:6px;background:#f8fafc;">${rows}</table>`;
        }
        case "button":
          return `<p style="margin:18px 0;"><span style="display:inline-block;background:${safeColor};color:#ffffff;padding:12px 22px;border-radius:6px;font-size:14px;font-weight:600;">${escapeHtml(b.label || "Open link")}</span></p>`;
        case "pin":
          return `<div style="margin:16px 0;padding:14px;background:#f1f5f9;border-radius:6px;text-align:center;font-family:monospace;font-size:22px;letter-spacing:6px;color:#0f172a;">${opts.showExample ? "482913" : `{{${escapeHtml(b.codeVar || "code")}}}`}</div>`;
        case "image":
          return `<div style="margin:14px 0;padding:14px;border:1px dashed #cbd5e1;border-radius:6px;text-align:center;font-size:12px;color:#64748b;">Picture: ${escapeHtml(b.alt || "Email picture")}</div>`;
        case "divider":
          return `<hr style="border:0;border-top:1px solid #e2e8f0;margin:18px 0;" />`;
        case "spacer":
          return `<div style="height:${b.height || 16}px;"></div>`;
        default:
          return "";
      }
    })
    .join("");

  return `<!DOCTYPE html><html lang="${opts.lang}" dir="${dir}"><body style="margin:0;padding:16px;background:#f8fafc;font-family:Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
      <tr><td style="background:${safeColor};color:#ffffff;padding:16px 20px;font-size:16px;font-weight:700;">${showAppName ? "RASIKH — DIEZ OMS" : ""}</td></tr>
      <tr><td style="padding:22px 20px;">${body}</td></tr>
      <tr><td style="padding:14px 20px;background:#f1f5f9;color:#475569;font-size:12px;"><div>${footerEn}</div>${footerAr ? `<div dir="rtl" style="margin-top:4px;">${footerAr}</div>` : ""}</td></tr>
    </table>
  </body></html>`;
}

function SortableBlock({
  block,
  index,
  total,
  selected,
  onSelect,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
  onTryDeleteChip,
  vars,
  assets,
  dir,
}: {
  block: HrBlock;
  index: number;
  total: number;
  selected: boolean;
  onSelect: () => void;
  onChange: (next: HrBlock) => void;
  onMove: (delta: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onTryDeleteChip: (blockIndex: number, v: MailVariableDef) => void;
  vars: MailVariableDef[];
  assets: MailAssetRow[];
  dir: "ltr" | "rtl";
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: block.id,
  });
  const style = {
    transform: transform
      ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
      : undefined,
    transition,
  };

  const displayText = block.text ?? "";
  const matchedChips = vars.filter((v) => displayText.includes(`{{${v.name}}}`));
  const blockLabel =
    block.type === "note"
      ? "Note box"
      : block.type === "details"
        ? "Details list"
        : block.type === "divider"
          ? "Line"
          : block.type === "spacer"
            ? "Space"
            : block.type;

  return (
    <div
      ref={setNodeRef}
      style={style}
      dir={dir}
      role="group"
      aria-label={`Block ${index + 1} of ${total}: ${blockLabel}`}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "ArrowUp") {
          e.preventDefault();
          onMove(-1);
        } else if ((e.ctrlKey || e.metaKey) && e.key === "ArrowDown") {
          e.preventDefault();
          onMove(1);
        }
      }}
      className={`rounded-lg border p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        selected ? "border-primary bg-primary/5" : "border-border bg-background hover:border-primary/40"
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Drag block ${index + 1}`}
            {...attributes}
            {...listeners}
            className={`inline-flex min-h-11 min-w-11 touch-none cursor-grab items-center justify-center rounded text-muted-foreground hover:bg-muted ${FOCUS}`}
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="text-xs font-medium capitalize text-muted-foreground">
            {blockLabel}
          </span>
          {block.translate && (
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200">
              Translate this
            </span>
          )}
        </div>

        {selected && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Move up"
              disabled={index === 0}
              onClick={(e) => {
                e.stopPropagation();
                onMove(-1);
              }}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-border text-foreground hover:bg-muted disabled:opacity-40 ${FOCUS}`}
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Move down"
              disabled={index === total - 1}
              onClick={(e) => {
                e.stopPropagation();
                onMove(1);
              }}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-border text-foreground hover:bg-muted disabled:opacity-40 ${FOCUS}`}
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Duplicate block"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate();
              }}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-border text-foreground hover:bg-muted ${FOCUS}`}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Remove block"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-destructive/40 text-destructive hover:bg-destructive/10 ${FOCUS}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {(block.type === "heading" || block.type === "text" || block.type === "note") && (
        <textarea
          aria-label={`${blockLabel} text`}
          rows={block.type === "heading" ? 1 : 3}
          value={displayText}
          onChange={(e) => onChange({ ...block, text: e.target.value, translate: false })}
          className={`w-full rounded-md border border-input bg-background px-3 py-2 text-foreground ${FOCUS} ${
            block.type === "heading" ? "text-lg font-semibold" : "text-sm"
          }`}
        />
      )}

      {block.type === "details" && (
        <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3 text-xs">
          {(block.rows ?? []).length === 0 ? (
            <p className="text-muted-foreground">No detail rows configured.</p>
          ) : (
            (block.rows ?? []).map((r, rIdx) => (
              <div key={rIdx} className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  aria-label={`Detail label ${rIdx + 1}`}
                  value={r.label}
                  onChange={(e) => {
                    const nextRows = (block.rows ?? []).map((row, idx) =>
                      idx === rIdx ? { ...row, label: e.target.value } : row,
                    );
                    onChange({ ...block, rows: nextRows });
                  }}
                  className={`min-h-10 rounded-md border border-input bg-background px-2.5 text-xs text-foreground ${FOCUS}`}
                />
                <input
                  type="text"
                  aria-label={`Detail value ${rIdx + 1}`}
                  value={r.value}
                  onChange={(e) => {
                    const nextRows = (block.rows ?? []).map((row, idx) =>
                      idx === rIdx ? { ...row, value: e.target.value } : row,
                    );
                    onChange({ ...block, rows: nextRows });
                  }}
                  className={`min-h-10 rounded-md border border-input bg-background px-2.5 text-xs text-foreground ${FOCUS}`}
                />
              </div>
            ))
          )}
        </div>
      )}

      {block.type === "button" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            type="text"
            aria-label="Button text"
            value={block.label ?? ""}
            onChange={(e) => onChange({ ...block, label: e.target.value, translate: false })}
            placeholder="Button text"
            className={`min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
          />
          <select
            aria-label="Button link"
            value={block.linkVar ?? ""}
            onChange={(e) => onChange({ ...block, linkVar: e.target.value || undefined })}
            className={`min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
          >
            <option value="">Choose a link…</option>
            {vars
              .filter((v) => v.kind === "link")
              .map((v) => (
                <option key={v.name} value={v.name}>
                  {v.label}
                </option>
              ))}
          </select>
        </div>
      )}

      {block.type === "image" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <select
              aria-label="Uploaded picture"
              value={block.assetId ?? ""}
              onChange={(e) => onChange({ ...block, assetId: e.target.value || undefined })}
              className={`min-h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
            >
              <option value="">Choose picture…</option>
              {assets.map((a) => (
                <option key={a.assetId} value={a.assetId}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            aria-label="Picture description"
            value={block.alt ?? ""}
            onChange={(e) => onChange({ ...block, alt: e.target.value })}
            placeholder="Describe this picture"
            className={`min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
          />
        </div>
      )}

      {block.type === "pin" && (
        <div className="rounded-md bg-muted/50 p-3 text-center font-mono text-lg tracking-widest text-foreground">
          {`{{${block.codeVar || "code"}}}`}
        </div>
      )}

      {block.type === "divider" && <hr className="my-2 border-border" />}
      {block.type === "spacer" && (
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground" htmlFor={`sp-${block.id}`}>
            Height (px)
          </label>
          <input
            id={`sp-${block.id}`}
            type="number"
            min={4}
            max={120}
            value={block.height ?? 16}
            onChange={(e) => onChange({ ...block, height: Number(e.target.value) })}
            className={`min-h-10 w-24 rounded-md border border-input bg-background px-2 text-xs tabular-nums text-foreground ${FOCUS}`}
          />
        </div>
      )}

      {matchedChips.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {matchedChips.map((chip) => (
            <span
              key={chip.name}
              className="inline-flex min-h-8 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
            >
              <span>{chip.label}</span>
              {chip.required && <span className="text-[10px] opacity-75">(required)</span>}
              <button
                type="button"
                aria-label={`Remove ${chip.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onTryDeleteChip(index, chip);
                }}
                className={`ms-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-primary/20 ${FOCUS}`}
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HrEmailEditorPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code || "");

  const [detail, setDetail] = React.useState<MailTemplateDetail | null>(null);
  const [brands, setBrands] = React.useState<HrBrandStyle[]>([]);
  const [assets, setAssets] = React.useState<MailAssetRow[]>([]);
  const [variantId, setVariantId] = React.useState<string>("");
  const [language, setLanguage] = React.useState<MailLanguage>("en");
  const [versionId, setVersionId] = React.useState<string | null>(null);
  const [subject, setSubject] = React.useState("");
  const [blocks, setBlocks] = React.useState<HrBlock[]>([]);
  const [history, setHistory] = React.useState<MailTemplateVersion[]>([]);
  const [selectedIdx, setSelectedIdx] = React.useState<number>(0);

  // Arabic draft state (persisted!)
  const [arVersionId, setArVersionId] = React.useState<string | null>(null);
  const [arSubject, setArSubject] = React.useState("");
  const [arBlocks, setArBlocks] = React.useState<HrBlock[]>([]);

  // Undo / redo stacks (English only; disabled while editing Arabic to prevent silent cross-language edits)
  const [undoStack, setUndoStack] = React.useState<Array<{ subject: string; blocks: HrBlock[] }>>([]);
  const [redoStack, setRedoStack] = React.useState<Array<{ subject: string; blocks: HrBlock[] }>>([]);

  // UI state
  const [showExample, setShowExample] = React.useState(true);
  const [device, setDevice] = React.useState<"desktop" | "phone">("desktop");
  const [saveLabel, setSaveLabel] = React.useState("");
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Confirm dialogs (disable live email, rollback version)
  const [confirmDisable, setConfirmDisable] = React.useState(false);
  const [confirmRollbackId, setConfirmRollbackId] = React.useState<string | null>(null);

  // Check-before-live modal
  const [checkOpen, setCheckOpen] = React.useState(false);
  const [changes, setChanges] = React.useState<HrVersionChanges | null>(null);
  const [changeNote, setChangeNote] = React.useState("");
  const [goingLive, setGoingLive] = React.useState(false);

  // Audience group form
  const [diffName, setDiffName] = React.useState("");
  const [diffGroup, setDiffGroup] = React.useState("");
  const [diffOpen, setDiffOpen] = React.useState(false);

  const autosaveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const arAutosaveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLoadedRef = React.useRef(false);
  const nextIdRef = React.useRef(100);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const load = React.useCallback(async () => {
    try {
      setError(null);
      const [d, a, bList] = await Promise.all([
        emailApi.getTemplate(code),
        emailApi.listAssets(),
        hrEmailApi.listBrands(),
      ]);
      setDetail(d);
      setAssets(a || []);
      setBrands(bList || []);
      const v = d.variants.find((x) => x.audienceKind === "DEFAULT") || d.variants[0];
      if (!v) return;
      setVariantId(v.variantId);

      const enVers = d.versions.filter((x) => x.variantId === v.variantId && x.language === "en");
      const activeEn =
        enVers.find((x) => x.status === "DRAFT") || enVers.find((x) => x.status === "PUBLISHED");
      if (activeEn) {
        setVersionId(activeEn.versionId);
        setSubject(activeEn.subject);
        setBlocks(withIds(activeEn.blocksJson ? JSON.parse(activeEn.blocksJson) : []));
      } else if (d.codeDefault) {
        setVersionId(null);
        setSubject(d.codeDefault.en.subject);
        setBlocks(withIds(d.codeDefault.en.blocks));
      }

      const arVers = d.versions.filter((x) => x.variantId === v.variantId && x.language === "ar");
      const activeAr =
        arVers.find((x) => x.status === "DRAFT") || arVers.find((x) => x.status === "PUBLISHED");
      if (activeAr) {
        setArVersionId(activeAr.versionId);
        setArSubject(activeAr.subject);
        setArBlocks(withIds(activeAr.blocksJson ? JSON.parse(activeAr.blocksJson) : []));
      }

      setHistory(await emailApi.history(v.variantId, language));
      lastLoadedRef.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this email.");
    }
  }, [code, language]);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  // Reload history cleanly when switching between English and Arabic.
  React.useEffect(() => {
    if (!variantId) return;
    emailApi
      .history(variantId, language)
      .then(setHistory)
      .catch(() => {});
  }, [variantId, language]);

  const pushHistory = (nextSubj: string, nextBlocks: HrBlock[]) => {
    setUndoStack((s) => [...s.slice(-20), { subject, blocks }]);
    setRedoStack([]);
    setSubject(nextSubj);
    setBlocks(nextBlocks);
  };

  const undo = React.useCallback(() => {
    if (language === "ar") return;
    setUndoStack((s) => {
      if (!s.length) return s;
      const prev = s[s.length - 1];
      setRedoStack((r) => [...r, { subject, blocks }]);
      setSubject(prev.subject);
      setBlocks(prev.blocks);
      return s.slice(0, -1);
    });
  }, [language, subject, blocks]);

  const redo = React.useCallback(() => {
    if (language === "ar") return;
    setRedoStack((r) => {
      if (!r.length) return r;
      const next = r[r.length - 1];
      setUndoStack((s) => [...s, { subject, blocks }]);
      setSubject(next.subject);
      setBlocks(next.blocks);
      return r.slice(0, -1);
    });
  }, [language, subject, blocks]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (checkOpen) setCheckOpen(false);
        else if (confirmDisable) setConfirmDisable(false);
        else if (confirmRollbackId) setConfirmRollbackId(null);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && language === "en") {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, language, checkOpen, confirmDisable, confirmRollbackId]);

  const ensureEnDraft = async (): Promise<string | null> => {
    if (versionId && detail?.versions.find((v) => v.versionId === versionId)?.status === "DRAFT") {
      return versionId;
    }
    if (!variantId) return null;
    const d = await emailApi.createDraft(variantId, { language: "en" });
    setVersionId(d.versionId);
    return d.versionId;
  };

  const ensureArDraft = async (): Promise<string | null> => {
    if (arVersionId && detail?.versions.find((v) => v.versionId === arVersionId)?.status === "DRAFT") {
      return arVersionId;
    }
    if (!variantId) return null;
    const d = await emailApi.createDraft(variantId, { language: "ar" });
    setArVersionId(d.versionId);
    return d.versionId;
  };

  const saveNow = async (lang: MailLanguage, nextSubj: string, nextBlocks: HrBlock[]) => {
    setSaveError(null);
    setSaveLabel(lang === "ar" ? "Saving Arabic…" : "Saving…");
    try {
      const id = lang === "ar" ? await ensureArDraft() : await ensureEnDraft();
      if (!id) return;
      const saved = await hrEmailApi.autosave(id, {
        subject: nextSubj,
        blocks: stripIds(nextBlocks),
      });
      setSaveLabel(
        `${lang === "ar" ? "Arabic saved" : saved.label} ${new Date(saved.savedAt).toLocaleTimeString("en-GB", {
          timeZone: "Asia/Dubai",
          hour: "2-digit",
          minute: "2-digit",
        })}`,
      );
    } catch (err) {
      setSaveLabel("");
      setSaveError(
        err instanceof Error
          ? `Could not save: ${err.message}`
          : "Could not save your changes. Click Retry save to try again.",
      );
    }
  };

  const triggerEnAutosave = (nextSubj: string, nextBlocks: HrBlock[]) => {
    if (!lastLoadedRef.current) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    setSaveError(null);
    setSaveLabel("Saving…");
    autosaveTimer.current = setTimeout(() => {
      void saveNow("en", nextSubj, nextBlocks);
    }, 2200);
  };

  const triggerArAutosave = (nextSubj: string, nextBlocks: HrBlock[]) => {
    if (!lastLoadedRef.current) return;
    if (arAutosaveTimer.current) clearTimeout(arAutosaveTimer.current);
    setSaveError(null);
    setSaveLabel("Saving Arabic…");
    arAutosaveTimer.current = setTimeout(() => {
      void saveNow("ar", nextSubj, nextBlocks);
    }, 2200);
  };

  const updateBlock = (idx: number, next: HrBlock) => {
    const arr = blocks.map((b, i) => (i === idx ? next : b));
    pushHistory(subject, arr);
    triggerEnAutosave(subject, arr);
  };

  const moveBlock = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= blocks.length) return;
    const arr = arrayMove(blocks, idx, target);
    pushHistory(subject, arr);
    setSelectedIdx(target);
    triggerEnAutosave(subject, arr);
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = blocks.findIndex((b) => b.id === active.id);
    const newIdx = blocks.findIndex((b) => b.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    const arr = arrayMove(blocks, oldIdx, newIdx);
    pushHistory(subject, arr);
    setSelectedIdx(newIdx);
    triggerEnAutosave(subject, arr);
  };

  const addBlock = (type: EmailBlock["type"]) => {
    nextIdRef.current += 1;
    const fresh: HrBlock = {
      id: `b-${nextIdRef.current}-${type}`,
      type,
      text: type === "heading" ? "New heading" : type === "text" || type === "note" ? "New text" : undefined,
      label: type === "button" ? "Open link" : undefined,
      assetId: type === "image" ? assets[0]?.assetId || undefined : undefined,
      alt: type === "image" ? "Email picture" : undefined,
      height: type === "spacer" ? 16 : undefined,
    };
    const arr = [...blocks, fresh];
    pushHistory(subject, arr);
    setSelectedIdx(arr.length - 1);
    triggerEnAutosave(subject, arr);
  };

  const insertChip = (v: MailVariableDef) => {
    const target = blocks[selectedIdx] ?? blocks[0];
    if (!target) return;
    const idx = blocks[selectedIdx] ? selectedIdx : 0;
    updateBlock(idx, { ...target, text: `${target.text ?? ""} {{${v.name}}}`.trim(), translate: false });
    setNotice(`Added "${v.label}"`);
  };

  // Fixed: delete from the actual clicked block index, never stale selectedIdx.
  const onTryDeleteChip = (blockIdx: number, chip: MailVariableDef) => {
    if (chip.required) {
      setError(`The ${chip.label.toLowerCase()} must stay in this email.`);
      return;
    }
    const target = blocks[blockIdx];
    if (!target?.text) return;
    updateBlock(blockIdx, {
      ...target,
      text: target.text.replaceAll(`{{${chip.name}}}`, "").trim(),
    });
  };

  const startArabic = async () => {
    if (!variantId) return;
    setError(null);
    try {
      const res = await hrEmailApi.startArabic(variantId);
      setArVersionId(res.versionId);
      setArSubject(subject);
      setArBlocks(withIds(res.blocks));
      setLanguage("ar");
      setNotice("Arabic copy created. Translate each amber-marked box—edits save automatically.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the Arabic version.");
    }
  };

  const openCheck = async () => {
    setError(null);
    try {
      const id = language === "ar" ? await ensureArDraft() : await ensureEnDraft();
      if (!id) return;
      setChanges(await hrEmailApi.getChanges(id));
      setCheckOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check changes.");
    }
  };

  // Fixed: fail loudly if pre-publish autosave fails instead of publishing stale text.
  const makeLive = async () => {
    const targetId = language === "ar" ? arVersionId : versionId;
    if (!targetId) return;
    setGoingLive(true);
    setError(null);
    try {
      await hrEmailApi.autosave(targetId, {
        subject: language === "ar" ? arSubject : subject,
        blocks: stripIds(language === "ar" ? arBlocks : blocks),
      });
      await emailApi.publishVersion(
        targetId,
        changeNote.trim() || `Updated ${language === "ar" ? "Arabic" : "English"} wording`,
      );
      setCheckOpen(false);
      setChangeNote("");
      setSaveError(null);
      setNotice(`Your ${language === "ar" ? "Arabic" : "English"} changes are now live.`);
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not make live: ${err.message}`
          : "Could not save and publish your changes. Nothing went live.",
      );
    } finally {
      setGoingLive(false);
    }
  };

  const sendTest = async () => {
    setError(null);
    try {
      const r = await emailApi.sendTestTemplate(code, {
        versionId: (language === "ar" ? arVersionId : versionId) ?? undefined,
        language,
      });
      setNotice(r.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send test email.");
    }
  };

  const assignLook = async (layoutId: string) => {
    if (!detail) return;
    setError(null);
    try {
      await hrEmailApi.assignTemplateBrand(code, layoutId || null);
      setDetail({ ...detail, layoutId: layoutId || null } as MailTemplateDetail);
      setNotice("Updated brand style for this email.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update brand style.");
    }
  };

  const toggleEnabled = async (nextEnabled: boolean) => {
    setError(null);
    try {
      await emailApi.setTemplateEnabled(code, nextEnabled);
      setConfirmDisable(false);
      setNotice(nextEnabled ? "Email turned on." : "Email turned off.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change email status.");
    }
  };

  if (error && !detail) {
    return (
      <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="py-10 text-sm text-muted-foreground" aria-busy="true">
        Loading email…
      </div>
    );
  }

  const assignedBrand =
    brands.find((b) => b.layoutId === (detail as { layoutId?: string }).layoutId) ||
    brands.find((b) => b.isDefault) ||
    null;
  const activeSubject = language === "ar" && arVersionId ? arSubject : subject;
  const activeBlocks = language === "ar" && arVersionId ? arBlocks : blocks;
  const activePreviewHtml = buildLivePreviewHtml({
    blocks: activeBlocks,
    vars: detail.variables,
    showExample,
    brand: assignedBrand,
    lang: language,
  });
  const missingReq = findMissingRequired(activeSubject, activeBlocks, detail.variables);
  const arLive = detail.versions.some((v) => v.language === "ar" && v.status === "PUBLISHED");

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Link href="/app/emails" className={`inline-flex min-h-9 items-center gap-1 rounded text-xs text-muted-foreground hover:text-foreground ${FOCUS}`}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to all emails
          </Link>
          <h2 className="break-words text-xl font-semibold text-foreground">{detail.name}</h2>
          {detail.description && <p className="text-sm text-muted-foreground">{detail.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className={`rounded-full px-3 py-1 text-xs font-medium ${saveLabel ? "bg-muted text-muted-foreground" : "sr-only"}`}
          >
            {saveLabel}
          </span>
          <button
            type="button"
            onClick={undo}
            disabled={language === "ar" || !undoStack.length}
            aria-label="Undo"
            title={language === "ar" ? "Undo is available in English mode" : undefined}
            className={`inline-flex min-h-11 items-center gap-1 rounded-md border border-border px-3 text-sm disabled:opacity-40 ${FOCUS}`}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={language === "ar" || !redoStack.length}
            aria-label="Redo"
            title={language === "ar" ? "Redo is available in English mode" : undefined}
            className={`inline-flex min-h-11 items-center gap-1 rounded-md border border-border px-3 text-sm disabled:opacity-40 ${FOCUS}`}
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
            Redo
          </button>
          <button
            type="button"
            onClick={() => void sendTest()}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted ${FOCUS}`}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Send me a test
          </button>
          <button
            type="button"
            onClick={() => void openCheck()}
            className={`min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 ${FOCUS}`}
          >
            Make {language === "ar" ? "Arabic" : "it"} live
          </button>
        </div>
      </div>

      {/* Controls bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm">
        {detail.isSecurity ? (
          <span className="inline-flex min-h-11 items-center gap-1.5 text-muted-foreground">
            <Lock className="h-4 w-4" aria-hidden="true" />
            Always on for security
          </span>
        ) : (
          <label className="inline-flex min-h-11 items-center gap-2 text-foreground">
            <input
              type="checkbox"
              checked={detail.isEnabled}
              onChange={() => {
                if (detail.isEnabled) setConfirmDisable(true);
                else void toggleEnabled(true);
              }}
              className={`h-4 w-4 rounded accent-primary ${FOCUS}`}
            />
            {detail.isEnabled ? "Email is on" : "Email is off"}
          </label>
        )}

        <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <span>Brand style:</span>
          <select
            aria-label="Brand style"
            value={(detail as { layoutId?: string }).layoutId ?? ""}
            onChange={(e) => void assignLook(e.target.value)}
            className={`min-h-11 rounded-md border border-input bg-background px-2.5 text-sm text-foreground ${FOCUS}`}
          >
            {brands.map((b) => (
              <option key={b.layoutId} value={b.layoutId}>
                {b.name}
                {b.isDefault ? " (default)" : ""}
              </option>
            ))}
          </select>
        </label>

        <div className="flex gap-1" role="group" aria-label="Language">
          <button
            type="button"
            aria-pressed={language === "en"}
            onClick={() => setLanguage("en")}
            className={`min-h-11 rounded-md border px-3 text-xs font-medium ${FOCUS} ${language === "en" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
          >
            English
          </button>
          {arVersionId ? (
            <button
              type="button"
              aria-pressed={language === "ar"}
              onClick={() => setLanguage("ar")}
              className={`min-h-11 rounded-md border px-3 text-xs font-medium ${FOCUS} ${language === "ar" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
            >
              Arabic
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startArabic()}
              className={`min-h-11 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
            >
              Start Arabic
            </button>
          )}
        </div>

        {!arLive && (
          <span className="text-xs text-muted-foreground">
            Arabic readers get English until Arabic is live.
          </span>
        )}
      </div>

      {confirmDisable && (
        <div
          role="alertdialog"
          aria-label="Confirm turning off email"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground"
        >
          <span>Turn off <strong>{detail.name}</strong>? New emails of this kind will stop sending.</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmDisable(false)}
              className={`min-h-10 rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted ${FOCUS}`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void toggleEnabled(false)}
              className={`min-h-10 rounded-md bg-destructive px-3 text-xs font-medium text-destructive-foreground hover:opacity-90 ${FOCUS}`}
            >
              Turn off email
            </button>
          </div>
        </div>
      )}

      {saveError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <span>{saveError}</span>
          <button
            type="button"
            onClick={() => void saveNow(language, activeSubject, activeBlocks)}
            className={`min-h-10 rounded-md border border-destructive/40 bg-background px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
          >
            Retry save
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}
      {missingReq.length > 0 && (
        <div role="alert" className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
          {missingReq.map((m) => `The ${m.label.toLowerCase()} must stay in this email.`).join(" ")}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_440px]">
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          {language === "ar" && arVersionId ? (
            <div className="space-y-4" dir="rtl">
              <div className="space-y-1.5">
                <label htmlFor="hr-ar-subject" className="block text-sm font-medium text-foreground">
                  Subject line (Arabic)
                </label>
                <input
                  id="hr-ar-subject"
                  type="text"
                  value={arSubject}
                  onChange={(e) => {
                    setArSubject(e.target.value);
                    triggerArAutosave(e.target.value, arBlocks);
                  }}
                  className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
                />
              </div>

              <div className="space-y-3">
                {arBlocks.map((b, i) => (
                  <div key={b.id} className="rounded-lg border border-border bg-background p-3">
                    <div className="mb-1.5 flex items-center gap-2">
                      <span className="text-xs capitalize text-muted-foreground">{b.type}</span>
                      {b.translate && (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                          Translate this
                        </span>
                      )}
                    </div>
                    {(b.type === "heading" || b.type === "text" || b.type === "note") && (
                      <textarea
                        aria-label={`Arabic ${b.type} ${i + 1}`}
                        rows={b.type === "heading" ? 1 : 3}
                        value={b.text ?? ""}
                        onChange={(e) => {
                          const next = arBlocks.map((x, idx) =>
                            idx === i ? { ...x, text: e.target.value, translate: false } : x,
                          );
                          setArBlocks(next);
                          triggerArAutosave(arSubject, next);
                        }}
                        className={`w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ${FOCUS}`}
                      />
                    )}
                    {b.type === "button" && (
                      <input
                        type="text"
                        aria-label={`Arabic button ${i + 1}`}
                        value={b.label ?? ""}
                        onChange={(e) => {
                          const next = arBlocks.map((x, idx) =>
                            idx === i ? { ...x, label: e.target.value, translate: false } : x,
                          );
                          setArBlocks(next);
                          triggerArAutosave(arSubject, next);
                        }}
                        className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
                      />
                    )}
                    {(b.type === "image" || b.type === "pin" || b.type === "details" || b.type === "divider" || b.type === "spacer") && (
                      <p className="text-xs text-muted-foreground">
                        {b.type === "pin"
                          ? `Verification code box ({{${b.codeVar || "code"}}})`
                          : b.type === "image"
                            ? `Picture: ${b.alt || "Email picture"}`
                            : b.type === "details"
                              ? `Details list (${(b.rows ?? []).length} rows)`
                              : b.type === "divider"
                                ? "Horizontal divider line"
                                : `Space (${b.height ?? 16}px)`}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label htmlFor="hr-subject" className="block text-sm font-medium text-foreground">
                  Subject line
                </label>
                <input
                  id="hr-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    pushHistory(e.target.value, blocks);
                    triggerEnAutosave(e.target.value, blocks);
                  }}
                  className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
                />
              </div>

              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-3">
                    {blocks.map((b, i) => (
                      <SortableBlock
                        key={b.id}
                        block={b}
                        index={i}
                        total={blocks.length}
                        selected={selectedIdx === i}
                        onSelect={() => setSelectedIdx(i)}
                        onChange={(next) => updateBlock(i, next)}
                        onMove={(delta) => moveBlock(i, delta)}
                        onDuplicate={() => {
                          nextIdRef.current += 1;
                          const copy = { ...b, id: `b-${nextIdRef.current}` };
                          const arr = [...blocks.slice(0, i + 1), copy, ...blocks.slice(i + 1)];
                          pushHistory(subject, arr);
                          triggerEnAutosave(subject, arr);
                        }}
                        onRemove={() => {
                          const arr = blocks.filter((_, idx) => idx !== i);
                          pushHistory(subject, arr);
                          triggerEnAutosave(subject, arr);
                        }}
                        onTryDeleteChip={onTryDeleteChip}
                        vars={detail.variables}
                        assets={assets}
                        dir="ltr"
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>

              <div className="flex flex-wrap gap-1.5 border-t border-border pt-3">
                {(
                  [
                    ["heading", "Heading"],
                    ["text", "Text"],
                    ["button", "Button"],
                    ["image", "Picture"],
                    ["note", "Note box"],
                    ["divider", "Line"],
                    ["spacer", "Space"],
                  ] as Array<[EmailBlock["type"], string]>
                ).map(([t, label]) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addBlock(t)}
                    className={`min-h-11 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
                  >
                    + {label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Insert information into selected box (fields marked * are required):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {detail.variables.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => insertChip(v)}
                      className={`inline-flex min-h-10 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-3 text-xs font-medium text-primary hover:bg-primary/20 ${FOCUS}`}
                    >
                      <span>{v.label}</span>
                      {v.required && <span className="text-[10px]">*</span>}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <aside className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Live preview</h3>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                aria-pressed={showExample}
                onClick={() => setShowExample((s) => !s)}
                className={`inline-flex min-h-10 items-center gap-1 rounded border px-2.5 text-xs ${FOCUS} ${showExample ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Example
              </button>
              <button
                type="button"
                aria-pressed={device === "desktop"}
                onClick={() => setDevice("desktop")}
                className={`inline-flex min-h-10 items-center gap-1 rounded border px-2.5 text-xs ${FOCUS} ${device === "desktop" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                Computer
              </button>
              <button
                type="button"
                aria-pressed={device === "phone"}
                onClick={() => setDevice("phone")}
                className={`inline-flex min-h-10 items-center gap-1 rounded border px-2.5 text-xs ${FOCUS} ${device === "phone" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                Phone
              </button>
            </div>
          </div>

          <div className="flex justify-center overflow-hidden rounded-lg border border-border bg-muted/40 p-2">
            <iframe
              title="Live email preview"
              sandbox=""
              srcDoc={activePreviewHtml}
              className={`h-[480px] rounded bg-white transition-all ${device === "phone" ? "w-[360px]" : "w-full"}`}
            />
          </div>
        </aside>
      </div>

      {/* Audience group override */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-foreground">Who gets this email</h3>
            <p className="text-xs text-muted-foreground">
              {detail.variants.length} {detail.variants.length === 1 ? "group" : "groups"} configured.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDiffOpen((o) => !o)}
            className={`min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
          >
            Make a different email for some people
          </button>
        </div>
        {diffOpen && (
          <div className="grid gap-2 rounded-lg border border-border bg-background p-3 sm:grid-cols-3">
            <input
              type="text"
              aria-label="Group label"
              placeholder="Name (e.g. Priority vendors)"
              value={diffName}
              onChange={(e) => setDiffName(e.target.value)}
              className={`min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
            />
            <input
              type="text"
              aria-label="Vendor group"
              placeholder="Vendor group ID or name"
              value={diffGroup}
              onChange={(e) => setDiffGroup(e.target.value)}
              className={`min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
            />
            <button
              type="button"
              onClick={async () => {
                if (!diffName.trim()) return;
                setError(null);
                try {
                  await emailApi.addVariant(detail.templateId, {
                    name: diffName.trim(),
                    audienceKind: "VENDOR_GROUP",
                    audienceValue: diffGroup.trim() || null,
                    priority: 50,
                  });
                  setDiffName("");
                  setDiffGroup("");
                  setDiffOpen(false);
                  setNotice("Added a different email for that vendor group.");
                  await load();
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Could not add that group.");
                }
              }}
              className={`min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground ${FOCUS}`}
            >
              Add group
            </button>
          </div>
        )}
      </div>

      {/* Earlier versions */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-foreground">
            Earlier versions ({language === "ar" ? "Arabic" : "English"})
          </h3>
          <button
            type="button"
            onClick={async () => {
              if (!variantId) return;
              setError(null);
              try {
                await emailApi.createDraft(variantId, { language, fromDefault: true });
                setNotice("Opened the app's original as changes not live yet.");
                await load();
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not open the original wording.");
              }
            }}
            className={`min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
          >
            Start again from the app&apos;s original
          </button>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No earlier versions yet.</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {history.map((h) => (
              <li key={h.versionId} className="space-y-2 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-medium text-foreground">
                      {h.status === "PUBLISHED" ? "Live" : h.status === "DRAFT" ? "Changes not live yet" : "Earlier version"}
                    </span>
                    {h.publishedByName && (
                      <span className="ms-2 text-xs text-muted-foreground">by {h.publishedByName}</span>
                    )}
                    {h.changeNote && <p className="break-words text-xs text-muted-foreground">{h.changeNote}</p>}
                  </div>
                  {h.status === "ARCHIVED" && (
                    <button
                      type="button"
                      onClick={() => setConfirmRollbackId(h.versionId)}
                      className={`min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
                    >
                      Go back to this one
                    </button>
                  )}
                </div>

                {confirmRollbackId === h.versionId && (
                  <div
                    role="alertdialog"
                    aria-label="Confirm restoring earlier version"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground"
                  >
                    <span>Make this earlier version live right away?</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmRollbackId(null)}
                        className={`min-h-9 rounded-md border border-border bg-background px-3 font-medium hover:bg-muted ${FOCUS}`}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            await emailApi.rollbackVersion(h.versionId);
                            setConfirmRollbackId(null);
                            setNotice("Restored earlier version.");
                            await load();
                          } catch (err) {
                            setError(err instanceof Error ? err.message : "Could not restore version.");
                          }
                        }}
                        className={`min-h-9 rounded-md bg-primary px-3 font-medium text-primary-foreground hover:opacity-90 ${FOCUS}`}
                      >
                        Restore now
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Check before making it live */}
      {checkOpen && changes && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="check-live-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl border border-border bg-card p-6">
            <h2 id="check-live-title" className="text-lg font-semibold text-foreground">
              Check before making {language === "ar" ? "Arabic" : "it"} live
            </h2>

            {changes.blockers.length > 0 && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                <p className="font-medium">Fix these first:</p>
                <ul className="mt-1 list-disc ps-5">
                  {changes.blockers.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            {changes.warnings.length > 0 && (
              <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
                <p className="font-medium">Worth checking:</p>
                <ul className="mt-1 list-disc ps-5">
                  {changes.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">What changed:</p>
              {changes.changes.length === 0 ? (
                <p className="text-xs text-muted-foreground">No changes compared with the live email.</p>
              ) : (
                <ul className="list-disc space-y-1 ps-5 text-xs text-muted-foreground">
                  {changes.changes.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="change-note-input" className="block text-sm font-medium text-foreground">
                Why did you change it?
              </label>
              <input
                id="change-note-input"
                type="text"
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                placeholder="Optional short note"
                className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCheckOpen(false)}
                className={`min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground ${FOCUS}`}
              >
                Keep editing
              </button>
              <button
                type="button"
                disabled={goingLive || changes.blockers.length > 0}
                onClick={() => void makeLive()}
                className={`min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50 ${FOCUS}`}
              >
                {goingLive ? "Saving…" : "Make it live"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
