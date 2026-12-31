"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Monitor, Plus, Smartphone, Star, Upload } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
        <div className="flex gap-2">
          <Skeleton className="h-11 w-36 rounded-lg" />
          <Skeleton className="h-11 w-40 rounded-lg" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  const activeBrand = brands.find((b) => b.layoutId === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {brands.map((b) => (
          <Button
            key={b.layoutId}
            variant="outline"
            size="lg"
            aria-pressed={selectedId === b.layoutId}
            onClick={() => hydrateFromBrand(b)}
            className={`text-sm ${
              selectedId === b.layoutId
                ? "border-primary bg-primary/10 text-foreground"
                : ""
            }`}
          >
            <span
              className="inline-block size-3.5 rounded-full border border-black/15"
              style={{ backgroundColor: b.branding.primaryColor || "#0f2942" }}
              aria-hidden="true"
            />
            <span>{b.name}</span>
            {b.isDefault && <Star className="size-3.5 text-amber-600" aria-label="Default" />}
            <span className="text-xs text-muted-foreground">({b.usageCount})</span>
          </Button>
        ))}

        <Button variant="outline" size="lg" icon={Plus} className="border-dashed text-sm" onClick={startNew}>
          New brand style
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-lg">
              {selectedId === "NEW" ? "New brand style" : activeBrand?.name || "Brand style"}
            </CardTitle>
            {activeBrand && !activeBrand.isDefault && (
              <Button variant="outline" size="sm" disabled={saving} onClick={() => void makeDefault()}>
                Set as default
              </Button>
            )}
          </CardHeader>

          <CardContent className="space-y-5">
            <Input
              id="brand-name"
              label="Style name"
              inputSize="lg"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDirty(true);
              }}
              placeholder="e.g. Vendor Portal, Security & Sign-in"
            />

            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Logo</p>
              <p className="text-xs text-muted-foreground">PNG, JPEG, or GIF, up to 1 MB.</p>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border/80 bg-card px-4 text-sm font-medium text-foreground shadow-2xs transition-colors hover:bg-muted/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40">
                <Upload className="size-4" aria-hidden="true" />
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
                  <Button
                    key={s.hex}
                    variant="outline"
                    size="sm"
                    className={`min-h-11 ${
                      primaryColor.toLowerCase() === s.hex.toLowerCase()
                        ? "border-primary ring-2 ring-primary/30"
                        : ""
                    }`}
                    aria-label={s.name}
                    aria-pressed={primaryColor.toLowerCase() === s.hex.toLowerCase()}
                    onClick={() => {
                      setPrimaryColor(s.hex);
                      setDirty(true);
                    }}
                  >
                    <span
                      className="inline-block size-4 rounded-full border border-black/15"
                      style={{ backgroundColor: s.hex }}
                      aria-hidden="true"
                    />
                    <span>{s.name}</span>
                  </Button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="brand-hex" className="text-sm font-medium">
                  Custom colour
                </Label>
                <div className="w-36">
                  <Input
                    id="brand-hex"
                    inputSize="lg"
                    aria-describedby="brand-contrast-status"
                    value={primaryColor}
                    onChange={(e) => {
                      setPrimaryColor(e.target.value);
                      setDirty(true);
                    }}
                  />
                </div>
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
            </div>

            <div className="flex min-h-11 items-center gap-3">
              <Switch
                id="brand-show-app-name"
                checked={showAppName}
                onCheckedChange={(checked) => {
                  setShowAppName(checked);
                  setDirty(true);
                }}
              />
              <Label htmlFor="brand-show-app-name" className="text-sm font-normal">
                Show app name in header
              </Label>
            </div>

            <Input
              id="footer-en"
              label="Footer (English)"
              inputSize="lg"
              value={footerEn}
              onChange={(e) => {
                setFooterEn(e.target.value);
                setDirty(true);
              }}
            />

            <Input
              id="footer-ar"
              label="Footer (Arabic)"
              inputSize="lg"
              dir="rtl"
              value={footerAr}
              onChange={(e) => {
                setFooterAr(e.target.value);
                setDirty(true);
              }}
            />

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

            <Button
              size="lg"
              className="w-full text-sm"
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

            {isPlatformOwner && selectedId && selectedId !== "NEW" && (
              <Collapsible
                open={advancedOpen}
                onOpenChange={setAdvancedOpen}
                className="border-t border-border pt-3"
              >
                <CollapsibleTrigger asChild>
                  <Button variant="link" size="sm" className="h-auto p-0 text-xs text-muted-foreground">
                    {advancedOpen ? "Hide advanced wrapper" : "Advanced wrapper (Platform Owner only)"}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3 space-y-2">
                  <Textarea
                    rows={6}
                    aria-label="Advanced wrapper markup"
                    value={advancedHtml}
                    onChange={(e) => setAdvancedHtml(e.target.value)}
                    className="font-mono text-xs"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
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
                  >
                    Save wrapper
                  </Button>
                </CollapsibleContent>
              </Collapsible>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2">
            <CardTitle className="text-lg">Preview</CardTitle>
            <div className="flex gap-1" role="group" aria-label="Preview size">
              <Button
                variant={device === "desktop" ? "default" : "outline"}
                size="sm"
                className="min-h-11"
                icon={Monitor}
                aria-pressed={device === "desktop"}
                onClick={() => setDevice("desktop")}
              >
                Computer
              </Button>
              <Button
                variant={device === "phone" ? "default" : "outline"}
                size="sm"
                className="min-h-11"
                icon={Smartphone}
                aria-pressed={device === "phone"}
                onClick={() => setDevice("phone")}
              >
                Phone
              </Button>
            </div>
          </CardHeader>

          <CardContent>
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
