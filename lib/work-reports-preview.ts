
export type WorkReportRow = {
  key: string;
  id: string;
  name: string;
  vendor: string;
  date: string;
  clockIn: string;
  clockOut: string;
  summary: string;
};

export type WorkReportFilters = {
  fromDate: string;
  toDate: string;
  vendor: string;
  employeeIds: string[];
};

export type GeneratedWorkReport = {
  id: string;
  title: string;
  filters: WorkReportFilters;
  rows: WorkReportRow[];
};

export type WorkReportReview = {
  status: "accepted" | "inquiry";
  inquiryRemark?: string;
  salaryDecision?: "none" | "recommend";
  salaryRemark?: string;
};

export const DEFAULT_WORK_REPORT_FILTERS: WorkReportFilters = {
  fromDate: "2026-11-16",
  toDate: "2026-11-20",
  vendor: "ALL",
  employeeIds: [],
};

export const WORK_REPORT_EMPLOYEES = [
  { id: "EMP-1041", name: "Anika Sharma", vendor: "Vendor A" },
  { id: "EMP-1042", name: "Omar Rahman", vendor: "Vendor A" },
  { id: "EMP-1043", name: "Priya Nair", vendor: "Vendor B" },
  { id: "EMP-1044", name: "Ethan D'Souza", vendor: "Vendor B" },
  { id: "EMP-1045", name: "Sara Patel", vendor: "Vendor C" },
  { id: "EMP-1046", name: "Ahmed Ali", vendor: "Vendor C" },
];

export const WORK_REPORT_VENDORS = [
  ...new Set(WORK_REPORT_EMPLOYEES.map((person) => person.vendor)),
];

const ENTRIES: Omit<WorkReportRow, "key">[] = [
  {
    ...WORK_REPORT_EMPLOYEES[0],
    date: "2026-11-20",
    clockIn: "09:03 AM",
    clockOut: "04:45 PM",
    summary:
      "Completed the employee dashboard updates. Fixed the profile layout and finished component testing before leaving early after the scheduled tasks were completed.",
  },
  {
    ...WORK_REPORT_EMPLOYEES[1],
    date: "2026-11-20",
    clockIn: "08:57 AM",
    clockOut: "06:02 PM",
    summary:
      "Reviewed the attendance validation changes. Tested clock-in and clock-out records and documented the issues found during the checks.",
  },
  {
    ...WORK_REPORT_EMPLOYEES[2],
    date: "2026-11-20",
    clockIn: "09:12 AM",
    clockOut: "05:10 PM",
    summary:
      "Updated the vendor records. Verified employee assignments and contacted the support team about remaining mapping issues.",
  },
  {
    ...WORK_REPORT_EMPLOYEES[3],
    date: "2026-11-19",
    clockIn: "09:00 AM",
    clockOut: "06:04 PM",
    summary:
      "Prepared the daily operations summary. Updated work status notes and reviewed outstanding employee requests with the department team.",
  },
  {
    ...WORK_REPORT_EMPLOYEES[4],
    date: "2026-11-19",
    clockIn: "08:55 AM",
    clockOut: "04:35 PM",
    summary:
      "Finished assigned customer requests. Resolved the pending documentation issue and handed over completed items to the supervisor.",
  },
  {
    ...WORK_REPORT_EMPLOYEES[5],
    date: "2026-11-18",
    clockIn: "09:08 AM",
    clockOut: "06:01 PM",
    summary:
      "Checked attendance data and completed the daily records verification. Escalated one missing punch for manager review.",
  },
  {
    ...WORK_REPORT_EMPLOYEES[0],
    date: "2026-11-18",
    clockIn: "09:01 AM",
    clockOut: "06:05 PM",
    summary:
      "Built the work management view. Added the date navigator and reviewed the save and edit interactions.",
  },
  {
    ...WORK_REPORT_EMPLOYEES[2],
    date: "2026-11-17",
    clockIn: "09:05 AM",
    clockOut: "05:30 PM",
    summary:
      "Updated employee details and corrected several profile entries. Completed the work planned for the day with manager approval.",
  },
  {
    ...WORK_REPORT_EMPLOYEES[4],
    date: "2026-11-16",
    clockIn: "09:00 AM",
    clockOut: "06:00 PM",
    summary:
      "Prepared weekly project documentation and followed up on open requests. Finalized the assigned tasks before end of shift.",
  },
];

export const SAMPLE_WORK_REPORT_ROWS: WorkReportRow[] =
  ENTRIES.map((row) => ({
    ...row,
    key: `${row.id}:${row.date}`,
  }));

