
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
  type AttendanceRecord,
  type AttendanceInput,
  type AttendanceStatus,
  type WorkMode,
} from "@/lib/attendance";

import { dubaiDate } from "@/lib/api/attendance";

type Props = {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  editing: AttendanceRecord | null;
  initialDate: string;
  workMode: WorkMode;
  onSave: (
    value: AttendanceInput & {
      checkOutDate?: string;
    }
  ) => Promise<boolean>;
};

function initialInput(
  date: string,
  workMode: WorkMode
): AttendanceInput {
  return {
    date,
    status: "present",
    checkIn: "",
    checkOut: "",
    workMode,
    remarks: "",
  };
}

export function AttendanceEntryDialog({
  open,
  onOpenChange,
  editing,
  initialDate,
  workMode,
  onSave,
}: Props) {
  const [form, setForm] =
    React.useState<AttendanceInput>(
      () => initialInput(initialDate, workMode)
    );

  const [checkOutDate, setCheckOutDate] =
    React.useState(initialDate);

  const [error, setError] =
    React.useState("");

  const [saving, setSaving] =
    React.useState(false);

  React.useEffect(() => {
    if (!open) return;

    setForm(
      editing
        ? {
            date: editing.date,
            status: editing.status,
            checkIn: editing.checkIn ?? "",
            checkOut: editing.checkOut ?? "",
            workMode: editing.workMode,
            remarks: editing.remarks,
          }
        : initialInput(initialDate, workMode)
    );

    setCheckOutDate(
      editing?.date ?? initialDate
    );

    setError("");
  }, [open, editing, initialDate, workMode]);

  function update<K extends keyof AttendanceInput>(
    key: K,
    value: AttendanceInput[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function submit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (
      !form.date ||
      form.date > dubaiDate()
    ) {
      setError(
        "Select a valid work date up to today."
      );
      return;
    }

    const needsTime =
      form.status === "present" ||
      form.status === "late";

    if (needsTime && !form.checkIn) {
      setError(
        "Check-in time is required for present or late entries."
      );
      return;
    }

    if (needsTime && form.checkOut) {
      const start = new Date(
        `${form.date}T${form.checkIn}:00+04:00`
      );

      const end = new Date(
        `${checkOutDate}T${form.checkOut}:00+04:00`
      );

      if (
        !Number.isFinite(start.getTime()) ||
        !Number.isFinite(end.getTime()) ||
        end <= start
      ) {
        setError(
          "Check-out date and time must be after check-in."
        );
        return;
      }
    }

    setSaving(true);

    try {
      const success = await onSave({
        ...form,
        checkOutDate,
      });

      if (success) {
        onOpenChange(false);
      }
    } finally {
      setSaving(false);
    }
  }

  const needsTime =
    form.status === "present" ||
    form.status === "late";

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!saving) onOpenChange(value);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#252d55]">
            <CalendarPlus2 className="size-5 text-blue-600" />
            {editing
              ? "Edit Attendance"
              : "Log Attendance"}
          </DialogTitle>

          <DialogDescription>
            Enter attendance details. All times are in UAE time.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={submit}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="attendance-date">
                Work Date
              </Label>

              <Input
                id="attendance-date"
                type="date"
                max={dubaiDate()}
                value={form.date}
                onChange={(e) => {
                  const old = form.date;

                  update(
                    "date",
                    e.target.value
                  );

                  if (checkOutDate === old) {
                    setCheckOutDate(
                      e.target.value
                    );
                  }
                }}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="attendance-status">
                Status
              </Label>

              <select
                id="attendance-status"
                value={form.status}
                onChange={(e) =>
                  update(
                    "status",
                    e.target.value as AttendanceStatus
                  )
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="present">
                  Present
                </option>

                <option value="late">
                  Late
                </option>

                <option value="absent">
                  Absent
                </option>

                <option value="leave">
                  On Leave
                </option>
              </select>
            </div>
          </div>

          {needsTime && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="attendance-in">
                    Check In
                  </Label>

                  <Input
                    id="attendance-in"
                    type="time"
                    value={form.checkIn}
                    onChange={(e) =>
                      update(
                        "checkIn",
                        e.target.value
                      )
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="attendance-out">
                    Check Out
                  </Label>

                  <Input
                    id="attendance-out"
                    type="time"
                    value={form.checkOut}
                    onChange={(e) =>
                      update(
                        "checkOut",
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>

              {form.checkOut && (
                <div className="space-y-2">
                  <Label htmlFor="attendance-out-date">
                    Clock-Out Date (can be next day for night shifts)
                  </Label>

                  <Input
                    id="attendance-out-date"
                    type="date"
                    min={form.date}
                    max={dubaiDate()}
                    value={checkOutDate}
                    onChange={(e) =>
                      setCheckOutDate(
                        e.target.value
                      )
                    }
                    required
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="attendance-mode">
                  Work Mode
                </Label>

                <select
                  id="attendance-mode"
                  value={form.workMode}
                  onChange={(e) =>
                    update(
                      "workMode",
                      e.target.value as WorkMode
                    )
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="office">
                    Office
                  </option>

                  <option value="remote">
                    Remote
                  </option>

                  <option value="field">
                    Field
                  </option>
                </select>
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="attendance-remarks">
              Remarks
            </Label>

            <Textarea
              id="attendance-remarks"
              rows={3}
              maxLength={500}
              value={form.remarks}
              onChange={(e) =>
                update(
                  "remarks",
                  e.target.value
                )
              }
              placeholder="Add details (optional)"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {error}
            </p>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() =>
                onOpenChange(false)
              }
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {saving
                ? "Saving..."
                : editing
                  ? "Save Changes"
                  : "Save Entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
