
"use client";

import { useEffect, useState } from "react";

import {
  CheckCircle2,
  ClipboardCheck,
  Info,
  LogIn,
  LogOut,
  MessageCircle,
  Wallet,
} from "lucide-react";

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert";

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

type Decision =
  | "none"
  | "recommend"
  | "inquiry"
  | null;

type Props = {
  row: WorkReportRow | null;
  review?: WorkReportReview;
  onClose: () => void;
  onSave: (
    rowKey: string,
    review: WorkReportReview,
  ) => void;
};

export function WorkReportDrawer({
  row,
  review,
  onClose,
  onSave,
}: Props) {
  const [decision, setDecision] =
    useState<Decision>(null);

  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    setDecision(null);
    setRemarks("");
  }, [row?.key]);

  const requiresRemarks =
    decision === "recommend" ||
    decision === "inquiry";

  const canSave =
    decision !== null &&
    (!requiresRemarks || Boolean(remarks.trim()));

  function chooseDecision(value: Decision) {
    setDecision(value);
    setRemarks("");
  }

  function saveDecision() {
    if (!row || !decision || !canSave) {
      return;
    }

    let result: WorkReportReview;

    if (decision === "none") {
      result = {
        status: "accepted",
        salaryDecision: "none",
        salaryRemark: "",
      };
    } else if (decision === "recommend") {
      result = {
        status: "accepted",
        salaryDecision: "recommend",
        salaryRemark: remarks.trim(),
      };
    } else {
      result = {
        status: "inquiry",
        inquiryRemark: remarks.trim(),
      };
    }

    onSave(row.key, result);

    setDecision(null);
    setRemarks("");
  }

  const selectedStyle =
    "border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100 hover:text-blue-800";

  const normalStyle =
    "border-slate-200 bg-white text-[#252d55] hover:border-blue-300 hover:bg-slate-50 hover:text-[#252d55]";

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

              <Alert
                variant="info"
                className="border-blue-200 bg-blue-50 text-blue-900"
              >
                <Info className="size-4 text-blue-600" />

                <AlertDescription className="text-sm leading-5 text-blue-900">
                  Please review the work summary and select a decision below.
                </AlertDescription>
              </Alert>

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

              <div className="space-y-3 border-t border-slate-200 pt-5">
                <h3 className="text-sm font-semibold text-[#252d55]">
                  Manager Decision
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    aria-pressed={decision === "none"}
                    onClick={() =>
                      chooseDecision("none")
                    }
                    className={`
                      !h-auto min-h-[82px] w-full
                      flex-col gap-2 rounded-xl
                      px-2 py-3 text-center
                      text-xs font-semibold
                      whitespace-normal
                      shadow-sm transition-all
                      ${
                        decision === "none"
                          ? selectedStyle
                          : normalStyle
                      }
                    `}
                  >
                    <CheckCircle2 className="size-5 shrink-0" />

                    <span className="leading-4">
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
                      chooseDecision("recommend")
                    }
                    className={`
                      !h-auto min-h-[82px] w-full
                      flex-col gap-2 rounded-xl
                      px-2 py-3 text-center
                      text-xs font-semibold
                      whitespace-normal
                      shadow-sm transition-all
                      ${
                        decision === "recommend"
                          ? selectedStyle
                          : normalStyle
                      }
                    `}
                  >
                    <Wallet className="size-5 shrink-0" />

                    <span className="leading-4">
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
                      chooseDecision("inquiry")
                    }
                    className={`
                      !h-auto min-h-[82px] w-full
                      flex-col gap-2 rounded-xl
                      px-2 py-3 text-center
                      text-xs font-semibold
                      whitespace-normal
                      shadow-sm transition-all
                      ${
                        decision === "inquiry"
                          ? selectedStyle
                          : normalStyle
                      }
                    `}
                  >
                    <MessageCircle className="size-5 shrink-0" />

                    <span className="leading-4">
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
                      <div className="flex items-start gap-2 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-blue-600" />

                        <p>
                          Confirm that no salary deduction
                          is recommended for this day.
                        </p>
                      </div>
                    )}

                    {decision === "recommend" && (
                      <div className="space-y-2">
                        <Label
                          htmlFor="recommendation-reason"
                          className="text-sm font-semibold text-[#252d55]"
                        >
                          Reason for Salary Deduction *
                        </Label>

                        <Textarea
                          id="recommendation-reason"
                          rows={4}
                          maxLength={2000}
                          value={remarks}
                          onChange={(event) =>
                            setRemarks(
                              event.target.value,
                            )
                          }
                          placeholder="Explain why a salary deduction is being recommended..."
                          className="resize-none bg-white"
                        />

                        <p className="text-xs text-slate-500">
                          This is a recommendation for HR
                          and Payroll review, not an
                          automatic deduction.
                        </p>
                      </div>
                    )}

                    {decision === "inquiry" && (
                      <div className="space-y-2">
                        <Label
                          htmlFor="inquiry-reason"
                          className="text-sm font-semibold text-[#252d55]"
                        >
                          Manager Remarks *
                        </Label>

                        <Textarea
                          id="inquiry-reason"
                          rows={4}
                          maxLength={2000}
                          value={remarks}
                          onChange={(event) =>
                            setRemarks(
                              event.target.value,
                            )
                          }
                          placeholder="Explain what additional information or clarification is required..."
                          className="resize-none bg-white"
                        />

                        <p className="text-xs text-slate-500">
                          Specify what needs clarification
                          before this daily report can be
                          finalized.
                        </p>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setDecision(null);
                          setRemarks("");
                        }}
                      >
                        Cancel
                      </Button>

                      <Button
                        type="button"
                        disabled={!canSave}
                        onClick={saveDecision}
                        className="bg-blue-600 text-white hover:bg-blue-700"
                      >
                        Save Decision
                      </Button>
                    </div>
                  </div>
                )}

                {review && !decision && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                    <div className="flex items-center gap-2 font-semibold">
                      {review.status === "accepted" ? (
                        <CheckCircle2 className="size-4" />
                      ) : (
                        <MessageCircle className="size-4" />
                      )}

                      {review.status === "inquiry"
                        ? "More Inquiry Requested"
                        : review.salaryDecision === "none"
                          ? "No Salary Deduction"
                          : "Salary Deduction Recommended"}
                    </div>

                    {review.inquiryRemark && (
                      <p className="mt-2">
                        <strong>Manager Remarks:</strong>{" "}
                        {review.inquiryRemark}
                      </p>
                    )}

                    {review.salaryRemark && (
                      <p className="mt-2">
                        <strong>Reason:</strong>{" "}
                        {review.salaryRemark}
                      </p>
                    )}

                    {review.salaryDecision ===
                      "recommend" && (
                      <p className="mt-2 text-xs">
                        Pending HR/Payroll review.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-400">
                Frontend preview only. No attendance,
                database or payroll changes are made.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
