"use client";

import * as React from "react";
import CodeMirror from "@uiw/react-codemirror";
import { html as htmlLang } from "@codemirror/lang-html";
import { emailApi, type MailLayoutRow } from "@/lib/api/email";

export default function PlatformEmailLayoutsPage() {
  const [layouts, setLayouts] = React.useState<MailLayoutRow[]>([]);
  const [selectedId, setSelectedId] = React.useState("");
  const [html, setHtml] = React.useState("<html><body>{{{content}}}</body></html>");
  const [primaryColor, setPrimaryColor] = React.useState("#0f2942");
  const [footerEn, setFooterEn] = React.useState("Need help? Contact DIEZ HR Operations.");
  const [changeNote, setChangeNote] = React.useState("");
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    emailApi.listLayouts().then((list) => {
      setLayouts(list);
      if (list[0]) setSelectedId(list[0].layoutId);
    }).catch((e: Error) => setError(e.message));
  }, []);

  const save = async (publish: boolean) => {
    setError(null);
    setStatus(null);
    try {
      await emailApi.saveLayoutVersion(selectedId, {
        language: "en",
        html,
        branding: { primaryColor, footerEn },
        changeNote,
        publish,
      });
      setStatus(publish ? "Layout published." : "Layout draft saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed.");
    }
  };

  return (
    <div className="space-y-4">
      {status && <div role="status" className="rounded-md border border-border bg-muted p-3 text-sm text-foreground">{status}</div>}
      {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-lg border border-border bg-card p-4">
          <select
            aria-label="Layout"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            {layouts.map((l) => (
              <option key={l.layoutId} value={l.layoutId}>{l.name} ({l.code})</option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs text-muted-foreground">
              Primary colour
              <input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground" />
            </label>
            <label className="text-xs text-muted-foreground">
              Footer text (English)
              <input value={footerEn} onChange={(e) => setFooterEn(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground" />
            </label>
          </div>
          <div className="overflow-hidden rounded-md border border-input">
            <CodeMirror value={html} height="260px" extensions={[htmlLang()]} onChange={setHtml} />
          </div>
          <div className="flex flex-wrap gap-2">
            <input aria-label="Change note" placeholder="Change note" value={changeNote} onChange={(e) => setChangeNote(e.target.value)} className="min-h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground" />
            <button type="button" onClick={() => save(false)} className="min-h-11 rounded-md border border-border px-4 text-sm font-medium text-foreground">Save draft</button>
            <button type="button" onClick={() => save(true)} className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">Publish</button>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Preview</h2>
          <iframe
            title="Layout preview"
            sandbox=""
            srcDoc={html.replace("{{{content}}}", `<div style="padding:16px">Sample email content</div>`)}
            className="h-[360px] w-full rounded border border-border bg-white"
          />
        </div>
      </div>
    </div>
  );
}
