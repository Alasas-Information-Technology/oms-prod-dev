"use client";

import {
  useState,
} from "react";

import {
  Button,
} from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  MasterSearch,
} from "./MasterSearch";

import {
  DEPLOYMENTS,
  salaryLabel,
} from "./grade-configuration";

import type {
  Configuration,
  Option,
} from "./grade-configuration";

const STEPS = [
  {
    key: "deployment",
    label:
      "Deployment Type",
  },

  {
    key: "categoryId",
    label: "Category",
  },

  {
    key: "designationId",
    label:
      "Designation",
  },

  {
    key: "gradeId",
    label: "Grade",
  },

  {
    key: "tierId",
    label:
      "Dependency Tier",
  },

  {
    key: "packageId",
    label: "Benefit",
  },

  {
    key: "office",
    label:
      "Office Setup",
  },
] as const;

type Field =
  (typeof STEPS)[number]["key"];

type Answers =
  Record<Field, string>;

const EMPTY: Answers = {
  deployment: "",

  categoryId: "",

  designationId: "",

  gradeId: "",

  tierId: "",

  packageId: "",

  office: "",
};

interface FindGradeDialogProps {
  records: Configuration[];

  onClose: () => void;

  onView: (
    record: Configuration,
  ) => void;
}

function uniqueOptions(
  options: Option[],
): Option[] {
  return Array.from(
    new Map(
      options.map(
        (option) => [
          option.id,
          option,
        ],
      ),
    ).values(),
  );
}

