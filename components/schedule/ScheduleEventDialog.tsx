
"use client";

import * as React from "react";
import { CalendarPlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  SCHEDULE_CATEGORIES,
  FIRST_HOUR,
  LAST_HOUR,
  minutesOfTime,
  timeFromMinutes,
  type ScheduleEvent,
  type ScheduleEventInput,
  type ScheduleCategory,
} from "@/lib/schedule";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: ScheduleEvent | null;
  initialDate: string;
  initialStartTime: string;
  onSave: (input: ScheduleEventInput) => boolean;
};

function blankForm(date: string, start: string): ScheduleEventInput {
  const startMinutes = minutesOfTime(start);
  return {
    title: "",
    category: "meeting",
    date,
    startTime: start,
    endTime: timeFromMinutes(Math.min(startMinutes + 60, LAST_HOUR * 60)),
    location: "",
    attendees: "",
    notes: "",
  };
}

export function ScheduleEventDialog({ open, onOpenChange, editing, initialDate, initialStartTime, onSave }: Props) {
  const [form, setForm] = React.useState<ScheduleEventInput>(() => blankForm(initialDate, initialStartTime));
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    setForm(editing ? {
      title: editing.title,
      category: editing.category,
      date: editing.date,
      startTime: editing.startTime,
      endTime: editing.endTime,
      location: editing.location,
      attendees: editing.attendees,
      notes: editing.notes,
    } : blankForm(initialDate, initialStartTime));
    setError("");
  }, [open, editing, initialDate, initialStartTime]);

  function update<K extends keyof ScheduleEventInput>(field: K, value: ScheduleEventInput[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!form.title.trim()) {
      setError("Enter an event title.");
      return;
    }
    if (!form.date) {
      setError("Choose a date.");
      return;
    }
    const start = minutesOfTime(form.startTime);
    const end = minutesOfTime(form.endTime);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < FIRST_HOUR * 60 || end > LAST_HOUR * 60 || end <= start) {
      setError("Choose a start and end time between 6:00 AM and 10:00 PM.");
      return;
    }
    onSave(form);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#252d55]"><CalendarPlus2 className="size-5 text-blue-600" />{editing ? "Edit Schedule" : "Create Schedule"}</DialogTitle>
          <DialogDescription>{editing ? "Update event details." : "Add a new event to your calendar."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="schedule-title">Title</Label>
            <Input id="schedule-title" maxLength={100} required value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="e.g. Project review" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="schedule-category">Category</Label>
            <select id="schedule-category" value={form.category} onChange={(event) => update("category", event.target.value as ScheduleCategory)} className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm">
              {SCHEDULE_CATEGORIES.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="schedule-date">Date</Label>
            <Input id="schedule-date" type="date" required value={form.date} onChange={(event) => update("date", event.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="schedule-start">Start Time</Label><Input id="schedule-start" type="time" min="06:00" max="21:59" required value={form.startTime} onChange={(event) => update("startTime", event.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="schedule-end">End Time</Label><Input id="schedule-end" type="time" min="06:01" max="22:00" required value={form.endTime} onChange={(event) => update("endTime", event.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="schedule-location">Location or Link</Label><Input id="schedule-location" maxLength={200} value={form.location} onChange={(event) => update("location", event.target.value)} placeholder="Meeting room or online link" /></div>
          <div className="space-y-1.5"><Label htmlFor="schedule-attendees">Participants</Label><Input id="schedule-attendees" maxLength={200} value={form.attendees} onChange={(event) => update("attendees", event.target.value)} placeholder="Names or teams" /></div>
          <div className="space-y-1.5"><Label htmlFor="schedule-notes">Notes</Label><Textarea id="schedule-notes" rows={3} maxLength={1000} value={form.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Add optional details" /></div>
          {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">{editing ? "Save Changes" : "Create Event"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
