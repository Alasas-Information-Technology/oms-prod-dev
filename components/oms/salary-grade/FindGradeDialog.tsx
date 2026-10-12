"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { Button } from "@/components/ui/button";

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
  salaryGradeApi,
  type DeploymentModelDto,
  type SalaryGradeConfigurationDto,
} from "./salary-grade.api";

interface FindGradeDialogProps {
  onClose:
    () => void;

  onView: (
    record:
      SalaryGradeConfigurationDto,
  ) => void;
}

interface Option {
  id: string;
  label: string;
}

const STEPS = [
  {
    key:
      "deploymentId",

    label:
      "Deployment",
  },

  {
    key:
      "categoryId",

    label:
      "Category",
  },

  {
    key:
      "designationId",

    label:
      "Designation",
  },

  {
    key:
      "gradeId",

    label:
      "Grade",
  },
] as const;

type Field =
  (typeof STEPS)[number]["key"];

type Answers =
  Record<
    Field,
    string
  >;

const EMPTY:
  Answers = {
    deploymentId:
      "",

    categoryId:
      "",

    designationId:
      "",

    gradeId:
      "",
  };

function uniqueOptions(
  options:
    Option[],
): Option[] {
  return Array.from(
    new Map(
      options.map(
        (
          item,
        ) => [
          item.id,
          item,
        ],
      ),
    ).values(),
  );
}

function deploymentOrder(
  code: string,
): number {
  switch (code) {
    case "ONS-REM":
      return 1;

    case "OFF-ABR":
      return 2;

    case "UAE-NAT":
      return 3;

    default:
      return 99;
  }
}

function money(
  value: number,
): string {
  return value.toLocaleString(
    "en-AE",
    {
      minimumFractionDigits:
        2,

      maximumFractionDigits:
        2,
    },
  );
}

function salaryLabel(
  record:
    SalaryGradeConfigurationDto,
): string {
  if (
    record.minSalary ===
      null ||
    record.maxSalary ===
      null
  ) {
    return "Salary range not configured";
  }

  return `AED ${money(
    record.minSalary,
  )} – AED ${money(
    record.maxSalary,
  )}`;
}

function categoryLabel(
  record:
    SalaryGradeConfigurationDto,
): string {
  return record.categoryDetails
    ? `${record.categoryCode} — ${record.categoryDetails}`
    : record.categoryCode;
}

function designationLabel(
  record:
    SalaryGradeConfigurationDto,
): string {
  return `${record.designationCode} — ${record.designationName}`;
}

function gradeLabel(
  record:
    SalaryGradeConfigurationDto,
): string {
  return record.gradeDetails
    ? `${record.gradeCode} — ${record.gradeDetails}`
    : record.gradeCode;
}

