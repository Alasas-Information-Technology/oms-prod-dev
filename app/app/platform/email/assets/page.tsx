"use client";

import * as React from "react";
import { emailApi, type MailAssetRow } from "@/lib/api/email";

export default function PlatformEmailAssetsPage() {
  const [assets, setAssets] = React.useState<MailAssetRow[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    emailApi.listAssets().then(setAssets).catch((e: Error) => setError(e.message));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatus(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = String(reader.result || "");
        const base64 = result.includes(",") ? result.split(",")[1] : result;
        await emailApi.uploadAsset({
          name: file.name,
          contentType: file.type,
          contentBase64: base64,
        });
        setStatus(`Uploaded "${file.name}".`);
        load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {status && <div role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-foreground">{status}</div>}
      {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
      <div className="rounded-lg border border-border bg-card p-4">
        <label htmlFor="mail-asset-upload" className="block text-sm font-medium text-foreground">
          Upload image (PNG, JPEG or GIF, max 1 MB)
        </label>
        <input
          id="mail-asset-upload"
          type="file"
          accept="image/png,image/jpeg,image/gif"
          onChange={handleUpload}
          className="mt-2 block min-h-11 text-sm text-foreground"
        />
      </div>
      <div className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">Assets</h2>
        {assets.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No assets uploaded yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {assets.map((a) => (
              <li key={a.assetId} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <div className="font-medium text-foreground">{a.name}</div>
                  <div className="text-xs text-muted-foreground">{a.contentType} · {a.sizeBytes} bytes</div>
                </div>
                <button
                  type="button"
                  onClick={() => emailApi.setAssetActive(a.assetId, !a.isActive).then(load)}
                  className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground"
                >
                  {a.isActive ? "Active" : "Inactive"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
