
"use client";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  type AttendanceFilter,
  type AttendanceTab,
} from "@/lib/attendance";

import { useAttendance } from "@/hooks/use-attendance_try";

import { AttendanceHeader } from "./AttendanceHeader";
import { AttendanceKpis } from "./AttendanceKpis";
import { AttendanceMiniCalendar } from "./AttendanceMiniCalendar";
import { AttendanceQuickActions } from "./AttendanceQuickActions";
import { AttendanceLiveStatus } from "./AttendanceLiveStatus";
import { AttendanceFilters } from "./AttendanceFilters";
import { AttendanceLogTable } from "./AttendanceLogTable";
import { AttendanceReportsView } from "./AttendanceReportsView";
import { AttendanceEntryDialog } from "./AttendanceEntryDialog";
import { AttendanceRegularizationDialog } from "./AttendanceRegularizationDialog";
import { AttendanceCorrectionHistory } from "./AttendanceCorrectionHistory";

export function AttendanceWorkspace() {
  const attendance = useAttendance();

  const activeKpi =
    attendance.statusFilter === "all"
      ? ""
      : attendance.statusFilter;

  function selectKpi(key: string) {
    if (key === "hours") {
      attendance.setTab("reports");
      return;
    }

    attendance.setTab("mine");

    attendance.setStatusFilter(
      activeKpi === key
        ? "all"
        : (key as AttendanceFilter)
    );

    attendance.setSelectedDate(null);
  }

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Attendance",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full min-w-0 space-y-5 px-4 py-5 sm:px-6">
        <AttendanceHeader
          onExport={
            attendance.tab === "mine"
              ? attendance.exportFiltered
              : attendance.exportMonth
          }
          onLog={attendance.openCreate}
          disabled={
            !attendance.ready ||
            attendance.busy
          }
        />

        {!attendance.ready ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-sm text-slate-500">
            Loading attendance...
          </div>
        ) : attendance.loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-5 text-sm text-rose-700"
          >
            {attendance.loadError}
          </div>
        ) : (
          <>
            <AttendanceKpis
              records={
                attendance.monthlyRecords
              }
              active={activeKpi}
              onSelect={selectKpi}
            />

            <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[270px_minmax(0,1fr)]">
              <aside className="min-w-0 space-y-4">
                <AttendanceMiniCalendar
                  month={
                    attendance.month
                  }
                  selectedDate={
                    attendance.selectedDate
                  }
                  records={
                    attendance.records
                  }
                  onMonthChange={
                    attendance.changeMonth
                  }
                  onDayClick={
                    attendance.chooseDay
                  }
                />

                <AttendanceQuickActions
                  canCheckIn={
                    !attendance.activeRecord &&
                    !attendance.busy
                  }
                  canCheckOut={
                    Boolean(
                      attendance.activeRecord
                    ) && !attendance.busy
                  }
                  canContinuePrevious={
                    attendance.canContinuePrevious
                  }
                  usePreviousWorkDate={
                    attendance.usePreviousWorkDate
                  }
                  onUsePreviousWorkDate={
                    attendance.setUsePreviousWorkDate
                  }
                  onCheckIn={
                    attendance.clockIn
                  }
                  onCheckOut={
                    attendance.clockOut
                  }
                />
              </aside>

              <div className="min-w-0 space-y-4">
                {attendance.tab === "mine" && (
                  <AttendanceLiveStatus
                    todayRecord={
                      attendance.todayRecord
                    }
                    activeRecord={
                      attendance.activeRecord
                    }
                    elapsedSeconds={
                      attendance.elapsedSeconds
                    }
                    workMode={
                      attendance.workMode
                    }
                    onWorkModeChange={
                      attendance.setWorkMode
                    }
                    onClockIn={
                      attendance.clockIn
                    }
                    onClockOut={
                      attendance.clockOut
                    }
                  />
                )}

                <Tabs
                  value={attendance.tab}
                  onValueChange={(value) =>
                    attendance.setTab(
                      value as AttendanceTab
                    )
                  }
                  className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <TabsList className="flex h-auto w-full items-center justify-start gap-2 rounded-none border-b border-slate-100 bg-transparent p-2 sm:px-4">
                    <TabsTrigger
                      value="mine"
                      className="rounded-lg px-4 py-2.5 text-sm"
                    >
                      My Attendance
                    </TabsTrigger>

                    <TabsTrigger
                      value="reports"
                      className="rounded-lg px-4 py-2.5 text-sm"
                    >
                      Attendance Reports
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent
                    value="mine"
                    className="mt-0 min-w-0 space-y-4 p-3 sm:p-4"
                  >
                    <AttendanceFilters
                      month={
                        attendance.month
                      }
                      selectedDate={
                        attendance.selectedDate
                      }
                      status={
                        attendance.statusFilter
                      }
                      query={
                        attendance.query
                      }
                      onMonthChange={
                        attendance.changeMonth
                      }
                      onClearDate={() =>
                        attendance.setSelectedDate(
                          null
                        )
                      }
                      onStatusChange={
                        attendance.setStatusFilter
                      }
                      onQueryChange={
                        attendance.setQuery
                      }
                    />

                    <AttendanceLogTable
                      records={
                        attendance.filteredRecords
                      }
                      corrections={
                        attendance.corrections
                      }
                      today={
                        attendance.activeRecord?.date ??
                        attendance.today
                      }
                      onRequestCorrection={
                        attendance.openCorrection
                      }
                    />

                    <AttendanceCorrectionHistory
                      corrections={
                        attendance.corrections
                      }
                    />
                  </TabsContent>

                  <TabsContent
                    value="reports"
                    className="mt-0 min-w-0"
                  >
                    <AttendanceReportsView
                      month={
                        attendance.month
                      }
                      records={
                        attendance.monthlyRecords
                      }
                      onMonthChange={
                        attendance.changeMonth
                      }
                      onExport={
                        attendance.exportMonth
                      }
                    />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </>
        )}
      </div>

      <AttendanceEntryDialog
        open={attendance.dialogOpen}
        onOpenChange={
          attendance.setDialogOpen
        }
        editing={null}
        initialDate={
          attendance.selectedDate ??
          attendance.today
        }
        workMode={
          attendance.workMode
        }
        onSave={
          attendance.saveEntry
        }
      />

      <AttendanceRegularizationDialog
        record={
          attendance.correctionRecord
        }
        today={
          attendance.today
        }
        corrections={
          attendance.corrections
        }
        onClose={() =>
          attendance.setCorrectionRecord(
            null
          )
        }
        onSubmit={
          attendance.submitCorrection
        }
      />
    </div>
  );
}
