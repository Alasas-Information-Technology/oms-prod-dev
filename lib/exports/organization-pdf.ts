"use client";

import {
  PDFDocument,
  PDFName,
  rgb,
} from "pdf-lib";

import {
  toCanvas,
  getFontEmbedCSS,
} from "html-to-image";

const CAPTURE_QUALITY = 3;

const TILE_WIDTH = 1400;

const TILE_HEIGHT = 1000;

const CHART_PADDING = 60;

const PDF_MAX_SIZE = 14000;

interface ChartNodeBounds {
  element: HTMLElement;
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

function waitForFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function getExportDate(): string {
  const today = new Date();

  const year = today.getFullYear();

  const month = String(
    today.getMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    today.getDate(),
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getViewportZoom(
  viewport: HTMLElement,
): number {
  const transform =
    window.getComputedStyle(viewport).transform;

  if (!transform || transform === "none") {
    return 1;
  }

  const matrix = new DOMMatrix(transform);

  return Math.hypot(matrix.a, matrix.b) || 1;
}

function getChartNodes(
  viewport: HTMLElement,
): ChartNodeBounds[] {
  const viewportRect =
    viewport.getBoundingClientRect();

  const zoom = getViewportZoom(viewport);

  const elements = Array.from(
    viewport.querySelectorAll<HTMLElement>(
      ".react-flow__node",
    ),
  );

  return elements
    .filter((element) => {
      const rect =
        element.getBoundingClientRect();

      const style =
        window.getComputedStyle(element);

      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden"
      );
    })
    .map((element) => {
      const rect =
        element.getBoundingClientRect();

      const left =
        (rect.left - viewportRect.left) / zoom;

      const top =
        (rect.top - viewportRect.top) / zoom;

      const width = rect.width / zoom;

      const height = rect.height / zoom;

      return {
        element,
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
      };
    });
}

function canvasToPng(
  canvas: HTMLCanvasElement,
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(
            new Error(
              "Unable to generate chart image.",
            ),
          );

          return;
        }

        try {
          const buffer = await blob.arrayBuffer();

          resolve(new Uint8Array(buffer));
        } catch (error) {
          reject(error);
        }
      },
      "image/png",
    );
  });
}

function downloadPdf(
  bytes: Uint8Array,
  filename: string,
): void {
  const buffer = new ArrayBuffer(
    bytes.byteLength,
  );

  new Uint8Array(buffer).set(bytes);

  const blob = new Blob([buffer], {
    type: "application/pdf",
  });

  const url = URL.createObjectURL(blob);

  const anchor =
    document.createElement("a");

  anchor.href = url;
  anchor.download = filename;

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 30000);
}