export function FindGradeDialog({
  records,
  onClose,
  onView,
}: FindGradeDialogProps) {
  const [
    step,
    setStep,
  ] = useState(0);

  const [
    answers,
    setAnswers,
  ] = useState<Answers>({
    ...EMPTY,
  });

  const showingResults =
    step === STEPS.length;

  const current =
    STEPS[
      Math.min(
        step,
        STEPS.length - 1,
      )
    ];

  const options: Record<
    Field,
    Option[]
  > = {
    deployment:
      DEPLOYMENTS,

    categoryId:
      uniqueOptions(
        records.map(
          (record) => ({
            id:
              record.categoryId,

            label:
              record.category,
          }),
        ),
      ),

    designationId:
      uniqueOptions(
        records.map(
          (record) => ({
            id:
              record.designationId,

            label:
              record.designation,
          }),
        ),
      ),

    gradeId:
      uniqueOptions(
        records.map(
          (record) => ({
            id:
              record.gradeId,

            label: `${record.gradeCode} — ${record.gradeDetails}`,
          }),
        ),
      ),

    tierId:
      uniqueOptions(
        records.map(
          (record) => ({
            id:
              record.tierId,

            label:
              record.tier,
          }),
        ),
      ),

    packageId:
      uniqueOptions(
        records.map(
          (record) => ({
            id:
              record.packageId,

            label:
              record.package,
          }),
        ),
      ),

    office: [
      {
        id: "yes",
        label:
          "Included",
      },

      {
        id: "no",
        label:
          "Not included",
      },
    ],
  };

  const matches =
    records.filter(
      (record) =>
        record.deployment ===
          answers.deployment &&
        record.categoryId ===
          answers.categoryId &&
        record.designationId ===
          answers.designationId &&
        record.gradeId ===
          answers.gradeId &&
        record.tierId ===
          answers.tierId &&
        record.packageId ===
          answers.packageId &&
        record.officeSetup ===
          (answers.office ===
            "yes"),
    );

  const savedSalaryRanges =
    Array.from(
      new Set(
        records
          .filter(
            (record) =>
              record.gradeId ===
              answers.gradeId,
          )
          .map(
            salaryLabel,
          ),
      ),
    );

  function choose(
    value: string,
  ) {
    setAnswers(
      (previous) => ({
        ...previous,

        [current.key]:
          value,
      }),
    );
  }

  function restart() {
    setAnswers({
      ...EMPTY,
    });

    setStep(0);
  }

  const canContinue =
    records.length > 0 &&
    options[
      current.key
    ].some(
      (option) =>
        option.id ===
        answers[
          current.key
        ],
    );

  return (
    <Dialog
      open
      onOpenChange={(
        open,
      ) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle>
            Find a Grade
          </DialogTitle>

          <DialogDescription>
            Choose one detail
            at a time to find
            an existing Salary
            &amp; Grade
            combination.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-5 overflow-y-auto px-1 py-2">
          {records.length ===
          0 ? (
            <p className="rounded-md border p-4 text-sm text-muted-foreground">
              No Salary &amp;
              Grade combinations
              exist yet.
            </p>
          ) : showingResults ? (
            <>
              <h2
                role="status"
                className="text-base font-semibold"
              >
                {matches.length
                  ? "Matching Grade"
                  : "No Matching Grade"}
              </h2>

              <dl className="space-y-2 rounded-md border p-4 text-sm">
                {STEPS.map(
                  (item) => (
                    <div
                      key={
                        item.key
                      }
                      className="grid grid-cols-1 gap-1 sm:grid-cols-[140px_1fr] sm:gap-3"
                    >
                      <dt className="text-muted-foreground">
                        {
                          item.label
                        }
                      </dt>

                      <dd className="break-words">
                        {options[
                          item.key
                        ].find(
                          (
                            option,
                          ) =>
                            option.id ===
                            answers[
                              item.key
                            ],
                        )
                          ?.label ??
                          "Unavailable"}
                      </dd>
                    </div>
                  ),
                )}
              </dl>

              <div className="max-h-64 space-y-3 overflow-y-auto">
                {matches.map(
                  (
                    record,
                  ) => (
                    <article
                      key={
                        record.id
                      }
                      className="space-y-3 rounded-md border p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-lg">
                          {
                            record.gradeCode
                          }{" "}
                          —{" "}
                          {
                            record.gradeDetails
                          }
                        </strong>

                        <span className="text-sm">
                          {record.active
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </div>

                      <p className="text-sm">
                        {
                          record.designation
                        }
                      </p>

                      <p className="text-sm tabular-nums">
                        {salaryLabel(
                          record,
                        )}
                      </p>

                      <p className="text-sm">
                        {
                          record.package
                        }
                      </p>

                      <Button
                        type="button"
                        onClick={() =>
                          onView(
                            record,
                          )
                        }
                      >
                        View Full
                        Details
                      </Button>
                    </article>
                  ),
                )}

                {matches.length ===
                  0 && (
                  <p className="rounded-md border p-4 text-sm text-muted-foreground">
                    No saved
                    combination
                    has these
                    selections.
                    Use Back to
                    change your
                    choices, or
                    Start Again.
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Step{" "}
                {step + 1}{" "}
                of{" "}
                {
                  STEPS.length
                }
              </p>

              <h2 className="text-lg font-semibold">
                Choose{" "}
                {
                  current.label
                }
              </h2>

              {current.key ===
                "deployment" ||
              current.key ===
                "office" ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {options[
                    current.key
                  ].map(
                    (
                      option,
                    ) => (
                      <Button
                        key={
                          option.id
                        }
                        type="button"
                        variant="outline"
                        aria-pressed={
                          answers[
                            current.key
                          ] ===
                          option.id
                        }
                        className={[
                          "h-auto min-h-14 whitespace-normal",

                          answers[
                            current.key
                          ] ===
                          option.id
                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                            : "",
                        ].join(
                          " ",
                        )}
                        onClick={() =>
                          choose(
                            option.id,
                          )
                        }
                      >
                        {
                          option.label
                        }
                      </Button>
                    ),
                  )}
                </div>
              ) : (
                <MasterSearch
                  label={
                    current.label
                  }
                  value={
                    answers[
                      current.key
                    ]
                  }
                  options={
                    options[
                      current.key
                    ]
                  }
                  onChange={
                    choose
                  }
                />
              )}

              {options[
                current.key
              ].length ===
                0 && (
                <p className="text-sm text-muted-foreground">
                  No saved
                  choices are
                  available for
                  this question.
                </p>
              )}

              {current.key ===
                "gradeId" &&
                answers.gradeId && (
                  <section
                    className="space-y-2 rounded-md border bg-muted/30 p-4"
                    aria-live="polite"
                  >
                    <h3 className="text-sm font-medium">
                      Salary
                      Range
                    </h3>

                    <div className="max-h-28 space-y-1 overflow-y-auto text-sm tabular-nums">
                      {savedSalaryRanges.map(
                        (
                          range,
                        ) => (
                          <p
                            key={
                              range
                            }
                          >
                            {
                              range
                            }
                          </p>
                        ),
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      The
                      salary
                      range
                      comes
                      from
                      the
                      selected
                      Grade
                      Master
                      record.
                    </p>
                  </section>
                )}
            </>
          )}
        </div>

        <DialogFooter className="shrink-0 gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={
              onClose
            }
          >
            Close
          </Button>

          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setStep(
                  (
                    previous,
                  ) =>
                    previous -
                    1,
                )
              }
            >
              Back
            </Button>
          )}

          {showingResults ? (
            <Button
              type="button"
              onClick={
                restart
              }
            >
              Start Again
            </Button>
          ) : (
            <Button
              type="button"
              disabled={
                !canContinue
              }
              onClick={() =>
                setStep(
                  (
                    previous,
                  ) =>
                    previous +
                    1,
                )
              }
            >
              {step ===
              STEPS.length -
                1
                ? "Find Matching Grade"
                : "Next"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}