export function FindGradeDialog({
  onClose,
  onView,
}: FindGradeDialogProps) {
  const [
    step,
    setStep,
  ] =
    useState(0);

  const [
    answers,
    setAnswers,
  ] =
    useState<Answers>(
      EMPTY,
    );

  const [
    records,
    setRecords,
  ] =
    useState<
      SalaryGradeConfigurationDto[]
    >([]);

  const [
    deployments,
    setDeployments,
  ] =
    useState<
      DeploymentModelDto[]
    >([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null,
    );

  useEffect(() => {
    let cancelled =
      false;

    async function load() {
      setLoading(
        true,
      );

      setError(
        null,
      );

      try {
        const [
          configurationResponse,
          deploymentResponse,
        ] =
          await Promise.all([
            salaryGradeApi
              .configurations
              .getAll({
                page:
                  1,

                pageSize:
                  100,
              }),

            salaryGradeApi
              .deploymentModels
              .getAll(),
          ]);

        if (
          cancelled
        ) {
          return;
        }

        setRecords(
          configurationResponse.data,
        );

        setDeployments(
          deploymentResponse
            .filter(
              (
                item,
              ) =>
                item.isActive &&
                !item.isDeleted,
            )
            .sort(
              (
                a,
                b,
              ) =>
                deploymentOrder(
                  a.deploymentCode,
                ) -
                deploymentOrder(
                  b.deploymentCode,
                ),
            ),
        );
      } catch (
        cause
      ) {
        if (
          !cancelled
        ) {
          setError(
            cause instanceof
              Error
              ? cause.message
              : "Salary & Grade records could not be loaded.",
          );
        }
      } finally {
        if (
          !cancelled
        ) {
          setLoading(
            false,
          );
        }
      }
    }

    void load();

    return () => {
      cancelled =
        true;
    };
  }, []);

  const showingResults =
    step ===
    STEPS.length;

  const currentStep =
    STEPS[
      Math.min(
        step,
        STEPS.length -
          1,
      )
    ];

  const recordsForCurrentStep =
    useMemo(
      () =>
        records.filter(
          (
            record,
          ) => {
            if (
              step >
                0 &&
              answers.deploymentId &&
              record.deploymentId !==
                answers.deploymentId
            ) {
              return false;
            }

            if (
              step >
                1 &&
              answers.categoryId &&
              record.categoryId !==
                answers.categoryId
            ) {
              return false;
            }

            if (
              step >
                2 &&
              answers.designationId &&
              record.designationId !==
                answers.designationId
            ) {
              return false;
            }

            return true;
          },
        ),
      [
        answers.categoryId,
        answers.deploymentId,
        answers.designationId,
        records,
        step,
      ],
    );

  const options =
    useMemo<
      Record<
        Field,
        Option[]
      >
    >(
      () => ({
        deploymentId:
          deployments.map(
            (
              item,
            ) => ({
              id:
                item.deploymentId,

              label:
                item.deploymentName,
            }),
          ),

        categoryId:
          uniqueOptions(
            recordsForCurrentStep.map(
              (
                record,
              ) => ({
                id:
                  record.categoryId,

                label:
                  categoryLabel(
                    record,
                  ),
              }),
            ),
          ),

        designationId:
          uniqueOptions(
            recordsForCurrentStep.map(
              (
                record,
              ) => ({
                id:
                  record.designationId,

                label:
                  designationLabel(
                    record,
                  ),
              }),
            ),
          ),

        gradeId:
          uniqueOptions(
            recordsForCurrentStep.map(
              (
                record,
              ) => ({
                id:
                  record.gradeId,

                label:
                  gradeLabel(
                    record,
                  ),
              }),
            ),
          ),
      }),
      [
        deployments,
        recordsForCurrentStep,
      ],
    );

  const matches =
    useMemo(
      () =>
        records.filter(
          (
            record,
          ) =>
            record.deploymentId ===
              answers.deploymentId &&
            record.categoryId ===
              answers.categoryId &&
            record.designationId ===
              answers.designationId &&
            record.gradeId ===
              answers.gradeId,
        ),
      [
        answers,
        records,
      ],
    );

  const canContinue =
    !loading &&
    options[
      currentStep.key
    ].some(
      (
        option,
      ) =>
        option.id ===
        answers[
          currentStep.key
        ],
    );

  function choose(
    value: string,
  ) {
    const key =
      currentStep.key;

    setAnswers(
      (
        previous,
      ) => {
        const next = {
          ...previous,
          [key]:
            value,
        } as Answers;

        const currentIndex =
          STEPS.findIndex(
            (
              item,
            ) =>
              item.key ===
              key,
          );

        for (
          let index =
            currentIndex +
            1;
          index <
          STEPS.length;
          index += 1
        ) {
          next[
            STEPS[
              index
            ].key
          ] = "";
        }

        return next;
      },
    );
  }

  function goBack() {
    if (
      step > 0
    ) {
      setStep(
        (
          current,
        ) =>
          current -
          1,
      );
    }
  }

  function restart() {
    setAnswers(
      EMPTY,
    );

    setStep(
      0,
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(
        open,
      ) => {
        if (
          !open
        ) {
          onClose();
        }
      }}
    >
      <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>
            Find a Grade
          </DialogTitle>

          <DialogDescription>
            Choose
            Deployment,
            Category,
            Designation and
            Grade to find an
            existing Salary
            &amp; Grade
            configuration.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-5 overflow-y-auto px-1 py-2">
          {loading && (
            <p className="rounded-md border p-4 text-sm text-muted-foreground">
              Loading Salary
              &amp; Grade
              records...
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {!loading &&
            !error &&
            records.length ===
              0 && (
              <p className="rounded-md border p-4 text-sm text-muted-foreground">
                No Salary
                &amp; Grade
                configurations
                have been
                saved yet.
              </p>
            )}

          {!loading &&
            !error &&
            records.length >
              0 &&
            showingResults && (
              <div className="space-y-3">
                <h2 className="text-base font-semibold">
                  {matches.length >
                  0
                    ? "Matching Grade"
                    : "No Matching Grade"}
                </h2>

                {matches.map(
                  (
                    record,
                  ) => (
                    <article
                      key={
                        record.salaryGradeId
                      }
                      className="rounded-lg border bg-card p-4"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <p className="font-semibold">
                            {
                              record.gradeCode
                            }
                          </p>

                          <p className="text-sm text-muted-foreground">
                            {
                              record.deploymentName
                            }{" "}
                            ·{" "}
                            {
                              record.designationName
                            }
                          </p>

                          <p className="text-sm font-medium tabular-nums">
                            {salaryLabel(
                              record,
                            )}
                          </p>
                        </div>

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
                      </div>
                    </article>
                  ),
                )}

                {matches.length ===
                  0 && (
                  <p className="rounded-md border p-4 text-sm text-muted-foreground">
                    No saved
                    configuration
                    matches this
                    exact
                    combination.
                  </p>
                )}
              </div>
            )}

          {!loading &&
            !error &&
            records.length >
              0 &&
            !showingResults && (
              <div className="space-y-5">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Step{" "}
                    {step +
                      1}{" "}
                    of{" "}
                    {
                      STEPS.length
                    }
                  </p>

                  <h2 className="mt-1 text-lg font-semibold">
                    Choose{" "}
                    {
                      currentStep.label
                    }
                  </h2>
                </div>

                {currentStep.key ===
                "deploymentId" ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {options.deploymentId.map(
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
                            answers.deploymentId ===
                            option.id
                          }
                          className={`h-auto min-h-14 whitespace-normal ${
                            answers.deploymentId ===
                            option.id
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : ""
                          }`}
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
                      currentStep.label
                    }
                    value={
                      answers[
                        currentStep.key
                      ]
                    }
                    options={
                      options[
                        currentStep.key
                      ]
                    }
                    onChange={
                      choose
                    }
                  />
                )}

                {options[
                  currentStep.key
                ].length ===
                  0 && (
                  <p className="text-sm text-muted-foreground">
                    No saved
                    choices are
                    available for
                    this step.
                  </p>
                )}
              </div>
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

          {!loading &&
            !error &&
            records.length >
              0 &&
            step > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={
                  goBack
                }
              >
                Back
              </Button>
            )}

          {!loading &&
            !error &&
            records.length >
              0 &&
            (showingResults ? (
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
                      current,
                    ) =>
                      current +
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
            ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}