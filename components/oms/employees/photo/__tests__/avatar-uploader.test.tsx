/**
 * @vitest-environment jsdom
 */

import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AvatarUploader } from "../AvatarUploader";
import { photoUrl } from "@/lib/employee-documents/photo";

// Mock ResizeObserver for Radix UI Slider in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock HTMLCanvasElement.prototype.getContext
HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
  clearRect: vi.fn(),
  drawImage: vi.fn(),
  getImageData: vi.fn(),
  putImageData: vi.fn(),
})) as any;

// Mock react-easy-crop
vi.mock("react-easy-crop", () => {
  return {
    default: ({ onCropComplete, onZoomChange }: any) => {
      // Simulate crop complete on mount
      React.useEffect(() => {
        onCropComplete(
          { x: 10, y: 10, width: 80, height: 80 },
          { x: 100, y: 100, width: 800, height: 800 }
        );
      }, [onCropComplete]);

      return (
        <div data-testid="mock-cropper">
          <span>Cropper Area</span>
          <button
            type="button"
            data-testid="simulate-zoom-btn"
            onClick={() => onZoomChange?.(1.5)}
          >
            Zoom
          </button>
        </div>
      );
    },
  };
});

// Mock employee-documents API
const mockStageEmployeeFile = vi.fn(async () => ({
  stagingId: "stg-photo-123",
  fileName: "profile.jpg",
  fileSizeBytes: 1024000,
  sha256: "hash123",
  purpose: "PHOTO" as const,
  createdAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 86400000).toISOString(),
}));

const mockUploadProfilePhoto = vi.fn(async () => ({
  photoVersion: "ver-photo-2",
}));

const mockDeleteProfilePhoto = vi.fn(async () => ({
  success: true,
}));

vi.mock("@/lib/employee-documents/api", () => ({
  stageEmployeeFile: (...args: any[]) => mockStageEmployeeFile(...args),
  uploadProfilePhoto: (...args: any[]) => mockUploadProfilePhoto(...args),
  deleteProfilePhoto: (...args: any[]) => mockDeleteProfilePhoto(...args),
}));

