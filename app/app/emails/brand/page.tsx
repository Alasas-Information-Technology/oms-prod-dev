"use client";

import * as React from "react";
import { Monitor, Smartphone, Upload } from "lucide-react";
import { emailApi, hrEmailApi } from "@/lib/api/email";

const SWATCHES = [
  { name: "Deep navy", hex: "#0f2942" },
  { name: "Slate blue", hex: "#1e3a5f" },
  { name: "Forest green", hex: "#14532d" },
  { name: "Charcoal", hex: "#1f2937" },
  { name: "Burgundy", hex: "#7f1d1d" },
  { name: "Light grey (hard to read)", hex: "#d1d5db" },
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

export default function HrBrandLookPage() {
  const [primaryColor, setPrimaryColor] = React.useState("#0f2942");
  const [footerEn, setFooterEn] = React.useState("Dubai Integrated Economic Zones Authority");
  const [footerAr, setFooterAr] = React.useState("سلطة دبي للمناطق الاقتصادية المتكاملة");
  const [showAppName, setShowAppName] = React.useState(true);
  const [logoAssetId, setLogoAssetId] = React.useState<string | null>(null);
  const [logoPreview, setLogoPreview] = React.useState<string | null>(null);
  const [logoName, setLogoName] = React.useState<string | null>(null);
  const [device, setDevice] = React.useState<"desktop" | "phone">("desktop");
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const ratio = contrastRatio(primaryColor, "#ffffff");
  const readable = ratio >= 4.5;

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
        setMessage("Logo uploaded. Click \"Use this look for all emails\" to apply.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not upload logo.");
      }
    };
    reader.readAsDataURL(file);
  };

  const applyLook = async () => {
    if (!readable) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await hrEmailApi.saveBrand({
        logoAssetId,
        primaryColor,
        footerEn,
        footerAr,
        showAppName,
        changeNote: "Updated brand and look",
      });
      setMessage("Saved. All emails now use this look.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not apply brand and look.");
    } finally {
      setSaving(false);
    }
  };

  const previewHtml = `<!DOCTYPE html><html lang="en" dir="ltr"><body style="margin:0;padding:16px;background:#f8fafc;font-family:Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
      <tr><td style="background:${primaryColor};color:#ffffff;padding:18px 20px;font-size:16px;font-weight:700;">
        ${logoPreview ? `<img src="${logoPreview}" alt="Logo" style="max-height:36px;vertical-align:middle;margin-right:10px;" />` : ""}
        ${showAppName ? "DIEZ OMS" : ""}
      </td></tr>
      <tr><td style="padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;font-size:18px;">Sample email heading</h2>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#334155;">Hello Fatima, here is how your emails will look with this colour, logo, and footer.</p>
        <span style="display:inline-block;background:${primaryColor};color:#ffffff;padding:10px 20px;border-radius:6px;font-size:14px;font-weight:600;">Open the form</span>
      </td></tr>
      <tr><td style="padding:14px 20px;background:#f1f5f9;color:#475569;font-size:12px;">
        <div>${footerEn}</div>
        ${footerAr ? `<div dir="rtl" style="margin-top:4px;">${footerAr}</div>` : ""}
      </td></tr>
    </table>
  </body></html>`;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5 rounded-xl border border-border bg-card p-5">
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">Logo</h2>
          <p className="text-xs text-muted-foreground">PNG, JPEG, or GIF, up to 1 MB.</p>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted">
            <Upload className="h-4 w-4" aria-hidden="true" />
            {logoName ? `Change logo (${logoName})` : "Upload logo"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/gif"
              onChange={(e) => void onLogoFile(e)}
              className="sr-only"
            />
          </label>
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Main colour</h2>
          <div className="flex flex-wrap gap-2">
            {SWATCHES.map((s) => (
              <button
                key={s.hex}
                type="button"
                aria-label={s.name}
                aria-pressed={primaryColor.toLowerCase() === s.hex.toLowerCase()}
                onClick={() => setPrimaryColor(s.hex)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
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
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="min-h-11 w-32 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
            <span
              role="status"
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                readable
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
              }`}
            >
              {readable ? "Easy to read" : "Hard to read: choose a darker colour"}
            </span>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={showAppName}
            onChange={(e) => setShowAppName(e.target.checked)}
            className="h-4 w-4"
          />
          Show app name in header
        </label>

        <div className="space-y-2">
          <label htmlFor="footer-en" className="block text-sm font-medium text-foreground">
            Footer (English)
          </label>
          <input
            id="footer-en"
            type="text"
            value={footerEn}
            onChange={(e) => setFooterEn(e.target.value)}
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="footer-ar" className="block text-sm font-medium text-foreground">
            Footer (Arabic)
          </label>
          <input
            id="footer-ar"
            type="text"
            dir="rtl"
            value={footerAr}
            onChange={(e) => setFooterAr(e.target.value)}
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
            {message}
          </p>
        )}

        <button
          type="button"
          disabled={!readable || saving}
          onClick={() => void applyLook()}
          className="min-h-11 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Applying…" : "Use this look for all emails"}
        </button>
      </div>

      {/* Live preview */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Preview</h2>
          <div className="flex gap-1" role="group" aria-label="Preview size">
            <button
              type="button"
              aria-pressed={device === "desktop"}
              onClick={() => setDevice("desktop")}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-xs font-medium ${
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
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-xs font-medium ${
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
            title="Brand and look preview"
            sandbox=""
            srcDoc={previewHtml}
            className={`h-[380px] rounded bg-white transition-all ${
              device === "phone" ? "w-[320px]" : "w-full"
            }`}
          />
        </div>
      </div>
    </div>
  );
}
