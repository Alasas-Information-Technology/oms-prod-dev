"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { UploadCloud, FileText, Image as ImageIcon, CheckCircle2, Trash2, RefreshCw } from "lucide-react";

interface FileDropZoneProps {
  /** Label displayed next to the control */
  label: string;
  /** Whether the field is required */
  required?: boolean;
  /** Helper text displayed below */
  helperText?: string;
  /** Error text displayed below */
  errorText?: string;
  /** Whether the field is disabled */
  disabled?: boolean;
  /** Whether the field is read-only */
  readOnly?: boolean;
  /** Accepted file types */
  acceptedTypes?: string[];
  /** Maximum file size in MB */
  maxSizeMB?: number;
  /** Current selected file */
  value?: File | null;
  /** On value change */
  onChange: (file: File | null) => void;
  /** On files change (multiple or single) */
  onFilesChange?: (files: File[]) => void;
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function FileDropZone({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  acceptedTypes = ["application/pdf", "image/jpeg", "image/png"],
  maxSizeMB = 10,
  value,
  onChange,
  onFilesChange,
  showRequired = true,
}: FileDropZoneProps) {
  const isDisabled = disabled || readOnly;
  const maxBytes = maxSizeMB * 1024 * 1024;
  const [hovering, setHovering] = React.useState(false);
  const [fileList, setFileList] = React.useState<File[]>(value ? [value] : []);
  const [localError, setLocalError] = React.useState<string | null>(null);

  // Sync internal list if value prop updates
  React.useEffect(() => {
    if (value) {
      setFileList([value]);
    } else if (!onFilesChange) {
      setFileList([]);
    }
  }, [value, onFilesChange]);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const validateFile = (file: File): boolean => {
    const isValidType = acceptedTypes.some((type) => {
      if (type.endsWith("/*")) {
        const prefix = type.replace("/*", "");
        return file.type.startsWith(prefix);
      }
      return type === file.type;
    });

    if (!isValidType) {
      const friendlyTypes = acceptedTypes.map((t) => t.replace("application/", "").replace("image/", "").toUpperCase()).join(", ");
      setLocalError(`Invalid file format. Please upload ${friendlyTypes}`);
      return false;
    }

    if (file.size > maxBytes) {
      setLocalError(`File size exceeds limit (${maxSizeMB} MB max)`);
      return false;
    }

    setLocalError(null);
    return true;
  };

  const handleFiles = (incoming: File[]) => {
    const valid = incoming.filter(validateFile);
    if (valid.length === 0) return;

    if (onFilesChange) {
      const merged = [...fileList, ...valid];
      setFileList(merged);
      onFilesChange(merged);
      onChange(valid[0] || null);
    } else {
      const single = valid[0];
      setFileList([single]);
      onChange(single);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHovering(false);
    if (isDisabled) return;
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFiles(Array.from(files));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDisabled) {
      setHovering(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHovering(false);
  };

  const removeFile = (index: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isDisabled) return;
    const updated = fileList.filter((_, idx) => idx !== index);
    setFileList(updated);
    if (onFilesChange) {
      onFilesChange(updated);
    }
    onChange(updated[0] || null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const formatExtensions = (): string => {
    return acceptedTypes
      .map((t) => t.replace("application/", "").replace("image/", "").toUpperCase())
      .join(", ");
  };

  const hasFiles = fileList.length > 0;
  const activeError = errorText || localError;

  return (
    <div className="space-y-2 min-w-0">
      {/* Label */}
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-[#1a1f3d]">
          {label}
          {showRequired && req ? (
            <>
              <span aria-hidden="true" className="ml-1 text-xs font-semibold text-rose-600">*</span>
              <span className="sr-only"> required</span>
            </>
          ) : null}
        </label>
        {hasFiles && (
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-full px-2 py-0.5 inline-flex items-center gap-1">
            <CheckCircle2 className="size-3" />
            {fileList.length} {fileList.length === 1 ? "file selected" : "files selected"}
          </span>
        )}
      </div>

      {/* Hidden file input in DOM for full programmatic access (Playwright, accessibility) */}
      <input
        ref={fileInputRef}
        type="file"
        className="sr-only"
        accept={acceptedTypes.join(",")}
        multiple={!!onFilesChange}
        disabled={isDisabled}
        onChange={(e) => {
          const files = e.target.files;
          if (files && files.length > 0) {
            handleFiles(Array.from(files));
          }
        }}
      />

      {/* Shadcn-Style File Dropzone Container */}
      <div
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-disabled={isDisabled ? "true" : undefined}
        aria-readonly={!!readOnly}
        onClick={() => !isDisabled && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isDisabled) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all duration-200 min-h-11 outline-none",
          isDisabled
            ? "border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed pointer-events-none"
            : hovering
            ? "border-[#252d55] bg-blue-50/70 ring-4 ring-[#252d55]/10 scale-[1.008] cursor-copy"
            : "border-slate-300/80 bg-slate-50/60 hover:bg-slate-50 hover:border-[#252d55]/60 hover:shadow-xs cursor-pointer focus-visible:ring-2 focus-visible:ring-[#252d55] focus-visible:ring-offset-2",
        )}
      >
        {/* Upload Icon Circle Badge */}
        <div
          className={cn(
            "size-13 rounded-full flex items-center justify-center transition-all duration-200 mb-3 shadow-2xs",
            hovering
              ? "bg-[#252d55] text-white scale-110"
              : "bg-white border border-slate-200/80 text-slate-500 group-hover:text-[#252d55] group-hover:border-[#252d55]/40 group-hover:scale-105 group-hover:-translate-y-0.5"
          )}
        >
          <UploadCloud className="size-6 transition-transform duration-200" />
        </div>

        {/* Primary Call to Action */}
        <p className="text-sm font-medium text-slate-700">
          <span className="font-semibold text-[#252d55] underline underline-offset-4 decoration-slate-300 group-hover:decoration-[#252d55] transition-colors">
            Click to upload
          </span>{" "}
          or drag and drop
        </p>

        {/* File Format & Size Limits */}
        <p className="text-xs text-slate-500 mt-1">
          {formatExtensions()} (max {maxSizeMB}MB)
        </p>
      </div>

      {/* Selected File Previews (Shadcn Block Cards) */}
      {hasFiles && (
        <div className="space-y-2 pt-1">
          {fileList.map((file, idx) => {
            const isImage = file.type.startsWith("image/");
            return (
              <div
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 transition-all duration-150 animate-in fade-in-50"
              >
                {/* File Thumbnail or Icon */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden text-slate-500">
                    {isImage ? (
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="size-full object-cover"
                        onLoad={(e) => URL.revokeObjectURL((e.target as HTMLImageElement).src)}
                      />
                    ) : (
                      <FileText className="size-5 text-[#252d55]" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate" title={file.name}>
                      {file.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500">{formatSize(file.size)}</span>
                      <span className="size-1 rounded-full bg-slate-300" />
                      <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="size-3" /> Ready
                      </span>
                    </div>
                  </div>
                </div>

                {/* File Progress & Action */}
                <div className="flex items-center gap-2 shrink-0">
                  {!isDisabled && (
                    <button
                      type="button"
                      aria-label="Remove file"
                      onClick={(e) => removeFile(idx, e)}
                      className="size-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Helper text */}
      {helperText && <p className="text-xs text-slate-500">{helperText}</p>}

      {/* Error text */}
      {activeError && (
        <p role="alert" className="text-xs text-rose-600 font-medium">
          {activeError}
        </p>
      )}
    </div>
  );
}