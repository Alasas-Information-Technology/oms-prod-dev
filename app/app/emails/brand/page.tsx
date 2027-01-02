"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Monitor,
  Plus,
  Smartphone,
  Star,
  Upload,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { emailApi, hrEmailApi, type HrBrandStyle } from "@/lib/api/email";

const SWATCHES = [
  { name: "Deep navy", hex: "#0f2942" },
  { name: "Slate blue", hex: "#1e3a5f" },
  { name: "Forest green", hex: "#14532d" },
  { name: "Charcoal", hex: "#1f2937" },
  { name: "Burgundy", hex: "#7f1d1d" },
];

function contrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string) => {
    const clean = hex.replace("#", "");
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 1;
    const rgb = [0, 2, 4].map((i) => {
      const c = parseInt(clean.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = Math.max(lum(hexA), lum(hexB));
  const l2 = Math.min(lum(hexA), lum(hexB));
  return (l1 + 0.05) / (l2 + 0.05);
}

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default function HrBrandStylesPage() {
  const { user } = useAuth();
  const isPlatformOwner = (user?.permissions ?? []).includes("PLATFORM_EMAIL_MANAGE");

  const [brands, setBrands] = React.useState<HrBrandStyle[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | "NEW" | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [dirty, setDirty] = React.useState(false);

  const [name, setName] = React.useState("");
  const [primaryColor, setPrimaryColor] = React.useState("#0f2942");
  const [footerEn, setFooterEn] = React.useState("Dubai Integrated Economic Zones Authority");
  const [footerAr, setFooterAr] = React.useState("سلطة دبي للمناطق الاقتصادية المتكاملة");
  const [showAppName, setShowAppName] = React.useState(true);
  const [logoAssetId, setLogoAssetId] = React.useState<string | null>(null);
  const [logoPreview, setLogoPreview] = React.useState<string | null>(null);
  const [logoName, setLogoName] = React.useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = React.useState(false);
  const [advancedHtml, setAdvancedHtml] = React.useState("");
  const [savingWrapper, setSavingWrapper] = React.useState(false);

  const [device, setDevice] = React.useState<"desktop" | "phone">("desktop");
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const hydrateFromBrand = (b: HrBrandStyle, skipConfirm = false) => {
    if (!skipConfirm && dirty && !window.confirm("Discard unsaved changes to this brand style?")) {
      return;
    }
    setSelectedId(b.layoutId);
    setName(b.name);
    setPrimaryColor(b.branding.primaryColor || "#0f2942");
    setFooterEn(b.branding.footerEn || "Dubai Integrated Economic Zones Authority");
    setFooterAr(b.branding.footerAr || "");
    setShowAppName(b.branding.showAppName !== false);
    setLogoAssetId(b.branding.logoAssetId || null);
    setLogoPreview(null);
    setLogoName(b.branding.logoAssetId ? "Saved logo" : null);
    setAdvancedHtml(b.html || "");
    setDirty(false);
    setError(null);
    setMessage(null);
  };

  const load = React.useCallback(async (pickId?: string) => {
    setLoading(true);
    try {
      const list = await hrEmailApi.listBrands();
      setBrands(list);
      const target =
        (pickId ? list.find((b) => b.layoutId === pickId) : undefined) ||
        list.find((b) => b.isDefault) ||
        list[0];
      if (target) hydrateFromBrand(target, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load brand styles.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const startNew = () => {
    if (dirty && !window.confirm("Discard unsaved changes to this brand style?")) {
      return;
    }
    setSelectedId("NEW");
    setName("");
    setPrimaryColor("#0f2942");
    setFooterEn("Dubai Integrated Economic Zones Authority");
    setFooterAr("سلطة دبي للمناطق الاقتصادية المتكاملة");
    setShowAppName(true);
    setLogoAssetId(null);
    setLogoPreview(null);
    setLogoName(null);
    setAdvancedHtml("");
    setDirty(false);
    setError(null);
    setMessage(null);
  };

  const validHex = /^#[0-9a-fA-F]{6}$/.test(primaryColor.trim());
  const readable = validHex && contrastRatio(primaryColor.trim(), "#ffffff") >= 4.5;

  const onLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!["image/png", "image/jpeg", "image/gif"].includes(file.type)) {
      setError("Choose a PNG, JPEG, or GIF picture.");
      return;
    }
    if (file.size > 1048576) {
      setError("The picture must be 1 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.split(",")[1] || "";
      setLogoPreview(dataUrl);
      setLogoName(file.name);
      try {
        const uploaded = await emailApi.uploadAsset({
          name: file.name,
          contentType: file.type,
          contentBase64: base64,
        });
        setLogoAssetId(uploaded.assetId);
        setDirty(true);
        setMessage("Logo uploaded. Save this style to apply it.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not upload logo.");
      }
    };
    reader.readAsDataURL(file);
  };

  const saveStyle = async () => {
    if (!readable) return;
    if (!name.trim()) {
      setError("Enter a name for this brand style.");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      if (selectedId === "NEW" || !selectedId) {
        const created = await hrEmailApi.createBrand({
          name: name.trim(),
          logoAssetId,
          primaryColor: primaryColor.trim(),
          footerEn,
          footerAr,
          showAppName,
        });
        await load(created.layoutId);
        setMessage("Brand style created.");
      } else {
        const updated = await hrEmailApi.updateBrand(selectedId, {
          name: name.trim(),
          logoAssetId,
          primaryColor: primaryColor.trim(),
          footerEn,
          footerAr,
          showAppName,
        });
        await load(updated.layoutId);
        setMessage("Saved brand style.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save brand style.");
    } finally {
      setSaving(false);
    }
  };

  const makeDefault = async () => {
    if (!selectedId || selectedId === "NEW") return;
    setSaving(true);
    setError(null);
    try {
      await hrEmailApi.setDefaultBrand(selectedId);
      await load(selectedId);
      setMessage("Set as default brand style.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not set default.");
    } finally {
      setSaving(false);
    }
  };

  const safeColor = validHex ? primaryColor.trim() : "#0f2942";
  const previewHtml = `<!DOCTYPE html><html lang="en" dir="ltr"><body style="margin:0;padding:16px;background:#f8fafc;font-family:Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
      <tr><td style="background:${safeColor};color:#ffffff;padding:18px 20px;font-size:16px;font-weight:700;">
        ${logoPreview ? `<img src="${logoPreview}" alt="Logo" style="max-height:36px;vertical-align:middle;margin-inline-end:10px;" />` : ""}
        ${showAppName ? "RASIKH — DIEZ OMS" : ""}
      </td></tr>
      <tr><td style="padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;font-size:18px;">Sample email heading</h2>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#334155;">Hello Fatima, here is how emails using this style will look.</p>
        <span style="display:inline-block;background:${safeColor};color:#ffffff;padding:10px 20px;border-radius:6px;font-size:14px;font-weight:600;">Open the form</span>
      </td></tr>
      <tr><td style="padding:14px 20px;background:#f1f5f9;color:#475569;font-size:12px;">
        <div>${escapeHtml(footerEn)}</div>
        ${footerAr ? `<div dir="rtl" style="margin-top:4px;">${escapeHtml(footerAr)}</div>` : ""}
      </td></tr>
    </table>
  </body></html>`;

  if (loading && brands.length === 0) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading brand styles">
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Skeleton className="h-96 rounded-xl xl:col-span-6" />
          <Skeleton className="h-96 rounded-xl xl:col-span-6" />
        </div>
      </div>
    );
  }

  const activeBrand = brands.find((b) => b.layoutId === selectedId);

  return (
    <>
      <Card padding="sm" surface="solid" className="gap-4 bg-card! !shadow-none rounded-none sticky! top-0 z-20">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="break-words text-xl font-semibold tracking-tight text-foreground">
                {selectedId === "NEW" ? "New brand style" : activeBrand?.name || "Brand style"}
              </h2>
              {selectedId === "NEW" ? (
                <Badge tone="warning" className="text-[11px] font-bold uppercase tracking-wide">
                  Draft
                </Badge>
              ) : activeBrand?.isDefault ? (
                <Badge tone="success" className="text-[11px] font-bold uppercase tracking-wide">
                  <Star aria-hidden="true" />
                  Default
                </Badge>
              ) : null}
              {activeBrand && (
                <Badge tone="neutral" className="text-[11px] font-medium tabular-nums">
                  {activeBrand.usageCount}{" "}
                  {activeBrand.usageCount === 1 ? "email" : "emails"}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {dirty && (
              <Badge tone="warning" className="rounded-full px-3 py-1">
                Unsaved changes
              </Badge>
            )}
            {isPlatformOwner && selectedId && selectedId !== "NEW" && (
              <Button
                variant="ghost"
                size="md"
                icon={Code2}
                onClick={() => setAdvancedOpen(true)}
              >
                Wrapper
              </Button>
            )}
            {activeBrand && !activeBrand.isDefault && (
              <Button
                variant="outline"
                size="md"
                disabled={saving}
                onClick={() => void makeDefault()}
              >
                Set as default
              </Button>
            )}
            <Button
              size="md"
              disabled={!readable}
              loading={saving}
              onClick={() => void saveStyle()}
            >
              {saving
                ? "Saving…"
                : selectedId === "NEW"
                  ? "Create brand style"
                  : "Save brand style"}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
          {brands.map((b) => {
            const active = selectedId === b.layoutId;
            return (
              <Button
                key={b.layoutId}
                variant={active ? "secondary" : "outline"}
                size="sm"
                aria-pressed={active}
                onClick={() => hydrateFromBrand(b)}
                className={
                  active
                    ? "border border-primary/40 bg-primary/10 text-foreground hover:bg-primary/15"
                    : ""
                }
              >
                <span
                  className="inline-block size-3 rounded-full border border-black/15"
                  style={{ backgroundColor: b.branding.primaryColor || "#0f2942" }}
                  aria-hidden="true"
                />
                <span>{b.name}</span>
                {b.isDefault && <Star className="size-3 text-amber-600" aria-label="Default" />}
                <span className="text-[11px] tabular-nums opacity-70">({b.usageCount})</span>
              </Button>
            );
          })}

          <Button
            variant="outline"
            size="sm"
            icon={Plus}
            className="border-dashed"
            onClick={startNew}
          >
            New brand style
          </Button>
        </div>
      </Card>
      <div className="space-y-5">
        {/* Unified Header & Style Switcher Card */}


        {error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {message && (
          <Alert variant="success" role="status">
            <CheckCircle2 aria-hidden="true" />
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}

        {/* Two-column workspace: Style Settings (Left) + Sticky Live Preview (Right) */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-6">
            {/* Identity & logo card */}
            <Card padding="sm" surface="bordered" className="gap-4 bg-card shadow-xs">
              <div className="space-y-2">
                <Label
                  htmlFor="brand-name"
                  className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                >
                  Style name
                </Label>
                <Input
                  id="brand-name"
                  inputSize="md"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="e.g. Vendor Portal, Security & Sign-in"
                />
              </div>

              <div className="space-y-2 border-t border-border/70 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Logo
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border/80 bg-card px-3.5 text-sm font-medium text-foreground shadow-2xs transition-colors hover:bg-muted/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40">
                    <Upload className="size-4" aria-hidden="true" />
                    {logoName ? `Change logo (${logoName})` : "Upload logo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/gif"
                      onChange={(e) => void onLogoFile(e)}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-xs text-muted-foreground">PNG, JPEG, or GIF, up to 1 MB.</span>
                </div>
                {logoAssetId && !logoPreview && (
                  <p className="text-xs text-muted-foreground">
                    A logo is saved for this style and included in outgoing emails.
                  </p>
                )}
              </div>
            </Card>

            {/* Main colour card */}
            <Card padding="sm" surface="bordered" className="gap-3 bg-card shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Main colour
                </p>
                <Badge
                  id="brand-contrast-status"
                  role="status"
                  tone={readable ? "success" : "warning"}
                >
                  {validHex
                    ? readable
                      ? "Easy to read"
                      : "Hard to read: choose a darker colour"
                    : "Enter a 6-digit colour like #0f2942"}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {SWATCHES.map((s) => {
                  const selected = primaryColor.toLowerCase() === s.hex.toLowerCase();
                  return (
                    <Button
                      key={s.hex}
                      variant="outline"
                      size="sm"
                      className={selected ? "border-primary ring-2 ring-primary/30" : ""}
                      aria-label={s.name}
                      aria-pressed={selected}
                      onClick={() => {
                        setPrimaryColor(s.hex);
                        setDirty(true);
                      }}
                    >
                      <span
                        className="inline-block size-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: s.hex }}
                        aria-hidden="true"
                      />
                      <span>{s.name}</span>
                    </Button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Label htmlFor="brand-hex" className="text-xs font-medium text-muted-foreground">
                  Custom colour
                </Label>
                <div className="w-32">
                  <Input
                    id="brand-hex"
                    inputSize="md"
                    className="font-mono text-xs"
                    aria-describedby="brand-contrast-status"
                    value={primaryColor}
                    onChange={(e) => {
                      setPrimaryColor(e.target.value);
                      setDirty(true);
                    }}
                  />
                </div>
              </div>
            </Card>

            {/* Header & footer card */}
            <Card padding="sm" surface="bordered" className="gap-4 bg-card shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Header &amp; footer
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Appears at the top and bottom of every email using this style.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="brand-show-app-name"
                    checked={showAppName}
                    onCheckedChange={(checked) => {
                      setShowAppName(checked);
                      setDirty(true);
                    }}
                  />
                  <Label htmlFor="brand-show-app-name" className="text-xs font-medium">
                    Show app name
                  </Label>
                </div>
              </div>

              <Input
                id="footer-en"
                label="Footer (English)"
                inputSize="md"
                value={footerEn}
                onChange={(e) => {
                  setFooterEn(e.target.value);
                  setDirty(true);
                }}
              />

              <Input
                id="footer-ar"
                label="Footer (Arabic)"
                inputSize="md"
                dir="rtl"
                value={footerAr}
                onChange={(e) => {
                  setFooterAr(e.target.value);
                  setDirty(true);
                }}
              />
            </Card>
          </div>

          {/* Sticky Live Preview Column */}
          <Card
            padding="none"
            surface="glass"
            className="gap-0 overflow-hidden bg-card shadow-xs !xl:sticky !xl:top-45 xl:col-span-6 self-start !rounded-none"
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
              <div
                className="inline-flex rounded-md border border-border bg-muted/50 p-0.5"
                role="group"
                aria-label="Preview size"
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

            <div className="space-y-1 border-b border-border bg-muted/40 px-5 py-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-14 shrink-0 text-muted-foreground">From:</span>
                <span className="truncate font-medium text-foreground">RASIKH — DIEZ OMS</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-14 shrink-0 text-muted-foreground">Style:</span>
                <span className="truncate font-semibold text-foreground">
                  {name.trim() || "Untitled style"}
                </span>
              </div>
            </div>

            <div className="flex justify-center overflow-hidden bg-muted/30 p-4">
              <iframe
                title="Brand style preview"
                sandbox=""
                srcDoc={previewHtml}
                className={`h-[440px] rounded-lg border border-border bg-white shadow-sm transition-all ${device === "phone" ? "w-[360px]" : "w-full"
                  }`}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border bg-card px-5 py-3 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <span
                  className="inline-block size-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: safeColor }}
                  aria-hidden="true"
                />
                <span className="font-mono">{safeColor}</span>
                <span aria-hidden="true">·</span>
                <span>{logoAssetId || logoPreview ? "Logo attached" : "No logo"}</span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                {showAppName ? "App name shown" : "App name hidden"}
              </span>
            </div>
          </Card>
        </div>

        {/* Advanced wrapper modal (Platform Owner only) */}
        <Dialog open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <DialogContent className="max-h-[85vh] sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Advanced wrapper</DialogTitle>
              <DialogDescription>
                Platform Owner only. Raw HTML wrapper surrounding emails that use this brand style.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              rows={10}
              aria-label="Advanced wrapper markup"
              value={advancedHtml}
              onChange={(e) => setAdvancedHtml(e.target.value)}
              className="font-mono text-xs"
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setAdvancedOpen(false)}>
                Close
              </Button>
              <Button
                loading={savingWrapper}
                onClick={async () => {
                  if (!selectedId || selectedId === "NEW") return;
                  setSavingWrapper(true);
                  setError(null);
                  try {
                    await emailApi.saveLayoutVersion(selectedId, {
                      html: advancedHtml,
                      changeNote: "Platform owner updated wrapper",
                      publish: true,
                    });
                    setAdvancedOpen(false);
                    setMessage("Saved advanced wrapper.");
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Could not save wrapper.");
                  } finally {
                    setSavingWrapper(false);
                  }
                }}
              >
                Save wrapper
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