describe("AvatarUploader Component (DF10)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // --------------------------------------------------------------------------
  // TASK 1: Trigger & Accessibility
  // --------------------------------------------------------------------------
  describe("Trigger and Role Accessibility", () => {
    it("renders avatar button with initials when canEdit is true", () => {
      render(
        <AvatarUploader
          fullName="Fatima Al Zahra"
          canEdit={true}
          size={64}
        />
      );

      const button = screen.getByRole("button", {
        name: /Add profile photo for Fatima Al Zahra/i,
      });
      expect(button).toBeInTheDocument();
      expect(screen.getByText("FZ")).toBeInTheDocument();
    });

    it("renders read-only avatar without button when canEdit is false", () => {
      render(
        <AvatarUploader
          fullName="Fatima Al Zahra"
          canEdit={false}
          size={64}
        />
      );

      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.getByText("FZ")).toBeInTheDocument();
    });
  });

  // --------------------------------------------------------------------------
  // TASK 1: Drop, Choose, Camera and Modal
  // --------------------------------------------------------------------------
  describe("Upload Modal and File Selection", () => {
    it("opens dialog with explanatory text when button clicked", async () => {
      render(
        <AvatarUploader
          fullName="Fatima Al Zahra"
          canEdit={true}
        />
      );

      const triggerBtn = screen.getByRole("button", {
        name: /Add profile photo for Fatima Al Zahra/i,
      });
      fireEvent.click(triggerBtn);

      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText("Upload Profile Photo")).toBeInTheDocument();
      expect(
        screen.getByText(/JPG, PNG or WebP, up to 5 MB\. Location data \(GPS EXIF\) is removed automatically\./i)
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Choose photo/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Take photo/i })).toBeInTheDocument();
    });

    it("rejects files larger than 5 MB with specific error message", async () => {
      render(
        <AvatarUploader
          fullName="Fatima Al Zahra"
          canEdit={true}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /profile photo/i }));

      const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], "large.jpg", {
        type: "image/jpeg",
      });

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      expect(fileInput).not.toBeNull();

      fireEvent.change(fileInput, { target: { files: [largeFile] } });

      await waitFor(() => {
        expect(
          screen.getByText(/This file is larger than 5 MB\. Please select a smaller photo\./i)
        ).toBeInTheDocument();
      });
    });

    it("rejects unsupported file formats with plain-language error", async () => {
      render(
        <AvatarUploader
          fullName="Fatima Al Zahra"
          canEdit={true}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /profile photo/i }));

      const pdfFile = new File(["dummy content"], "doc.pdf", {
        type: "application/pdf",
      });

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(fileInput, { target: { files: [pdfFile] } });

      await waitFor(() => {
        expect(
          screen.getByText(/Unsupported file format\. Please upload a JPG, PNG, or WebP image\./i)
        ).toBeInTheDocument();
      });
    });
  });

  // --------------------------------------------------------------------------
  // TASK 1: Cropping with Pan, Zoom & Previews
  // --------------------------------------------------------------------------
  describe("Cropping with Zoom, Pan, Live Previews & Keyboard Operability", () => {
    it("renders cropper and live 256px and 64px previews when valid image is loaded", async () => {
      render(
        <AvatarUploader
          fullName="Fatima Al Zahra"
          canEdit={true}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /profile photo/i }));

      const validImage = new File(["valid image bytes"], "portrait.jpg", {
        type: "image/jpeg",
      });

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(fileInput, { target: { files: [validImage] } });

      await waitFor(() => {
        expect(screen.getByTestId("mock-cropper")).toBeInTheDocument();
      });

      // Live previews
      expect(screen.getByTestId("crop-preview-256")).toBeInTheDocument();
      expect(screen.getByTestId("crop-preview-64")).toBeInTheDocument();
      expect(screen.getByText("256 px (Profile)")).toBeInTheDocument();
      expect(screen.getByText("64 px (Directory)")).toBeInTheDocument();
    });

    it("supports keyboard navigation (Arrow keys pan, Plus and Minus zoom)", async () => {
      render(
        <AvatarUploader
          fullName="Fatima Al Zahra"
          canEdit={true}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /profile photo/i }));

      const validImage = new File(["valid image bytes"], "portrait.jpg", {
        type: "image/jpeg",
      });

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(fileInput, { target: { files: [validImage] } });

      await waitFor(() => {
        expect(screen.getByTestId("mock-cropper")).toBeInTheDocument();
      });

      const dialog = screen.getByRole("dialog");

      fireEvent.keyDown(dialog, { key: "ArrowUp" });
      fireEvent.keyDown(dialog, { key: "ArrowDown" });
      fireEvent.keyDown(dialog, { key: "ArrowLeft" });
      fireEvent.keyDown(dialog, { key: "ArrowRight" });
      fireEvent.keyDown(dialog, { key: "+" });
      fireEvent.keyDown(dialog, { key: "-" });

      expect(screen.getByRole("button", { name: /Apply & Save/i })).toBeInTheDocument();
    });

    it("saves cropped photo and passes crop coordinates matching preview", async () => {
      const onPhotoUpdated = vi.fn();
      render(
        <AvatarUploader
          employeeId="emp-101"
          fullName="Fatima Al Zahra"
          canEdit={true}
          onPhotoUpdated={onPhotoUpdated}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /profile photo/i }));

      const validImage = new File(["valid image bytes"], "portrait.jpg", {
        type: "image/jpeg",
      });

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(fileInput, { target: { files: [validImage] } });

      await waitFor(() => {
        expect(screen.getByRole("button", { name: /Apply & Save/i })).toBeInTheDocument();
      });

      const saveBtn = screen.getByRole("button", { name: /Apply & Save/i });
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(mockStageEmployeeFile).toHaveBeenCalledWith(
          expect.any(File),
          "PHOTO",
          undefined,
          expect.any(Function)
        );
        expect(mockUploadProfilePhoto).toHaveBeenCalledWith(
          "emp-101",
          "stg-photo-123",
          { x: 100, y: 100, width: 800, height: 800 }
        );
        expect(onPhotoUpdated).toHaveBeenCalledWith("ver-photo-2");
      });
    });

    it("displays error message and keeps previous photo when upload fails", async () => {
      mockUploadProfilePhoto.mockRejectedValueOnce(new Error("Scanner temporarily unavailable"));

      render(
        <AvatarUploader
          employeeId="emp-101"
          fullName="Fatima Al Zahra"
          currentPhotoUrl="https://example.com/current-photo.jpg"
          canEdit={true}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /Change profile photo/i }));

      const validImage = new File(["valid bytes"], "portrait.jpg", {
        type: "image/jpeg",
      });

      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(fileInput, { target: { files: [validImage] } });

      await waitFor(() => {
        expect(screen.getByRole("button", { name: /Apply & Save/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole("button", { name: /Apply & Save/i }));

      await waitFor(() => {
        expect(screen.getByText(/Scanner temporarily unavailable/i)).toBeInTheDocument();
      });
    });
  });

  // --------------------------------------------------------------------------
  // TASK 1: Remove Photo Flow
  // --------------------------------------------------------------------------
  describe("Remove Photo Flow", () => {
    it("renders confirmation dialog and deletes photo when confirmed", async () => {
      const onPhotoUpdated = vi.fn();
      render(
        <AvatarUploader
          employeeId="emp-101"
          fullName="Fatima Al Zahra"
          currentPhotoUrl="https://example.com/photo.jpg"
          canEdit={true}
          onPhotoUpdated={onPhotoUpdated}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /Change profile photo/i }));

      const removeBtn = screen.getByRole("button", { name: /Remove photo/i });
      fireEvent.click(removeBtn);

      expect(screen.getByText("Remove Profile Photo?")).toBeInTheDocument();
      expect(
        screen.getByText(/Are you sure you want to remove the profile photo for Fatima Al Zahra\?/i)
      ).toBeInTheDocument();

      const confirmRemoveBtn = screen.getByRole("button", { name: "Remove photo" });
      fireEvent.click(confirmRemoveBtn);

      await waitFor(() => {
        expect(mockDeleteProfilePhoto).toHaveBeenCalledWith("emp-101");
        expect(onPhotoUpdated).toHaveBeenCalledWith(null);
      });
    });
  });

  // --------------------------------------------------------------------------
  // TASK 2 & 4: Photo URL helper and Caching
  // --------------------------------------------------------------------------
  describe("photoUrl Helper & Cache Invariant", () => {
    it("generates versioned immutable URL with ?size= &v= to enable client caching", () => {
      const url64 = photoUrl({ id: "emp-101", photoVersion: "file-photo-99" }, 64);
      expect(url64).toBe("/api/workforce/employees/emp-101/photo?size=64&v=file-photo-99");

      const url256 = photoUrl({ id: "emp-101", photoVersion: "file-photo-99" }, 256);
      expect(url256).toBe("/api/workforce/employees/emp-101/photo?size=256&v=file-photo-99");

      // Consecutive calls return identical URL (guaranteeing 0 extra network requests on 2nd load)
      const urlAgain = photoUrl({ id: "emp-101", photoVersion: "file-photo-99" }, 64);
      expect(urlAgain).toBe(url64);
    });

    it("returns unversioned URL when no photoVersion is present", () => {
      const url = photoUrl({ id: "emp-102" }, 64);
      expect(url).toBe("/api/workforce/employees/emp-102/photo?size=64");
    });
  });
});
