
"use client";

import { useConfirm } from "@/hooks/use-confirm";
import * as React from "react";
import { toast } from "@/components/ui/sonner";
import {
  SCHEDULE_CATEGORIES,
  FIRST_HOUR,
  LAST_HOUR,
  addDays,
  dateKey,
  minutesOfTime,
  readScheduleEvents,
  writeScheduleEvents,
  type ScheduleCategory,
  type ScheduleEvent,
  type ScheduleEventInput,
  type ScheduleView,
} from "@/lib/schedule";

export function useSchedule() {
  const confirm = useConfirm();
  const [ready, setReady] = React.useState(false);
  const [focusDate, setFocusDate] = React.useState(() => new Date());
  const [view, setView] = React.useState<ScheduleView>("week");
  const [events, setEvents] = React.useState<ScheduleEvent[]>([]);
  const [categories, setCategories] = React.useState<ScheduleCategory[]>(
    SCHEDULE_CATEGORIES.map((category) => category.value)
  );
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ScheduleEvent | null>(null);
  const [draftDate, setDraftDate] = React.useState(() => dateKey(new Date()));
  const [draftStartTime, setDraftStartTime] = React.useState("09:00");

  React.useEffect(() => {
    setEvents(readScheduleEvents());
    setReady(true);
  }, []);

  const visibleEvents = React.useMemo(
    () => events.filter((event) => categories.includes(event.category)),
    [events, categories]
  );

  const selectedEvent = React.useMemo(
    () => events.find((event) => event.id === selectedId) ?? null,
    [events, selectedId]
  );

  function persist(nextEvents: ScheduleEvent[]): boolean {
    try {
      writeScheduleEvents(nextEvents);
      setEvents(nextEvents);
      return true;
    } catch (error) {
      console.error("Unable to save schedule", error);
      toast.error("Unable to save changes. Please try again.");
      return false;
    }
  }

  function navigate(direction: -1 | 1) {
    setSelectedId(null);
    if (view === "day") {
      setFocusDate((current) => addDays(current, direction));
    } else if (view === "week") {
      setFocusDate((current) => addDays(current, direction * 7));
    } else {
      setFocusDate((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
    }
  }

  function goToday() {
    setFocusDate(new Date());
    setSelectedId(null);
  }

  function chooseDate(date: Date) {
    setFocusDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()));
    setSelectedId(null);
  }

  function openCreate(date = dateKey(focusDate), startTime = "09:00") {
    setEditing(null);
    setDraftDate(date);
    setDraftStartTime(startTime);
    setSelectedId(null);
    setDialogOpen(true);
  }

  function openEdit(event: ScheduleEvent) {
    setEditing(event);
    setDraftDate(event.date);
    setDraftStartTime(event.startTime);
    setDialogOpen(true);
  }

  function toggleCategory(category: ScheduleCategory) {
    setCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category]
    );
  }

  function saveEvent(input: ScheduleEventInput): boolean {
    const title = input.title.trim();
    const start = minutesOfTime(input.startTime);
    const end = minutesOfTime(input.endTime);
    const [year, month, day] = input.date.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);
    if (!title || dateKey(parsed) !== input.date) {
      toast.error("Enter a title and valid date.");
      return false;
    }
    if (
      !Number.isFinite(start) || !Number.isFinite(end) ||
      start < FIRST_HOUR * 60 || end > LAST_HOUR * 60 || end <= start
    ) {
      toast.error("Choose a time between 6:00 AM and 10:00 PM, with the end after the start.");
      return false;
    }
    const now = new Date().toISOString();
    const cleanInput = {
      ...input,
      title,
      location: input.location.trim(),
      attendees: input.attendees.trim(),
      notes: input.notes.trim(),
    };
    const nextEvent: ScheduleEvent = editing
      ? { ...editing, ...cleanInput, updatedAt: now }
      : { ...cleanInput, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
    const next = editing
      ? events.map((event) => event.id === editing.id ? nextEvent : event)
      : [...events, nextEvent];
    if (!persist(next)) return false;
    setFocusDate(new Date(year, month - 1, day));
    setSelectedId(nextEvent.id);
    setDialogOpen(false);
    setEditing(null);
    toast.success(editing ? "Schedule updated." : "Schedule created.");
    return true;
  }

  function deleteEvent(id: string, anchor?: HTMLElement) {
    const event = events.find((item) => item.id === id);
    if (!event) return;
    confirm({
      title: `Delete "${event.title}"?`,
      description: "This event will be removed from your schedule.",
      confirmLabel: "Delete event",
      variant: "destructive",
      successMessage: "Schedule deleted.",
    }, () => {
      if (!persist(events.filter((item) => item.id !== id))) return false;
      setSelectedId(null);
      setDialogOpen(false);
    })(anchor);
  }

  return {
    ready,
    focusDate,
    view,
    events,
    visibleEvents,
    categories,
    selectedId,
    selectedEvent,
    dialogOpen,
    editing,
    draftDate,
    draftStartTime,
    setView,
    setSelectedId,
    setDialogOpen,
    navigate,
    goToday,
    chooseDate,
    openCreate,
    openEdit,
    toggleCategory,
    saveEvent,
    deleteEvent,
  };
}
