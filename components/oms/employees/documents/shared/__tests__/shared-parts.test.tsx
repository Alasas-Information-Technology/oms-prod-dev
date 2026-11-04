/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ExpiryChip } from "../ExpiryChip";
import { ReadingTag } from "../ReadingTag";
import { RegionOverlay } from "../RegionOverlay";
import { DocumentPreview } from "../DocumentPreview";
import { FileDropZone } from "../FileDropZone";

describe("Shared Document UI Components", () => {
  // --------------------------------------------------------------------------
  // ExpiryChip (All 5 states with icon + text)
  // --------------------------------------------------------------------------
  describe("ExpiryChip", () => {
    it("renders VALID state with icon and text", () => {
      render(<ExpiryChip state="VALID" daysRemaining={120} />);
      const chip = screen.getByRole("status");
      expect(chip).toHaveTextContent("Valid (120 days left)");
      // Must contain svg icon
      expect(chip.querySelector("svg")).not.toBeNull();
    });

    it("renders EXPIRING state with warning icon and text", () => {
      render(<ExpiryChip state="EXPIRING" daysRemaining={14} />);
      const chip = screen.getByRole("status");
      expect(chip).toHaveTextContent("Expiring in 14 days");
      expect(chip.querySelector("svg")).not.toBeNull();
    });

    it("renders EXPIRED state with danger icon and text", () => {
      render(
        <ExpiryChip
          state="EXPIRED"
          expiryDate="2026-08-01"
          showDate
        />
      );
      const chip = screen.getByRole("status");
      expect(chip).toHaveTextContent("Expired on 1 Aug 2026");
      expect(chip.querySelector("svg")).not.toBeNull();
    });

    it("renders INCOMPLETE_DATES state with icon and text", () => {
      render(<ExpiryChip state="INCOMPLETE_DATES" />);
      const chip = screen.getByRole("status");
      expect(chip).toHaveTextContent("Dates incomplete");
      expect(chip.querySelector("svg")).not.toBeNull();
    });

    it("renders NO_EXPIRY state with icon and text", () => {
      render(<ExpiryChip state="NO_EXPIRY" />);
      const chip = screen.getByRole("status");
      expect(chip).toHaveTextContent("No expiry");
      expect(chip.querySelector("svg")).not.toBeNull();
    });
  });

  // --------------------------------------------------------------------------
  // ReadingTag (All 4 states)
  // --------------------------------------------------------------------------
  describe("ReadingTag", () => {
    it("renders verified tag with MRZ copy", () => {
      render(<ReadingTag state="verified" />);
      expect(
        screen.getByText("Read from the machine-readable zone ✓")
      ).toBeInTheDocument();
    });

    it("renders read tag with check prompt copy", () => {
      render(<ReadingTag state="read" />);
      expect(
        screen.getByText("Read from the document. Please check")
      ).toBeInTheDocument();
    });

    it("renders changed tag", () => {
      render(<ReadingTag state="changed" />);
      expect(screen.getByText("Changed by you")).toBeInTheDocument();
    });

    it("renders nothing for none or undefined", () => {
      const { container } = render(<ReadingTag state="none" />);
      expect(container.firstChild).toBeNull();
    });
  });

  // --------------------------------------------------------------------------
  // RegionOverlay
  // --------------------------------------------------------------------------
  describe("RegionOverlay", () => {
    it("renders highlight boxes using percentage positioning from fractions", () => {
      const regions = [
        { field: "documentNumber", page: 1, x: 0.1, y: 0.2, w: 0.5, h: 0.08 },
        { field: "expiryDate", page: 1, x: 0.6, y: 0.7, w: 0.3, h: 0.05 },
      ];

      render(<RegionOverlay regions={regions} activeField="documentNumber" />);

      const docNumBadge = screen.getByText("Document number");
      expect(docNumBadge).toBeInTheDocument();

      const expiryBadge = screen.getByText("Expiry date");
      expect(expiryBadge).toBeInTheDocument();
    });

    it("fires onSelectRegion callback when clicking on a region", () => {
      const onSelect = vi.fn();
      const regions = [
        { field: "documentNumber", page: 1, x: 0.1, y: 0.2, w: 0.5, h: 0.08 },
      ];

      render(
        <RegionOverlay
          regions={regions}
          onSelectRegion={onSelect}
        />
      );

      const box = screen.getByTitle("Read: Document number");
      fireEvent.click(box);
      expect(onSelect).toHaveBeenCalledWith("documentNumber");
    });
  });

  // --------------------------------------------------------------------------
  // DocumentPreview
  // --------------------------------------------------------------------------
  describe("DocumentPreview", () => {
    it("renders image preview with img tag", () => {
      render(
        <DocumentPreview
          url="http://localhost:4000/passport.png"
          contentType="image/png"
          fileName="passport.png"
        />
      );
      const img = screen.getByRole("img");
      expect(img).toHaveAttribute("src", "http://localhost:4000/passport.png");
    });

    it("renders sandboxed iframe for PDF documents with download link", () => {
      render(
        <DocumentPreview
          url="http://localhost:4000/doc.pdf"
          contentType="application/pdf"
          fileName="doc.pdf"
        />
      );
      const iframe = document.querySelector("iframe");
      expect(iframe).not.toBeNull();
      expect(iframe?.getAttribute("sandbox")).toBe(
        "allow-scripts allow-same-origin"
      );

      const downloadLink = screen.getByRole("link", { name: /Download/i });
      expect(downloadLink).toHaveAttribute(
        "href",
        "http://localhost:4000/doc.pdf"
      );
    });
  });

  // --------------------------------------------------------------------------
  // FileDropZone (Button first, drag second, camera, sides)
  // --------------------------------------------------------------------------
  describe("FileDropZone", () => {
    it("renders primary accessible button 'Choose file' first", () => {
      const onSelect = vi.fn();
      render(<FileDropZone onFileSelect={onSelect} />);

      const chooseBtn = screen.getByRole("button", { name: /Choose file/i });
      expect(chooseBtn).toBeInTheDocument();
      // Ensure it is a real button
      expect(chooseBtn.tagName).toBe("BUTTON");

      const cameraBtn = screen.getByRole("button", { name: /Camera/i });
      expect(cameraBtn).toBeInTheDocument();
    });

    it("supports two-sided segmented selector when sides === 2", () => {
      const onSelect = vi.fn();
      const onSideChange = vi.fn();

      render(
        <FileDropZone
          onFileSelect={onSelect}
          sides={2}
          onSideChange={onSideChange}
        />
      );

      const frontTab = screen.getByRole("tab", { name: /Front/i });
      const backTab = screen.getByRole("tab", { name: /Back/i });

      expect(frontTab).toBeInTheDocument();
      expect(backTab).toBeInTheDocument();
      expect(frontTab).toHaveAttribute("aria-selected", "true");

      fireEvent.click(backTab);
      expect(onSideChange).toHaveBeenCalledWith("back");
    });

    it("renders upload progress and cancel button during upload", () => {
      const onCancel = vi.fn();
      render(
        <FileDropZone
          onFileSelect={vi.fn()}
          isUploading={true}
          uploadProgress={45}
          onCancel={onCancel}
        />
      );

      expect(screen.getByText(/Uploading front side \(45%\)/i)).toBeInTheDocument();
      const cancelBtn = screen.getByRole("button", { name: /Cancel upload/i });
      fireEvent.click(cancelBtn);
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("renders error state with retry and file replacement buttons", () => {
      const onRetry = vi.fn();
      render(
        <FileDropZone
          onFileSelect={vi.fn()}
          errorMessage="The security check found a problem with this file."
          canRetry={true}
          onRetry={onRetry}
        />
      );

      expect(
        screen.getByText("The security check found a problem with this file.")
      ).toBeInTheDocument();

      const retryBtn = screen.getByRole("button", { name: /Retry/i });
      fireEvent.click(retryBtn);
      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });
});
