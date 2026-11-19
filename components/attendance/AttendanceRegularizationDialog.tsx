
"use client";

import * as React from "react";
import { FilePenLine } from "lucide-react";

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
  type AttendanceCorrection,
  type AttendanceSession,
  type CorrectionInput,
  type CorrectionReason,
  dateLabel,
} from "@/lib/attendance";

import {
  dubaiDateTimeInput,
  dubaiTimestamp,
} from "@/lib/api/attendance";

type Props = {
  record: AttendanceRecord | null;
  today: string;
  corrections: AttendanceCorrection[];
  onClose: () => void;
  onSubmit: (
    input: CorrectionInput & {
      requestedCheckInAt: string;
      requestedCheckOutAt: string;
    }
  ) => Promise<boolean>;
};

function sessionDateTime(
  timestamp: string | null,
  date: string,
  time: string | null,
): string {
  return dubaiDateTimeInput(
    timestamp,
    date,
    time ?? "",
  );
}

function displayDateTime(value: string): string {
  return value
    ? value.replace("T", " ")
    : "—";
}

export function AttendanceRegularizationDialog({
  record,
  today,
  corrections,
  onClose,
  onSubmit,
}: Props) {
  const [requestedCheckIn, setRequestedCheckIn] =
    React.useState("");

  const [requestedCheckOut, setRequestedCheckOut] =
    React.useState("");

  const [reason, setReason] =
    React.useState<CorrectionReason>("forgot");

  const [remarks, setRemarks] =
    React.useState("");

  const [error, setError] =
    React.useState("");

  const [saving, setSaving] =
    React.useState(false);

  const sessions = record?.sessions ?? [];

  const firstSession: AttendanceSession | null =
    sessions[0] ?? null;

  const lastSession: AttendanceSession | null =
    sessions.length
      ? sessions[sessions.length - 1]
      : null;

  const workDate = record?.date ?? today;

  const originalFirstIn = firstSession
    ? sessionDateTime(
        firstSession.checkInAt,
        workDate,
        firstSession.checkIn,
      )
    : "";

  const originalLastOut = lastSession
    ? sessionDateTime(
        lastSession.checkOutAt,
        workDate,
        lastSession.checkOut,
      )
    : "";

  React.useEffect(() => {
    if (!record) return;

    const first = record.sessions[0];

    const last =
      record.sessions[
        record.sessions.length - 1
      ];

    setRequestedCheckIn(
      first
        ? sessionDateTime(
            first.checkInAt,
            record.date,
            first.checkIn,
          )
        : "",
    );

    setRequestedCheckOut(
      last
        ? sessionDateTime(
            last.checkOutAt,
            record.date,
            last.checkOut,
          )
        : "",
    );

    setReason("forgot");
    setRemarks("");
    setError("");
  }, [record]);

  const changedFirstIn =
    requestedCheckIn !== originalFirstIn;

  const changedLastOut =
    requestedCheckOut !== originalLastOut;

  const differentSessions =
    Boolean(
      firstSession &&
      lastSession &&
      firstSession.id !== lastSession.id,
    );

  const targetSession =
    changedFirstIn
      ? firstSession
      : lastSession;

  const pending = Boolean(
    targetSession &&
      corrections.some(
        (request) =>
          request.sessionId === targetSession.id &&
          request.status === "pending",
      ),
  );

  const active = Boolean(
    targetSession?.checkInAt &&
      !targetSession.checkOutAt &&
      Date.now() -
        Date.parse(targetSession.checkInAt) <
        18 * 60 * 60 * 1000,
  );

  function close() {
    if (!saving) {
      onClose();
    }
  }

  async function submit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      !record ||
      !firstSession ||
      !lastSession ||
      saving
    ) {
      return;
    }

    setError("");

    if (
      !requestedCheckIn ||
      !requestedCheckOut
    ) {
      setError(
        "Enter both the first check-in and last check-out dates and times.",
      );
      return;
    }

    if (
      !changedFirstIn &&
      !changedLastOut
    ) {
      setError(
        "Change at least one attendance time before submitting.",
      );
      return;
    }

    if (
      differentSessions &&
      changedFirstIn &&
      changedLastOut
    ) {
      setError(
        "This day contains multiple sessions. Please correct the first check-in and last check-out separately, one request at a time.",
      );
      return;
    }

    if (!remarks.trim()) {
      setError(
        "Explain why the correction is needed.",
      );
      return;
    }

    const selectedSession =
      changedFirstIn
        ? firstSession
        : lastSession;

    if (
      corrections.some(
        (request) =>
          request.sessionId === selectedSession.id &&
          request.status === "pending",
      )
    ) {
      setError(
        "This session already has a pending correction request.",
      );
      return;
    }

    if (
      selectedSession.checkInAt &&
      !selectedSession.checkOutAt &&
      Date.now() -
        Date.parse(selectedSession.checkInAt) <
        18 * 60 * 60 * 1000
    ) {
      setError(
        "Clock out of your active session before requesting a correction.",
      );
      return;
    }

    try {
      const firstInAt = dubaiTimestamp(
        requestedCheckIn,
      );

      const lastOutAt = dubaiTimestamp(
        requestedCheckOut,
      );

      if (
        Date.parse(lastOutAt) <=
        Date.parse(firstInAt)
      ) {
        setError(
          "The last check-out must be after the first check-in.",
        );
        return;
      }

      if (
        Date.parse(lastOutAt) >
        Date.now()
      ) {
        setError(
          "Corrected check-out cannot be in the future.",
        );
        return;
      }

      const selectedOriginalIn =
        sessionDateTime(
          selectedSession.checkInAt,
          workDate,
          selectedSession.checkIn,
        );

      const selectedOriginalOut =
        sessionDateTime(
          selectedSession.checkOutAt,
          workDate,
          selectedSession.checkOut,
        );

      const correctionIn = changedFirstIn
        ? requestedCheckIn
        : selectedOriginalIn;

      const correctionOut = changedLastOut
        ? requestedCheckOut
        : selectedOriginalOut;

      if (
        !correctionIn ||
        !correctionOut
      ) {
        setError(
          "Both corrected session timestamps are required.",
        );
        return;
      }

      const correctionInAt =
        dubaiTimestamp(correctionIn);

      const correctionOutAt =
        dubaiTimestamp(correctionOut);

      if (
        Date.parse(correctionOutAt) <=
        Date.parse(correctionInAt)
      ) {
        setError(
          "The corrected session must end after its check-in.",
        );
        return;
      }

      if (
        Date.parse(correctionOutAt) >
        Date.now()
      ) {
        setError(
          "The requested time cannot be in the future.",
        );
        return;
      }

      setSaving(true);

      const successful = await onSubmit({
        recordId: record.id,
        sessionId: selectedSession.id,

        requestedCheckIn:
          correctionIn.slice(11),

        requestedCheckOut:
          correctionOut.slice(11),

        requestedCheckInAt:
          correctionInAt,

        requestedCheckOutAt:
          correctionOutAt,

        reason,
        remarks: remarks.trim(),
      });

      if (successful) {
        onClose();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to validate the correction.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={Boolean(record)}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#252d55]">
            <FilePenLine className="size-5 text-blue-600" />
            Attendance Regularization
          </DialogTitle>

          <DialogDescription>
            Request a correction to your first
            check-in or last check-out.
            All dates and times are in UAE time.
          </DialogDescription>
        </DialogHeader>

        {record && (
          <form
            onSubmit={submit}
            className="space-y-4"
          >
            <div className="rounded-xl bg-slate-50 px-3 py-3 text-sm font-semibold text-[#252d55]">
              Work date: {dateLabel(record.date)}
            </div>

            {!firstSession || !lastSession ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                There are no attendance sessions
                available for correction.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      Recorded First Check In
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#252d55]">
                      {displayDateTime(
                        originalFirstIn,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Recorded Last Check Out
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#252d55]">
                      {displayDateTime(
                        originalLastOut,
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="regularization-in">
                      Correct First Check In
                    </Label>

                    <Input
                      id="regularization-in"
                      type="datetime-local"
                      required
                      className="w-full min-w-0"
                      value={requestedCheckIn}
                      onChange={(event) => {
                        setRequestedCheckIn(
                          event.target.value,
                        );
                        setError("");
                      }}
                    />
                  </div>

                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="regularization-out">
                      Correct Last Check Out
                    </Label>

                    <Input
                      id="regularization-out"
                      type="datetime-local"
                      required
                      className="w-full min-w-0"
                      value={requestedCheckOut}
                      onChange={(event) => {
                        setRequestedCheckOut(
                          event.target.value,
                        );
                        setError("");
                      }}
                    />
                  </div>
                </div>

                {differentSessions && (
                  <p className="text-xs leading-relaxed text-slate-500">
                    This day has {sessions.length} attendance
                    sessions. The form automatically shows
                    your first check-in and final check-out.
                    Correct one of these times per request;
                    intermediate sessions will remain unchanged.
                  </p>
                )}

                <div className="space-y-2">
                  <Label htmlFor="regularization-reason">
                    Reason
                  </Label>

                  <select
                    id="regularization-reason"
                    value={reason}
                    onChange={(event) =>
                      setReason(
                        event.target.value as CorrectionReason,
                      )
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="forgot">
                      Forgot to Clock Out
                    </option>

                    <option value="device">
                      Device or System Issue
                    </option>

                    <option value="incorrect">
                      Incorrect Punch Time
                    </option>

                    <option value="other">
                      Other
                    </option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="regularization-remarks">
                    Remarks
                  </Label>

                  <Textarea
                    id="regularization-remarks"
                    required
                    rows={4}
                    maxLength={1000}
                    value={remarks}
                    onChange={(event) =>
                      setRemarks(
                        event.target.value,
                      )
                    }
                    placeholder="Explain why you need this correction"
                  />
                </div>

                {pending && (
                  <p className="rounded-lg bg-indigo-50 p-3 text-xs font-semibold text-indigo-700">
                    A correction request is already
                    pending for the affected session.
                  </p>
                )}

                {active && (
                  <p className="rounded-lg bg-amber-50 p-3 text-xs font-semibold text-amber-700">
                    The affected session is still active.
                    Clock out before requesting a correction.
                  </p>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700"
                  >
                    {error}
                  </p>
                )}
              </>
            )}

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={close}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={
                  !firstSession ||
                  !lastSession ||
                  pending ||
                  active ||
                  saving
                }
                className="bg-blue-600 hover:bg-blue-700"
              >
                {saving
                  ? "Submitting..."
                  : "Submit Request"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
