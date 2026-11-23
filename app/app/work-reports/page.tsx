
"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FileSpreadsheet,
  Info,
  ListFilter,
  LogIn,
  LogOut,
  MessageCircle,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

type ReportRow = {
  id: string;
  name: string;
  vendor: string;
  date: string;
  clockIn: string;
  clockOut: string;
  summary: string;
};

type Review = {
  status: "pending" | "accepted" | "inquiry";
  inquiryRemark?: string;
  salaryDecision?: "none" | "recommend";
  salaryRemark?: string;
};

type Action = "accept" | "inquiry" | null;

type ReportFilters = {
  fromDate: string;
  toDate: string;
  vendor: string;
  employeeCount: number;
};

const EMPLOYEES = [
  { id: "EMP-1041", name: "Anika Sharma", vendor: "Vendor A" },
  { id: "EMP-1042", name: "Omar Rahman", vendor: "Vendor A" },
  { id: "EMP-1043", name: "Priya Nair", vendor: "Vendor B" },
  { id: "EMP-1044", name: "Ethan D'Souza", vendor: "Vendor B" },
  { id: "EMP-1045", name: "Sara Patel", vendor: "Vendor C" },
  { id: "EMP-1046", name: "Ahmed Ali", vendor: "Vendor C" },
];

const SAMPLE_ROWS: ReportRow[] = [
  {
    ...EMPLOYEES[0],
    date: "2026-11-20",
    clockIn: "09:03 AM",
    clockOut: "04:45 PM",
    summary:
      "Completed the employee dashboard updates. Fixed the profile layout and finished component testing before leaving early after the scheduled tasks were completed.",
  },
  {
    ...EMPLOYEES[1],
    date: "2026-11-20",
    clockIn: "08:57 AM",
    clockOut: "06:02 PM",
    summary:
      "Reviewed the attendance validation changes. Tested clock-in and clock-out records and documented the issues found during the checks.",
  },
  {
    ...EMPLOYEES[2],
    date: "2026-11-20",
    clockIn: "09:12 AM",
    clockOut: "05:10 PM",
    summary:
      "Updated the vendor records. Verified employee assignments and contacted the support team about the remaining mapping issues.",
  },
  {
    ...EMPLOYEES[3],
    date: "2026-11-19",
    clockIn: "09:00 AM",
    clockOut: "06:04 PM",
    summary:
      "Prepared the daily operations summary. Updated work status notes and reviewed outstanding employee requests with the department team.",
  },
  {
    ...EMPLOYEES[4],
    date: "2026-11-19",
    clockIn: "08:55 AM",
    clockOut: "04:35 PM",
    summary:
      "Finished the assigned customer requests. Resolved the pending documentation issue and handed over the completed items to the supervisor.",
  },
  {
    ...EMPLOYEES[5],
    date: "2026-11-18",
    clockIn: "09:08 AM",
    clockOut: "06:01 PM",
    summary:
      "Checked attendance data and completed the daily records verification. Escalated one missing punch for manager review.",
  },
  {
    ...EMPLOYEES[0],
    date: "2026-11-18",
    clockIn: "09:01 AM",
    clockOut: "06:05 PM",
    summary:
      "Built the work management view. Added the date navigator and reviewed the save and edit interactions.",
  },
  {
    ...EMPLOYEES[2],
    date: "2026-11-17",
    clockIn: "09:05 AM",
    clockOut: "05:30 PM",
    summary:
      "Updated the employee details and corrected several profile entries. Completed the work planned for the day with manager approval.",
  },
  {
    ...EMPLOYEES[4],
    date: "2026-11-16",
    clockIn: "09:00 AM",
    clockOut: "06:00 PM",
    summary:
      "Prepared the weekly project documentation and followed up on open requests. Finalized the assigned tasks before end of shift.",
  },
];

const VENDORS = [
  ...new Set(EMPLOYEES.map((item) => item.vendor)),
];

function prettyDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
}

function previewWords(value: string) {
  return `${value.trim().split(/\s+/).slice(0, 3).join(" ")}…`;
}

function safeExcelText(value: string) {
  return /^\s*[=+\-@]/.test(value) ? `'${value}` : value;
}

function rowKey(row: ReportRow) {
  return `${row.id}:${row.date}`;
}