export async function exportOrganizationPdf(): Promise<void> {
  const viewport =
    document.querySelector<HTMLElement>(
      ".react-flow__viewport",
    );

  if (!viewport) {
    throw new Error(
      "Organization chart could not be found. Please open Chart view.",
    );
  }

  await document.fonts.ready;

  await waitForFrame();

  await waitForFrame();

  const nodes = getChartNodes(viewport);

  if (nodes.length === 0) {
    throw new Error(
      "No organization units are available to export.",
    );
  }

  // Calculate the complete organization chart bounds.

  const minX = Math.floor(
    Math.min(...nodes.map((node) => node.left)) -
      CHART_PADDING,
  );

  const minY = Math.floor(
    Math.min(...nodes.map((node) => node.top)) -
      CHART_PADDING,
  );

  const maxX = Math.ceil(
    Math.max(...nodes.map((node) => node.right)) +
      CHART_PADDING,
  );

  const maxY = Math.ceil(
    Math.max(...nodes.map((node) => node.bottom)) +
      CHART_PADDING,
  );

  const chartWidth = maxX - minX;

  const chartHeight = maxY - minY;

  // Maintain a custom PDF page matching the chart.

  const pdfScale = Math.min(
    0.75,
    PDF_MAX_SIZE / chartWidth,
    PDF_MAX_SIZE / chartHeight,
  );

  const pdfWidth = chartWidth * pdfScale;

  const pdfHeight = chartHeight * pdfScale;

  const pdf = await PDFDocument.create();

  pdf.setTitle("DIEZ Organization Chart");

  pdf.setAuthor(
    "DIEZ Outsource Management System",
  );

  pdf.setSubject("Organization Structure");

  pdf.setCreator(
    "DIEZ Outsource Management System",
  );

  const page = pdf.addPage([
    pdfWidth,
    pdfHeight,
  ]);

  const darkMode =
    document.documentElement.classList.contains(
      "dark",
    );

  const backgroundColor = darkMode
    ? "#111827"
    : "#f5f6f8";

  page.drawRectangle({
    x: 0,
    y: 0,
    width: pdfWidth,
    height: pdfHeight,
    color: darkMode
      ? rgb(17 / 255, 24 / 255, 39 / 255)
      : rgb(245 / 255, 246 / 255, 248 / 255),
  });

  // Embed fonts once and reuse them across captures.

  let fontEmbedCSS: string | undefined;

  try {
    fontEmbedCSS =
      await getFontEmbedCSS(viewport);
  } catch {
    fontEmbedCSS = undefined;
  }

  const nodeBounds = new Map(
    nodes.map((node) => [
      node.element,
      node,
    ]),
  );

  // Capture the chart in high-resolution sections.

  for (
    let tileY = 0;
    tileY < chartHeight;
    tileY += TILE_HEIGHT
  ) {
    for (
      let tileX = 0;
      tileX < chartWidth;
      tileX += TILE_WIDTH
    ) {
      const width = Math.min(
        TILE_WIDTH,
        chartWidth - tileX,
      );

      const height = Math.min(
        TILE_HEIGHT,
        chartHeight - tileY,
      );

      const captureLeft = minX + tileX;

      const captureTop = minY + tileY;

      const captureRight =
        captureLeft + width;

      const captureBottom =
        captureTop + height;

      const translateX = -captureLeft;

      const translateY = -captureTop;

      const canvas = await toCanvas(viewport, {
        width,
        height,

        pixelRatio: CAPTURE_QUALITY,

        backgroundColor,

        cacheBust: false,

        skipAutoScale: true,

        fontEmbedCSS,

        style: {
          width: `${width}px`,

          height: `${height}px`,

          minWidth: `${width}px`,

          minHeight: `${height}px`,

          maxWidth: "none",

          maxHeight: "none",

          transformOrigin: "0 0",

          transform:
            `translate(${translateX}px, ${translateY}px) scale(1)`,

          overflow: "visible",

          transition: "none",

          animation: "none",

          margin: "0",

          padding: "0",
        },

        filter: (element) => {
          if (!(element instanceof Element)) {
            return true;
          }

          if (
            element.classList.contains(
              "react-flow__controls",
            ) ||
            element.classList.contains(
              "react-flow__minimap",
            ) ||
            element.classList.contains(
              "react-flow__attribution",
            ) ||
            element.classList.contains(
              "react-flow__panel",
            ) ||
            element.classList.contains(
              "react-flow__selection",
            ) ||
            element.classList.contains(
              "react-flow__nodesselection",
            )
          ) {
            return false;
          }

          // Only render cards intersecting this tile.
          // Keep connecting lines across the entire chart.

          if (
            element instanceof HTMLElement &&
            element.classList.contains(
              "react-flow__node",
            )
          ) {
            const bounds =
              nodeBounds.get(element);

            if (!bounds) {
              return false;
            }

            const buffer = 30;

            return (
              bounds.right >=
                captureLeft - buffer &&
              bounds.left <=
                captureRight + buffer &&
              bounds.bottom >=
                captureTop - buffer &&
              bounds.top <=
                captureBottom + buffer
            );
          }

          return true;
        },
      });

      try {
        const pngBytes =
          await canvasToPng(canvas);

        const image =
          await pdf.embedPng(pngBytes);

        page.drawImage(image, {
          x: tileX * pdfScale,

          y:
            pdfHeight -
            (tileY + height) * pdfScale,

          width: width * pdfScale,

          height: height * pdfScale,
        });

        await image.embed();
      } finally {
        // Release canvas memory after each capture.

        canvas.width = 1;

        canvas.height = 1;
      }

      await waitForFrame();
    }
  }

  // Find the top-level organization card.

  const rootNode = [...nodes].sort(
    (a, b) => a.top - b.top,
  )[0];

  const rootCenterX =
    (rootNode.left -
      minX +
      rootNode.width / 2) *
    pdfScale;

  // Compensate for PDF page scaling so cards
  // open at a comfortable reading size.

  const initialZoom = Math.min(
    8,
    (0.75 / pdfScale) * 1.35,
  );

  const visibleWidth =
    Math.max(window.innerWidth - 240, 600) *
    0.75 /
    initialZoom;

  const initialLeft = Math.max(
    0,
    Math.min(
      rootCenterX - visibleWidth / 2,
      pdfWidth - visibleWidth,
    ),
  );

  const openAction = pdf.context.obj([
    page.ref,
    PDFName.of("XYZ"),
    initialLeft,
    pdfHeight,
    initialZoom,
  ]);

  pdf.catalog.set(
    PDFName.of("OpenAction"),
    openAction,
  );

  pdf.catalog.set(
    PDFName.of("PageLayout"),
    PDFName.of("SinglePage"),
  );

  pdf.catalog.set(
    PDFName.of("PageMode"),
    PDFName.of("UseNone"),
  );

  const pdfBytes = await pdf.save({
    useObjectStreams: true,
  });

  downloadPdf(
    pdfBytes,
    `DIEZ_Organization_Chart_${getExportDate()}.pdf`,
  );
}