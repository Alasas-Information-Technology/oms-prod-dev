
"use client";

import { useEffect, useState } from "react";

import {
  CheckCircle2,
  ClipboardCheck,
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
  formatReportDate,
  type WorkReportReview,
  type WorkReportRow,
} from "@/lib/work-reports-preview";

import { isShortDay } from "@/lib/outsourced-team-preview";

type ManagerDecision =
  | "none"
  | "recommend"
  | "inquiry"
  | null;

type TaskAmendment = {
  required: boolean;
  remarks: string;
};

type ReviewWithAmendment = WorkReportReview & {
  taskAmendment?: TaskAmendment;
};

type Props = {
  row: WorkReportRow | null;
  review?: WorkReportReview;
  onClose: () => void;
  onSave: (
    rowKey: string,
    review: WorkReportReview,
  ) => void;
};

const normalStyle =
  "border-slate-200 bg-white text-[#252d55] hover:border-blue-300 hover:bg-slate-50";

const selectedStyle =
  "border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100";

export function WorkReportDrawer({
  row,
  review,
  onClose,
  onSave,
}: Props) {
  const existing = review as
    | ReviewWithAmendment
    | undefined;

  const shortDay = row ? isShortDay(row) : false;
  const locked = review?.status === "accepted";

  const [amendment, setAmendment] = useState<
    "yes" | "no" | null
  >(null);

  const [amendmentRemarks, setAmendmentRemarks] =
    useState("");

  const [decision, setDecision] =
    useState<ManagerDecision>(null);

  const [decisionRemarks, setDecisionRemarks] =
    useState("");

  useEffect(() => {
    const saved = (
      review as ReviewWithAmendment | undefined
    )?.taskAmendment;

    setAmendment(
      saved ? (saved.required ? "yes" : "no") : null,
    );

    setAmendmentRemarks(saved?.remarks ?? "");
    setDecision(null);
    setDecisionRemarks("");
  }, [row?.key, review]);

  const amendmentComplete =
    amendment !== null &&
    (amendment === "no" ||
      Boolean(amendmentRemarks.trim()));

  const needsDecisionRemarks =
    decision === "recommend" ||
    decision === "inquiry";

  const canSaveShortDay =
    !locked &&
    amendmentComplete &&
    decision !== null &&
    (!needsDecisionRemarks ||
      Boolean(decisionRemarks.trim()));

  function selectAmendment(value: "yes" | "no") {
    if (locked) return;

    setAmendment(value);
    setAmendmentRemarks("");
    setDecision(null);
    setDecisionRemarks("");
  }

  function selectDecision(value: ManagerDecision) {
    if (locked) return;

    setDecision(value);
    setDecisionRemarks("");
  }

  function getTaskAmendment(): TaskAmendment {
    return {
      required: amendment === "yes",
      remarks:
        amendment === "yes"
          ? amendmentRemarks.trim()
          : "",
    };
  }

  function approveNormalDay() {
    if (
      !row ||
      shortDay ||
      locked ||
      !amendmentComplete
    ) {
      return;
    }

    const result: ReviewWithAmendment = {
      status: "accepted",
      salaryDecision: "none",
      salaryRemark: "",
      taskAmendment: getTaskAmendment(),
    };

    onSave(row.key, result);
  }

  function saveShortDayDecision() {
    if (
      !row ||
      !shortDay ||
      !decision ||
      !canSaveShortDay
    ) {
      return;
    }

    let result: ReviewWithAmendment;

    if (decision === "none") {
      result = {
        status: "accepted",
        salaryDecision: "none",
        salaryRemark: "",
        taskAmendment: getTaskAmendment(),
      };
    } else if (decision === "recommend") {
      result = {
        status: "accepted",
        salaryDecision: "recommend",
        salaryRemark: decisionRemarks.trim(),
        taskAmendment: getTaskAmendment(),
      };
    } else {
      result = {
        status: "inquiry",
        inquiryRemark: decisionRemarks.trim(),
        taskAmendment: getTaskAmendment(),
      };
    }

    onSave(row.key, result);

    setDecision(null);
    setDecisionRemarks("");
  }

  return (
    <Sheet
      open={Boolean(row)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full max-w-[720px] gap-0 overflow-y-auto bg-white p-0 sm:max-w-[720px]"
      >
        {row && (
          <>
            <SheetHeader className="border-b border-slate-200 px-5 py-5 pr-16">
              <SheetTitle className="text-lg font-semibold text-[#252d55]">
                {row.name}
              </SheetTitle>

              <SheetDescription>
                {row.id} · {formatReportDate(row.date)} ·{" "}
                {row.vendor}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 p-5">
              {/* Always show Clock In and Clock Out */}
              <div className="grid grid-cols-2 gap-3">
                <Card
                  surface="bordered"
                  padding="sm"
                  className="gap-2 rounded-xl bg-white"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <LogIn className="size-4 text-emerald-600" />
                    Clock In
                  </div>

                  <p className="text-xl font-bold text-[#252d55] sm:text-2xl">
                    {row.clockIn}
                  </p>
                </Card>

                <Card
                  surface="bordered"
                  padding="sm"
                  className="gap-2 rounded-xl bg-white"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <LogOut className="size-4 text-blue-600" />
                    Clock Out
                  </div>

                  <p className="text-xl font-bold text-[#252d55] sm:text-2xl">
                    {row.clockOut}
                  </p>
                </Card>
              </div>

              {/* Always show Work Summary */}
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-base font-semibold text-[#252d55]">
                  <ClipboardCheck className="size-5 text-blue-600" />
                  Work Summary
                </h3>

                <p className="text-xs text-slate-500">
                  Daily work written by the employee
                </p>

                <Card
                  surface="bordered"
                  padding="sm"
                  className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 text-sm leading-7 text-slate-700"
                >
                  {row.summary}
                </Card>
              </div>

              {/* Always show Task Amendment */}
              <div className="space-y-4 border-t border-slate-200 pt-5">
                <div>
                  <h3 className="text-base font-semibold text-[#252d55]">
                    Task Amendment
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Does this day's work require a task
                    amendment?
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={locked}
                    aria-pressed={amendment === "yes"}
                    onClick={() => selectAmendment("yes")}
                    className={`h-12 rounded-xl font-semibold ${
                      amendment === "yes"
                        ? selectedStyle
                        : normalStyle
                    }`}
                  >
                    Yes
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={locked}
                    aria-pressed={amendment === "no"}
                    onClick={() => selectAmendment("no")}
                    className={`h-12 rounded-xl font-semibold ${
                      amendment === "no"
                        ? selectedStyle
                        : normalStyle
                    }`}
                  >
                    No
                  </Button>
                </div>

                {amendment === "yes" && (
                  <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                    <Label htmlFor="task-amendment-remarks">
                      Amendment Reason / Remarks *
                    </Label>

                    <Textarea
                      id="task-amendment-remarks"
                      rows={4}
                      maxLength={2000}
                      disabled={locked}
                      value={amendmentRemarks}
                      onChange={(event) =>
                        setAmendmentRemarks(
                          event.target.value,
                        )
                      }
                      placeholder="Explain why a task amendment is required..."
                      className="resize-none bg-white"
                    />

                    {!amendmentRemarks.trim() &&
                      !locked && (
                        <p className="text-xs text-slate-500">
                          Enter a reason to continue.
                        </p>
                      )}
                  </div>
                )}
              </div>

              {/* Normal day: direct approval */}
              {amendmentComplete &&
                !shortDay &&
                !locked && (
                  <div className="border-t border-slate-200 pt-5">
                    <Button
                      type="button"
                      className="h-11 w-full bg-blue-600 font-semibold text-white hover:bg-blue-700"
                      onClick={approveNormalDay}
                    >
                      <CheckCircle2 className="size-4" />
                      Approve
                    </Button>
                  </div>
                )}

              {/* Short day: three manager decisions */}
              {amendmentComplete &&
                shortDay &&
                !locked && (
                  <div className="space-y-4 border-t border-slate-200 pt-5">
                    <div>
                      <h3 className="text-base font-semibold text-[#252d55]">
                        Manager Decision
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        The employee worked less than
                        8 hours. Select a decision.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        aria-pressed={decision === "none"}
                        onClick={() =>
                          selectDecision("none")
                        }
                        className={`!h-auto min-h-[84px] w-full flex-col gap-2 whitespace-normal rounded-xl px-2 py-3 text-center text-xs font-semibold ${
                          decision === "none"
                            ? selectedStyle
                            : normalStyle
                        }`}
                      >
                        <CheckCircle2 className="size-5" />
                        <span>
                          No Salary
                          <span className="block">
                            Deduction
                          </span>
                        </span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        aria-pressed={
                          decision === "recommend"
                        }
                        onClick={() =>
                          selectDecision("recommend")
                        }
                        className={`!h-auto min-h-[84px] w-full flex-col gap-2 whitespace-normal rounded-xl px-2 py-3 text-center text-xs font-semibold ${
                          decision === "recommend"
                            ? selectedStyle
                            : normalStyle
                        }`}
                      >
                        <Wallet className="size-5" />
                        <span>
                          Recommend Salary
                          <span className="block">
                            Deduction
                          </span>
                        </span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        aria-pressed={
                          decision === "inquiry"
                        }
                        onClick={() =>
                          selectDecision("inquiry")
                        }
                        className={`!h-auto min-h-[84px] w-full flex-col gap-2 whitespace-normal rounded-xl px-2 py-3 text-center text-xs font-semibold ${
                          decision === "inquiry"
                            ? selectedStyle
                            : normalStyle
                        }`}
                      >
                        <MessageCircle className="size-5" />
                        <span>
                          More
                          <span className="block">
                            Inquiry
                          </span>
                        </span>
                      </Button>
                    </div>

                    {decision && (
                      <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                        {decision === "none" && (
                          <p className="text-sm text-slate-700">
                            Confirm that no salary deduction
                            is recommended for this day.
                          </p>
                        )}

                        {needsDecisionRemarks && (
                          <div className="space-y-2">
                            <Label htmlFor="manager-decision-remarks">
                              {decision === "recommend"
                                ? "Reason for Salary Deduction *"
                                : "Manager Inquiry Remarks *"}
                            </Label>

                            <Textarea
                              id="manager-decision-remarks"
                              rows={4}
                              maxLength={2000}
                              value={decisionRemarks}
                              onChange={(event) =>
                                setDecisionRemarks(
                                  event.target.value,
                                )
                              }
                              placeholder={
                                decision === "recommend"
                                  ? "Explain why a deduction is recommended..."
                                  : "Explain what additional information is required..."
                              }
                              className="resize-none bg-white"
                            />
                          </div>
                        )}

                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setDecision(null);
                              setDecisionRemarks("");
                            }}
                          >
                            Cancel
                          </Button>

                          <Button
                            type="button"
                            disabled={!canSaveShortDay}
                            onClick={saveShortDayDecision}
                            className="bg-blue-600 text-white hover:bg-blue-700"
                          >
                            Save Decision
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* Previously saved decision */}
              {review && !decision && (
                <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                  <div className="flex items-center gap-2 font-semibold">
                    {review.status === "accepted" ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <MessageCircle className="size-4" />
                    )}

                    {review.status === "inquiry"
                      ? "More Inquiry Requested"
                      : review.salaryDecision === "recommend"
                        ? "Salary Deduction Recommended"
                        : "Approved — No Salary Deduction"}
                  </div>

                  {existing?.taskAmendment && (
                    <p>
                      Task Amendment:{" "}
                      {existing.taskAmendment.required
                        ? "Yes"
                        : "No"}
                    </p>
                  )}

                  {existing?.taskAmendment?.required &&
                    existing.taskAmendment.remarks && (
                      <p className="whitespace-pre-wrap">
                        <strong>
                          Amendment Remarks:
                        </strong>{" "}
                        {existing.taskAmendment.remarks}
                      </p>
                    )}

                  {review.inquiryRemark && (
                    <p className="whitespace-pre-wrap">
                      <strong>
                        Manager Inquiry:
                      </strong>{" "}
                      {review.inquiryRemark}
                    </p>
                  )}

                  {review.salaryRemark && (
                    <p className="whitespace-pre-wrap">
                      <strong>
                        Deduction Reason:
                      </strong>{" "}
                      {review.salaryRemark}
                    </p>
                  )}
                </div>
              )}

              <p className="text-xs text-slate-400">
                Frontend preview only. No database,
                attendance or payroll changes are made.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
