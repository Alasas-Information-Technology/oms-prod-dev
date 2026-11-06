
"use client";

import { CalendarDays, Plus } from "lucide-react";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { useSchedule } from "@/hooks/use-schedule";
import { ScheduleSidebar } from "./ScheduleSidebar";
import { ScheduleToolbar } from "./ScheduleToolbar";
import { ScheduleTimeGrid } from "./ScheduleTimeGrid";
import { ScheduleMonthGrid } from "./ScheduleMonthGrid";
import { ScheduleEventDetails } from "./ScheduleEventDetails";
import { ScheduleEventDialog } from "./ScheduleEventDialog";

export function ScheduleWorkspace() {
  const schedule = useSchedule();

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">
      <PageBarBreadcrumbs crumbs={[{ label: "Schedule", isCurrent: true }]} />
      <div className="w-full min-w-0 space-y-5 px-4 py-5 sm:px-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><CalendarDays className="size-6" /></div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#252d55]">Schedule</h1>
              <p className="mt-1 text-sm text-slate-500">Your shifts, meetings, training and company events in one place.</p>
            </div>
          </div>
          <button type="button" disabled={!schedule.ready} onClick={() => schedule.openCreate()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"><Plus className="size-4" /> Create Schedule</button>
        </header>

        {!schedule.ready ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">Loading schedule...</div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[255px_minmax(0,1fr)]">
            <ScheduleSidebar
              focusDate={schedule.focusDate}
              events={schedule.events}
              enabledCategories={schedule.categories}
              onDateChange={schedule.chooseDate}
              onToggleCategory={schedule.toggleCategory}
              onCreate={() => schedule.openCreate()}
              onEventClick={(event) => schedule.setSelectedId(event.id)}
            />
            <section className="relative min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <ScheduleToolbar
                focusDate={schedule.focusDate}
                view={schedule.view}
                onViewChange={schedule.setView}
                onPrevious={() => schedule.navigate(-1)}
                onNext={() => schedule.navigate(1)}
                onToday={schedule.goToday}
              />
              {schedule.view === "month" ? (
                <ScheduleMonthGrid
                  focusDate={schedule.focusDate}
                  events={schedule.visibleEvents}
                  onSelectEvent={(event) => schedule.setSelectedId(event.id)}
                  onOpenDay={(date) => { schedule.chooseDate(date); schedule.setView("day"); }}
                  onCreate={(date) => schedule.openCreate(date)}
                />
              ) : (
                <ScheduleTimeGrid
                  focusDate={schedule.focusDate}
                  view={schedule.view}
                  events={schedule.visibleEvents}
                  selectedId={schedule.selectedId}
                  onSelectEvent={(event) => schedule.setSelectedId(event.id)}
                  onCreate={(date, time) => schedule.openCreate(date, time)}
                />
              )}
              {schedule.selectedEvent && (
                <ScheduleEventDetails
                  event={schedule.selectedEvent}
                  onClose={() => schedule.setSelectedId(null)}
                  onEdit={schedule.openEdit}
                  onDelete={schedule.deleteEvent}
                />
              )}
            </section>
          </div>
        )}
      </div>
      <ScheduleEventDialog
        open={schedule.dialogOpen}
        onOpenChange={schedule.setDialogOpen}
        editing={schedule.editing}
        initialDate={schedule.draftDate}
        initialStartTime={schedule.draftStartTime}
        onSave={schedule.saveEvent}
      />
    </div>
  );
}