export default function WorkReportsPage() {
  const [fromDate, setFromDate] = useState("2026-11-16");
  const [toDate, setToDate] = useState("2026-11-20");

  const [vendor, setVendor] = useState("ALL");

  const [selectedEmployeeIds, setSelectedEmployeeIds] =
    useState<string[]>([]);

  const [employeeSearch, setEmployeeSearch] = useState("");

  const [employeePickerOpen, setEmployeePickerOpen] =
    useState(false);

  const [generatedRows, setGeneratedRows] =
    useState<ReportRow[] | null>(null);

  const [generatedFilters, setGeneratedFilters] =
    useState<ReportFilters | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [filterError, setFilterError] = useState("");

  const [activeRow, setActiveRow] =
    useState<ReportRow | null>(null);

  const [action, setAction] = useState<Action>(null);
  const [inquiryRemark, setInquiryRemark] = useState("");

  const [salaryChoice, setSalaryChoice] =
    useState<"none" | "recommend" | "">("");

  const [salaryRemark, setSalaryRemark] = useState("");

  const [reviews, setReviews] =
    useState<Record<string, Review>>({});

  const employeesForVendor = useMemo(
    () =>
      EMPLOYEES.filter(
        (employee) =>
          vendor === "ALL" || employee.vendor === vendor,
      ),
    [vendor],
  );

  const employeeOptions = employeesForVendor.filter(
    (employee) =>
      `${employee.id} ${employee.name}`
        .toLowerCase()
        .includes(employeeSearch.toLowerCase()),
  );

  const selectedReview = activeRow
    ? reviews[rowKey(activeRow)]
    : undefined;

  function changeVendor(value: string) {
    setVendor(value);
    setSelectedEmployeeIds([]);
    setEmployeeSearch("");
  }

  function toggleEmployee(id: string, checked: boolean) {
    setSelectedEmployeeIds((current) =>
      checked
        ? [...current, id]
        : current.filter((value) => value !== id),
    );
  }

  function generateReport() {
    if (!fromDate || !toDate || fromDate > toDate) {
      setFilterError("Choose a valid start and end date.");
      setGeneratedRows(null);
      setGeneratedFilters(null);
      return;
    }

    setFilterError("");
    setExportError("");
    setActiveRow(null);

    setGeneratedFilters({
      fromDate,
      toDate,
      vendor,
      employeeCount: selectedEmployeeIds.length,
    });

    setGeneratedRows(
      SAMPLE_ROWS.filter(
        (row) =>
          row.date >= fromDate &&
          row.date <= toDate &&
          (vendor === "ALL" || row.vendor === vendor) &&
          (selectedEmployeeIds.length === 0 ||
            selectedEmployeeIds.includes(row.id)),
      ),
    );
  }

  async function exportExcel() {
    if (
      !generatedRows?.length ||
      !generatedFilters ||
      exporting
    ) {
      return;
    }

    setExporting(true);
    setExportError("");

    try {
      const ExcelJS = await import("exceljs");

      const workbook = new ExcelJS.Workbook();

      workbook.creator = "DIEZ OMS";
      workbook.title = "Daily Work & Attendance Report";
      workbook.created = new Date();

      const sheet = workbook.addWorksheet("Work Reports", {
        views: [
          {
            state: "frozen",
            ySplit: 6,
          },
        ],
      });

      sheet.columns = [
        { key: "id", width: 25 },
        { key: "name", width: 31 },
        { key: "clockIn", width: 18 },
        { key: "clockOut", width: 18 },
        { key: "summary", width: 75 },
      ];

      sheet.mergeCells("A1:E2");

      const title = sheet.getCell("A1");

      title.value = "DAILY WORK & ATTENDANCE REPORT";

      title.font = {
        name: "Aptos Display",
        size: 17,
        bold: true,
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
      sheet.getRow(2).height = 16;

      sheet.mergeCells("A3:E3");

      sheet.getCell("A3").value =
        `Report period: ${prettyDate(
          generatedFilters.fromDate,
        )} – ${prettyDate(generatedFilters.toDate)}`;

      sheet.getCell("A3").font = {
        bold: true,
        color: { argb: "FF252D55" },
      };

      sheet.getRow(3).height = 24;

      sheet.mergeCells("A4:E4");

      const vendorName =
        generatedFilters.vendor === "ALL"
          ? "All Vendors"
          : generatedFilters.vendor;

      const employeeSelection =
        generatedFilters.employeeCount > 0
          ? `${generatedFilters.employeeCount} selected`
          : "All";

      sheet.getCell("A4").value =
        `Vendor: ${vendorName} | ` +
        `Employees: ${employeeSelection} | ` +
        `Records: ${generatedRows.length} | Demo data`;

      sheet.getCell("A4").font = {
        color: { argb: "FF64748B" },
      };

      sheet.getRow(4).height = 22;

      const header = sheet.getRow(6);

      header.values = [
        "ID / Date",
        "Name / Vendor",
        "Clock In",
        "Clock Out",
        "Work Done",
      ];

      header.height = 28;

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

        cell.border = {
          bottom: {
            style: "thin",
            color: { argb: "FFB8C7E4" },
          },
        };
      });

      for (const row of generatedRows) {
        const excelRow = sheet.addRow({
          id: safeExcelText(
            `${row.id}\n${prettyDate(row.date)}`,
          ),
          name: safeExcelText(
            `${row.name}\n${row.vendor}`,
          ),
          clockIn: row.clockIn,
          clockOut: row.clockOut,
          summary: safeExcelText(row.summary),
        });

        excelRow.height = 53;

        excelRow.eachCell((cell) => {
          cell.alignment = {
            vertical: "top",
            wrapText: true,
            indent: 1,
          };

          cell.font = {
            name: "Aptos",
            size: 10,
            color: { argb: "FF334155" },
          };

          cell.border = {
            bottom: {
              style: "hair",
              color: { argb: "FFE2E8F0" },
            },
          };
        });

        if (excelRow.number % 2 === 0) {
          excelRow.eachCell((cell) => {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF8FAFC" },
            };
          });
        }
      }

      sheet.autoFilter = {
        from: "A6",
        to: "E6",
      };

      const buffer = await workbook.xlsx.writeBuffer();

      const blob = new Blob(
        [buffer as BlobPart],
        {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      );

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;

      anchor.download =
        `DIEZ_Work_Reports_` +
        `${generatedFilters.fromDate}_to_` +
        `${generatedFilters.toDate}.xlsx`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(
        () => URL.revokeObjectURL(url),
        1000,
      );
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "Unable to generate Excel report.",
      );
    } finally {
      setExporting(false);
    }
  }

  function openDetails(row: ReportRow) {
    setActiveRow(row);
    setAction(null);
    setInquiryRemark("");
    setSalaryChoice("");
    setSalaryRemark("");
  }

  function saveInquiry() {
    if (!activeRow || !inquiryRemark.trim()) return;

    setReviews((old) => ({
      ...old,
      [rowKey(activeRow)]: {
        status: "inquiry",
        inquiryRemark: inquiryRemark.trim(),
      },
    }));

    setAction(null);
  }

  function saveAcceptance() {
    if (
      !activeRow ||
      !salaryChoice ||
      (salaryChoice === "recommend" &&
        !salaryRemark.trim())
    ) {
      return;
    }

    setReviews((old) => ({
      ...old,
      [rowKey(activeRow)]: {
        status: "accepted",
        salaryDecision: salaryChoice,
        salaryRemark:
          salaryChoice === "recommend"
            ? salaryRemark.trim()
            : "",
      },
    }));

    setAction(null);
  }

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Work Reports",
            isCurrent: true,
          },
        ]}
      />

      <div className="space-y-4 px-4 py-5 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#252d55]">
            Daily Work & Attendance Report
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Filter employee records, review completed work
            and finalize manager decisions.
          </p>
        </div>

        <div className="grid min-h-[680px] min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="border-b border-slate-200 p-5 lg:border-b-0 lg:border-r">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#252d55]">
              <ListFilter className="size-4 text-blue-600" />
              Report Filters
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600">
                  Report Period — From
                </label>

                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(event) =>
                    setFromDate(event.target.value)
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-400"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600">
                  Report Period — To
                </label>

                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(event) =>
                    setToDate(event.target.value)
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-400"
                />
              </div>

              <div className="space-y-2">
                <label
                  className="text-xs font-semibold text-slate-600"
                  htmlFor="report-vendor"
                >
                  Vendor
                </label>

                <select
                  id="report-vendor"
                  value={vendor}
                  onChange={(event) =>
                    changeVendor(event.target.value)
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-400"
                >
                  <option value="ALL">
                    All Vendors
                  </option>

                  {VENDORS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600">
                  Employees
                </label>

                <Popover
                  open={employeePickerOpen}
                  onOpenChange={setEmployeePickerOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      type="button"
                      className="h-10 w-full justify-between border-slate-200 bg-white text-sm font-normal text-slate-700"
                    >
                      <span>
                        {selectedEmployeeIds.length
                          ? `${selectedEmployeeIds.length} employee${
                              selectedEmployeeIds.length === 1
                                ? ""
                                : "s"
                            } selected`
                          : "All Employees"}
                      </span>

                      <ChevronDown className="size-4 text-slate-400" />
                    </Button>
                  </PopoverTrigger>

                  <PopoverContent
                    align="start"
                    className="w-[270px] space-y-3 p-3"
                  >
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 size-4 text-slate-400" />

                      <input
                        aria-label="Search employees"
                        value={employeeSearch}
                        onChange={(event) =>
                          setEmployeeSearch(
                            event.target.value,
                          )
                        }
                        className="h-9 w-full rounded-md border border-slate-200 pl-8 pr-2 text-sm outline-none"
                        placeholder="Search employee..."
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSelectedEmployeeIds([])
                      }
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Select All Employees
                    </button>

                    <div className="max-h-52 space-y-1 overflow-y-auto">
                      {employeeOptions.map((employee) => (
                        <label
                          key={employee.id}
                          className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 hover:bg-slate-50"
                        >
                          <Checkbox
                            checked={selectedEmployeeIds.includes(
                              employee.id,
                            )}
                            onCheckedChange={(value) =>
                              toggleEmployee(
                                employee.id,
                                value === true,
                              )
                            }
                          />

                          <span className="min-w-0 text-xs text-slate-700">
                            <span className="block font-semibold">
                              {employee.name}
                            </span>

                            <span className="text-slate-400">
                              {employee.id}
                            </span>
                          </span>
                        </label>
                      ))}

                      {employeeOptions.length === 0 && (
                        <p className="py-3 text-center text-xs text-slate-500">
                          No employees found.
                        </p>
                      )}
                    </div>

                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() =>
                        setEmployeePickerOpen(false)
                      }
                    >
                      Apply Selection
                    </Button>
                  </PopoverContent>
                </Popover>

                <p className="text-[11px] text-slate-400">
                  Leave unselected to include all employees
                  for this vendor.
                </p>
              </div>

              {filterError && (
                <p
                  role="alert"
                  className="text-xs text-red-600"
                >
                  {filterError}
                </p>
              )}

              <Button
                className="h-10 w-full bg-blue-600 text-white hover:bg-blue-700"
                onClick={generateReport}
              >
                <FileText className="size-4" />
                Generate Report
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-10 w-full border-emerald-200 bg-emerald-50 font-semibold text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
                disabled={
                  !generatedRows?.length || exporting
                }
                onClick={() => void exportExcel()}
              >
                <FileSpreadsheet className="size-4" />

                {exporting
                  ? "Generating Excel..."
                  : "Generate Excel"}
              </Button>

              {exportError && (
                <p
                  role="alert"
                  className="text-xs text-rose-600"
                >
                  {exportError}
                </p>
              )}
            </div>
          </aside>

          <section className="min-w-0 p-4 sm:p-6">
            {generatedRows === null ? (
              <div className="flex min-h-[560px] flex-col items-center justify-center gap-3 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <ClipboardCheck className="size-7" />
                </div>

                <h2 className="text-base font-semibold text-[#252d55]">
                  Your report will appear here
                </h2>

                <p className="max-w-md text-sm text-slate-500">
                  Choose a date range, vendor and employees,
                  then select Generate Report.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-[#252d55]">
                      Generated Report
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      {generatedRows.length} daily record
                      {generatedRows.length === 1
                        ? ""
                        : "s"}{" "}
                      found
                    </p>
                  </div>

                  <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                    {prettyDate(
                      generatedFilters?.fromDate ||
                        fromDate,
                    )}{" "}
                    –{" "}
                    {prettyDate(
                      generatedFilters?.toDate || toDate,
                    )}
                  </span>
                </div>

                <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[740px] border-collapse text-left">
                    <thead className="bg-[#e9effb]">
                      <tr className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                        <th className="px-4 py-3">
                          ID
                        </th>

                        <th className="px-4 py-3">
                          Name
                        </th>

                        <th className="px-4 py-3">
                          Clock In
                        </th>

                        <th className="px-4 py-3">
                          Clock Out
                        </th>

                        <th className="px-4 py-3">
                          Work Done
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {generatedRows.map((row) => {
                        const review =
                          reviews[rowKey(row)];

                        return (
                          <tr
                            key={rowKey(row)}
                            className="border-t border-slate-100 text-sm text-slate-700 even:bg-slate-50/40"
                          >
                            <td className="whitespace-nowrap px-4 py-3 align-top">
                              <span className="font-semibold text-[#252d55]">
                                {row.id}
                              </span>

                              <span className="mt-1 block text-[11px] text-slate-500">
                                {prettyDate(row.date)}
                              </span>
                            </td>

                            <td className="px-4 py-3 align-top">
                              <span className="font-medium text-[#252d55]">
                                {row.name}
                              </span>

                              <span className="mt-1 block text-[11px] text-slate-400">
                                {row.vendor}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 align-top">
                              {row.clockIn}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 align-top">
                              {row.clockOut}
                            </td>

                            <td className="min-w-[190px] px-4 py-3 align-top">
                              <button
                                type="button"
                                onClick={() =>
                                  openDetails(row)
                                }
                                className="block text-left text-xs font-semibold text-blue-600 hover:underline"
                              >
                                Show more details
                              </button>

                              <p className="mt-1 truncate text-xs text-slate-500">
                                {previewWords(row.summary)}
                              </p>

                              {review?.status ===
                                "accepted" && (
                                <p className="mt-1 text-[11px] font-medium text-emerald-700">
                                  Accepted
                                </p>
                              )}

                              {review?.status ===
                                "inquiry" && (
                                <p className="mt-1 text-[11px] font-medium text-amber-700">
                                  More inquiry requested
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })}

                      {generatedRows.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-16 text-center text-sm text-slate-500"
                          >
                            No records match the selected
                            filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="text-xs text-slate-400">
                  Design preview with fictional records.
                  Review actions are temporary and do not
                  update attendance or payroll.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>

      <Sheet
        open={Boolean(activeRow)}
        onOpenChange={(open) => {
          if (!open) setActiveRow(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full max-w-[720px] gap-0 overflow-y-auto bg-white p-0 sm:max-w-[720px]"
        >
          {activeRow && (
            <>
              <SheetHeader className="border-b border-slate-200 px-5 py-5 pr-16">
                <SheetTitle className="text-lg text-[#252d55]">
                  {activeRow.name}
                </SheetTitle>

                <SheetDescription>
                  {activeRow.id} ·{" "}
                  {prettyDate(activeRow.date)} ·{" "}
                  {activeRow.vendor}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 p-5">
                <div className="grid grid-cols-2 gap-3">
                  <Card
                    surface="bordered"
                    className="gap-2 rounded-xl bg-white p-4"
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <LogIn className="size-4 text-emerald-600" />
                      Clock In
                    </div>

                    <p className="text-xl font-bold text-[#252d55] sm:text-2xl">
                      {activeRow.clockIn}
                    </p>
                  </Card>

                  <Card
                    surface="bordered"
                    className="gap-2 rounded-xl bg-white p-4"
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <LogOut className="size-4 text-blue-600" />
                      Clock Out
                    </div>

                    <p className="text-xl font-bold text-[#252d55] sm:text-2xl">
                      {activeRow.clockOut}
                    </p>
                  </Card>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
                  <div className="flex items-start gap-2">
                    <Info className="mt-1 size-4 shrink-0 text-blue-600" />

                    <p>
                      Please finalize this employee&apos;s
                      daily review. Choose{" "}
                      <strong>Accept</strong> or{" "}
                      <strong>More Inquiry</strong> before
                      confirming the attendance and salary
                      recommendation.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className={`h-10 rounded-lg border border-emerald-700 font-semibold text-white
                      shadow-[0_3px_0_#166534] transition-all duration-150
                      hover:-translate-y-[1px] hover:text-white hover:shadow-[0_4px_0_#166534]
                      active:translate-y-[2px] active:shadow-[0_1px_0_#166534]
                      ${
                        action === "accept"
                          ? "bg-emerald-700 hover:bg-emerald-800"
                          : "bg-emerald-600 hover:bg-emerald-700"
                      }`}
                    onClick={() => {
                      setAction("accept");
                      setInquiryRemark("");
                    }}
                  >
                    <CheckCircle2 className="size-4" />
                    Accept
                  </Button>

                  <Button
                    type="button"
                    variant={
                      action === "inquiry"
                        ? "default"
                        : "outline"
                    }
                    className="h-10"
                    onClick={() => {
                      setAction("inquiry");
                      setSalaryChoice("");
                      setSalaryRemark("");
                    }}
                  >
                    <MessageCircle className="size-4" />
                    More Inquiry
                  </Button>
                </div>

                {action === "inquiry" && (
                  <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                    <h3 className="text-sm font-semibold text-[#252d55]">
                      Manager Remarks
                    </h3>

                    <p className="text-xs text-slate-600">
                      Describe what information or
                      explanation you need from the
                      employee.
                    </p>

                    <Textarea
                      rows={4}
                      value={inquiryRemark}
                      onChange={(event) =>
                        setInquiryRemark(
                          event.target.value,
                        )
                      }
                      maxLength={2000}
                      placeholder="Enter your inquiry and any required clarification..."
                    />

                    <Button
                      type="button"
                      disabled={!inquiryRemark.trim()}
                      onClick={saveInquiry}
                    >
                      Submit Inquiry
                    </Button>
                  </div>
                )}

                {action === "accept" && (
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                      <CheckCircle2 className="size-4" />
                      Daily Report Accepted
                    </h3>

                    <p className="text-xs text-slate-600">
                      Choose the salary outcome separately.
                      A deduction is only a recommendation
                      for HR/Payroll review.
                    </p>

                    <div className="space-y-2">
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                        <input
                          type="radio"
                          name="salary-outcome"
                          checked={
                            salaryChoice === "none"
                          }
                          onChange={() =>
                            setSalaryChoice("none")
                          }
                        />
                        No salary deduction
                      </label>

                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                        <input
                          type="radio"
                          name="salary-outcome"
                          checked={
                            salaryChoice === "recommend"
                          }
                          onChange={() =>
                            setSalaryChoice("recommend")
                          }
                        />
                        Recommend salary deduction
                      </label>
                    </div>

                    {salaryChoice === "recommend" && (
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-700">
                          Reason for recommendation *
                        </label>

                        <Textarea
                          rows={3}
                          value={salaryRemark}
                          onChange={(event) =>
                            setSalaryRemark(
                              event.target.value,
                            )
                          }
                          maxLength={2000}
                          placeholder="Explain the reason for this recommendation..."
                        />
                      </div>
                    )}

                    <Button
                      type="button"
                      disabled={
                        !salaryChoice ||
                        (salaryChoice === "recommend" &&
                          !salaryRemark.trim())
                      }
                      onClick={saveAcceptance}
                    >
                      Save Decision
                    </Button>
                  </div>
                )}

                {selectedReview && !action && (
                  <div
                    className={`rounded-xl border p-4 text-sm ${
                      selectedReview.status ===
                      "accepted"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <p className="flex items-center gap-2 font-semibold">
                      {selectedReview.status ===
                      "accepted" ? (
                        <CheckCircle2 className="size-4" />
                      ) : (
                        <MessageCircle className="size-4" />
                      )}

                      {selectedReview.status ===
                      "accepted"
                        ? "Daily review accepted"
                        : "More inquiry requested"}
                    </p>

                    {selectedReview.inquiryRemark && (
                      <p className="mt-2">
                        Remarks:{" "}
                        {selectedReview.inquiryRemark}
                      </p>
                    )}

                    {selectedReview.salaryDecision && (
                      <p className="mt-2">
                        Salary decision:{" "}
                        {selectedReview.salaryDecision ===
                        "none"
                          ? "No deduction"
                          : "Deduction recommended for HR/Payroll"}
                      </p>
                    )}

                    {selectedReview.salaryRemark && (
                      <p className="mt-2">
                        Reason:{" "}
                        {selectedReview.salaryRemark}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-[#252d55]">
                    <ClipboardCheck className="size-5 text-blue-600" />
                    Work Summary
                  </h3>

                  <p className="text-xs text-slate-500">
                    Daily work written by the employee
                  </p>

                  <div className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">
                    {activeRow.summary}
                  </div>
                </div>

                <p className="text-xs text-slate-400">
                  Preview only · No changes are saved to
                  the database or payroll.
                </p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
