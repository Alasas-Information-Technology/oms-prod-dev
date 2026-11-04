"use client";

import React, { useState } from "react";
import { Download, ExternalLink, FileText, AlertCircle, RefreshCw } from "lucide-react";
import type { ExtractedRegion } from "@/lib/employee-documents/types";
import { RegionOverlay } from "./RegionOverlay";

export interface DocumentPreviewProps {
  url: string;
  contentType?: string;
  fileName?: string;
  regions?: ExtractedRegion[];
  activeField?: string | null;
  downloadUrl?: string;
  className?: string;
  alt?: string;
}

/**
 * DocumentPreview renders an image or a sandboxed PDF viewer with download fallback.
 * Conforming to Spec 7.3, 8.2 and Prompt DF8 TASK 4.
 */
export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  url,
  contentType,
  fileName = "Document",
  regions = [],
  activeField,
  downloadUrl,
  className = "",
  alt = "Document preview",
}) => {
  const [loadError, setLoadError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const effectiveDownloadUrl = downloadUrl || url;

  // Determine if file is a PDF
  const isPdf =
    Boolean(contentType?.toLowerCase().includes("pdf")) ||
    url.toLowerCase().includes(".pdf") ||
    fileName.toLowerCase().endsWith(".pdf");

  return (
    <div
      className={`relative flex flex-col items-center justify-center w-full min-h-[320px] max-h-[640px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 overflow-hidden ${className}`}
    >
      {/* Loading Skeleton */}
      {isLoading && !loadError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/80 dark:bg-slate-900/80 z-10">
          <RefreshCw className="w-6 h-6 text-slate-400 animate-spin mb-2" />
          <span className="text-xs text-slate-500">Loading preview...</span>
        </div>
      )}

      {/* Error state with fallback */}
      {loadError ? (
        <div className="flex flex-col items-center justify-center p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-amber-500" />
          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Preview is not available
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              You can still download or open the document directly.
            </p>
          </div>
          {effectiveDownloadUrl && (
            <a
              href={effectiveDownloadUrl}
              download={fileName}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-md transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {fileName}</span>
            </a>
          )}
        </div>
      ) : isPdf ? (
        /* Sandboxed PDF viewer */
        <div className="relative w-full h-full min-h-[420px] flex flex-col">
          <iframe
            src={`${url}#toolbar=0&navpanes=0`}
            title={alt}
            sandbox="allow-scripts allow-same-origin"
            className="w-full h-full min-h-[420px] border-0"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false);
              setLoadError(true);
            }}
          />
          {/* Subtle bottom action bar for download fallback */}
          <div className="absolute bottom-2 end-2 flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-2.5 py-1.5 rounded-md shadow-sm border border-slate-200 dark:border-slate-800 text-xs">
            <a
              href={effectiveDownloadUrl}
              download={fileName}
              className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open</span>
            </a>
          </div>
        </div>
      ) : (
        /* Image Preview with RegionOverlay */
        <div className="relative w-full h-full flex items-center justify-center p-2">
          <img
            src={url}
            alt={alt}
            className="max-h-[580px] max-w-full object-contain rounded"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false);
              setLoadError(true);
            }}
          />
          {regions && regions.length > 0 && !isLoading && (
            <RegionOverlay regions={regions} activeField={activeField} />
          )}
        </div>
      )}
    </div>
  );
};

