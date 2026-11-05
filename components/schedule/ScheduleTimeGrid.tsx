
"use client";

import { Clock3, Plus } from "lucide-react";
import {
  FIRST_HOUR,
  LAST_HOUR,
  HOUR_HEIGHT,
  addDays,
  dateKey,
  minutesOfTime,
  startOfWeek,
  timeFromMinutes,
  timeLabel,
  type ScheduleEvent,
  type ScheduleView,
} from "@/lib/schedule";
import { ScheduleEventChip } from "./ScheduleEventChip";

type Props = {
  focusDate: Date;
  view: Extract<ScheduleView, "day" | "week">;
  events: ScheduleEvent[];
  selectedId: string | null;
  onSelectEvent: (event: ScheduleEvent) => void;
  onCreate: (date: string, start: string) => void;
};

const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR }, (_, index) => FIRST_HOUR + index);
const GRID_HEIGHT = (LAST_HOUR - FIRST_HOUR) * HOUR_HEIGHT;

type Positioned = { event: ScheduleEvent; lane: number; laneCount: number };

function placeEvents(events: ScheduleEvent[]): Positioned[] {
  const sorted = [...events].sort((a, b) => minutesOfTime(a.startTime) - minutesOfTime(b.startTime));
  const result: Positioned[] = [];
  let cluster: ScheduleEvent[] = [];
  let clusterEnd = -1;

  function flush() {
    if (!cluster.length) return;
    const lanes: number[] = [];
    const positioned = cluster.map((event) => {
      const start = minutesOfTime(event.startTime);
      const end = minutesOfTime(event.endTime);
      let lane = lanes.findIndex((laneEnd) => laneEnd <= start);
      if (lane < 0) {
        lane = lanes.length;
        lanes.push(end);
      } else {
        lanes[lane] = end;
      }
      return { event, lane };
    });
    const laneCount = Math.max(1, lanes.length);
    result.push(...positioned.map((item) => ({ ...item, laneCount })));
    cluster = [];
    clusterEnd = -1;
  }

  for (const event of sorted) {
    const start = minutesOfTime(event.startTime);
    const end = minutesOfTime(event.endTime);
    if (cluster.length && start >= clusterEnd) flush();
    cluster.push(event);
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return result;
}

export function ScheduleTimeGrid({ focusDate, view, events, selectedId, onSelectEvent, onCreate }: Props) {
  const days = view === "day"
    ? [focusDate]
    : Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(focusDate), index));
  const todayKey = dateKey(new Date());
  const columns = `66px repeat(${days.length}, minmax(0,1fr))`;

  return (
    <div className="min-w-0 overflow-x-auto rounded-b-2xl bg-white">
      <div className={view === "day" ? "min-w-[420px]" : "min-w-[850px]"}>
        <div className="grid border-b border-slate-200 bg-slate-50/80" style={{ gridTemplateColumns: columns }}>
          <div className="flex items-center justify-center border-r border-slate-200 text-xs text-slate-400"><Clock3 className="size-4" /></div>
          {days.map((date) => {
            const today = dateKey(date) === todayKey;
            return (
              <div key={dateKey(date)} className={`flex flex-col items-center justify-center gap-0.5 border-r border-slate-100 px-1 py-3 ${today ? "bg-blue-600 text-white" : "text-slate-600"}`}>
                <span className="text-[11px] font-semibold">{date.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                <span className="text-xl font-bold">{date.getDate()}</span>
              </div>
            );
          })}
        </div>
        <div className="grid" style={{ gridTemplateColumns: columns, height: GRID_HEIGHT }}>
          <div className="relative border-r border-slate-200 bg-white">
            {HOURS.map((hour) => (
              <div key={hour} className="absolute right-2 text-[10px] font-medium text-slate-400" style={{ top: (hour - FIRST_HOUR) * HOUR_HEIGHT - 7 }}>
                {timeLabel(timeFromMinutes(hour * 60))}
              </div>
            ))}
          </div>
          {days.map((day) => {
            const key = dateKey(day);
            const today = key === todayKey;
            const dayEvents = placeEvents(events.filter((event) => event.date === key));
            return (
              <div key={key} className={`relative border-r border-slate-100 ${today ? "bg-blue-50/40" : "bg-white"}`}>
                {HOURS.map((hour) => (
                  <button
                    type="button"
                    key={hour}
                    title={`Create event at ${timeLabel(timeFromMinutes(hour * 60))}`}
                    aria-label={`Add event on ${day.toDateString()} at ${timeLabel(timeFromMinutes(hour * 60))}`}
                    onClick={() => onCreate(key, timeFromMinutes(hour * 60))}
                    className="absolute inset-x-0 flex items-start justify-end border-t border-slate-100 pr-1 pt-1 text-transparent hover:bg-blue-50/80 hover:text-blue-400 focus-visible:text-blue-600"
                    style={{ top: (hour - FIRST_HOUR) * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                  >
                    <Plus className="size-3.5" />
                  </button>
                ))}
                {dayEvents.map(({ event, lane, laneCount }) => {
                  const start = Math.max(minutesOfTime(event.startTime), FIRST_HOUR * 60);
                  const end = Math.min(minutesOfTime(event.endTime), LAST_HOUR * 60);
                  const top = ((start - FIRST_HOUR * 60) / 60) * HOUR_HEIGHT + 2;
                  const height = Math.max(24, ((end - start) / 60) * HOUR_HEIGHT - 4);
                  const width = 100 / laneCount;
                  return (
                    <ScheduleEventChip
                      key={event.id}
                      event={event}
                      selected={selectedId === event.id}
                      onClick={onSelectEvent}
                      style={{ top, height, left: `calc(${lane * width}% + 2px)`, width: `calc(${width}% - 4px)` }}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
