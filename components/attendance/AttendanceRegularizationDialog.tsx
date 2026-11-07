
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
  type CorrectionInput,
  type CorrectionReason,
  timeLabel,
  dateLabel,
} from "@/lib/attendance";

type Props = {
  record: AttendanceRecord | null;
  today: string;
  corrections: AttendanceCorrection[];
  onClose: () => void;
  onSubmit: (input: CorrectionInput) => boolean;
};

export function AttendanceRegularizationDialog({
  record,
  today,
  corrections,
  onClose,
  onSubmit,
}: Props) {
  const [sessionId, setSessionId] = React.useState("");
  const [requestedCheckIn, setRequestedCheckIn] = React.useState("");
  const [requestedCheckOut, setRequestedCheckOut] = React.useState("");
  const [reason, setReason] = React.useState<CorrectionReason>("forgot");
  const [remarks, setRemarks] = React.useState("");
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!record) return;

    const first =
      record.sessions.find((session) => !session.checkOut) ??
      record.sessions[0];

    setSessionId(first?.id ?? "");
    setRequestedCheckIn(first?.checkIn ?? "");
    setRequestedCheckOut(first?.checkOut ?? "");
    setReason("forgot");
    setRemarks("");
    setError("");
  }, [record]);

  function selectSession(id: string) {
    const session = record?.sessions.find((item) => item.id === id);
    setSessionId(id);
    setRequestedCheckIn(session?.checkIn ?? "");
    setRequestedCheckOut(session?.checkOut ?? "");
    setError("");
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!record || !sessionId) return;

    if (
      !requestedCheckIn ||
      !requestedCheckOut ||
      requestedCheckOut <= requestedCheckIn
    ) {
      setError("Check-out time must be later than check-in time.");
      return;
    }

    if (!remarks.trim()) {
      setError("Explain why the correction is needed.");
      return;
    }

    if (
      onSubmit({
        recordId: record.id,
        sessionId,
        requestedCheckIn,
        requestedCheckOut,
        reason,
        remarks,
      })
    ) {
      onClose();
    }
  }

  const selected = record?.sessions.find(
    (session) => session.id === sessionId
  );

  const pending = corrections.some(
    (request) =>
      request.sessionId === sessionId &&
      request.status === "pending"
  );

  const active = Boolean(
    record &&
      record.date === today &&
      selected &&
      !selected.checkOut
  );

  return (
    <Dialog
      open={Boolean(record)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#252d55]">
            <FilePenLine className="size-5 text-blue-600" />
            Attendance Regularization
          </DialogTitle>

          <DialogDescription>
            Request a correction to a recorded check-in or check-out time.
          </DialogDescription>
        </DialogHeader>

        {record && (
          <form onSubmit={submit} className="space-y-4">
            <div className="rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-[#252d55]">
              {dateLabel(record.date)}
            </div>

            {record.sessions.length === 0 ? (
              <p className="text-sm text-slate-600">
                There are no punch sessions to correct for this day.
              </p>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="regularization-session">Session</Label>

                  <select
                    id="regularization-session"
                    value={sessionId}
                    onChange={(event) =>
                      selectSession(event.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    {record.sessions.map((session, index) => (
                      <option key={session.id} value={session.id}>
                        {`Session ${index + 1} — ${timeLabel(
                          session.checkIn
                        )} to ${timeLabel(session.checkOut)}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div>
                    <p className="text-slate-500">Recorded Check In</p>
                    <p className="mt-1 font-semibold">
                      {timeLabel(selected?.checkIn ?? null)}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Recorded Check Out</p>
                    <p className="mt-1 font-semibold">
                      {timeLabel(selected?.checkOut ?? null)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="regularization-in">
                      Correct Check In
                    </Label>
                    <Input
                      id="regularization-in"
                      type="time"
                      required
                      value={requestedCheckIn}
                      onChange={(event) =>
                        setRequestedCheckIn(event.target.value)
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="regularization-out">
                      Correct Check Out
                    </Label>
                    <Input
                      id="regularization-out"
                      type="time"
                      required
                      value={requestedCheckOut}
                      onChange={(event) =>
                        setRequestedCheckOut(event.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regularization-reason">Reason</Label>

                  <select
                    id="regularization-reason"
                    value={reason}
                    onChange={(event) =>
                      setReason(event.target.value as CorrectionReason)
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="forgot">Forgot to Clock Out</option>
                    <option value="device">Device or System Issue</option>
                    <option value="incorrect">Incorrect Punch Time</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regularization-remarks">Remarks</Label>
                  <Textarea
                    id="regularization-remarks"
                    required
                    rows={3}
                    maxLength={500}
                    value={remarks}
                    onChange={(event) => setRemarks(event.target.value)}
                    placeholder="Explain the correction request"
                  />
                </div>

                {pending && (
                  <p className="rounded-lg bg-indigo-50 p-3 text-xs font-semibold text-indigo-700">
                    This session already has a pending correction request.
                  </p>
                )}

                {active && (
                  <p className="rounded-lg bg-amber-50 p-3 text-xs font-semibold text-amber-700">
                    Clock out of this session before submitting a correction.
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
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={!selected || pending || active}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Submit Request
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