export function validReportFilters(filters: WorkReportFilters): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(filters.fromDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(filters.toDate) &&
    filters.fromDate <= filters.toDate
  );
}

export function sameReportFilters(
  a: WorkReportFilters,
  b: WorkReportFilters,
): boolean {
  return (
    a.fromDate === b.fromDate &&
    a.toDate === b.toDate &&
    a.vendor === b.vendor &&
    [...a.employeeIds].sort().join("|") ===
      [...b.employeeIds].sort().join("|")
  );
}

export function getPreviewReportRows(
  filters: WorkReportFilters,
): WorkReportRow[] {
  return SAMPLE_WORK_REPORT_ROWS.filter(
    (row) =>
      row.date >= filters.fromDate &&
      row.date <= filters.toDate &&
      (filters.vendor === "ALL" || filters.vendor === row.vendor) &&
      (filters.employeeIds.length === 0 ||
        filters.employeeIds.includes(row.id)),
  );
}

export function formatReportDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

function safeExcelText(value: string) {
  return /^\s*[=+\-@]/.test(value) ? `'${value}` : value;
}

export async function exportWorkReportExcel(
  report: GeneratedWorkReport,
): Promise<void> {
  const ExcelJS = await import("exceljs");
  const book = new ExcelJS.Workbook();

  book.creator = "DIEZ OMS";
  book.title = "Daily Work & Attendance Report";

  const sheet = book.addWorksheet(report.title, {
    views: [{ state: "frozen", ySplit: 6 }],
  });

  sheet.columns = [
    { key: "id", width: 26 },
    { key: "name", width: 30 },
    { key: "clockIn", width: 18 },
    { key: "clockOut", width: 18 },
    { key: "summary", width: 78 },
  ];

  sheet.mergeCells("A1:E2");

  const title = sheet.getCell("A1");

  title.value = "DAILY WORK & ATTENDANCE REPORT";
  title.font = {
    name: "Aptos Display",
    bold: true,
    size: 16,
    color: { argb: "FFFFFFFF" },
  };
  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF252D55" },
  };
  title.alignment = {
    vertical: "middle",
    horizontal: "left",
    indent: 1,
  };

  sheet.getRow(1).height = 25;
  sheet.getRow(2).height = 18;

  sheet.mergeCells("A3:E3");
  sheet.getCell("A3").value =
    `${report.title} · ${formatReportDate(report.filters.fromDate)}` +
    ` – ${formatReportDate(report.filters.toDate)}`;
  sheet.getCell("A3").font = {
    bold: true,
    color: { argb: "FF252D55" },
  };
  sheet.getRow(3).height = 25;

  sheet.mergeCells("A4:E4");
  sheet.getCell("A4").value =
    `Vendor: ${
      report.filters.vendor === "ALL"
        ? "All Vendors"
        : report.filters.vendor
    } · Employees: ${
      report.filters.employeeIds.length || "All"
    } · ${report.rows.length} records · SAMPLE DATA`;
  sheet.getCell("A4").font = {
    color: { argb: "FF64748B" },
  };

  const header = sheet.getRow(6);
  header.values = [
    "ID / Date",
    "Name / Vendor",
    "Clock In",
    "Clock Out",
    "Work Done",
  ];
  header.height = 30;

  header.eachCell((cell) => {
    cell.font = {
      bold: true,
      color: { argb: "FF252D55" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE9EFFB" },
    };
    cell.alignment = {
      vertical: "middle",
      indent: 1,
    };
  });

  for (const row of report.rows) {
    const record = sheet.addRow({
      id: safeExcelText(
        `${row.id}\n${formatReportDate(row.date)}`,
      ),
      name: safeExcelText(`${row.name}\n${row.vendor}`),
      clockIn: row.clockIn,
      clockOut: row.clockOut,
      summary: safeExcelText(row.summary),
    });

    record.height = 55;

    record.eachCell((cell) => {
      cell.font = {
        name: "Aptos",
        size: 10,
        color: { argb: "FF334155" },
      };
      cell.alignment = {
        vertical: "top",
        wrapText: true,
        indent: 1,
      };
      cell.border = {
        bottom: {
          style: "hair",
          color: { argb: "FFE2E8F0" },
        },
      };

      if (record.number % 2 === 0) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
    });
  }

  sheet.autoFilter = {
    from: "A6",
    to: "E6",
  };

  const bytes = await book.xlsx.writeBuffer();

  const blob = new Blob([bytes as BlobPart], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download =
    `Work_Reports_${report.id}_` +
    `${report.filters.fromDate}_to_${report.filters.toDate}.xlsx`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
