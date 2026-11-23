
"use client";

import {
  useRef,
  useState,
  type ReactNode,
} from "react";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  formatReportDate,
  type GeneratedWorkReport,
  type WorkReportReview,
  type WorkReportRow,
} from "@/lib/work-reports-preview";

import { WorkReportTable } from "./WorkReportTable";

type Props = {
  reports: GeneratedWorkReport[];
  activeId: string;
  onActiveChange: (id: string) => void;
  onClose: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onOpenDetails: (row: WorkReportRow) => void;
  reviews: Record<string, WorkReportReview>;
  activeRowKey?: string | null;
  actions?: ReactNode;
};

export function WorkReportTabs({
  reports,
  activeId,
  onActiveChange,
  onClose,
  onRename,
  onOpenDetails,
  reviews,
  activeRowKey,
  actions,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const cancelRenameRef = useRef(false);

  function startRename(report: GeneratedWorkReport) {
    cancelRenameRef.current = false;
    setEditingId(report.id);
    setDraftTitle(report.title);
  }

  function finishRename(id: string) {
    if (!cancelRenameRef.current) {
      const title = draftTitle
        .trim()
        .replace(/[\\\/:*?\[\]]/g, "-")
        .replace(/^'+|'+$/g, "")
        .trim()
        .slice(0, 31);

      if (title) {
        onRename(id, title);
      }
    }

    cancelRenameRef.current = false;
    setEditingId(null);
  }

  return (
    <Tabs
      value={activeId}
      onValueChange={onActiveChange}
      className="min-w-0 gap-3"
    >
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-slate-200">
        <div className="min-w-[180px] flex-1 overflow-x-auto">
          <TabsList
            className="!flex !h-auto !w-max !min-w-full !items-end !justify-start !gap-0 !overflow-visible !rounded-none !border-0 !bg-transparent !p-0"
          >
            {reports.map((report) => {
              const active = report.id === activeId;

              return (
                <div
                  key={report.id}
                  className={`
                    group relative flex h-10 shrink-0 items-center
                    transition-colors
                    ${
                      active
                        ? "z-10 -mb-px rounded-t-xl border border-slate-200 border-b-white bg-white"
                        : "border border-transparent bg-transparent hover:bg-slate-50"
                    }
                  `}
                >
                  {editingId === report.id ? (
                    <Input
                      autoFocus
                      aria-label={`Rename ${report.title}`}
                      value={draftTitle}
                      maxLength={31}
                      inputSize="sm"
                      onFocus={(event) =>
                        event.currentTarget.select()
                      }
                      onChange={(event) =>
                        setDraftTitle(event.target.value)
                      }
                      onBlur={() =>
                        finishRename(report.id)
                      }
                      onKeyDown={(event) => {
                        event.stopPropagation();

                        if (event.key === "Enter") {
                          event.preventDefault();
                          event.currentTarget.blur();
                        }

                        if (event.key === "Escape") {
                          event.preventDefault();
                          cancelRenameRef.current = true;
                          event.currentTarget.blur();
                        }
                      }}
                      className="mx-2 h-7 w-[150px] border-blue-400 bg-white px-2 text-xs font-medium text-slate-800"
                    />
                  ) : (
                    <TabsTrigger
                      value={report.id}
                      title="Double-click to rename"
                      onDoubleClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        startRename(report);
                      }}
                      className={`
                        !h-full !min-w-[85px] !rounded-none
                        !border-0 !bg-transparent
                        !px-4 !py-2
                        !text-xs !font-medium
                        !text-slate-600
                        !shadow-none
                        after:!hidden
                        hover:!text-[#252d55]
                        data-[state=active]:!bg-transparent
                        data-[state=active]:!font-semibold
                        data-[state=active]:!text-[#252d55]
                      `}
                    >
                      <span className="max-w-[150px] truncate">
                        {report.title}
                      </span>
                    </TabsTrigger>
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={editingId === report.id}
                    aria-label={`Close ${report.title}`}
                    title={`Close ${report.title}`}
                    className={`
                      mr-1 size-6 shrink-0 rounded-md
                      text-slate-400
                      hover:bg-slate-100 hover:text-rose-600
                      ${
                        active
                          ? "opacity-70"
                          : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                      }
                    `}
                    onClick={(event) => {
                      event.stopPropagation();
                      onClose(report.id);
                    }}
                  >
                    <X className="size-3" />
                  </Button>

                  {!active && (
                    <span className="pointer-events-none absolute -right-px top-3 h-4 w-px bg-slate-300" />
                  )}
                </div>
              );
            })}
          </TabsList>
        </div>

        {actions && (
          <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-2 pb-1.5">
            {actions}
          </div>
        )}
      </div>

      {reports.map((report) => (
        <TabsContent
          key={report.id}
          value={report.id}
          className="space-y-3 pt-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <h2 className="text-base font-semibold text-[#252d55]">
                {report.title}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {report.rows.length} daily records ·{" "}
                {report.filters.vendor === "ALL"
                  ? "All Vendors"
                  : report.filters.vendor}
                {report.filters.employeeIds.length
                  ? ` · ${report.filters.employeeIds.length} selected employees`
                  : " · All Employees"}
              </p>
            </div>

            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
              {formatReportDate(report.filters.fromDate)} –{" "}
              {formatReportDate(report.filters.toDate)}
            </span>
          </div>

          <WorkReportTable
            rows={report.rows}
            reviews={reviews}
            onOpen={onOpenDetails}
            activeRowKey={activeRowKey}
          />
        </TabsContent>
      ))}
    </Tabs>
  );
}
