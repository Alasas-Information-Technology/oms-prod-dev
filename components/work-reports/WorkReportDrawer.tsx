"use client";

import { useEffect, useState } from "react";

import {
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Info,
  LogIn,
  LogOut,
  MessageCircle,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { Textarea } from "@/components/ui/textarea";

import {
  fullDate,
  type Employee,
  type ReportView,
  type WorkDecision,
} from "@/lib/outsourced-team-preview";

type Props = {
  employee: Employee;
  day: ReportView | null;
  onClose: () => void;

  onCorrection: (
    id: string,
    status: "approved" | "rejected",
    remark: string,
  ) => Promise<boolean>;

  onWork: (
    id: string,
    decision: WorkDecision,
  ) => Promise<boolean>;

  busy: boolean;
};

type ManagerChoice = "none" | "recommend" | "";
type DrawerMode = "attendance" | "full";

const optionClass = (active: boolean) =>
  `h-auto min-h-12 whitespace-normal rounded-xl px-3 py-3 font-semibold ${
    active
      ? "border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/40"
      : "border-border bg-background"
  }`;

export function WorkReportDrawer({
  employee,
  day,
  onClose,
  onCorrection,
  onWork,
  busy,
}: Props) {
  const [mode, setMode] =
    useState<DrawerMode>("full");

  const [resolvedDayId, setResolvedDayId] =
    useState<string | null>(null);

  const [amendment, setAmendment] =
    useState<"yes" | "no" | "">("");

  const [amendmentRemark, setAmendmentRemark] =
    useState("");

  const [decision, setDecision] =
    useState<ManagerChoice>("");

  const [managerRemark, setManagerRemark] =
    useState("");

  const [rejectId, setRejectId] =
    useState<string | null>(null);

  const [rejectionReason, setRejectionReason] =
    useState("");

  useEffect(() => {
    if (!day) {
      setResolvedDayId(null);
      return;
    }

    const query = new URLSearchParams(
      window.location.search,
    );

    const fromAttendance =
      query.get("from") === "attendance";

    const requestedDate = query.get("day");

    const isCorrectionRequest =
      fromAttendance &&
      requestedDate === day.date;

    setMode(
      isCorrectionRequest
        ? "attendance"
        : "full",
    );

    setResolvedDayId(day.id);
  }, [day?.id, day?.date]);

  useEffect(() => {
    setAmendment(
      day?.decision?.amendment ?? "",
    );

    setAmendmentRemark(
      day?.decision?.amendmentRemark ?? "",
    );

    setDecision("");
    setManagerRemark("");
    setRejectId(null);
    setRejectionReason("");
  }, [day?.id, day?.decision]);

  const attendanceOnly =
    mode === "attendance";

  const reviewed = Boolean(day?.decision);

  const amendmentReady =
    amendment === "no" ||
    (
      amendment === "yes" &&
      amendmentRemark.trim().length > 0
    );

  const pendingCorrection =
    day?.corrections.some(
      correction =>
        correction.status === "pending",
    ) ?? false;

  const workReady = Boolean(
    day &&
    day.canReviewWork &&
    !busy &&
    !reviewed &&
    !attendanceOnly,
  );

  const approvalReady =
    workReady &&
    amendment === "no" &&
    !pendingCorrection &&
    day?.minutes !== null;

  function selectAmendment(value: "yes" | "no") {
    setAmendment(value);
    setAmendmentRemark("");
    setDecision("");
    setManagerRemark("");
  }

  async function sendAmendment() {
    if (
      !day ||
      !workReady ||
      amendment !== "yes" ||
      !amendmentRemark.trim()
    ) {
      return;
    }

    await onWork(day.id, {
      status: "inquiry",
      amendment: "yes",
      amendmentRemark: amendmentRemark.trim(),
      salaryDecision: "none",
      managerRemark: "",
    });
  }

  async function saveWork(
    choice: "none" | "recommend",
  ) {
    if (!day || !approvalReady) return;

    if (
      choice === "recommend" &&
      !managerRemark.trim()
    ) {
      return;
    }

    await onWork(day.id, {
      status: "accepted",
      amendment: "no",
      amendmentRemark: "",
      salaryDecision: choice,

      managerRemark:
        choice === "recommend"
          ? managerRemark.trim()
          : "",
    });
  }

  async function approveCorrection(id: string) {
    if (
      await onCorrection(id, "approved", "")
    ) {
      setRejectId(null);
      setRejectionReason("");
    }
  }

  async function rejectAttendanceCorrection(
    id: string,
  ) {
    if (!rejectionReason.trim()) return;

    if (
      await onCorrection(
        id,
        "rejected",
        rejectionReason.trim(),
      )
    ) {
      setRejectId(null);
      setRejectionReason("");
    }
  }

  return (
    <Sheet
      open={Boolean(day)}
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full max-w-full gap-0 overflow-y-auto p-0 sm:max-w-[720px]"
      >
        {day && resolvedDayId === day.id && (
          <>
            <SheetHeader className="border-b px-5 py-5 pr-16">
              <SheetTitle className="text-lg text-[#252d55] dark:text-foreground">
                {attendanceOnly
                  ? `Attendance Correction — ${employee.name}`
                  : `Daily Approval — ${employee.name}`}
              </SheetTitle>

              <SheetDescription>
                {employee.code} ·{" "}
                {fullDate(day.date)} ·{" "}
                {employee.vendor}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 p-5">
              <div className="grid grid-cols-2 gap-3">
                <Card
                  surface="bordered"
                  padding="sm"
                  className="gap-1"
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <LogIn className="size-4 text-emerald-600" />
                    Clock In
                  </span>

                  <p className="text-xl font-bold text-foreground">
                    {day.clockIn ??
                      (
                        day.leaveWithoutPunches
                          ? "—"
                          : "Missing"
                      )}
                  </p>
                </Card>

                <Card
                  surface="bordered"
                  padding="sm"
                  className="gap-1"
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <LogOut className="size-4 text-blue-600" />
                    Clock Out
                  </span>

                  <p className="text-xl font-bold text-foreground">
                    {day.clockOut ??
                      (
                        day.leaveWithoutPunches
                          ? "—"
                          : "Missing"
                      )}
                  </p>
                </Card>
              </div>

              {day.leaves.length > 0 && (
                <section className="rounded-lg border border-emerald-200 p-3 text-sm text-emerald-700">
                  <h3 className="font-semibold">
                    Approved Leave
                  </h3>

                  {day.leaves.map(leave => (
                    <p key={leave.id}>
                      {leave.name}{" "}
                      {leave.units > 0
                        ? `· ${leave.units} ${leave.unit}`
                        : ""}
                    </p>
                  ))}
                </section>
              )}

              {!attendanceOnly && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      className={
                        day.leaveWithoutPunches
                          ? "font-semibold text-emerald-600"
                          : day.minutes === null
                            ? "font-semibold text-rose-600"
                            : day.isShort
                              ? "font-semibold text-amber-700"
                              : "font-semibold text-emerald-600"
                      }
                    >
                      {day.leaveWithoutPunches
                        ? "Approved leave"
                        : day.minutes === null
                          ? "Missing punch"
                          : day.isShort
                            ? "Short day · Less than 8 hours"
                            : "Normal day · 8+ hours"}
                    </span>

                    <span className="text-muted-foreground">
                      {day.leaveWithoutPunches
                        ? "—"
                        : day.minutes === null
                          ? "Hours unavailable"
                          : `${Math.floor(
                              day.minutes / 60,
                            )}h ${String(
                              day.minutes % 60,
                            ).padStart(2, "0")}m`}
                    </span>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                    <Info className="mt-0.5 size-4 shrink-0" />
                    Review the attendance and work summary
                    before making a manager decision.
                  </div>

                  <section className="space-y-2">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <ClipboardCheck className="size-4 text-blue-600" />
                      Work Summary
                    </h3>

                    <Card
                      surface="bordered"
                      padding="sm"
                      className="whitespace-pre-wrap break-words text-sm leading-6"
                    >
                      {day.summary}
                    </Card>
                  </section>

                  {day.sessions.length > 1 && (
                    <section className="space-y-2">
                      <h3 className="font-semibold">
                        Punch Sessions
                      </h3>

                      {day.sessions.map((session, index) => (
                        <div
                          key={index}
                          className="flex justify-between gap-3 rounded-md border px-3 py-2 text-xs"
                        >
                          <span>Session {index + 1}</span>

                          <span>
                            {session.in} —{" "}
                            {session.out ?? "Missing"}
                          </span>
                        </div>
                      ))}

                      <p className="text-xs text-muted-foreground">
                        Duration uses the sum of completed
                        attendance sessions.
                      </p>
                    </section>
                  )}
                </>
              )}

              {day.corrections.length > 0 && (
                <section className="space-y-3 rounded-xl border p-4">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <Clock3 className="size-4 text-amber-600" />

                    {attendanceOnly
                      ? "Correction Request"
                      : "Attendance Corrections"}
                  </h3>

                  {day.corrections.map(correction => (
                    <div
                      key={correction.id}
                      className="space-y-3 rounded-lg bg-muted/40 p-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">
                          Clock In / Out Correction
                        </span>

                        <span
                          className={
                            correction.status === "pending"
                              ? "font-medium text-amber-700"
                              : correction.status === "approved"
                                ? "font-medium text-emerald-600"
                                : "text-muted-foreground"
                          }
                        >
                          {correction.status === "pending"
                            ? "Pending"
                            : correction.status === "approved"
                              ? "Approved"
                              : "Rejected"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-md border bg-background p-2">
                          <p className="text-xs text-muted-foreground">
                            Original Clock In / Out
                          </p>

                          <strong>
                            {correction.original ?? "Missing"}
                          </strong>
                        </div>

                        <div className="rounded-md border bg-background p-2">
                          <p className="text-xs text-muted-foreground">
                            Requested Clock In / Out
                          </p>

                          <strong>
                            {correction.requested}
                          </strong>
                        </div>
                      </div>

                      <p className="leading-6">
                        <span className="font-semibold">
                          Employee Reason:
                        </span>{" "}
                        {correction.reason}
                      </p>

                      {correction.managerRemark && (
                        <p className="leading-6">
                          <span className="font-semibold">
                            Manager Remarks:
                          </span>{" "}
                          {correction.managerRemark}
                        </p>
                      )}

                      {correction.status === "pending" &&
                        correction.canDecide && (
                          <div className="space-y-2">
                            {rejectId === correction.id ? (
                              <>
                                <Label>
                                  Reason for rejecting correction *
                                </Label>

                                <Textarea
                                  rows={3}
                                  maxLength={2000}
                                  value={rejectionReason}
                                  onChange={event =>
                                    setRejectionReason(
                                      event.target.value,
                                    )
                                  }
                                  placeholder="Enter the rejection reason..."
                                />

                                <div className="flex flex-wrap justify-end gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setRejectId(null);
                                      setRejectionReason("");
                                    }}
                                  >
                                    Cancel
                                  </Button>

                                  <Button
                                    size="sm"
                                    disabled={
                                      busy ||
                                      !rejectionReason.trim()
                                    }
                                    onClick={() =>
                                      rejectAttendanceCorrection(
                                        correction.id,
                                      )
                                    }
                                  >
                                    Confirm Rejection
                                  </Button>
                                </div>
                              </>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    approveCorrection(
                                      correction.id,
                                    )
                                  }
                                >
                                  Approve Correction
                                </Button>

                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setRejectId(correction.id);
                                    setRejectionReason("");
                                  }}
                                >
                                  Reject
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                  ))}
                </section>
              )}

              {!attendanceOnly && (
                <>
                  {day.hasWork && (
                    <section className="space-y-3 rounded-xl border p-4">
                      <h3 className="font-semibold">
                        Task Amendment
                      </h3>

                      <p className="text-xs text-muted-foreground">
                        Is a task amendment required for this day's work?
                      </p>

                      {reviewed ? (
                        <div className="space-y-1 text-sm">
                          <p>
                            {day.decision?.amendment === "yes"
                              ? "Yes"
                              : "No"}
                          </p>

                          {day.decision?.amendmentRemark && (
                            <p className="text-muted-foreground">
                              {day.decision.amendmentRemark}
                            </p>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant="outline"
                              className={optionClass(
                                amendment === "yes",
                              )}
                              onClick={() =>
                                selectAmendment("yes")
                              }
                            >
                              Yes
                            </Button>

                            <Button
                              variant="outline"
                              className={optionClass(
                                amendment === "no",
                              )}
                              onClick={() =>
                                selectAmendment("no")
                              }
                            >
                              No
                            </Button>
                          </div>

                          {amendment === "yes" && (
                            <div className="space-y-2">
                              <Label>
                                Amendment Reason / Remarks *
                              </Label>

                              <Textarea
                                rows={3}
                                maxLength={2000}
                                value={amendmentRemark}
                                onChange={event =>
                                  setAmendmentRemark(
                                    event.target.value,
                                  )
                                }
                                placeholder="What needs amending and why?"
                              />
                            </div>
                          )}
                        </>
                      )}
                    </section>
                  )}

                  {day.decision?.status === "accepted" ? (
                    <Card
                      surface="bordered"
                      padding="sm"
                      className="gap-2 border-emerald-200"
                    >
                      <p className="flex items-center gap-2 font-semibold text-emerald-700">
                        <CheckCircle2 className="size-4" />
                        Work Report Accepted
                      </p>

                      <p className="text-sm">
                        {day.decision.salaryDecision === "recommend"
                          ? "Salary deduction recommended for separate HR/Payroll review."
                          : "No salary deduction recommended."}
                      </p>

                      {day.decision.managerRemark && (
                        <p className="text-sm text-muted-foreground">
                          Manager: {day.decision.managerRemark}
                        </p>
                      )}
                    </Card>
                  ) : day.decision?.status === "inquiry" ? (
                    <Card
                      surface="bordered"
                      padding="sm"
                      className="gap-2"
                    >
                      <p className="flex items-center gap-2 font-semibold text-blue-700">
                        <MessageCircle className="size-4" />
                        Amendment Requested
                      </p>

                      <p className="text-sm">
                        {day.decision.managerRemark}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        Awaiting employee clarification and resubmission.
                      </p>
                    </Card>
                  ) : !day.canReviewWork ? (
                    <p className="text-sm text-muted-foreground">
                      {day.hasWork
                        ? "This work report is not awaiting review."
                        : "No work report has been submitted for this day."}
                    </p>
                  ) : amendment === "yes" ? (
                    <Button
                      className="w-full"
                      disabled={
                        !workReady ||
                        !amendmentRemark.trim()
                      }
                      onClick={() => void sendAmendment()}
                    >
                      Send Back to Employee
                    </Button>
                  ) : !amendmentReady ? (
                    <p className="text-xs text-muted-foreground">
                      Select Task Amendment Yes or No to continue.
                    </p>
                  ) : pendingCorrection ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                      Resolve the pending attendance correction
                      before approving this work report.
                    </p>
                  ) : day.minutes === null ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                      {day.leaveWithoutPunches
                        ? "Approved leave is recorded. There are no attendance sessions to approve for this day."
                        : "A missing punch must be corrected before worked hours can be determined."}
                    </p>
                  ) : day.isShort ? (
                    <section className="space-y-3 border-t pt-4">
                      <h3 className="font-semibold">
                        Manager Decision — Short Day
                      </h3>

                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            [
                              "none",
                              "No Salary Deduction",
                              CheckCircle2,
                            ],
                            [
                              "recommend",
                              "Recommend Salary Deduction",
                              Wallet,
                            ],
                          ] as const
                        ).map(([value, title, Icon]) => (
                          <Button
                            key={value}
                            variant="outline"
                            className={`${optionClass(
                              decision === value,
                            )} min-h-24 flex-col gap-2 text-center text-xs`}
                            onClick={() => {
                              setDecision(value);
                              setManagerRemark("");
                            }}
                          >
                            <Icon className="size-5" />
                            <span>{title}</span>
                          </Button>
                        ))}
                      </div>

                      {decision === "recommend" && (
                        <div className="space-y-2">
                          <Label>
                            Reason for Salary Deduction Recommendation *
                          </Label>

                          <Textarea
                            rows={3}
                            maxLength={2000}
                            value={managerRemark}
                            onChange={event =>
                              setManagerRemark(
                                event.target.value,
                              )
                            }
                            placeholder="Enter the manager's reason..."
                          />
                        </div>
                      )}

                      <Button
                        className="w-full"
                        disabled={
                          !approvalReady ||
                          !decision ||
                          (
                            decision === "recommend" &&
                            !managerRemark.trim()
                          )
                        }
                        onClick={() => {
                          if (decision) {
                            void saveWork(decision);
                          }
                        }}
                      >
                        Save Decision
                      </Button>
                    </section>
                  ) : (
                    <Button
                      className="w-full"
                      disabled={!approvalReady}
                      onClick={() => void saveWork("none")}
                    >
                      <CheckCircle2 className="mr-2 size-4" />
                      Approve Work Report
                    </Button>
                  )}

                  <p className="text-xs text-muted-foreground">
                    Decisions are saved to OMS.
                    Deduction recommendations are not payroll deductions.
                  </p>
                </>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}