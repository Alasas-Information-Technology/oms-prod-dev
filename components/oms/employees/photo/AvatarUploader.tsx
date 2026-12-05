"use client";

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import {
  UploadDropZone,
  UploadFormatChips,
  UploadProgressBar,
  formatFileSize,
} from "@/components/oms/employees/upload";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/components/ui/utils";
import { getInitials } from "@/lib/datetime";
import { deleteProfilePhoto, stageEmployeeFile, uploadProfilePhoto } from "@/lib/employee-documents/api";
import { photoUrl } from "@/lib/employee-documents/photo";
import {
  AlertCircle,
  Camera,
  Check,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import React, { useCallback, useRef, useState } from "react";
import Cropper, { type Area, type Point } from "react-easy-crop";

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (Spec 8.4)
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACCEPTED_FORMATS = [
  { label: "JPG", kind: "photo" as const },
  { label: "PNG", kind: "photo" as const },
  { label: "WEBP", kind: "photo" as const },
];

export interface AvatarUploaderProps {
  employeeId?: string;
  fullName?: string;
  currentPhotoVersion?: string | number | null;
  currentPhotoUrl?: string | null;
  mode?: "edit" | "create";
  canEdit?: boolean;
  size?: number | string;
  className?: string;
  onPhotoUpdated?: (newPhotoVersion: string | null) => void;
  onDraftPhotoChanged?: (draft: { stagingId: string; crop: Area; previewUrl: string } | null) => void;
}

/**
 * AvatarUploader:
 * Shows the photo, takes a new one (drop, choose or camera), lets the person
 * frame it, and saves it. Every wait is visible and the wording stays plain.
 * Conforming to Spec Section 8.4 (DF10).
 */
export const AvatarUploader: React.FC<AvatarUploaderProps> = ({
  employeeId,
  fullName = "Employee",
  currentPhotoVersion,
  currentPhotoUrl,
  mode = "edit",
  canEdit = true,
  size = 64,
  className,
  onPhotoUpdated,
  onDraftPhotoChanged,
}) => {
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [removeAnchor, setRemoveAnchor] = useState<HTMLElement>();
  const [isRemoveConfirmOpen, setIsRemoveConfirmOpen] = useState(false);

  // Selected file & preview for crop
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);

  // Cropper state
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // Live preview canvases
  const canvas256Ref = useRef<HTMLCanvasElement | null>(null);
  const canvas64Ref = useRef<HTMLCanvasElement | null>(null);
  const imageElementRef = useRef<HTMLImageElement | null>(null);

  // Status & error states
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Inputs refs
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Effective display photo URL
  const activePhotoUrl =
    currentPhotoUrl ||
    (employeeId ? photoUrl({ id: employeeId, photoVersion: currentPhotoVersion }, 256) : null);

  // --------------------------------------------------------------------------
  // File selection & validation
  // --------------------------------------------------------------------------
  const handleFile = useCallback((file: File) => {
    setErrorMessage(null);

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setErrorMessage("This file is larger than 5 MB. Please select a smaller photo.");
      return;
    }

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setErrorMessage("Unsupported file format. Please upload a JPG, PNG, or WebP image.");
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImageSrc(result);
      setCrop({ x: 0, y: 0 });
      setZoom(1);

      const img = new Image();
      img.src = result;
      img.onload = () => {
        imageElementRef.current = img;
      };
    };
    reader.readAsDataURL(file);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  // --------------------------------------------------------------------------
  // Live previews update (256px and 64px)
  // --------------------------------------------------------------------------
  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);

    if (!imageElementRef.current) return;
    const img = imageElementRef.current;

    if (canvas256Ref.current) {
      const ctx = canvas256Ref.current.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 256, 256);
        ctx.drawImage(
          img,
          croppedPixels.x,
          croppedPixels.y,
          croppedPixels.width,
          croppedPixels.height,
          0,
          0,
          256,
          256
        );
      }
    }

    if (canvas64Ref.current) {
      const ctx = canvas64Ref.current.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 64, 64);
        ctx.drawImage(
          img,
          croppedPixels.x,
          croppedPixels.y,
          croppedPixels.width,
          croppedPixels.height,
          0,
          0,
          64,
          64
        );
      }
    }
  }, []);

  // --------------------------------------------------------------------------
  // Keyboard: arrow keys pan, + and - zoom (Spec 8.4)
  // --------------------------------------------------------------------------
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!imageSrc) return;

      const PAN_STEP = 8;
      const ZOOM_STEP = 0.1;

      switch (e.key) {
        case "ArrowUp":
          e.preventDefault();
          setCrop((prev) => ({ ...prev, y: prev.y - PAN_STEP }));
          break;
        case "ArrowDown":
          e.preventDefault();
          setCrop((prev) => ({ ...prev, y: prev.y + PAN_STEP }));
          break;
        case "ArrowLeft":
          e.preventDefault();
          setCrop((prev) => ({ ...prev, x: prev.x - PAN_STEP }));
          break;
        case "ArrowRight":
          e.preventDefault();
          setCrop((prev) => ({ ...prev, x: prev.x + PAN_STEP }));
          break;
        case "+":
        case "=":
          e.preventDefault();
          setZoom((prev) => Math.min(3, prev + ZOOM_STEP));
          break;
        case "-":
        case "_":
          e.preventDefault();
          setZoom((prev) => Math.max(1, prev - ZOOM_STEP));
          break;
      }
    },
    [imageSrc]
  );

  // --------------------------------------------------------------------------
  // Save Photo (commit or stage)
  // --------------------------------------------------------------------------
  const handleSavePhoto = async () => {
    if (!selectedFile || !croppedAreaPixels) return;

    setIsProcessing(true);
    setErrorMessage(null);
    setUploadProgress(10);

    try {
      const stagingRes = await stageEmployeeFile(
        selectedFile,
        "PHOTO",
        undefined,
        (percent) => setUploadProgress(Math.min(90, Math.max(10, percent)))
      );

      setUploadProgress(95);

      if (mode === "create") {
        const previewUrl = canvas256Ref.current
          ? canvas256Ref.current.toDataURL("image/webp")
          : URL.createObjectURL(selectedFile);

        onDraftPhotoChanged?.({
          stagingId: stagingRes.stagingId,
          crop: croppedAreaPixels,
          previewUrl,
        });

        setIsModalOpen(false);
        resetCropState();
      } else if (employeeId) {
        const uploadRes = await uploadProfilePhoto(
          employeeId,
          stagingRes.stagingId,
          croppedAreaPixels
        );

        onPhotoUpdated?.(uploadRes.photoVersion);
        setIsModalOpen(false);
        resetCropState();
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : null) ||
        "We could not save your photo. Please try again.";
      setErrorMessage(msg);
    } finally {
      setIsProcessing(false);
      setUploadProgress(0);
    }
  };

  // --------------------------------------------------------------------------
  // Remove photo
  // --------------------------------------------------------------------------
  const handleRemovePhoto = async () => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      if (mode === "create") {
        onDraftPhotoChanged?.(null);
        setIsRemoveConfirmOpen(false);
        setIsModalOpen(false);
      } else if (employeeId) {
        await deleteProfilePhoto(employeeId);
        onPhotoUpdated?.(null);
        setIsRemoveConfirmOpen(false);
        setIsModalOpen(false);
      }
    } catch (err: unknown) {
      setErrorMessage(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "We could not remove the photo. Please try again."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const resetCropState = () => {
    setSelectedFile(null);
    setImageSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setErrorMessage(null);
  };

  const hasPhoto = Boolean(activePhotoUrl);

  // --------------------------------------------------------------------------
  // Trigger avatar
  // --------------------------------------------------------------------------
  return (
    <>
      <div className={cn("relative inline-block group", className)}>
        {canEdit ? (
          <button
            type="button"
            onClick={() => {
              resetCropState();
              setIsModalOpen(true);
            }}
            className="relative flex min-h-[44px] min-w-[44px] items-center justify-center overflow-hidden rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            style={{ width: size, height: size }}
            aria-label={`${hasPhoto ? "Change" : "Add"} profile photo for ${fullName}`}
          >
            <Avatar className="size-full">
              {activePhotoUrl && (
                <AvatarImage src={activePhotoUrl} alt={fullName} className="size-full object-cover" />
              )}
              <AvatarFallback className="bg-slate-100 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {getInitials(fullName)}
              </AvatarFallback>
            </Avatar>

            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <Camera className="mb-0.5 size-4" aria-hidden="true" />
              <span className="text-[10px] font-semibold leading-none">
                {hasPhoto ? "Change" : "Add"}
              </span>
            </div>
          </button>
        ) : (
          <Avatar
            className={cn(typeof size === "number" ? `size-[${size}px]` : size)}
            style={{ width: size, height: size }}
          >
            {activePhotoUrl && (
              <AvatarImage src={activePhotoUrl} alt={fullName} className="size-full object-cover" />
            )}
            <AvatarFallback className="bg-slate-100 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {getInitials(fullName)}
            </AvatarFallback>
          </Avatar>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 1. UPLOAD / CROP MODAL                                               */}
      {/* ===================================================================== */}


      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => {
          if (!open && !isProcessing) {
            setIsModalOpen(false);
            resetCropState();
          }
        }}
      >
        <DialogContent
          className="flex max-h-[92vh] w-full flex-col gap-0 overflow-hidden rounded-2xl border-border/80 p-0 shadow-2xl outline-none focus:outline-none sm:max-w-[620px] sm:p-0"
          onKeyDown={handleKeyDown}
        >
          <DialogHeader className="shrink-0 space-y-1 border-b border-border/70 px-7 pb-4 pt-5 text-center sm:text-center">
            <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
              {imageSrc ? "Crop Profile Photo" : "Upload Profile Photo"}
            </DialogTitle>
            <DialogDescription className="mx-auto max-w-[24rem] text-xs leading-relaxed text-muted-foreground">
              JPG, PNG or WebP, up to 5 MB. Location data (GPS EXIF) is removed automatically.
            </DialogDescription>
          </DialogHeader>

          {/* Hidden file and camera inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleInputChange}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="user"
            className="hidden"
            onChange={handleInputChange}
          />

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 py-4">

            {errorMessage && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-300/80 bg-rose-50/70 p-3 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-200"
              >
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400"
                />
                <span className="text-[12px] font-medium leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* ── PHASE A: choose a photo ─────────────────────────────────── */}
            {!imageSrc && (
              <div className="space-y-4">
                <UploadFormatChips formats={ACCEPTED_FORMATS} />

                <UploadDropZone
                  icon={<Camera className="size-5" aria-hidden="true" />}
                  title="Drag and drop your photo here"
                  hint="A clear, front-facing photo works best. Up to 5 MB."
                  selectLabel="Choose photo"
                  cameraLabel="Take photo"
                  onSelect={() => fileInputRef.current?.click()}
                  onCamera={() => cameraInputRef.current?.click()}
                  onDropFile={handleFile}
                />

                <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/40 p-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-accent">
                    <Check className="size-3.5" aria-hidden="true" />
                  </span>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    You can frame the photo in the next step. It is used on the
                    profile, the directory and the organization chart.
                  </p>
                </div>

                {hasPhoto && (
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-2xs">
                    <Avatar className="size-10 shrink-0">
                      <AvatarImage src={activePhotoUrl!} alt={fullName} />
                      <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground">
                        Current profile photo
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Shown across the employee directory
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={(event) => { setRemoveAnchor(event.currentTarget); setIsRemoveConfirmOpen(true); }}
                      className="min-h-[40px] shrink-0 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="mr-1.5 size-4" aria-hidden="true" />
                      Remove photo
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* ── PHASE B: frame the photo ────────────────────────────────── */}
            {imageSrc && (
              <div className="space-y-4">
                {/* The chosen file */}
                <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-2xs">
                  <img
                    src={imageSrc}
                    alt=""
                    className="size-10 shrink-0 rounded-lg border border-border object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-foreground">
                      {selectedFile?.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatFileSize(selectedFile?.size)} · Ready to frame
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-md px-2 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-tint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    Replace
                  </button>
                </div>

                <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1fr)_132px]">
                  {/* Cropper */}
                  <div className="space-y-3">
                    <div
                      tabIndex={0}
                      role="region"
                      aria-label="Photo framing area. Use arrow keys to move and plus or minus to zoom."
                      className="relative h-[300px] w-full overflow-hidden rounded-xl bg-slate-950 shadow-inner focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        aspect={1}
                        cropShape="round"
                        showGrid={false}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={onCropComplete}
                      />
                    </div>

                    <div className="flex items-center gap-2 px-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setZoom((z) => Math.max(1, z - 0.1))}
                        aria-label="Zoom out"
                        className="shrink-0"
                      >
                        <Minus className="size-4" aria-hidden="true" />
                      </Button>
                      <Slider
                        value={[zoom]}
                        min={1}
                        max={3}
                        step={0.05}
                        onValueChange={([val]) => setZoom(val)}
                        aria-label="Zoom photo"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setZoom((z) => Math.min(3, z + 0.1))}
                        aria-label="Zoom in"
                        className="shrink-0"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                    <p className="text-center text-[11px] text-muted-foreground">
                      Drag the photo to move it. Use the slider or the arrow keys.
                    </p>
                  </div>

                  {/* Live previews */}
                  <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
                    <p className="text-[11px] font-semibold text-foreground">
                      How it will look
                    </p>

                    <div className="flex flex-col items-center gap-1">
                      <div className="size-20 overflow-hidden rounded-full border-2 border-primary/25 bg-card shadow-2xs">
                        <canvas
                          ref={canvas256Ref}
                          width={256}
                          height={256}
                          className="size-full object-cover"
                          data-testid="crop-preview-256"
                        />
                      </div>
                      <span className="text-[10px] font-medium text-muted-foreground">
                        256 px (Profile)
                      </span>
                    </div>

                    <div className="flex flex-col items-center gap-1">
                      <div className="size-14 overflow-hidden rounded-full border border-border bg-card shadow-2xs">
                        <canvas
                          ref={canvas64Ref}
                          width={64}
                          height={64}
                          className="size-full object-cover"
                          data-testid="crop-preview-64"
                        />
                      </div>
                      <span className="text-[10px] font-medium text-muted-foreground">
                        64 px (Directory)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Saving indicator */}
                {isProcessing && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-xl border border-border bg-muted/40 p-3"
                  >
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-foreground">
                      <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
                      {uploadProgress < 95
                        ? "Checking the file for safety"
                        : "Saving your photo"}
                    </div>
                    <UploadProgressBar value={uploadProgress} />
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="mt-0 shrink-0 flex-col-reverse items-stretch gap-2 border-t border-border/70 bg-card px-7 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            {imageSrc ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetCropState}
                  disabled={isProcessing}
                  className="w-full text-xs font-semibold sm:w-auto"
                >
                  Choose different photo
                </Button>
                <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setIsModalOpen(false);
                      resetCropState();
                    }}
                    disabled={isProcessing}
                    className="text-xs font-semibold"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSavePhoto}
                    disabled={isProcessing || !croppedAreaPixels}
                    className="min-w-[8.5rem] font-semibold"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        Saving…
                      </>
                    ) : (
                      "Apply & Save"
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex w-full items-center justify-between gap-3">
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Your photo is checked and stored securely.
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsModalOpen(false)}
                  className="shrink-0 text-xs font-semibold"
                >
                  Close
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>

      </Dialog>

      {/* ===================================================================== */}
      {/* 2. REMOVE PHOTO CONFIRMATION                                          */}
      {/* ===================================================================== */}
      <AlertDialog anchor={removeAnchor} open={isRemoveConfirmOpen} onOpenChange={(open) => { if (!isProcessing) setIsRemoveConfirmOpen(open); }}>
        <AlertDialogContent className="gap-0 space-y-4 rounded-2xl border border-border p-6 sm:max-w-md">
          <AlertDialogHeader className="space-y-2 text-center sm:text-center">
            <div className="mx-auto mb-1 flex size-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
              <Trash2 className="size-5" aria-hidden="true" />
            </div>
            <AlertDialogTitle className="text-lg font-semibold text-foreground">
              Remove Profile Photo?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground">
              Are you sure you want to remove the profile photo for {fullName}? The
              avatar will show their initials instead. Earlier versions stay in the
              audit history.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="flex items-center justify-end gap-2.5 pt-2">
            <AlertDialogCancel disabled={isProcessing}>Keep photo</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={isProcessing}
              onClick={handleRemovePhoto}
              className="min-w-[8rem] text-xs font-semibold"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  Removing…
                </>
              ) : (
                "Remove photo"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
