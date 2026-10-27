"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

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
  showRequired = true,
}: FileDropZoneProps) {
  const isDisabled = disabled || readOnly;
  const maxBytes = maxSizeMB * 1024 * 1024;
  const [hovering, setHovering] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setHovering(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setHovering(true);
  };

  const handleDragLeave = () => {
    setHovering(false);
  };

  const handleFileSelect = (file: File) => {
    // Validate file type
    const isValidType = acceptedTypes.some((type) => type === file.type || type.includes("*"));
    // Validate file size
    const isValidSize = file.size <= maxBytes;

    if (!isValidType) {
      onChange(null);
      // Show error
      // eslint-disable-next-line no-console
      console.error("Invalid file type. Accepted:", acceptedTypes.join(", "));
      return;
    }

    if (!isValidSize) {
      onChange(null);
      // eslint-disable-next-line no-console
      console.error(`File too large. Max size: ${maxSizeMB}MB`);
      return;
    }

    onChange(file);
  };

  const handleBrowseClick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = false;
    input.accept = acceptedTypes.join(",");
    input.onchange = (e) => {
      // @ts-ignore
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFileSelect(files[0]);
      }
    };
    input.click();
  };

  // Compute preview
  const preview = value
    ? value.type.startsWith("image/")
      ? URL.createObjectURL(value)
      : null
    : null;

  const fileName = value ? value.name : "No file selected";
  const fileSize = value ? `${(value.size / 1024 / 1024).toFixed(1)} MB` : "";
  const hasFile = !!value;

  return (
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Drop zone */}
      <div
        role="button"
        aria-disabled={!!isDisabled}
        className={cn(
          "relative w-full rounded-md border",
          isDisabled
            ? "border-slate-300 bg-slate-100 opacity-50 pointer-events-none"
            : `border-slate-300 bg-white hover:bg-slate-50 transition-colors ${hovering ? "bg-blue-50" : ""} cursor-pointer`,
          "h-9",
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Drop zone visual */}
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center pt-8 pb-6 text-center",
          )}
        >
          {hasFile ? (
            <div className="flex flex-col items-center gap-2">
              {/* File icon */}
              <svg
                className={cn("h-10 w-10 text-slate-400", "text-emerald-500", hasFile && "text-emerald-600")}
                viewBox="0 0 24 24"
              >
                {hasFile && value?.type.startsWith("image/") ? (
                  <path
                    fillRule="evenodd"
                    d="M14 2H6a2 2 0 00-2 2v4a2 2 0 002 2h4v4h2V4h4V2h2zm8 6V6h2v4h-2v4h-2v-4H6v-4h2zm-7.5 5.5a1.5 1.5 0 00-1.5 1.5h-7A1.5 1.5 0 005 13.5v1h6v-1H6.5a1.5 1.5 0 00-1.5 1.5v1h5a1.5 1.5 0 001.5-1.5v-1h-5zM9 11a1 1 0 100-2 1 1 0 000 2zm4 0a1 1 0 100-2 1 1 0 000 2zm3.5-2.5a1.5 1.5 0 110-3 1.5 1.5 0 011.5 1.5zm0 5a1.5 1.5 0 110-3 1.5 1.5 0 011.5 1.5zm0 2.998a1.5 1.5 0 01-1.5-1.5h-1a1.5 1.5 0 110-3h1a1.5 1.5 0 111.5 1.5zM12 6.25a1.5 1.5 0 110-3 1.5 1.5 0 011.5 1.5zm0 5.75a1.5 1.5 0 110-3 1.5 1.5 0 011.5 1.5zM2 4.25a1.5 1.5 0 110-3 1.5 1.5 0 011.5 1.5zm0 5.75a1.5 1.5 0 110-3 1.5 1.5 0 011.5 1.5zm10.5 0a1.5 1.5 0 110-3 1.5 1.5 0 011.5 1.5zm0-5.75a1.5 1.5 0 01-1.5-1.5h-1a1.5 1.5 0 110-3h1a1.5 1.5 0 111.5 1.5z"
                    clipRule="evenodd"
                  />
                ) : (
                  <path
                    fillRule="evenodd"
                    d="M8 10h8v2H8zm0-4h8v2H8zm0 4h8v2H8zM4.25 9.5a1.5 1.5 0 110-3 1.5 1.5 0 011.5 1.5zm11.75 0a1.5 1.5 0 01-1.5 1.5zm11.5 3.5a1.5 1.5 0 100-3 1.5 1.5 0 001.5 1.5zm-8.5 0a1.5 1.5 0 000-3 1.5 1.5 0 001.5 1.5zM10.5 13a1.5 1.5 0 100-3 1.5 1.5 0 011.5 1.5zm-11.25.25a1.5 1.5 0 11-1.5-1.5 1.5 1.5 0 011.5 1.5zM15.75 9.5a1.5 1.5 0 10-1.5-1.5zm11.25.25a1.5 1.5 0 111.5-1.5 1.5 1.5 0 01-1.5 1.5zM2.75 12a1.5 1.5 0 01-1.5-1.5h14.5a1.5 1.5 0 011.5 1.5h-14.5zM1.25 15.5a1.5 1.5 0 01-1.5-1.5h14.5a1.5 1.5 0 011.5 1.5h-14.5zM2.75 17.5a1.5 1.5 0 11-1.5-1.5h14.5a1.5 1.5 0 011.5 1.5h-14.5zm11.5 3.5a1.5 1.5 0 000-3 1.5 1.5 0 001.5 1.5zm-11.5 0a1.5 1.5 0 010-3 1.5 1.5 0 011.5 1.5zM5.5 18.5a1.5 1.5 0 010-3 1.5 1.5 0 011.5 1.5zm-11.5 0a1.5 1.5 0 000-3 1.5 1.5 0 011.5 1.5zm0-14a1.5 1.5 0 011.5-1.5h9a1.5 1.5 0 011.5 1.5h-9zM1.25 12a1.5 1.5 0 01-1.5-1.5h3a1.5 1.5 0 011.5 1.5h-3zM1.25 7.5a1.5 1.5 0 01-1.5-1.5h6a1.5 1.5 0 011.5 1.5h-3zM6.75 16.5a1.5 1.5 0 001.5 1.5h5.5a1.5 1.5 0 001.5-1.5h-5.5z"
                    clipRule="evenodd"
                  />
                )}
              </svg>
              {hasFile && value?.type.startsWith("image/") ? (
                <img
                  src={preview as string}
                  alt={fileName}
                  className="h-12 w-12 rounded-md object-cover"
                />
              ) : (
                <svg
                  className={cn("h-10 w-10 text-slate-400", "hover:text-emerald-500")}
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.75 9.75a.75.75 0 110-1.5.75.75 0 011.5 1.5zm0 4.5a.75.75 0 110-1.5.75.75 0 011.5 1.5zm7.5 0a.75.75 0 01-.75.75h-3a.75.75 0 110-1.5h3a.75.75 0 01.75.75zm-9.75-9.75a.75.75 0 100-1.5.75.75 0 011.5 1.5zm1.75 0a.75.75 0 01.75.75h3a.75.75 0 110-1.5h-3a.75.75 0 01-.75.75z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
              <p className="text-xs text-slate-500 truncate">{fileName}</p>
            </div>
          ) : (
            <>
              <svg
                className={cn(
                  "h-10 w-10 text-slate-400",
                  hovering && "text-blue-500",
                )}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM1.75 9.25a.75.75 0 01.75-.75h11.5a.75.75 0 010 1.5h-11.5a.75.75 0 01-.75-.75zM9.75 21.25a.75.75 0 01-.75-.75h-11.5a.75.75 0 010-1.5h11.5a.75.75 0 01.75.75zM14.8 13.55a1 1 0 01.15-.25.9.9 0 01.23.58l3.15 2.15a1 1 0 01.1.85h.05a1 1 0 01-.8 1.26L18.8 18.8a1 1 0 01-.8.32h-.05a1 1 0 01-1.22-.7L11.75 11.25a1 1 0 01-.05-.18.9.9 0 01-.1-.18l-.05-.05zM6.6 15.1a1 1 0 01-.25-.15.9.9 0 01.03-.38l3.17-2.15a1 1 0 01.8.18h.05a1 1 0 011.22.7l3.41 2.23a1 1 0 01.1.85.9.9 0 01-.8 .3h-.05a1 1 0 01-1.23-.32l-3.16 2.15a1 1 0 01-.1.18.9.9 0 01-.03.38l-3.16-2.15a1 1 0 01-.78-.18.9.9 0 01-.08-.18zM18.35 9.25a1 1 0 01-.8 1.26l-.05.05a1 1 0 01-.8.3H7.6a1 1 0 01-.8-.3l-.1-.05a1 1 0 01-.2-.18.9.9 0 01-.03-.38l3.17 2.15z"
                  />
                </svg>
                <p className="text-xs text-slate-500 truncate">Click or drag & drop</p>
                <p className="text-xs text-slate-500/600">PDF, JPG, PNG (max 10MB)</p>
              </>
          )}
        </div>

        {/* Helper text */}
        {helperText && (
          <p className="text-xs text-slate-500 mt-1">{helperText}</p>
        )}

        {/* Error text */}
        {errorText && (
          <p className="text-xs text-rose-600 mt-1">{errorText}</p>
        )}
      </div>
    </div>
  );
}