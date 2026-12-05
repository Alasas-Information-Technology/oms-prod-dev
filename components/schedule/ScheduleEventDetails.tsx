
"use client";

import { AdaptiveDialog } from "@/components/ui/adaptive-dialog";
import { CalendarDays, Clock3, MapPin, Pencil, Trash2, UsersRound, X } from "lucide-react";
import { formatDay, fromDateKey, timeLabel, type ScheduleEvent } from "@/lib/schedule";
import { ScheduleCategoryTag } from "./ScheduleCategoryTag";

type Props = {
  event: ScheduleEvent;
  onClose: () => void;
  onEdit: (event: ScheduleEvent) => void;
  onDelete: (id: string, anchor?: HTMLElement) => void;
};

export function ScheduleEventDetails({ event, onClose, onEdit, onDelete }: Props) {
  return (
    <AdaptiveDialog open showCloseButton={false} onClose={onClose} label={`${event.title} details`} className="absolute right-3 top-24 z-30 w-[min(355px,calc(100%-1.5rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:right-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-base font-bold text-[#252d55]">{event.title}</h3>
          <div className="mt-2"><ScheduleCategoryTag category={event.category} /></div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close event details" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button>
      </div>
      <div className="mt-5 space-y-3 text-sm text-slate-700">
        <div className="flex gap-3"><CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" /><span>{formatDay(fromDateKey(event.date))}</span></div>
        <div className="flex gap-3"><Clock3 className="mt-0.5 size-4 shrink-0 text-slate-400" /><span>{timeLabel(event.startTime)} – {timeLabel(event.endTime)}</span></div>
        {event.location && <div className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" /><span className="break-words">{event.location}</span></div>}
        {event.attendees && <div className="flex gap-3"><UsersRound className="mt-0.5 size-4 shrink-0 text-slate-400" /><span className="break-words">{event.attendees}</span></div>}
        {event.notes && <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">{event.notes}</p>}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onEdit(event)} className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100"><Pencil className="size-3.5" /> Edit</button>
        <button type="button" onClick={(eventClick) => onDelete(event.id, eventClick.currentTarget)} className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100"><Trash2 className="size-3.5" /> Delete</button>
      </div>
    </AdaptiveDialog>
  );
}
