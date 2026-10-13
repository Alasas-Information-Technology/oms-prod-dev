"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
  Power,
  PowerOff,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type {
  SalaryGradeConfigurationDto,
} from "./salary-grade.api";

import styles from "./SalaryGrade.module.css";

interface SalaryGradeDirectoryTableProps {
  records:
    SalaryGradeConfigurationDto[];

  loading:
    boolean;

  selectedRecordId?:
    | string
    | null;

  onView: (
    record:
      SalaryGradeConfigurationDto,
  ) => void;

  onRequestStatusChange: (
    record:
      SalaryGradeConfigurationDto,
  ) => void;
}

interface SalaryGradeStatusBadgeProps {
  active:
    boolean;

  large?:
    boolean;
}

const PAGE_SIZE =
  10;

/* =========================================================
   DEPLOYMENT COLOUR
   ========================================================= */

function deploymentColour(
  deploymentCode: string,
): string {
  switch (
    deploymentCode
  ) {
    case "ONS-REM":
      return styles.green;

    case "OFF-ABR":
      return styles.blue;

    case "UAE-NAT":
      return styles.purple;

    default:
      return "";
  }
}

/* =========================================================
   STATUS
   ONLY DOT IS COLOURED
   TEXT USES NORMAL PAGE COLOUR
   ========================================================= */

