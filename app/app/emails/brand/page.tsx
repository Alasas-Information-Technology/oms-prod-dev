"use client";

import * as React from "react";
import { Monitor, Plus, Smartphone, Star, Upload } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { emailApi, hrEmailApi, type HrBrandStyle } from "@/lib/api/email";

const SWATCHES = [
  { name: "Deep navy", hex: "#0f2942" },
  { name: "Slate blue", hex: "#1e3a5f" },
  { name: "Forest green", hex: "#14532d" },
  { name: "Charcoal", hex: "#1f2937" },
  { name: "Burgundy", hex: "#7f1d1d" },
];

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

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
      <div className="py-10 text-sm text-muted-foreground" aria-busy="true">
        Loading brand styles…
      </div>
    );
  }

  const activeBrand = brands.find((b) => b.layoutId === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {brands.map((b) => (
          <button
            key={b.layoutId}
            type="button"
            aria-pressed={selectedId === b.layoutId}
            onClick={() => hydrateFromBrand(b)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors ${FOCUS} ${
              selectedId === b.layoutId
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border bg-card text-foreground hover:bg-muted"
            }`}
          >
            <span
              className="inline-block h-3.5 w-3.5 rounded-full border border-black/15"
              style={{ backgroundColor: b.branding.primaryColor || "#0f2942" }}
              aria-hidden="true"
            />
            <span>{b.name}</span>
            {b.isDefault && <Star className="h-3.5 w-3.5 text-amber-600" aria-label="Default" />}
            <span className="text-xs text-muted-foreground">({b.usageCount})</span>
          </button>
        ))}

        <button
          type="button"
          onClick={startNew}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-dashed border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted ${FOCUS}`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New brand style
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">
              {selectedId === "NEW" ? "New brand style" : activeBrand?.name || "Brand style"}
            </h2>
            {activeBrand && !activeBrand.isDefault && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void makeDefault()}
                className={`min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
              >
                Set as default
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="brand-name" className="block text-sm font-medium text-foreground">
              Style name
            </label>
            <input
              id="brand-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDirty(true);
              }}
              placeholder="e.g. Vendor Portal, Security & Sign-in"
              className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Logo</p>
            <p className="text-xs text-muted-foreground">PNG, JPEG, or GIF, up to 1 MB.</p>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {logoName ? `Change logo (${logoName})` : "Upload logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif"
                onChange={(e) => void onLogoFile(e)}
                className="sr-only"
              />
            </label>
            {logoAssetId && !logoPreview && (
              <p className="text-xs text-muted-foreground">
                A logo is saved for this style and included in outgoing emails.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">Main colour</p>
            <div className="flex flex-wrap gap-2">
              {SWATCHES.map((s) => (
                <button
                  key={s.hex}
                  type="button"
                  aria-label={s.name}
                  aria-pressed={primaryColor.toLowerCase() === s.hex.toLowerCase()}
                  onClick={() => {
                    setPrimaryColor(s.hex);
                    setDirty(true);
                  }}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-xs font-medium ${FOCUS} ${
                    primaryColor.toLowerCase() === s.hex.toLowerCase()
                      ? "border-primary ring-2 ring-primary/30"
                      : "border-border"
                  }`}
                >
                  <span
                    className="inline-block h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: s.hex }}
                    aria-hidden="true"
                  />
                  <span>{s.name}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="brand-hex" className="text-sm text-foreground">
                Custom colour
              </label>
              <input
                id="brand-hex"
                type="text"
                aria-describedby="brand-contrast-status"
                value={primaryColor}
                onChange={(e) => {
                  setPrimaryColor(e.target.value);
                  setDirty(true);
                }}
                className={`min-h-11 w-32 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
              />
              <span
                id="brand-contrast-status"
                role="status"
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  readable
                    ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                    : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                }`}
              >
                {validHex
                  ? readable
                    ? "Easy to read"
                    : "Hard to read: choose a darker colour"
                  : "Enter a 6-digit colour like #0f2942"}
              </span>
            </div>
          </div>

          <label className="flex min-h-11 items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={showAppName}
              onChange={(e) => {
                setShowAppName(e.target.checked);
                setDirty(true);
              }}
              className={`h-4 w-4 rounded accent-primary ${FOCUS}`}
            />
            Show app name in header
          </label>

          <div className="space-y-1.5">
            <label htmlFor="footer-en" className="block text-sm font-medium text-foreground">
              Footer (English)
            </label>
            <input
              id="footer-en"
              type="text"
              value={footerEn}
              onChange={(e) => {
                setFooterEn(e.target.value);
                setDirty(true);
              }}
              className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="footer-ar" className="block text-sm font-medium text-foreground">
              Footer (Arabic)
            </label>
            <input
              id="footer-ar"
              type="text"
              dir="rtl"
              value={footerAr}
              onChange={(e) => {
                setFooterAr(e.target.value);
                setDirty(true);
              }}
              className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-sm text-emerald-800 dark:text-emerald-300">
              {message}
            </p>
          )}

          <button
            type="button"
            disabled={!readable || saving}
            onClick={() => void saveStyle()}
            className={`min-h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
          >
            {saving
              ? "Saving…"
              : selectedId === "NEW"
                ? "Create brand style"
                : "Save brand style"}
          </button>

          {isPlatformOwner && selectedId && selectedId !== "NEW" && (
            <div className="border-t border-border pt-3">
              <button
                type="button"
                onClick={() => setAdvancedOpen((o) => !o)}
                className={`rounded text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground ${FOCUS}`}
              >
                {advancedOpen ? "Hide advanced wrapper" : "Advanced wrapper (Platform Owner only)"}
              </button>
              {advancedOpen && (
                <div className="mt-3 space-y-2">
                  <textarea
                    rows={6}
                    aria-label="Advanced wrapper markup"
                    value={advancedHtml}
                    onChange={(e) => setAdvancedHtml(e.target.value)}
                    className={`w-full rounded-md border border-input bg-background p-3 font-mono text-xs text-foreground ${FOCUS}`}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await emailApi.saveLayoutVersion(selectedId, {
                          html: advancedHtml,
                          changeNote: "Platform owner updated wrapper",
                          publish: true,
                        });
                        setMessage("Saved advanced wrapper.");
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Could not save wrapper.");
                      }
                    }}
                    className={`min-h-11 rounded-md border border-border px-4 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
                  >
                    Save wrapper
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">Preview</h2>
            <div className="flex gap-1" role="group" aria-label="Preview size">
              <button
                type="button"
                aria-pressed={device === "desktop"}
                onClick={() => setDevice("desktop")}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-xs font-medium ${FOCUS} ${
                  device === "desktop"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-foreground"
                }`}
              >
                <Monitor className="h-4 w-4" aria-hidden="true" />
                Computer
              </button>
              <button
                type="button"
                aria-pressed={device === "phone"}
                onClick={() => setDevice("phone")}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-xs font-medium ${FOCUS} ${
                  device === "phone"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-foreground"
                }`}
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                Phone
              </button>
            </div>
          </div>

          <div className="flex justify-center overflow-hidden rounded-lg border border-border bg-muted/40 p-3">
            <iframe
              title="Brand style preview"
              sandbox=""
              srcDoc={previewHtml}
              className={`h-[400px] rounded bg-white transition-all ${
                device === "phone" ? "w-[360px]" : "w-full"
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
