"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import Cropper, { type Point, type Area } from "react-easy-crop";
import {
  Camera,
  Upload,
  ZoomIn,
  ZoomOut,
  Trash2,
  AlertCircle,
  X,
  Check,
  RefreshCw,
  Plus,
  Minus,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { stageEmployeeFile, uploadProfilePhoto, deleteProfilePhoto } from "@/lib/employee-documents/api";
import { photoUrl } from "@/lib/employee-documents/photo";
import { getInitials } from "@/lib/datetime";
import { cn } from "@/components/ui/utils";

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (Spec 8.4)
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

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
 * Handles avatar display, file drop/choose/camera, cropping with pan & zoom,
 * live 256/64 previews, keyboard operability, and removal with confirmation.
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
  const [dragOver, setDragOver] = useState(false);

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

    // Size limit check
    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setErrorMessage("This file is larger than 5 MB. Please select a smaller photo.");
      return;
    }

    // Type check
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

      // Preload image element for canvas preview rendering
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

    // Draw 256x256 preview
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

    // Draw 64x64 preview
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
  // Keyboard operability: Arrow keys pan, + and - zoom (Spec 8.4)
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
  // Save Photo (Commit or Stage)
  // --------------------------------------------------------------------------
  const handleSavePhoto = async () => {
    if (!selectedFile || !croppedAreaPixels) return;

    setIsProcessing(true);
    setErrorMessage(null);
    setUploadProgress(10);

    try {
      // 1. Stage file to ClamAV scanning & staging storage
      const stagingRes = await stageEmployeeFile(
        selectedFile,
        "PHOTO",
        undefined,
        (percent) => setUploadProgress(Math.min(90, Math.max(10, percent)))
      );

      setUploadProgress(95);

      if (mode === "create") {
        // Draft mode: Pass staged metadata to wizard draft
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
        // Edit mode: Commit photo to employee Core through PUT endpoint
        const uploadRes = await uploadProfilePhoto(
          employeeId,
          stagingRes.stagingId,
          croppedAreaPixels
        );

        onPhotoUpdated?.(uploadRes.photoVersion);
        setIsModalOpen(false);
        resetCropState();
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to upload profile photo. Please try again.";
      setErrorMessage(msg);
    } finally {
      setIsProcessing(false);
      setUploadProgress(0);
    }
  };

  // --------------------------------------------------------------------------
  // Remove Photo Handler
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
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || "Failed to remove photo. Please try again."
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
  // Render Trigger Avatar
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
            className={cn(
              "relative flex items-center justify-center rounded-full overflow-hidden transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 min-h-[44px] min-w-[44px]",
              typeof size === "number" ? `size-[${size}px]` : size
            )}
            style={{ width: size, height: size }}
            aria-label={`${hasPhoto ? "Change" : "Add"} profile photo for ${fullName}`}
          >
            <Avatar className="size-full">
              {activePhotoUrl && (
                <AvatarImage
                  src={activePhotoUrl}
                  alt={fullName}
                  className="size-full object-cover"
                />
              )}
              <AvatarFallback className="font-bold text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-200">
                {getInitials(fullName)}
              </AvatarFallback>
            </Avatar>

            {/* Hover overlay with Camera icon */}
            <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity rounded-full">
              <Camera className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-semibold leading-none">
                {hasPhoto ? "Edit" : "Add"}
              </span>
            </div>
          </button>
        ) : (
          <Avatar
            className={cn(typeof size === "number" ? `size-[${size}px]` : size)}
            style={{ width: size, height: size }}
          >
            {activePhotoUrl && (
              <AvatarImage
                src={activePhotoUrl}
                alt={fullName}
                className="size-full object-cover"
              />
            )}
            <AvatarFallback className="font-bold text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-200">
              {getInitials(fullName)}
            </AvatarFallback>
          </Avatar>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 1. MAIN CROP & UPLOAD MODAL */}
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
          className="sm:max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5"
          onKeyDown={handleKeyDown}
        >
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {imageSrc ? "Crop Profile Photo" : "Upload Profile Photo"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 leading-relaxed">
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

          {/* Error alert */}
          {errorMessage && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* PHASE A: NO IMAGE CHOSEN YET */}
          {!imageSrc && (
            <div className="space-y-5 py-2">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
                className={cn(
                  "p-8 border-2 border-dashed rounded-2xl text-center space-y-4 transition-colors",
                  dragOver
                    ? "border-primary bg-primary/5"
                    : "border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/20"
                )}
              >
                <div className="w-16 h-16 mx-auto rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Upload className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Drag and drop your photo here, or browse
                  </p>
                  <p className="text-xs text-slate-500">
                    Supports high-resolution photos. We crop to a square with a circular preview.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-5 text-xs font-semibold"
                  >
                    <Upload className="w-4 h-4 mr-1.5" />
                    Choose photo
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[44px] px-4 text-xs font-semibold"
                  >
                    <Camera className="w-4 h-4 mr-1.5" />
                    Take photo
                  </Button>
                </div>
              </div>

              {hasPhoto && (
                <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10">
                      <AvatarImage src={activePhotoUrl!} alt={fullName} />
                      <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Current profile photo
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Active on profile and organization charts
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsRemoveConfirmOpen(true)}
                    className="min-h-[44px] text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="w-4 h-4 mr-1.5" />
                    Remove photo
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* PHASE B: CROP & LIVE PREVIEWS */}
          {imageSrc && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-6 items-start">
                {/* Left: Cropper Container */}
                <div className="space-y-4">
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Photo cropping area. Use arrow keys to pan and plus/minus keys to zoom."
                    className="relative w-full h-[320px] bg-slate-950 rounded-xl overflow-hidden shadow-inner focus:outline-none focus:ring-2 focus:ring-primary"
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

                  {/* Zoom Controls */}
                  <div className="flex items-center gap-3 px-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setZoom((z) => Math.max(1, z - 0.1))}
                      aria-label="Zoom out"
                      className="min-h-[40px] min-w-[40px] shrink-0"
                    >
                      <Minus className="w-4 h-4" />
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
                      size="icon"
                      onClick={() => setZoom((z) => Math.min(3, z + 0.1))}
                      aria-label="Zoom in"
                      className="min-h-[40px] min-w-[40px] shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-[11px] text-slate-500 text-center">
                    Drag or use arrow keys to pan. Slider, mouse wheel, or + / - to zoom.
                  </p>
                </div>

                {/* Right: Live Previews (256px and 64px) */}
                <div className="flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Live Previews
                  </p>

                  {/* 256px preview (scaled to 128px for dialog presentation) */}
                  <div className="flex flex-col items-center space-y-1">
                    <div className="size-24 rounded-full border-2 border-primary/40 overflow-hidden shadow-sm bg-white dark:bg-slate-900">
                      <canvas
                        ref={canvas256Ref}
                        width={256}
                        height={256}
                        className="size-full object-cover"
                        data-testid="crop-preview-256"
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium">256 px (Profile)</span>
                  </div>

                  {/* 64px preview (exact size) */}
                  <div className="flex flex-col items-center space-y-1">
                    <div className="size-16 rounded-full border border-slate-300 dark:border-slate-700 overflow-hidden shadow-xs bg-white dark:bg-slate-900">
                      <canvas
                        ref={canvas64Ref}
                        width={64}
                        height={64}
                        className="size-full object-cover"
                        data-testid="crop-preview-64"
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium">64 px (Directory)</span>
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              {isProcessing && (
                <div className="space-y-1.5 p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">
                      {uploadProgress < 90 ? "Scanning and encrypting..." : "Generating derivative sizes..."}
                    </span>
                    <span className="tabular-nums font-mono text-slate-500">{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5">
            {imageSrc ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetCropState}
                  disabled={isProcessing}
                  className="min-h-[44px] text-xs font-semibold w-full sm:w-auto"
                >
                  Choose different photo
                </Button>
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setIsModalOpen(false);
                      resetCropState();
                    }}
                    disabled={isProcessing}
                    className="min-h-[44px] text-xs font-semibold"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSavePhoto}
                    disabled={isProcessing || !croppedAreaPixels}
                    className="min-h-[44px] px-5 text-xs font-semibold"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5 mr-1.5" />
                        Apply & Save
                      </>
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <div className="w-full flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[44px] text-xs font-semibold"
                >
                  Close
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===================================================================== */}
      {/* 2. REMOVE PHOTO CONFIRMATION MODAL (Spec 8.4) */}
      {/* ===================================================================== */}
      <Dialog open={isRemoveConfirmOpen} onOpenChange={setIsRemoveConfirmOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <DialogHeader className="space-y-2">
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-1">
              <Trash2 className="w-6 h-6" />
            </div>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Remove Profile Photo?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to remove the profile photo for {fullName}?
              The active avatar will revert to the employee initials. Past versions remain preserved in audit storage.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-4 flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={isProcessing}
              onClick={() => setIsRemoveConfirmOpen(false)}
              className="min-h-[44px] text-xs font-semibold"
            >
              Keep photo
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isProcessing}
              onClick={handleRemovePhoto}
              className="min-h-[44px] px-5 text-xs font-semibold bg-rose-600 hover:bg-rose-700"
            >
              {isProcessing ? "Removing..." : "Remove photo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

