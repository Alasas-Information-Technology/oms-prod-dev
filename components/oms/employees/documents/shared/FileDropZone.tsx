"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  Upload,
  Camera,
  FileText,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export interface FileDropZoneProps {
  onFileSelect: (file: File, side?: "front" | "back") => void;
  onCancel?: () => void;
  onRetry?: () => void;
  accept?: string;
  maxSizeBytes?: number;
  sides?: 1 | 2;
  activeSide?: "front" | "back";
  onSideChange?: (side: "front" | "back") => void;
  isUploading?: boolean;
  uploadProgress?: number;
  errorMessage?: string | null;
  canRetry?: boolean;
  frontFile?: { name: string; size: number } | null;
  backFile?: { name: string; size: number } | null;
  onRemoveFile?: (side: "front" | "back") => void;
  className?: string;
}

/**
 * FileDropZone
 * Conforming to Spec Sections 8.1, 8.2, 8.5:
 * - Button first (real accessible button for keyboard users)
 * - Drag second (drop area)
 * - Camera on mobile (`capture="environment"`)
 * - Multiple sides (Front required, Back optional for two-sided documents)
 * - aria-live announcements for screen readers
 * - 44 px minimum hit targets
 */
export const FileDropZone: React.FC<FileDropZoneProps> = ({
  onFileSelect,
  onCancel,
  onRetry,
  accept = "application/pdf,image/png,image/jpeg,image/webp",
  maxSizeBytes = 10 * 1024 * 1024,
  sides = 1,
  activeSide: controlledActiveSide,
  onSideChange,
  isUploading = false,
  uploadProgress = 0,
  errorMessage = null,
  canRetry = true,
  frontFile = null,
  backFile = null,
  onRemoveFile,
  className = "",
}) => {
  const [internalSide, setInternalSide] = useState<"front" | "back">("front");
  const [isDragOver, setIsDragOver] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const currentSide = controlledActiveSide || internalSide;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleSideClick = (side: "front" | "back") => {
    setInternalSide(side);
    onSideChange?.(side);
  };

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const file = files[0];

      if (file.size > maxSizeBytes) {
        setLiveAnnouncement("Selected file exceeds maximum allowed size.");
      } else {
        setLiveAnnouncement(`Selected file: ${file.name}`);
      }

      onFileSelect(file, currentSide);
    },
    [currentSide, maxSizeBytes, onFileSelect]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const openCameraPicker = () => {
    cameraInputRef.current?.click();
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const currentSideFile = currentSide === "front" ? frontFile : backFile;

  return (
    <div className={`w-full space-y-3 ${className}`}>
      {/* Screen reader live announcement region */}
      <div
        role="status"
        aria-live="polite"
        className="sr-only"
        id="file-dropzone-status"
      >
        {liveAnnouncement}
      </div>

      {/* Hidden inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Multi-side Segmented Selector when sides === 2 */}
      {sides === 2 && (
        <div
          role="tablist"
          aria-label="Document sides"
          className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg max-w-sm"
        >
          <button
            type="button"
            role="tab"
            id="tab-front"
            aria-selected={currentSide === "front"}
            onClick={() => handleSideClick("front")}
            className={`flex-1 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 ${
              currentSide === "front"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {frontFile ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : null}
            <span>Front (Required)</span>
          </button>
          <button
            type="button"
            role="tab"
            id="tab-back"
            aria-selected={currentSide === "back"}
            onClick={() => handleSideClick("back")}
            className={`flex-1 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 ${
              currentSide === "back"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {backFile ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : null}
            <span>Back (Optional)</span>
          </button>
        </div>
      )}

      {/* Uploading State */}
      {isUploading ? (
        <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-indigo-300 dark:border-indigo-700 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <RefreshCw className="w-5 h-5 animate-spin" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {uploadProgress >= 100
                ? "Scanning for security..."
                : `Uploading ${currentSide} side (${uploadProgress}%)...`}
            </p>
            <p className="text-xs text-slate-500">
              ClamAV security scanning and encryption in progress
            </p>
          </div>
          {/* Progress bar */}
          <div className="w-full max-w-xs bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-200"
              style={{ width: `${Math.min(100, Math.max(5, uploadProgress))}%` }}
            />
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
            >
              Cancel upload
            </button>
          )}
        </div>
      ) : errorMessage ? (
        /* Error State */
        <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-rose-300 dark:border-rose-700 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 text-center space-y-3">
          <AlertCircle className="w-9 h-9 text-rose-500 shrink-0" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
              {errorMessage}
            </p>
            <p className="text-xs text-slate-500">
              {canRetry ? "Please choose another file or retry." : "Please choose a supported document."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {canRetry && onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded-md shadow-sm"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={openFilePicker}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-md shadow-sm dark:bg-slate-800 dark:text-slate-200"
            >
              Choose different file
            </button>
          </div>
        </div>
      ) : currentSideFile ? (
        /* File already attached state */
        <div className="flex items-center justify-between p-4 border border-emerald-200 dark:border-emerald-800 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {currentSideFile.name}
              </p>
              <p className="text-xs text-slate-500">
                {formatSize(currentSideFile.size)} • {currentSide.toUpperCase()} side ready
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openFilePicker}
              className="min-h-[44px] px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-md shadow-sm dark:bg-slate-800 dark:text-slate-200"
            >
              Replace
            </button>
            {onRemoveFile && (
              <button
                type="button"
                aria-label={`Remove ${currentSide} file`}
                onClick={() => onRemoveFile(currentSide)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-rose-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Empty / Drop state: Button first, drag second */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl text-center transition-all ${
            isDragOver
              ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 scale-[1.01]"
              : "border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 hover:border-slate-400"
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 mb-3">
            <Upload className="w-6 h-6" />
          </div>

          <div className="space-y-1 mb-4">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Upload {sides === 2 ? `${currentSide} of document` : "document"}
            </p>
            <p className="text-xs text-slate-500">
              PDF, PNG, JPG or WebP up to 10 MB. We read the dates for you.
            </p>
          </div>

          {/* Primary Action Button First (44 px hit area) */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={openFilePicker}
              className="min-h-[44px] px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Choose file</span>
            </button>

            {/* Mobile Camera Option */}
            <button
              type="button"
              onClick={openCameraPicker}
              className="min-h-[44px] px-4 py-2.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-lg shadow-sm transition-all hover:bg-slate-50 flex items-center gap-2"
            >
              <Camera className="w-4 h-4 text-slate-500" />
              <span>Camera</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-400 mt-3">
            or drag and drop your file here
          </span>
        </div>
      )}
    </div>
  );
};