export function SalaryGradeStatusBadge({
  active,
  large = false,
}: SalaryGradeStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap font-semibold tracking-[0.06em] text-foreground ${
        large
          ? "text-sm"
          : "text-xs"
      }`}
      aria-label={
        active
          ? "Active"
          : "Inactive"
      }
    >
      <span
        aria-hidden="true"
        className={`rounded-full ${
          large
            ? "size-2"
            : "size-1.5"
        } ${
          active
            ? "bg-emerald-500 shadow-[0_0_7px_2px_rgba(16,185,129,0.50)]"
            : "bg-red-500 shadow-[0_0_7px_2px_rgba(239,68,68,0.45)]"
        }`}
      />

      <span>
        {active
          ? "ACTIVE"
          : "INACTIVE"}
      </span>
    </span>
  );
}

/* =========================================================
   DIRECTORY TABLE
   ========================================================= */

export function SalaryGradeDirectoryTable({
  records,
  loading,
  selectedRecordId,
  onView,
  onRequestStatusChange,
}: SalaryGradeDirectoryTableProps) {
  const [
    page,
    setPage,
  ] =
    useState(1);

  const pageCount =
    Math.max(
      1,
      Math.ceil(
        records.length /
          PAGE_SIZE,
      ),
    );

  /* =========================================================
     RESET PAGE WHEN RECORDS CHANGE
     ========================================================= */

  useEffect(() => {
    setPage(
      1,
    );
  }, [
    records,
  ]);

  useEffect(() => {
    if (
      page >
      pageCount
    ) {
      setPage(
        pageCount,
      );
    }
  }, [
    page,
    pageCount,
  ]);

  /* =========================================================
     PAGINATED RECORDS
     ========================================================= */

  const visibleRecords =
    useMemo(
      () => {
        const start =
          (page -
            1) *
          PAGE_SIZE;

        return records.slice(
          start,
          start +
            PAGE_SIZE,
        );
      },
      [
        page,
        records,
      ],
    );

  const startRecord =
    records.length ===
    0
      ? 0
      : (page -
            1) *
          PAGE_SIZE +
        1;

  const endRecord =
    Math.min(
      page *
        PAGE_SIZE,
      records.length,
    );

  return (
    <div
      className={`${styles.directory} overflow-hidden rounded-lg border border-border/80 bg-card shadow-sm`}
    >
      <div
        data-slot="table-container"
        className="w-full overflow-x-auto"
      >
        <Table>

          {/* ===================================================
              HEADER
              =================================================== */}

          <TableHeader>
            <TableRow className="border-b border-border/80 bg-muted/35 hover:bg-muted/35">

              <TableHead className="w-[18%] px-6">
                Grade
              </TableHead>

              <TableHead className="w-[28%] px-4">
                Deployment
              </TableHead>

              <TableHead className="w-[32%] px-4">
                Designation
              </TableHead>

              <TableHead className="w-[17%] px-4">
                Status
              </TableHead>

              <TableHead className="w-[5%] px-4">
                <span className="sr-only">
                  Actions
                </span>
              </TableHead>

            </TableRow>
          </TableHeader>

          {/* ===================================================
              BODY
              =================================================== */}

          <TableBody>

            {/* LOADING */}

            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={
                    5
                  }
                  className="py-14 text-center"
                >
                  <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">

                    <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />

                    <span>
                      Loading
                      records...
                    </span>

                  </div>
                </TableCell>
              </TableRow>
            ) : visibleRecords.length ===
              0 ? (

              /* EMPTY */

              <TableRow>
                <TableCell
                  colSpan={
                    5
                  }
                  className="py-14 text-center"
                >
                  <div className="space-y-1">

                    <p className="text-sm font-semibold text-foreground">
                      No Salary
                      &amp; Grade
                      configurations
                      found.
                    </p>

                    <p className="text-xs text-muted-foreground">
                      No records
                      match the
                      selected
                      filters.
                    </p>

                  </div>
                </TableCell>
              </TableRow>
            ) : (

              /* ROWS */

              visibleRecords.map(
                (
                  record,
                ) => {
                  const selected =
                    selectedRecordId ===
                    record.salaryGradeId;

                  return (
                    <TableRow
                      key={
                        record.salaryGradeId
                      }
                      role="button"
                      tabIndex={
                        0
                      }
                      data-state={
                        selected
                          ? "selected"
                          : undefined
                      }
                      className={`cursor-pointer select-none border-b border-border/60 transition-colors hover:bg-muted/30 ${
                        selected
                          ? "bg-primary/10 hover:bg-primary/15"
                          : ""
                      }`}
                      onClick={() => {
                        onView(
                          record,
                        );
                      }}
                      onKeyDown={(
                        event,
                      ) => {
                        if (
                          event.key ===
                            "Enter" ||
                          event.key ===
                            " "
                        ) {
                          event.preventDefault();

                          onView(
                            record,
                          );
                        }
                      }}
                    >

                      {/* GRADE */}

                      <TableCell className="px-6 py-4">

                        <span className="text-sm font-semibold text-foreground">
                          {
                            record.gradeCode
                          }
                        </span>

                      </TableCell>

                      {/* DEPLOYMENT */}

                      <TableCell className="px-4 py-4">

                        <span
                          className={`text-sm ${deploymentColour(
                            record.deploymentCode,
                          )}`}
                        >
                          {
                            record.deploymentName
                          }
                        </span>

                      </TableCell>

                      {/* DESIGNATION */}

                      <TableCell className="px-4 py-4">

                        <span className="text-sm text-foreground">
                          {
                            record.designationName
                          }
                        </span>

                      </TableCell>

                      {/* STATUS */}

                      <TableCell className="px-4 py-4">

                        <SalaryGradeStatusBadge
                          active={
                            record.isActive
                          }
                        />

                      </TableCell>

                      {/* ACTIONS */}

                      <TableCell
                        className="px-4 py-4 text-right"
                        onClick={(
                          event,
                        ) => {
                          event.stopPropagation();
                        }}
                        onKeyDown={(
                          event,
                        ) => {
                          event.stopPropagation();
                        }}
                      >
                        <DropdownMenu>

                          <DropdownMenuTrigger
                            asChild
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 rounded-md"
                              aria-label={`Actions for ${record.gradeCode}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>

                          <DropdownMenuContent
                            align="end"
                            className="w-52"
                          >

                            {/* VIEW FULL DETAILS */}

                            <DropdownMenuItem
                              className="cursor-pointer gap-2"
                              onSelect={() => {
                                onView(
                                  record,
                                );
                              }}
                            >
                              <Eye className="size-4" />

                              View Full
                              Details
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            {/* ACTIVE / INACTIVE */}

                            <DropdownMenuItem
                              className={`cursor-pointer gap-2 ${
                                record.isActive
                                  ? "text-red-600 focus:text-red-600"
                                  : "text-emerald-700 focus:text-emerald-700"
                              }`}
                              onSelect={() => {
                                onRequestStatusChange(
                                  record,
                                );
                              }}
                            >
                              {record.isActive ? (
                                <PowerOff className="size-4" />
                              ) : (
                                <Power className="size-4" />
                              )}

                              {record.isActive
                                ? "Change to Inactive"
                                : "Change to Active"}
                            </DropdownMenuItem>

                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>

                    </TableRow>
                  );
                },
              )
            )}

          </TableBody>
        </Table>
      </div>

      {/* =====================================================
          PAGINATION
          ===================================================== */}

      {!loading &&
        records.length >
          0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-6 py-3 text-xs text-muted-foreground sm:flex-row">

            <span>
              Showing{" "}

              <strong className="font-semibold text-foreground">
                {
                  startRecord
                }
                –
                {
                  endRecord
                }
              </strong>

              {" "}of{" "}

              <strong className="font-semibold text-foreground">
                {
                  records.length
                }
              </strong>

              {" "}records
            </span>

            <div className="flex items-center gap-2">

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8"
                disabled={
                  page <=
                  1
                }
                onClick={() => {
                  setPage(
                    (
                      current,
                    ) =>
                      Math.max(
                        1,
                        current -
                          1,
                      ),
                  );
                }}
              >
                <ChevronLeft className="mr-1 size-3.5" />

                Prev
              </Button>

              <span className="px-2 font-medium text-foreground">
                Page{" "}
                {page} of{" "}
                {
                  pageCount
                }
              </span>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8"
                disabled={
                  page >=
                  pageCount
                }
                onClick={() => {
                  setPage(
                    (
                      current,
                    ) =>
                      Math.min(
                        pageCount,
                        current +
                          1,
                      ),
                  );
                }}
              >
                Next

                <ChevronRight className="ml-1 size-3.5" />
              </Button>

            </div>

          </div>
        )}

    </div>
  );
}