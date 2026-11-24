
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
import { toast } from "@/components/ui/sonner";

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
  ) => void;
  onWork: (
    id: string,
    decision: WorkDecision,
  ) => void;
  onResubmit: (id: string) => void;
};

type ManagerChoice =
  | "none"
  | "recommend"
  | "inquiry"
  | "";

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
  onResubmit,
}: Props) {
  const [amendment, setAmendment] = useState<
    "yes" | "no" | ""
  >("");

  const [amendmentRemark, setAmendmentRemark] =
    useState("");

  const [decision, setDecision] =
    useState<ManagerChoice>("");

  const [managerRemark, setManagerRemark] =
    useState("");

  const [rejectId, setRejectId] = useState<
    string | null
  >(null);

  const [rejectionReason, setRejectionReason] =
    useState("");

  useEffect(() => {
    setAmendment(day?.decision?.amendment ?? "");
    setAmendmentRemark(
      day?.decision?.amendmentRemark ?? "",
    );
    setDecision("");
    setManagerRemark("");
    setRejectId(null);
    setRejectionReason("");
  }, [day?.id, day?.decision]);

  const reviewed = Boolean(day?.decision);

  const amendmentReady =
    amendment === "no" ||
    (amendment === "yes" &&
      amendmentRemark.trim().length > 0);

  const workReady = Boolean(
    day &&
      !reviewed &&
      !day.hasPendingCorrection &&
      day.minutes !== null &&
      amendmentReady,
  );

  const pendingCorrection =
    day?.corrections.some(
      (correction) => correction.status === "pending",
    ) ?? false;

  function selectAmendment(value: "yes" | "no") {
    setAmendment(value);
    setAmendmentRemark("");
    setDecision("");
    setManagerRemark("");
  }

  function saveWork(
    choice: "none" | "recommend" | "inquiry",
  ) {
    if (!day || !workReady) return;

    if (
      (choice === "recommend" ||
        choice === "inquiry") &&
      !managerRemark.trim()
    ) {
      return;
    }

    const result: WorkDecision = {
      status:
        choice === "inquiry"
          ? "inquiry"
          : "accepted",
      amendment: amendment as "yes" | "no",
      amendmentRemark:
        amendment === "yes"
          ? amendmentRemark.trim()
          : "",
      salaryDecision:
        choice === "recommend"
          ? "recommend"
          : "none",
      managerRemark:
        choice === "none"
          ? ""
          : managerRemark.trim(),
    };

    onWork(day.id, result);

    toast.success(
      choice === "inquiry"
        ? "Inquiry recorded in the preview."
        : "Work report accepted in the preview.",
    );
  }

  return (
    <Sheet
      open={Boolean(day)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full max-w-full gap-0 overflow-y-auto p-0 sm:max-w-[720px]"
      >
        {day && (
          <>
            <SheetHeader className="border-b px-5 py-5 pr-16">
              <SheetTitle className="text-lg text-[#252d55] dark:text-foreground">
                Daily Approval — {employee.name}
              </SheetTitle>

              <SheetDescription>
                {employee.id} · {fullDate(day.date)} ·{" "}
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
                    {day.clockIn ?? "Missing"}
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
                    {day.clockOut ?? "Missing"}
                  </p>
                </Card>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={
                    day.minutes === null
                      ? "font-semibold text-rose-600"
                      : day.isShort
                        ? "font-semibold text-amber-700"
                        : "font-semibold text-emerald-600"
                  }
                >
                  {day.minutes === null
                    ? "Missing punch"
                    : day.isShort
                      ? "Short day · Less than 8 hours"
                      : "Normal day · 8+ hours"}
                </span>

                <span className="text-muted-foreground">
                  {day.minutes === null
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
                    For this preview, the displayed
                    duration uses the first Clock In and
                    last Clock Out, including breaks
                    between sessions.
                  </p>
                </section>
              )}

              {day.corrections.length > 0 && (
                <section className="space-y-3 rounded-xl border p-4">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <Clock3 className="size-4 text-amber-600" />
                    Attendance Corrections
                  </h3>

                  {day.corrections.map((correction) => (
                    <div
                      key={correction.id}
                      className="space-y-3 rounded-lg bg-muted/40 p-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">
                          {correction.field === "clockIn"
                            ? "Clock In"
                            : "Clock Out"}{" "}
                          Correction
                        </span>

                        <span
                          className={
                            correction.status === "pending"
                              ? "text-amber-700"
                              : correction.status ===
                                  "approved"
                                ? "text-emerald-600"
                                : "text-muted-foreground"
                          }
                        >
                          {correction.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-md border bg-background p-2">
                          <p className="text-xs text-muted-foreground">
                            Original
                          </p>
                          <strong>
                            {correction.original ??
                              "Missing"}
                          </strong>
                        </div>

                        <div className="rounded-md border bg-background p-2">
                          <p className="text-xs text-muted-foreground">
                            Requested
                          </p>
                          <strong>
                            {correction.requested}
                          </strong>
                        </div>
                      </div>

                      <p>
                        <span className="font-medium">
                          Employee Reason:
                        </span>{" "}
                        {correction.reason}
                      </p>

                      {correction.managerRemark && (
                        <p>
                          <span className="font-medium">
                            Manager Remarks:
                          </span>{" "}
                          {correction.managerRemark}
                        </p>
                      )}

                      {correction.status === "pending" && (
                        <div className="space-y-2">
                          {rejectId === correction.id ? (
                            <>
                              <Label>
                                Reason for rejecting
                                the correction *
                              </Label>

                              <Textarea
                                rows={3}
                                value={rejectionReason}
                                onChange={(event) =>
                                  setRejectionReason(
                                    event.target.value,
                                  )
                                }
                                placeholder="Explain the rejection..."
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
                                    !rejectionReason.trim()
                                  }
                                  onClick={() => {
                                    onCorrection(
                                      correction.id,
                                      "rejected",
                                      rejectionReason,
                                    );

                                    setRejectId(null);
                                    setRejectionReason("");

                                    toast.success(
                                      "Correction rejected in preview.",
                                    );
                                  }}
                                >
                                  Confirm Rejection
                                </Button>
                              </div>
                            </>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                onClick={() => {
                                  onCorrection(
                                    correction.id,
                                    "approved",
                                    "",
                                  );

                                  toast.success(
                                    "Correction approved. Hours recalculated.",
                                  );
                                }}
                              >
                                Approve Correction
                              </Button>

                              <Button
                                variant="outline"
                                size="sm"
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

              <section className="space-y-3 rounded-xl border p-4">
                <h3 className="font-semibold">
                  Task Amendment
                </h3>

                <p className="text-xs text-muted-foreground">
                  Is a task amendment required for
                  this day's work?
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
                          onChange={(event) =>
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
                    {day.decision.salaryDecision ===
                    "recommend"
                      ? "Salary deduction recommended for separate HR/Payroll review."
                      : "No salary deduction recommended."}
                  </p>

                  {day.decision.managerRemark && (
                    <p className="text-sm text-muted-foreground">
                      Manager:{" "}
                      {day.decision.managerRemark}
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
                    More Inquiry Requested
                  </p>

                  <p className="text-sm">
                    {day.decision.managerRemark}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    Awaiting clarification and
                    employee resubmission.
                  </p>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onResubmit(day.id);

                      toast.success(
                        "Employee resubmission simulated.",
                      );
                    }}
                  >
                    Simulate Employee Resubmission
                  </Button>
                </Card>
              ) : pendingCorrection ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  Resolve the pending attendance
                  correction before approving this
                  work report.
                </p>
              ) : day.minutes === null ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  A missing punch must be corrected
                  before worked hours can be determined.
                </p>
              ) : !amendmentReady ? (
                <p className="text-xs text-muted-foreground">
                  Select Task Amendment Yes or No
                  to continue. If Yes, provide a reason.
                </p>
              ) : day.isShort ? (
                <section className="space-y-3 border-t pt-4">
                  <h3 className="font-semibold">
                    Manager Decision — Short Day
                  </h3>

                  <div className="grid grid-cols-3 gap-2">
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
                        [
                          "inquiry",
                          "More Inquiry",
                          MessageCircle,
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

                  {(decision === "recommend" ||
                    decision === "inquiry") && (
                    <div className="space-y-2">
                      <Label>
                        {decision === "recommend"
                          ? "Reason for Salary Deduction Recommendation *"
                          : "Manager Inquiry Remarks *"}
                      </Label>

                      <Textarea
                        rows={3}
                        maxLength={2000}
                        value={managerRemark}
                        onChange={(event) =>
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
                      !decision ||
                      (decision !== "none" &&
                        !managerRemark.trim())
                    }
                    onClick={() =>
                      saveWork(
                        decision as
                          | "none"
                          | "recommend"
                          | "inquiry",
                      )
                    }
                  >
                    Save Decision
                  </Button>
                </section>
              ) : (
                <Button
                  className="w-full"
                  onClick={() => saveWork("none")}
                >
                  <CheckCircle2 className="mr-2 size-4" />
                  Approve Work Report
                </Button>
              )}

              <p className="text-xs text-muted-foreground">
                Frontend preview only. No attendance,
                payroll, leave or database records
                are changed.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
