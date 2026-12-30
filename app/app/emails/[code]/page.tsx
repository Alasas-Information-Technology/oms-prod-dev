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
  Bold,
  Copy,
  Eye,
  GripVertical,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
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
  type HrVersionChanges,
  type MailAssetRow,
  type MailLanguage,
  type MailTemplateDetail,
  type MailTemplateVersion,
  type MailVariableDef,
} from "@/lib/api/email";

type HrBlock = EmailBlock & { id: string; translate?: boolean };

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

function applySampleValues(text: string, vars: MailVariableDef[], showExample: boolean): string {
  if (!showExample) return text;
  let out = text;
  for (const v of vars) {
    out = out.replaceAll(`{{${v.name}}}`, v.sampleValue);
  }
  return out;
}

function findMissingRequired(
  subject: string,
  blocks: HrBlock[],
  vars: MailVariableDef[],
): MailVariableDef[] {
  const combined = [
    subject,
    ...blocks.map((b) => [b.text, b.label, b.linkVar ? `{{${b.linkVar}}}` : "", b.codeVar ? `{{${b.codeVar}}}` : "", ...(b.rows ?? []).map((r) => `${r.label} ${r.value}`)].join(" ")),
  ].join(" ");
  return vars.filter((v) => v.required && !combined.includes(`{{${v.name}}}`));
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
  showExample,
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
  onTryDeleteChip: (v: MailVariableDef) => void;
  vars: MailVariableDef[];
  showExample: boolean;
  dir: "ltr" | "rtl";
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: block.id,
  });
  const style = {
    transform: transform ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)` : undefined,
    transition,
  };

  const displayText = block.text ?? "";
  const matchedChips = vars.filter((v) => displayText.includes(`{{${v.name}}}`));

  const wrapFormat = (tag: "b" | "i" | "link" | "list") => {
    const current = block.text ?? "";
    if (tag === "b") onChange({ ...block, text: `${current} <strong>bold text</strong>`.trim() });
    else if (tag === "i") onChange({ ...block, text: `${current} <em>italic text</em>`.trim() });
    else if (tag === "link") onChange({ ...block, text: `${current} <a href="https://diez.ae">link text</a>`.trim() });
    else if (tag === "list") onChange({ ...block, text: `${current}\n<ul><li>First point</li></ul>`.trim() });
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      dir={dir}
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
            className="inline-flex min-h-8 min-w-8 cursor-grab items-center justify-center rounded text-muted-foreground hover:bg-muted"
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="text-xs font-medium capitalize text-muted-foreground">
            {block.type === "note" ? "Note box" : block.type === "details" ? "Details list" : block.type === "divider" ? "Line" : block.type === "spacer" ? "Space" : block.type}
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
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-border text-foreground hover:bg-muted disabled:opacity-40"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Move down"
              disabled={index === total - 1}
              onClick={(e) => {
                e.stopPropagation();
                onMove(1);
              }}
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-border text-foreground hover:bg-muted disabled:opacity-40"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Duplicate block"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate();
              }}
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-border text-foreground hover:bg-muted"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Remove block"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-destructive/40 text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Inline formatting bar for text/note */}
      {selected && (block.type === "text" || block.type === "note") && (
        <div className="mb-2 flex flex-wrap gap-1" aria-label="Text formatting">
          <button type="button" onClick={() => wrapFormat("b")} aria-label="Bold" className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-border hover:bg-muted">
            <Bold className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => wrapFormat("i")} aria-label="Italic" className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-border hover:bg-muted">
            <Italic className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => wrapFormat("link")} aria-label="Add link" className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-border hover:bg-muted">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => wrapFormat("list")} aria-label="Add list" className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-border hover:bg-muted">
            <List className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Block content editor */}
      {(block.type === "heading" || block.type === "text" || block.type === "note") && (
        showExample ? (
          <div className={`rounded bg-muted/40 p-2 text-foreground ${block.type === "heading" ? "text-lg font-semibold" : "text-sm"}`}>
            {applySampleValues(displayText, vars, true)}
          </div>
        ) : (
          <textarea
            aria-label={`${block.type} text`}
            rows={block.type === "heading" ? 1 : 3}
            value={displayText}
            onChange={(e) => onChange({ ...block, text: e.target.value, translate: false })}
            className={`w-full rounded-md border border-input bg-background px-3 py-2 text-foreground ${
              block.type === "heading" ? "text-lg font-semibold" : "text-sm"
            }`}
          />
        )
      )}

      {block.type === "button" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            type="text"
            aria-label="Button text"
            value={block.label ?? ""}
            onChange={(e) => onChange({ ...block, label: e.target.value, translate: false })}
            placeholder="Button text"
            className="min-h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <select
            aria-label="Button link"
            value={block.linkVar ?? ""}
            onChange={(e) => onChange({ ...block, linkVar: e.target.value || undefined })}
            className="min-h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="">Choose a link…</option>
            {vars.filter((v) => v.kind === "link").map((v) => (
              <option key={v.name} value={v.name}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {block.type === "image" && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          <input
            type="text"
            aria-label="Picture description"
            value={block.alt ?? ""}
            onChange={(e) => onChange({ ...block, alt: e.target.value })}
            placeholder="Describe this picture"
            className="min-h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>
      )}

      {block.type === "pin" && (
        <div className="rounded-md bg-muted/50 p-3 text-center font-mono text-lg tracking-widest text-foreground">
          {showExample ? "482913" : `{{${block.codeVar || "code"}}}`}
        </div>
      )}

      {block.type === "divider" && <hr className="my-2 border-border" />}
      {block.type === "spacer" && <div className="h-4 rounded bg-muted/30" />}

      {/* Chips inside this block */}
      {matchedChips.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {matchedChips.map((chip) => (
            <span
              key={chip.name}
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
            >
              <span>{chip.label}</span>
              {chip.required && <span className="text-[10px] opacity-75">(required)</span>}
              <button
                type="button"
                aria-label={`Remove ${chip.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onTryDeleteChip(chip);
                }}
                className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-primary/20"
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
  const [assets, setAssets] = React.useState<MailAssetRow[]>([]);
  const [variantId, setVariantId] = React.useState<string>("");
  const [language, setLanguage] = React.useState<MailLanguage>("en");
  const [versionId, setVersionId] = React.useState<string | null>(null);
  const [subject, setSubject] = React.useState("");
  const [blocks, setBlocks] = React.useState<HrBlock[]>([]);
  const [history, setHistory] = React.useState<MailTemplateVersion[]>([]);
  const [selectedIdx, setSelectedIdx] = React.useState<number>(0);

  // Undo / redo stacks
  const [undoStack, setUndoStack] = React.useState<Array<{ subject: string; blocks: HrBlock[] }>>([]);
  const [redoStack, setRedoStack] = React.useState<Array<{ subject: string; blocks: HrBlock[] }>>([]);

  // UI controls
  const [showExample, setShowExample] = React.useState(false);
  const [device, setDevice] = React.useState<"desktop" | "phone">("desktop");
  const [saveLabel, setSaveLabel] = React.useState<string>("");
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Check-before-live dialog
  const [checkOpen, setCheckOpen] = React.useState(false);
  const [changes, setChanges] = React.useState<HrVersionChanges | null>(null);
  const [changeNote, setChangeNote] = React.useState("");
  const [goingLive, setGoingLive] = React.useState(false);

  // Arabic panel
  const [arBlocks, setArBlocks] = React.useState<HrBlock[]>([]);
  const [arVersionId, setArVersionId] = React.useState<string | null>(null);

  // Audience version form ("a different email for some people")
  const [diffName, setDiffName] = React.useState("");
  const [diffGroup, setDiffGroup] = React.useState("");
  const [diffOpen, setDiffOpen] = React.useState(false);

  const autosaveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLoadedRef = React.useRef<boolean>(false);
  const nextIdRef = React.useRef<number>(100);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const load = React.useCallback(async () => {
    try {
      setError(null);
      const [d, a] = await Promise.all([emailApi.getTemplate(code), emailApi.listAssets()]);
      setDetail(d);
      setAssets(a || []);
      const v = d.variants.find((x) => x.audienceKind === "DEFAULT") || d.variants[0];
      if (!v) return;
      setVariantId(v.variantId);
      const enVers = d.versions.filter((x) => x.variantId === v.variantId && x.language === "en");
      const activeEn = enVers.find((x) => x.status === "DRAFT") || enVers.find((x) => x.status === "PUBLISHED");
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
      const activeAr = arVers.find((x) => x.status === "DRAFT") || arVers.find((x) => x.status === "PUBLISHED");
      if (activeAr) {
        setArVersionId(activeAr.versionId);
        setArBlocks(withIds(activeAr.blocksJson ? JSON.parse(activeAr.blocksJson) : []));
      }
      setHistory(await emailApi.history(v.variantId, "en"));
      lastLoadedRef.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this email.");
    }
  }, [code]);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const pushHistory = (nextSubj: string, nextBlocks: HrBlock[]) => {
    setUndoStack((s) => [...s.slice(-20), { subject, blocks }]);
    setRedoStack([]);
    setSubject(nextSubj);
    setBlocks(nextBlocks);
  };

  const undo = React.useCallback(() => {
    setUndoStack((s) => {
      if (!s.length) return s;
      const prev = s[s.length - 1];
      setRedoStack((r) => [...r, { subject, blocks }]);
      setSubject(prev.subject);
      setBlocks(prev.blocks);
      return s.slice(0, -1);
    });
  }, [subject, blocks]);

  const redo = React.useCallback(() => {
    setRedoStack((r) => {
      if (!r.length) return r;
      const next = r[r.length - 1];
      setUndoStack((s) => [...s, { subject, blocks }]);
      setSubject(next.subject);
      setBlocks(next.blocks);
      return r.slice(0, -1);
    });
  }, [subject, blocks]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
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
  }, [undo, redo]);

  // Ensure a draft exists before autosaving
  const ensureDraft = async (): Promise<string | null> => {
    if (versionId) {
      const cur = detail?.versions.find((v) => v.versionId === versionId);
      if (cur && cur.status === "DRAFT") return versionId;
    }
    if (!variantId) return null;
    const d = await emailApi.createDraft(variantId, { language });
    setVersionId(d.versionId);
    await load();
    return d.versionId;
  };

  // Debounced autosave (>= 2.1s)
  const triggerAutosave = (nextSubj: string, nextBlocks: HrBlock[]) => {
    if (!lastLoadedRef.current) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    setSaveLabel("Saving…");
    autosaveTimer.current = setTimeout(async () => {
      try {
        const id = versionId && detail?.versions.find((v) => v.versionId === versionId)?.status === "DRAFT"
          ? versionId
          : variantId
            ? (await emailApi.createDraft(variantId, { language })).versionId
            : null;
        if (!id) return;
        setVersionId(id);
        const saved = await hrEmailApi.autosave(id, {
          subject: nextSubj,
          blocks: stripIds(nextBlocks),
        });
        setSaveLabel(`${saved.label} ${new Date(saved.savedAt).toLocaleTimeString()}`);
      } catch {
        setSaveLabel("Save queued");
      }
    }, 2200);
  };

  const updateBlock = (idx: number, next: HrBlock) => {
    const arr = blocks.map((b, i) => (i === idx ? next : b));
    pushHistory(subject, arr);
    triggerAutosave(subject, arr);
  };

  const moveBlock = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= blocks.length) return;
    const arr = arrayMove(blocks, idx, target);
    pushHistory(subject, arr);
    setSelectedIdx(target);
    triggerAutosave(subject, arr);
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
    triggerAutosave(subject, arr);
  };

  const addBlock = (type: EmailBlock["type"]) => {
    nextIdRef.current += 1;
    const fresh: HrBlock = {
      id: `b-${nextIdRef.current}-${type}`,
      type,
      text: type === "heading" ? "New heading" : type === "text" || type === "note" ? "New text" : undefined,
      label: type === "button" ? "Open link" : undefined,
      assetId: type === "image" ? assets[0]?.assetId || "logo" : undefined,
      alt: type === "image" ? "Email picture" : undefined,
      height: type === "spacer" ? 16 : undefined,
    };
    const arr = [...blocks, fresh];
    pushHistory(subject, arr);
    setSelectedIdx(arr.length - 1);
    triggerAutosave(subject, arr);
  };

  const insertChip = (v: MailVariableDef) => {
    const target = blocks[selectedIdx] ?? blocks[0];
    if (!target) return;
    const token = `{{${v.name}}}`;
    const idx = blocks[selectedIdx] ? selectedIdx : 0;
    const nextText = `${target.text ?? ""} ${token}`.trim();
    updateBlock(idx, { ...target, text: nextText, translate: false });
    setNotice(`Added "${v.label}"`);
  };

  const onTryDeleteChip = (chip: MailVariableDef) => {
    if (chip.required) {
      setError(`The ${chip.label.toLowerCase()} must stay in this email.`);
      return;
    }
    const target = blocks[selectedIdx];
    if (!target?.text) return;
    updateBlock(selectedIdx, {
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
      setArBlocks(withIds(res.blocks));
      setLanguage("ar");
      setNotice("Arabic copy created. Translate each amber-marked box before making it live.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the Arabic version.");
    }
  };

  const openCheck = async () => {
    setError(null);
    const id = await ensureDraft();
    if (!id) return;
    try {
      setChanges(await hrEmailApi.getChanges(id));
      setCheckOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check changes.");
    }
  };

  const makeLive = async () => {
    if (!versionId) return;
    setGoingLive(true);
    setError(null);
    try {
      await emailApi.publishVersion(versionId, changeNote.trim() || "Updated email wording");
      setCheckOpen(false);
      setChangeNote("");
      setNotice("Your changes are now live.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not make this email live.");
    } finally {
      setGoingLive(false);
    }
  };

  const sendTest = async () => {
    setError(null);
    try {
      const r = await emailApi.sendTestTemplate(code, { versionId: versionId ?? undefined, language });
      setNotice(r.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send test email.");
    }
  };

  const toggleEnabled = async () => {
    if (!detail || detail.isSecurity) return;
    try {
      await emailApi.setTemplateEnabled(code, !detail.isEnabled);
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

  const missingReq = findMissingRequired(subject, blocks, detail.variables);
  const arLive = detail.versions.some((v) => v.language === "ar" && v.status === "PUBLISHED");

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Link href="/app/emails" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to email map
          </Link>
          <h2 className="text-xl font-semibold text-foreground">{detail.name}</h2>
          {detail.description && (
            <p className="text-sm text-muted-foreground">{detail.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {saveLabel && (
            <span role="status" className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {saveLabel}
            </span>
          )}
          <button type="button" onClick={undo} disabled={!undoStack.length} aria-label="Undo" className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border px-3 text-sm disabled:opacity-40">
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            Undo
          </button>
          <button type="button" onClick={redo} disabled={!redoStack.length} aria-label="Redo" className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border px-3 text-sm disabled:opacity-40">
            <Redo2 className="h-4 w-4" aria-hidden="true" />
            Redo
          </button>
          <button type="button" onClick={() => void sendTest()} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted">
            <Send className="h-4 w-4" aria-hidden="true" />
            Send me a test
          </button>
          <button
            type="button"
            onClick={() => void openCheck()}
            className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Make it live
          </button>
        </div>
      </div>

      {/* On/off & Arabic notice */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm">
        {detail.isSecurity ? (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Lock className="h-4 w-4" aria-hidden="true" />
            Always on for security
          </span>
        ) : (
          <label className="inline-flex items-center gap-2 text-foreground">
            <input type="checkbox" checked={detail.isEnabled} onChange={() => void toggleEnabled()} className="h-4 w-4" />
            {detail.isEnabled ? "Email is on" : "Email is off"}
          </label>
        )}

        <button
          type="button"
          aria-pressed={showExample}
          onClick={() => setShowExample((s) => !s)}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium ${
            showExample ? "border-primary bg-primary/10 text-primary" : "border-border text-foreground"
          }`}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Show with example
        </button>

        <div className="flex gap-1" role="group" aria-label="Preview size">
          <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")} className={`inline-flex min-h-9 items-center gap-1 rounded border px-2.5 text-xs ${device === "desktop" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}>
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            Computer
          </button>
          <button type="button" aria-pressed={device === "phone"} onClick={() => setDevice("phone")} className={`inline-flex min-h-9 items-center gap-1 rounded border px-2.5 text-xs ${device === "phone" ? "border-primary bg-primary/10 text-primary" : "border-border"}`}>
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            Phone
          </button>
        </div>

        {!arLive && (
          <span className="text-xs text-muted-foreground">
            People who chose Arabic get the English email until the Arabic version is live.
          </span>
        )}
        {!arVersionId && (
          <button
            type="button"
            onClick={() => void startArabic()}
            className="ml-auto min-h-9 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
          >
            Start the Arabic version
          </button>
        )}
      </div>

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

      {/* Main editor grid */}
      <div className={`grid gap-6 ${device === "phone" ? "lg:grid-cols-[1fr_360px]" : arVersionId ? "lg:grid-cols-2" : "lg:grid-cols-[1fr_280px]"}`}>
        {/* English editor */}
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="space-y-1.5">
            <label htmlFor="hr-subject" className="block text-sm font-medium text-foreground">
              Subject line
            </label>
            <input
              id="hr-subject"
              type="text"
              value={showExample ? applySampleValues(subject, detail.variables, true) : subject}
              onChange={(e) => {
                pushHistory(e.target.value, blocks);
                triggerAutosave(e.target.value, blocks);
              }}
              className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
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
                      const copy = { ...b, id: `b-${Date.now()}` };
                      const arr = [...blocks.slice(0, i + 1), copy, ...blocks.slice(i + 1)];
                      pushHistory(subject, arr);
                      triggerAutosave(subject, arr);
                    }}
                    onRemove={() => {
                      const arr = blocks.filter((_, idx) => idx !== i);
                      pushHistory(subject, arr);
                      triggerAutosave(subject, arr);
                    }}
                    onTryDeleteChip={onTryDeleteChip}
                    vars={detail.variables}
                    showExample={showExample}
                    dir="ltr"
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {/* Add block buttons */}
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
                className="min-h-9 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
              >
                + {label}
              </button>
            ))}
          </div>
        </div>

        {/* Arabic side-by-side panel OR Information chips sidebar */}
        {arVersionId ? (
          <div className="space-y-3 rounded-xl border border-border bg-card p-5" dir="rtl">
            <h3 className="text-base font-semibold text-foreground">Arabic version</h3>
            <p className="text-xs text-muted-foreground">
              Words marked &ldquo;Translate this&rdquo; were copied from English.
            </p>
            <div className="space-y-3">
              {arBlocks.map((b, i) => (
                <div key={b.id} className="rounded-lg border border-border bg-background p-3">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="text-xs text-muted-foreground capitalize">{b.type}</span>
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
                        setArBlocks((prev) =>
                          prev.map((x, idx) =>
                            idx === i ? { ...x, text: e.target.value, translate: false } : x,
                          ),
                        );
                      }}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <aside className="space-y-4 rounded-xl border border-border bg-card p-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Insert information</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Click any pill to add it to the selected box.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {detail.variables.map((v) => (
                <button
                  key={v.name}
                  type="button"
                  onClick={() => insertChip(v)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-3 text-xs font-medium text-primary hover:bg-primary/20"
                >
                  <span>{v.label}</span>
                  {v.required && <span className="text-[10px]">*</span>}
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>

      {/* A different email for some people */}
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
            className="min-h-9 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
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
              className="min-h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
            <input
              type="text"
              aria-label="Vendor group"
              placeholder="Vendor group ID or name"
              value={diffGroup}
              onChange={(e) => setDiffGroup(e.target.value)}
              className="min-h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
            <button
              type="button"
              onClick={async () => {
                if (!diffName.trim()) return;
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
              className="min-h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Add group
            </button>
          </div>
        )}
      </div>

      {/* Earlier versions timeline */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-foreground">Earlier versions</h3>
          <button
            type="button"
            onClick={async () => {
              if (!variantId) return;
              await emailApi.createDraft(variantId, { language: "en", fromDefault: true });
              setNotice("Opened the app's original as changes not live yet.");
              await load();
            }}
            className="min-h-9 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
          >
            Start again from the app&apos;s original
          </button>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No earlier versions yet.</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {history.map((h) => (
              <li key={h.versionId} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-medium text-foreground">
                    {h.status === "PUBLISHED" ? "Live" : h.status === "DRAFT" ? "Changes not live yet" : "Earlier version"}
                  </span>
                  {h.publishedByName && (
                    <span className="ml-2 text-xs text-muted-foreground">by {h.publishedByName}</span>
                  )}
                  {h.changeNote && (
                    <p className="text-xs text-muted-foreground">{h.changeNote}</p>
                  )}
                </div>
                {h.status === "ARCHIVED" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await emailApi.rollbackVersion(h.versionId);
                      setNotice("Restored earlier version.");
                      await load();
                    }}
                    className="min-h-9 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    Go back to this one
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Check before going live dialog */}
      {checkOpen && changes && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="check-live-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-lg">
            <h2 id="check-live-title" className="text-lg font-semibold text-foreground">
              Check before making it live
            </h2>

            {changes.blockers.length > 0 && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                <p className="font-medium">Fix these first:</p>
                <ul className="mt-1 list-disc pl-5">
                  {changes.blockers.map((b) => <li key={b}>{b}</li>)}
                </ul>
              </div>
            )}

            {changes.warnings.length > 0 && (
              <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
                <p className="font-medium">Worth checking:</p>
                <ul className="mt-1 list-disc pl-5">
                  {changes.warnings.map((w) => <li key={w}>{w}</li>)}
                </ul>
              </div>
            )}

            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">What changed:</p>
              {changes.changes.length === 0 ? (
                <p className="text-xs text-muted-foreground">No changes compared with the live email.</p>
              ) : (
                <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                  {changes.changes.map((c) => <li key={c}>{c}</li>)}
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
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCheckOpen(false)} className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground">
                Keep editing
              </button>
              <button
                type="button"
                disabled={goingLive || changes.blockers.length > 0}
                onClick={() => void makeLive()}
                className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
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
