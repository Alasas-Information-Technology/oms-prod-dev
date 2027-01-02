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
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Copy,
  Eye,
  GripVertical,
  History,
  Image as ImageIcon,
  Lock,
  Monitor,
  Redo2,
  Send,
  Smartphone,
  Trash2,
  Undo2,
  Users,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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

const NONE_SENTINEL = "__NONE__";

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
      className={`rounded-lg bg-card p-3.5 shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${selected
        ? "border-2 border-primary"
        : "border border-border hover:border-muted-foreground/50"
        }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Drag block ${index + 1}`}
            className="touch-none cursor-grab text-muted-foreground"
            {...attributes}
            {...listeners}
          >
            <GripVertical aria-hidden="true" />
          </Button>
          <span className="text-xs font-semibold capitalize text-foreground">
            {blockLabel}
          </span>
          {selected && (
            <Badge tone="accent" className="text-[10px] font-bold uppercase tracking-wide">
              Selected
            </Badge>
          )}
          {block.translate && <Badge tone="warning">Translate this</Badge>}
        </div>

        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Move up"
            disabled={index === 0}
            onClick={(e) => {
              e.stopPropagation();
              onMove(-1);
            }}
          >
            <ArrowUp aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Move down"
            disabled={index === total - 1}
            onClick={(e) => {
              e.stopPropagation();
              onMove(1);
            }}
          >
            <ArrowDown aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Duplicate block"
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate();
            }}
          >
            <Copy aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Remove block"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>

      {(block.type === "heading" || block.type === "text" || block.type === "note") && (
        <Textarea
          aria-label={`${blockLabel} text`}
          rows={block.type === "heading" ? 1 : 3}
          value={displayText}
          onChange={(e) => onChange({ ...block, text: e.target.value, translate: false })}
          className={block.type === "heading" ? "min-h-11 text-lg font-semibold" : "min-h-20 text-sm"}
        />
      )}

      {block.type === "details" && (
        <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3 text-xs">
          {(block.rows ?? []).length === 0 ? (
            <p className="text-muted-foreground">No detail rows configured.</p>
          ) : (
            (block.rows ?? []).map((r, rIdx) => (
              <div key={rIdx} className="grid gap-2 sm:grid-cols-2">
                <Input
                  inputSize="md"
                  aria-label={`Detail label ${rIdx + 1}`}
                  value={r.label}
                  onChange={(e) => {
                    const nextRows = (block.rows ?? []).map((row, idx) =>
                      idx === rIdx ? { ...row, label: e.target.value } : row,
                    );
                    onChange({ ...block, rows: nextRows });
                  }}
                />
                <Input
                  inputSize="md"
                  aria-label={`Detail value ${rIdx + 1}`}
                  value={r.value}
                  onChange={(e) => {
                    const nextRows = (block.rows ?? []).map((row, idx) =>
                      idx === rIdx ? { ...row, value: e.target.value } : row,
                    );
                    onChange({ ...block, rows: nextRows });
                  }}
                />
              </div>
            ))
          )}
        </div>
      )}

      {block.type === "button" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            inputSize="lg"
            aria-label="Button text"
            value={block.label ?? ""}
            onChange={(e) => onChange({ ...block, label: e.target.value, translate: false })}
            placeholder="Button text"
          />
          <Select
            value={block.linkVar || NONE_SENTINEL}
            onValueChange={(val) =>
              onChange({ ...block, linkVar: val === NONE_SENTINEL ? undefined : val })
            }
          >
            <SelectTrigger size="lg" aria-label="Button link">
              <SelectValue placeholder="Choose a link…" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE_SENTINEL}>Choose a link…</SelectItem>
              {vars
                .filter((v) => v.kind === "link")
                .map((v) => (
                  <SelectItem key={v.name} value={v.name}>
                    {v.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {block.type === "image" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="flex-1">
              <Select
                value={block.assetId || NONE_SENTINEL}
                onValueChange={(val) =>
                  onChange({ ...block, assetId: val === NONE_SENTINEL ? undefined : val })
                }
              >
                <SelectTrigger size="lg" aria-label="Uploaded picture">
                  <SelectValue placeholder="Choose picture…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_SENTINEL}>Choose picture…</SelectItem>
                  {assets.map((a) => (
                    <SelectItem key={a.assetId} value={a.assetId}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Input
            inputSize="lg"
            aria-label="Picture description"
            value={block.alt ?? ""}
            onChange={(e) => onChange({ ...block, alt: e.target.value })}
            placeholder="Describe this picture"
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
          <Label className="text-xs font-normal text-muted-foreground" htmlFor={`sp-${block.id}`}>
            Height (px)
          </Label>
          <div className="w-24">
            <Input
              id={`sp-${block.id}`}
              type="number"
              inputSize="md"
              min={4}
              max={120}
              value={block.height ?? 16}
              onChange={(e) => onChange({ ...block, height: Number(e.target.value) })}
              className="tabular-nums"
            />
          </div>
        </div>
      )}

      {matchedChips.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {matchedChips.map((chip) => (
            <Badge
              key={chip.name}
              tone="accent"
              removable
              onRemove={() => onTryDeleteChip(index, chip)}
              className="min-h-8 rounded-full px-2.5"
            >
              <span>{chip.label}</span>
              {chip.required && <span className="text-[10px] opacity-75">(required)</span>}
            </Badge>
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

  // Audience group & version history modals
  const [audienceOpen, setAudienceOpen] = React.useState(false);
  const [historyOpen, setHistoryOpen] = React.useState(false);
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
      .catch(() => { });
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
  }, [undo, redo, language]);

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
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!detail) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading email">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-14 w-full rounded-2xl" />
        <div className="grid gap-6 xl:grid-cols-[1fr_440px]">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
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
  const selectedLayoutId = (detail as { layoutId?: string }).layoutId || NONE_SENTINEL;

  const previewSubjectText = applySampleValues(activeSubject, detail.variables, showExample);

  return (
    <>
      {/* Contextual Template Header & Controls Bar */}

      <Card padding="sm" surface="solid" className="gap-4 bg-card! !shadow-none rounded-none sticky! top-0 z-20">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/app/emails"
              className="inline-flex items-center gap-1.5 rounded text-xs font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
            </Link>
            <h2 className="break-words text-xl font-semibold tracking-tight text-foreground">
              {detail.name}
            </h2>
            <Badge
              tone={
                !detail.isEnabled
                  ? "neutral"
                  : detail.versions.some((v) => v.status === "PUBLISHED")
                    ? "success"
                    : "warning"
              }
              className="text-[11px] font-bold uppercase tracking-wide"
            >
              {!detail.isEnabled
                ? "Off"
                : detail.versions.some((v) => v.status === "PUBLISHED")
                  ? "Live"
                  : "Not live yet"}
            </Badge>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Badge
              role="status"
              aria-live="polite"
              tone="neutral"
              className={saveLabel ? "rounded-full px-3 py-1" : "sr-only"}
            >
              {saveLabel}
            </Badge>
            <Button
              variant="ghost"
              size="md"
              icon={Undo2}
              onClick={undo}
              disabled={language === "ar" || !undoStack.length}
              aria-label="Undo"
              tooltip={language === "ar" ? "Undo is available in English mode" : undefined}
            >
              Undo
            </Button>
            <Button
              variant="ghost"
              size="md"
              icon={Redo2}
              onClick={redo}
              disabled={language === "ar" || !redoStack.length}
              aria-label="Redo"
              tooltip={language === "ar" ? "Redo is available in English mode" : undefined}
            >
              Redo
            </Button>
            <div className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
            <Button variant="outline" size="md" icon={Send} onClick={() => void sendTest()}>
              Send me a test
            </Button>
            <Button size="md" onClick={() => void openCheck()}>
              Make {language === "ar" ? "Arabic" : "it"} live
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-3 text-sm">
          <div className="flex flex-wrap items-center gap-4">
            {detail.isSecurity ? (
              <Badge tone="neutral" className="px-2.5 py-1">
                <Lock aria-hidden="true" />
                Always on for security
              </Badge>
            ) : (
              <div className="flex items-center gap-2.5">
                <Switch
                  id="hr-email-enabled"
                  checked={detail.isEnabled}
                  onCheckedChange={() => {
                    if (detail.isEnabled) setConfirmDisable(true);
                    else void toggleEnabled(true);
                  }}
                />
                <Label htmlFor="hr-email-enabled" className="text-xs font-medium">
                  {detail.isEnabled ? "Email is on" : "Email is off"}
                </Label>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Label htmlFor="hr-brand-style" className="text-xs font-medium text-muted-foreground">
                Brand style:
              </Label>
              <div className="w-52">
                <Select
                  value={selectedLayoutId}
                  onValueChange={(val) => void assignLook(val === NONE_SENTINEL ? "" : val)}
                >
                  <SelectTrigger id="hr-brand-style" size="sm" aria-label="Brand style">
                    <SelectValue placeholder="Choose style…" />
                  </SelectTrigger>
                  <SelectContent>
                    {brands.map((b) => (
                      <SelectItem key={b.layoutId} value={b.layoutId}>
                        {b.name}
                        {b.isDefault ? " (default)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button variant="outline" size="sm" icon={Users} onClick={() => setAudienceOpen(true)}>
              Audience ({detail.variants.length})
            </Button>
            <Button variant="outline" size="sm" icon={History} onClick={() => setHistoryOpen(true)}>
              History ({history.length})
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex rounded-md border border-border bg-muted/50 p-0.5"
              role="group"
              aria-label="Language"
            >
              <Button
                variant={language === "en" ? "default" : "ghost"}
                size="sm"
                className="h-7 px-2.5 text-xs"
                aria-pressed={language === "en"}
                onClick={() => setLanguage("en")}
              >
                English
              </Button>
              {arVersionId ? (
                <Button
                  variant={language === "ar" ? "default" : "ghost"}
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  aria-pressed={language === "ar"}
                  onClick={() => setLanguage("ar")}
                >
                  Arabic
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => void startArabic()}
                >
                  Start Arabic
                </Button>
              )}
            </div>
            {!arLive && (
              <span className="text-xs text-muted-foreground">
                Arabic readers get English until Arabic is live.
              </span>
            )}
          </div>
        </div>
      </Card>

      <div className="space-y-5">




        {/* Two-column workspace: Block Editor (Left) + Sticky Live Preview (Right) */}
        <div className="grid grid-cols-1 items-start xl:grid-cols-12 ">
          <div className="space-y-3 xl:col-span-6 min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
            {saveError && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription className="flex w-full flex-wrap items-center justify-between gap-3">
                  <span>{saveError}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void saveNow(language, activeSubject, activeBlocks)}
                  >
                    Retry save
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {notice && (
              <Alert variant="success" role="status">
                <CheckCircle2 aria-hidden="true" />
                <AlertDescription>{notice}</AlertDescription>
              </Alert>
            )}
            {missingReq.length > 0 && (
              <Alert variant="warning">
                <AlertTriangle aria-hidden="true" />
                <AlertDescription>
                  {missingReq.map((m) => `The ${m.label.toLowerCase()} must stay in this email.`).join(" ")}
                </AlertDescription>
              </Alert>
            )}

            {language === "ar" && arVersionId ? (
              <div className="space-y-3" dir="rtl">
                <Card padding="sm" surface="bordered" className="bg-card shadow-xs">
                  <Input
                    id="hr-ar-subject"
                    label="Subject line (Arabic)"
                    inputSize="md"
                    value={arSubject}
                    onChange={(e) => {
                      setArSubject(e.target.value);
                      triggerArAutosave(e.target.value, arBlocks);
                    }}
                  />
                </Card>

                {arBlocks.map((b, i) => (
                  <Card key={b.id} padding="sm" surface="bordered" className="gap-2 bg-card shadow-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold capitalize text-foreground">{b.type}</span>
                      {b.translate && <Badge tone="warning">Translate this</Badge>}
                    </div>
                    {(b.type === "heading" || b.type === "text" || b.type === "note") && (
                      <Textarea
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
                        className="min-h-14 text-sm"
                      />
                    )}
                    {b.type === "button" && (
                      <Input
                        inputSize="md"
                        aria-label={`Arabic button ${i + 1}`}
                        value={b.label ?? ""}
                        onChange={(e) => {
                          const next = arBlocks.map((x, idx) =>
                            idx === i ? { ...x, label: e.target.value, translate: false } : x,
                          );
                          setArBlocks(next);
                          triggerArAutosave(arSubject, next);
                        }}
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
                  </Card>
                ))}
              </div>
            ) : (
              <>
                <Card padding="sm" surface="bordered" className="gap-2 bg-card shadow-xs">
                  <Label
                    htmlFor="hr-subject"
                    className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    Subject line
                  </Label>
                  <Input
                    id="hr-subject"
                    inputSize="md"
                    className="font-medium"
                    value={subject}
                    onChange={(e) => {
                      pushHistory(e.target.value, blocks);
                      triggerEnAutosave(e.target.value, blocks);
                    }}
                  />
                </Card>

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

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-card p-3">
                  <span className="text-xs font-medium text-muted-foreground">Add content block</span>
                  <div className="flex flex-wrap gap-1.5">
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
                      <Button key={t} variant="ghost" size="sm" onClick={() => addBlock(t)}>
                        + {label}
                      </Button>
                    ))}
                  </div>
                </div>

                <Card padding="sm" surface="bordered" className="gap-2 bg-card shadow-xs">
                  <p className="text-xs font-medium text-muted-foreground">
                    Insert information into selected box (fields marked * are required):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.variables.map((v) => (
                      <Button
                        key={v.name}
                        variant="outline"
                        size="sm"
                        className="rounded-full border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
                        onClick={() => insertChip(v)}
                      >
                        <span>{v.label}</span>
                        {v.required && <span className="text-[10px]">*</span>}
                      </Button>
                    ))}
                  </div>
                </Card>
              </>
            )}
          </div>

          {/* Sticky Live Preview Column */}
          <Card
            padding="none"
            surface="glass"
            className="gap-0 overflow-hidden bg-card shadow-xs xl:sticky xl:top-33 xl:col-span-6 self-start !rounded-none"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">Live preview</h3>
                <span
                  className="size-2 rounded-full bg-emerald-500"
                  title="Synced with editor"
                  aria-hidden="true"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant={showExample ? "secondary" : "outline"}
                  size="sm"
                  icon={Eye}
                  aria-pressed={showExample}
                  className={
                    showExample
                      ? "border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
                      : ""
                  }
                  onClick={() => setShowExample((s) => !s)}
                >
                  Example
                </Button>
                <div
                  className="inline-flex rounded-md border border-border bg-muted/50 p-0.5"
                  role="group"
                  aria-label="Preview device"
                >
                  <Button
                    variant={device === "desktop" ? "outline" : "ghost"}
                    size="sm"
                    icon={Monitor}
                    aria-pressed={device === "desktop"}
                    className={device === "desktop" ? "h-7 bg-card shadow-2xs" : "h-7"}
                    onClick={() => setDevice("desktop")}
                  >
                    Computer
                  </Button>
                  <Button
                    variant={device === "phone" ? "outline" : "ghost"}
                    size="sm"
                    icon={Smartphone}
                    aria-pressed={device === "phone"}
                    className={device === "phone" ? "h-7 bg-card shadow-2xs" : "h-7"}
                    onClick={() => setDevice("phone")}
                  >
                    Phone
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-1 border-b border-border bg-muted/40 px-5 py-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-14 shrink-0 text-muted-foreground">From:</span>
                <span className="truncate font-medium text-foreground">RASIKH — DIEZ OMS</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-14 shrink-0 text-muted-foreground">Subject:</span>
                <span className="truncate font-semibold text-foreground">{previewSubjectText}</span>
              </div>
            </div>

            <div className="flex justify-center overflow-hidden bg-muted/30 p-4">
              <iframe
                title="Live email preview"
                sandbox=""
                srcDoc={activePreviewHtml}
                className={`h-[480px] rounded-lg border border-border bg-white shadow-sm transition-all ${device === "phone" ? "w-[360px]" : "w-full"
                  }`}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border bg-card px-5 py-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground">Quick test</p>
                <p className="text-[11px] text-muted-foreground">
                  Uses {showExample ? "example values above" : "raw template placeholders"}
                </p>
              </div>
              <Button variant="ghost" size="sm" icon={Send} onClick={() => void sendTest()}>
                Send test
              </Button>
            </div>
          </Card>
        </div>

        {/* Audience groups modal */}
        <Dialog open={audienceOpen} onOpenChange={setAudienceOpen}>
          <DialogContent className="max-h-[85vh] sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between gap-2 pe-6">
                <span className="flex items-center gap-2">
                  Who gets this email
                  <Badge tone="neutral" className="rounded-full text-[11px] font-bold tabular-nums">
                    {detail.variants.length}
                  </Badge>
                </span>
                <Button variant="outline" size="sm" onClick={() => setDiffOpen((o) => !o)}>
                  {diffOpen ? "Cancel" : "Add group"}
                </Button>
              </DialogTitle>
            </DialogHeader>

            {diffOpen && (
              <div className="grid gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-[1fr_1fr_auto]">
                <Input
                  inputSize="md"
                  aria-label="Group label"
                  placeholder="Name (e.g. Priority vendors)"
                  value={diffName}
                  onChange={(e) => setDiffName(e.target.value)}
                />
                <Input
                  inputSize="md"
                  aria-label="Vendor group"
                  placeholder="Vendor group ID or name"
                  value={diffGroup}
                  onChange={(e) => setDiffGroup(e.target.value)}
                />
                <Button
                  size="md"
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
                >
                  Save
                </Button>
              </div>
            )}

            <ul className="divide-y divide-border/70 rounded-lg border border-border">
              {detail.variants.map((v) => (
                <li key={v.variantId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{v.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {v.audienceKind === "DEFAULT"
                        ? "Everyone who receives this email"
                        : `${v.audienceKind.replaceAll("_", " ").toLowerCase()}${v.audienceValue ? `: ${v.audienceValue}` : ""}`}
                    </p>
                  </div>
                  <Badge
                    tone={v.audienceKind === "DEFAULT" ? "accent" : "neutral"}
                    className="text-[10px] font-bold uppercase tracking-wide"
                  >
                    {v.audienceKind === "DEFAULT" ? "Default" : "Custom"}
                  </Badge>
                </li>
              ))}
            </ul>
          </DialogContent>
        </Dialog>

        {/* Earlier versions modal */}
        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogContent className="max-h-[85vh] sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between gap-2 pe-6">
                <span className="flex items-center gap-2">
                  Earlier versions ({language === "ar" ? "Arabic" : "English"})
                  <Badge tone="neutral" className="rounded-full text-[11px] font-bold tabular-nums">
                    {history.length}
                  </Badge>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    if (!variantId) return;
                    setError(null);
                    try {
                      await emailApi.createDraft(variantId, { language, fromDefault: true });
                      setHistoryOpen(false);
                      setNotice("Opened the app's original as changes not live yet.");
                      await load();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Could not open the original wording.");
                    }
                  }}
                >
                  Reset to original
                </Button>
              </DialogTitle>
            </DialogHeader>

            {history.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No earlier versions yet. Using the app&apos;s original wording.
              </p>
            ) : (
              <ul className="divide-y divide-border/70 rounded-lg border border-border">
                {history.map((h) => {
                  const who = h.publishedByName || h.createdByName;
                  const when = h.publishedAt || h.createdAt;
                  const formattedWhen = when
                    ? new Date(when).toLocaleDateString("en-GB", {
                      timeZone: "Asia/Dubai",
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                    : null;
                  return (
                    <li
                      key={h.versionId}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            tone={
                              h.status === "PUBLISHED"
                                ? "success"
                                : h.status === "DRAFT"
                                  ? "warning"
                                  : "neutral"
                            }
                            className="text-[10px] font-bold uppercase tracking-wide"
                          >
                            {h.status === "PUBLISHED"
                              ? "Live"
                              : h.status === "DRAFT"
                                ? "Draft"
                                : "Archived"}
                          </Badge>
                          <span className="text-xs font-medium text-foreground tabular-nums">
                            v{h.versionNo}
                          </span>
                          {(who || formattedWhen) && (
                            <span className="text-xs text-muted-foreground">
                              {who ? `by ${who}` : ""}
                              {who && formattedWhen ? " · " : ""}
                              {formattedWhen ?? ""}
                            </span>
                          )}
                        </div>
                        {h.changeNote && (
                          <p className="break-words text-xs text-muted-foreground">{h.changeNote}</p>
                        )}
                      </div>
                      {h.status === "ARCHIVED" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setHistoryOpen(false);
                            setConfirmRollbackId(h.versionId);
                          }}
                        >
                          Restore
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </DialogContent>
        </Dialog>

        {/* Confirm disable live email */}
        <AlertDialog open={confirmDisable} onOpenChange={setConfirmDisable} tone="destructive">
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Turn off this email?</AlertDialogTitle>
              <AlertDialogDescription>
                Turn off <strong>{detail.name}</strong>? New emails of this kind will stop sending.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-confirm-cancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => void toggleEnabled(false)}
              >
                Turn off email
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Confirm rollback version */}
        <AlertDialog
          open={Boolean(confirmRollbackId)}
          onOpenChange={(open) => {
            if (!open) setConfirmRollbackId(null);
          }}
          tone="default"
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Restore this earlier version?</AlertDialogTitle>
              <AlertDialogDescription>
                This earlier version will go live right away and replace the current wording.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-confirm-cancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  if (!confirmRollbackId) return;
                  setError(null);
                  try {
                    await emailApi.rollbackVersion(confirmRollbackId);
                    setConfirmRollbackId(null);
                    setNotice("Restored earlier version.");
                    await load();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Could not restore version.");
                  }
                }}
              >
                Restore now
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Check before making it live */}
        <Dialog open={checkOpen} onOpenChange={setCheckOpen}>
          <DialogContent className="max-h-[90vh] sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                Check before making {language === "ar" ? "Arabic" : "it"} live
              </DialogTitle>
            </DialogHeader>

            {changes && (
              <div className="space-y-4">
                {changes.blockers.length > 0 && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertDescription>
                      <p className="font-medium">Fix these first:</p>
                      <ul className="mt-1 list-disc ps-5">
                        {changes.blockers.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                {changes.warnings.length > 0 && (
                  <Alert variant="warning">
                    <AlertTriangle aria-hidden="true" />
                    <AlertDescription>
                      <p className="font-medium">Worth checking:</p>
                      <ul className="mt-1 list-disc ps-5">
                        {changes.warnings.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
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

                <Input
                  id="change-note-input"
                  label="Why did you change it?"
                  inputSize="lg"
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="Optional short note"
                />
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setCheckOpen(false)}>
                Keep editing
              </Button>
              <Button
                loading={goingLive}
                disabled={!changes || changes.blockers.length > 0}
                onClick={() => void makeLive()}
              >
                {goingLive ? "Saving…" : "Make it live"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
