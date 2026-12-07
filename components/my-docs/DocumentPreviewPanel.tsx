
"use client";

import * as React from "react";

import {
  Download,
  FileText,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";

import type { MyDocument } from "@/lib/my-docs";

import {
  formatDocDate,
  daysRemaining,
  getDocumentStatus,
  hasDocumentFile,
  dataUrlToBlob,
} from "@/lib/my-docs";

import { DocumentStatusBadge } from "./DocumentStatusBadge";
import { DocumentHistory } from "./DocumentHistory";

type Props = {
  document: MyDocument | null;
  onClose: () => void;
  onReplace: (id: string) => void;
  onDownload: (document: MyDocument) => void;
  onRemove: (document: MyDocument, anchor?: HTMLElement) => void;
};

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 text-xs">
      <span className="shrink-0 text-slate-500">
        {label}
      </span>

      <span className="min-w-0 break-words text-right font-semibold text-slate-700">
        {value}
      </span>
    </div>
  );
}

export function DocumentPreviewPanel({
  document,
  onClose,
  onReplace,
  onDownload,
  onRemove,
}: Props) {
  const [activeTab, setActiveTab] =
    React.useState("preview");

  const [previewUrl, setPreviewUrl] =
    React.useState<string | null>(null);

  React.useEffect(() => {
    setActiveTab("preview");
  }, [document?.id]);

  React.useEffect(() => {
    if (!document?.dataUrl) {
      setPreviewUrl(null);
      return;
    }

    let url: string | null = null;

    try {
      const blob = dataUrlToBlob(document.dataUrl);

      url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (error) {
      console.error(
        "Unable to create document preview:",
        error
      );

      setPreviewUrl(null);
    }

    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [document?.dataUrl]);

  if (!document) return null;

  const status = getDocumentStatus(document);
  const remaining = daysRemaining(document.expiryDate);
  const hasFile = hasDocumentFile(document);

  const fileName = (
    document.fileName || ""
  ).toLowerCase();

  const isImage =
    /\.(png|jpg|jpeg|webp)$/.test(fileName);

  const isPdf = fileName.endsWith(".pdf");

  return (
    <aside className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm xl:sticky xl:top-4 xl:self-start">
      <div className="flex items-start gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <FileText className="size-6" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="break-words text-sm font-bold text-[#252d55]">
            {document.title}
          </h2>

          <div className="mt-1">
            <DocumentStatusBadge
              status={status}
              compact
            />
          </div>
        </div>

        <button
          type="button"
          aria-label="Close preview"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
        >
          <X className="size-4" />
        </button>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="mt-4 w-full"
      >
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="preview">
            Preview
          </TabsTrigger>

          <TabsTrigger value="details">
            Details
          </TabsTrigger>

          <TabsTrigger value="history">
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="preview"
          className="mt-4"
        >
          <div className="flex min-h-52 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            {previewUrl && isImage ? (
              <img
                src={previewUrl}
                alt={`Preview of ${document.title}`}
                className="max-h-80 w-full object-contain"
              />
            ) : previewUrl && isPdf ? (
              <iframe
                src={previewUrl}
                title={`${document.title} PDF preview`}
                className="h-80 w-full"
              />
            ) : (
              <div className="px-5 py-8 text-center">
                <FileText className="mx-auto mb-3 size-10 text-blue-300" />

                <p className="text-sm font-semibold text-slate-700">
                  {hasFile
                    ? "Preview not available"
                    : "No document uploaded"}
                </p>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  {hasFile
                    ? "Download the file to view it."
                    : "Upload a document to view it here."}
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 space-y-0.5">
            <DetailRow
              label="Document Type"
              value={document.category}
            />

            <DetailRow
              label="File Name"
              value={document.fileName || "Not uploaded"}
            />

            <DetailRow
              label="Issue Date"
              value={formatDocDate(document.issueDate)}
            />

            <DetailRow
              label="Expiry Date"
              value={formatDocDate(document.expiryDate)}
            />

            <DetailRow
              label="Days Remaining"
              value={
                remaining === null
                  ? "Not applicable"
                  : remaining < 0
                    ? `${Math.abs(remaining)} days overdue`
                    : `${remaining} days`
              }
            />

            <DetailRow
              label="Status"
              value={
                <DocumentStatusBadge
                  status={status}
                  compact
                />
              }
            />
          </div>
        </TabsContent>

        <TabsContent
          value="details"
          className="mt-4"
        >
          <div className="space-y-0.5">
            <DetailRow
              label="Document Name"
              value={document.title}
            />

            <DetailRow
              label="Category"
              value={document.category}
            />

            <DetailRow
              label="Mandatory"
              value={document.required ? "Yes" : "No"}
            />

            <DetailRow
              label="File Size"
              value={
                document.fileSize !== undefined
                  ? `${(document.fileSize / 1024).toFixed(1)} KB`
                  : "Not uploaded"
              }
            />

            <DetailRow
              label="Issue Date"
              value={formatDocDate(document.issueDate)}
            />

            <DetailRow
              label="Expiry Date"
              value={formatDocDate(document.expiryDate)}
            />

            <DetailRow
              label="Status"
              value={
                <DocumentStatusBadge
                  status={status}
                  compact
                />
              }
            />

            {document.verifiedOn && (
              <DetailRow
                label="Verified On"
                value={formatDocDate(document.verifiedOn)}
              />
            )}
          </div>
        </TabsContent>

        <TabsContent
          value="history"
          className="mt-4"
        >
          <DocumentHistory
            documents={[document]}
            compact
          />
        </TabsContent>
      </Tabs>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!hasFile}
          onClick={() => onDownload(document)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="size-4" />
          Download
        </button>

        <button
          type="button"
          onClick={() => onReplace(document.id)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-blue-300 bg-white px-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
        >
          <RefreshCw className="size-4" />
          {hasFile ? "Replace" : "Upload"}
        </button>
      </div>

      {hasFile && (
        <button
          type="button"
          onClick={(event) => onRemove(document, event.currentTarget)}
          className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
        >
          <Trash2 className="size-4" />
          Remove Document
        </button>
      )}
    </aside>
  );
}
