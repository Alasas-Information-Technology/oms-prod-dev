
import type { VendorRecord } from "./vendor-ui-store";

function safeText(value: string | undefined | null): string {
  const text = value?.trim() || "";

  // Prevent spreadsheet formula injection.
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function formatStatus(status: VendorRecord["accreditationStatus"]) {
  switch (status) {
    case "ACCREDITED":
      return "Accredited";
    case "PENDING":
      return "Pending";
    case "REJECTED":
      return "Not Accredited";
    default:
      return "Unknown";
  }
}

function formatDate(value: string): Date | string {
  if (!value) return "Not provided";

  const date = new Date(`${value.slice(0, 10)}T12:00:00`);

  return Number.isNaN(date.getTime())
    ? safeText(value)
    : date;
}

export async function exportVendorsToExcel(
  vendors: VendorRecord[]
): Promise<void> {
  if (typeof window === "undefined") return;

  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "DIEZ Outsource Management System";
  workbook.title = "Vendor Register";
  workbook.subject = "Vendor directory export";
  workbook.created = new Date();

  const NAVY = "252D55";
  const BLUE = "355EC9";
  const PALE_BLUE = "EAF0FC";
  const LIGHT = "F5F7FB";
  const WHITE = "FFFFFF";
  const TEXT = "25304C";
  const MUTED = "66748A";
  const GREEN_BG = "E8F7EF";
  const GREEN_TEXT = "157B4E";
  const AMBER_BG = "FFF3D9";
  const AMBER_TEXT = "986000";
  const RED_BG = "FDEAEA";
  const RED_TEXT = "B43B3B";

  const exportedAt = new Date();

  // -----------------------------------
  // SHEET 1 - VENDOR REGISTER
  // -----------------------------------

  const sheet = workbook.addWorksheet("Vendor Register", {
    views: [
      {
        state: "frozen",
        ySplit: 6,
      },
    ],
    properties: {
      defaultRowHeight: 20,
    },
  });

  const columns = [
    { header: "No.", key: "no", width: 8 },
    { header: "Vendor Code", key: "code", width: 23 },
    { header: "Vendor Name", key: "name", width: 38 },
    { header: "Vendor Status", key: "status", width: 19 },
    { header: "Accreditation", key: "accreditation", width: 22 },
    { header: "Trade Licence No.", key: "licence", width: 26 },
    { header: "Licence Expiry", key: "expiry", width: 19 },
    { header: "TRN", key: "trn", width: 23 },
    { header: "Oracle Supplier No.", key: "oracle", width: 25 },
    { header: "Coordinator", key: "coordinator", width: 28 },
    { header: "Contact Email", key: "email", width: 39 },
    { header: "Contact Phone", key: "phone", width: 23 },
    { header: "Vendor Reference ID", key: "id", width: 39 },
  ];

  sheet.columns = columns.map(({ key, width }) => ({
    key,
    width,
  }));

  sheet.mergeCells("A1:M2");
  const title = sheet.getCell("A1");
  title.value = "DIEZ  |  VENDOR REGISTER";
  title.font = {
    name: "Aptos Display",
    size: 19,
    bold: true,
    color: { argb: WHITE },
  };
  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: NAVY },
  };
  title.alignment = {
    vertical: "middle",
    horizontal: "left",
    indent: 1,
  };

  sheet.getRow(1).height = 27;
  sheet.getRow(2).height = 22;

  sheet.mergeCells("A3:M3");
  const subtitle = sheet.getCell("A3");
  subtitle.value =
    "Supplier master register | Registration, accreditation and contact information";
  subtitle.font = {
    name: "Aptos",
    size: 11,
    color: { argb: MUTED },
  };
  subtitle.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: PALE_BLUE },
  };
  subtitle.alignment = {
    vertical: "middle",
    indent: 1,
  };
  sheet.getRow(3).height = 26;

  sheet.mergeCells("A4:F4");
  sheet.getCell("A4").value = `Total Vendors: ${vendors.length}`;

  sheet.mergeCells("G4:M4");
  sheet.getCell("G4").value =
    `Exported: ${exportedAt.toLocaleString("en-GB")}`;

  for (const address of ["A4", "G4"]) {
    const cell = sheet.getCell(address);
    cell.font = {
      name: "Aptos",
      size: 10,
      bold: true,
      color: { argb: TEXT },
    };
    cell.alignment = {
      vertical: "middle",
      indent: 1,
    };
  }

  sheet.getRow(4).height = 25;
  sheet.getRow(5).height = 12;

  // Row 6: table headings

  const headerRow = sheet.getRow(6);

  columns.forEach((col, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = col.header;
    cell.font = {
      name: "Aptos",
      size: 10,
      bold: true,
      color: { argb: WHITE },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: NAVY },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: index === 0 ? "center" : "left",
      indent: index === 0 ? 0 : 1,
      wrapText: true,
    };
  });

  headerRow.height = 35;

  // Use a copy so the current UI order is not mutated.
  const orderedVendors = [...vendors].sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  orderedVendors.forEach((vendor, index) => {
    const row = sheet.getRow(index + 7);

    const values = [
      index + 1,
      safeText(vendor.code),
      safeText(vendor.name),
      vendor.isActive ? "Active" : "Inactive",
      formatStatus(vendor.accreditationStatus),
      safeText(vendor.tradeLicenseNo) || "Not provided",
      formatDate(vendor.tradeLicenseExpiry),
      safeText(vendor.trnNumber) || "Not provided",
      safeText(vendor.oracleSupplierNumber) || "Not provided",
      safeText(vendor.coordinator) || "Unassigned",
      safeText(vendor.contactEmail) || "Not provided",
      safeText(vendor.contactPhone) || "Not provided",
      safeText(vendor.id),
    ];

    values.forEach((value, colIndex) => {
      const cell = row.getCell(colIndex + 1);

      cell.value = value;
      cell.font = {
        name: "Aptos",
        size: 10,
        color: { argb: TEXT },
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb: index % 2 === 0 ? WHITE : LIGHT,
        },
      };

      cell.alignment = {
        vertical: "middle",
        horizontal: colIndex === 0 ? "center" : "left",
        indent: colIndex === 0 ? 0 : 1,
      };

      cell.border = {
        bottom: {
          style: "hair",
          color: { argb: "E4E9F1" },
        },
      };
    });

    const statusCell = row.getCell(4);
    const accreditedCell = row.getCell(5);

    function paintStatus(
      cell: typeof statusCell,
      background: string,
      foreground: string
    ) {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: background },
      };
      cell.font = {
        name: "Aptos",
        size: 10,
        bold: true,
        color: { argb: foreground },
      };
    }

    if (vendor.isActive) {
      paintStatus(statusCell, GREEN_BG, GREEN_TEXT);
    } else {
      paintStatus(statusCell, RED_BG, RED_TEXT);
    }

    if (vendor.accreditationStatus === "ACCREDITED") {
      paintStatus(accreditedCell, GREEN_BG, GREEN_TEXT);
    } else if (vendor.accreditationStatus === "PENDING") {
      paintStatus(accreditedCell, AMBER_BG, AMBER_TEXT);
    } else {
      paintStatus(accreditedCell, RED_BG, RED_TEXT);
    }

    const expiryCell = row.getCell(7);

    if (expiryCell.value instanceof Date) {
      expiryCell.numFmt = "dd mmm yyyy";
    }

    row.height = 26;
  });

  // Excel column filters, including when the list is empty.
  sheet.autoFilter = {
    from: { row: 6, column: 1 },
    to: {
      row: Math.max(7, orderedVendors.length + 6),
      column: 13,
    },
  };

  sheet.pageSetup = {
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9,
  };

  // -----------------------------------
  // SHEET 2 - EXECUTIVE SUMMARY
  // -----------------------------------

  const summary = workbook.addWorksheet("Summary", {
    views: [{ state: "frozen", ySplit: 3 }],
  });

  summary.columns = [
    { width: 25 },
    { width: 19 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ];

  summary.mergeCells("A1:F2");
  const summaryTitle = summary.getCell("A1");
  summaryTitle.value = "DIEZ  |  VENDOR OVERVIEW";
  summaryTitle.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: NAVY },
  };
  summaryTitle.font = {
    name: "Aptos Display",
    size: 18,
    bold: true,
    color: { argb: WHITE },
  };
  summaryTitle.alignment = {
    vertical: "middle",
    indent: 1,
  };

  summary.getRow(1).height = 26;
  summary.getRow(2).height = 24;

  summary.mergeCells("A3:F3");
  summary.getCell("A3").value =
    `Vendor master snapshot | ${exportedAt.toLocaleDateString("en-GB")}`;

  summary.getCell("A3").font = {
    size: 11,
    color: { argb: MUTED },
  };
  summary.getRow(3).height = 27;

  const metrics = [
    ["Total Vendors", vendors.length],
    ["Active Vendors", vendors.filter((v) => v.isActive).length],
    ["Inactive Vendors", vendors.filter((v) => !v.isActive).length],
    [
      "Accredited",
      vendors.filter(
        (v) => v.accreditationStatus === "ACCREDITED"
      ).length,
    ],
    [
      "Pending Accreditation",
      vendors.filter(
        (v) => v.accreditationStatus === "PENDING"
      ).length,
    ],
    [
      "Not Accredited",
      vendors.filter(
        (v) => v.accreditationStatus === "REJECTED"
      ).length,
    ],
  ] as const;

  metrics.forEach(([label, count], index) => {
    const rowNumber = index + 5;

    summary.mergeCells(`A${rowNumber}:C${rowNumber}`);
    summary.mergeCells(`D${rowNumber}:F${rowNumber}`);

    const labelCell = summary.getCell(`A${rowNumber}`);
    const valueCell = summary.getCell(`D${rowNumber}`);

    labelCell.value = label;
    valueCell.value = count;

    for (const cell of [labelCell, valueCell]) {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb: index % 2 === 0 ? PALE_BLUE : LIGHT,
        },
      };
      cell.alignment = {
        vertical: "middle",
        indent: 1,
      };
      cell.font = {
        name: "Aptos",
        size: 11,
        bold: cell === valueCell,
        color: { argb: TEXT },
      };
    }

    summary.getRow(rowNumber).height = 34;
  });

  summary.mergeCells("A13:F13");
  summary.getCell("A13").value = "DATA NOTES";
  summary.getCell("A13").fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: NAVY },
  };
  summary.getCell("A13").font = {
    bold: true,
    color: { argb: WHITE },
  };
  summary.getRow(13).height = 25;

  const notes = [
    "Includes all vendors, regardless of active filters or pagination.",
    "Blank registration values are shown as Not provided.",
    "Accreditation and active status are different fields.",
    "UI-only data: not verified against the production OMS database.",
  ];

  notes.forEach((note, index) => {
    const rowNumber = index + 14;
    summary.mergeCells(`A${rowNumber}:F${rowNumber}`);
    const cell = summary.getCell(`A${rowNumber}`);
    cell.value = note;
    cell.font = {
      name: "Aptos",
      size: 10,
      color: { argb: MUTED },
    };
    cell.alignment = {
      vertical: "middle",
      indent: 1,
      wrapText: true,
    };
    summary.getRow(rowNumber).height = 30;
  });

  // -----------------------------------
  // DOWNLOAD XLSX FILE
  // -----------------------------------

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer as BlobPart], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  const datePart = exportedAt.toISOString().slice(0, 10);

  anchor.href = url;
  anchor.download = `DIEZ_Vendor_Register_${datePart}.xlsx`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
