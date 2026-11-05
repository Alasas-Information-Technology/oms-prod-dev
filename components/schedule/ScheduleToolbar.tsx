
"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { scheduleHeading, type ScheduleView } from "@/lib/schedule";

type Props = {
  focusDate: Date;
  view: ScheduleView;
  onViewChange: (view: ScheduleView) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
};

export function ScheduleToolbar({ focusDate, view, onViewChange, onPrevious, onNext, onToday }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-blue-50 via-white to-indigo-50 px-4 py-4 sm:px-5">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <h2 className="text-lg font-bold tracking-tight text-[#252d55] sm:text-xl">{scheduleHeading(view, focusDate)}</h2>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onToday} className="mr-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#252d55] shadow-sm hover:bg-blue-50">Today</button>
          <button type="button" aria-label="Previous period" onClick={onPrevious} className="rounded-full bg-white p-2 text-[#252d55] shadow-sm hover:bg-blue-50"><ChevronLeft className="size-4" /></button>
          <button type="button" aria-label="Next period" onClick={onNext} className="rounded-full bg-white p-2 text-[#252d55] shadow-sm hover:bg-blue-50"><ChevronRight className="size-4" /></button>
        </div>
      </div>
      <Tabs value={view} onValueChange={(next) => onViewChange(next as ScheduleView)}>
        <TabsList className="grid grid-cols-3 rounded-xl bg-slate-100/80 p-1">
          <TabsTrigger value="day" className="rounded-lg px-4 text-xs">Day</TabsTrigger>
          <TabsTrigger value="week" className="rounded-lg px-4 text-xs">Week</TabsTrigger>
          <TabsTrigger value="month" className="rounded-lg px-4 text-xs">Month</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}

