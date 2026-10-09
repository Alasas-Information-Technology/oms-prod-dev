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

import { MasterSearch } from "./MasterSearch";

import {
  salaryGradeApi,
  type DeploymentModelDto,
  type SalaryGradeConfigurationDto,
} from "./salary-grade.api";

interface Option {
  id: string;
  label: string;
}

const STEPS = [
  {
    key: "deploymentId",
    label: "Deployment Type",
  },
  {
    key: "categoryId",
    label: "Category",
  },
  {
    key: "designationId",
    label: "Designation",
  },
  {
    key: "gradeId",
    label: "Grade",
  },
  {
    key: "tierId",
    label: "Dependency Tier",
  },
  {
    key: "benefitId",
    label: "Benefit",
  },
  {
    key: "officeSetup",
    label: "Office Setup",
  },
] as const;

type Field =
  (typeof STEPS)[number]["key"];

type Answers = Record<Field, string>;

const EMPTY: Answers = {
  deploymentId: "",
  categoryId: "",
  designationId: "",
  gradeId: "",
  tierId: "",
  benefitId: "",
  officeSetup: "",
};

interface FindGradeDialogProps {
  onClose: () => void;

  onView: (
    record: SalaryGradeConfigurationDto,
  ) => void;
}

function uniqueOptions(
  options: Option[],
): Option[] {
  return Array.from(
    new Map(
      options.map((option) => [
        option.id,
        option,
      ]),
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
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function salaryLabel(
  record: SalaryGradeConfigurationDto,
): string {
  if (
    record.minSalary === null ||
    record.maxSalary === null
  ) {
    return "Salary range not configured";
  }

  return `AED ${money(
    record.minSalary,
  )} – ${money(
    record.maxSalary,
  )}`;
}

function categoryLabel(
  record: SalaryGradeConfigurationDto,
): string {
  return record.categoryDetails
    ? `${record.categoryCode} — ${record.categoryDetails}`
    : record.categoryCode;
}

function designationLabel(
  record: SalaryGradeConfigurationDto,
): string {
  return `${record.designationCode} — ${record.designationName}`;
}

function gradeLabel(
  record: SalaryGradeConfigurationDto,
): string {
  return record.gradeDetails
    ? `${record.gradeCode} — ${record.gradeDetails}`
    : record.gradeCode;
}

function tierLabel(
  record: SalaryGradeConfigurationDto,
): string {
  return record.tierDescription
    ? `${record.tierCode} — ${record.tierDescription}`
    : record.tierCode;
}

export function FindGradeDialog({
  onClose,
  onView,
}: FindGradeDialogProps) {
  const [step, setStep] =
    useState(0);

  const [
    answers,
    setAnswers,
  ] =
    useState<Answers>({
      ...EMPTY,
    });

  const [
    records,
    setRecords,
  ] = useState<
    SalaryGradeConfigurationDto[]
  >([]);

  const [
    deployments,
    setDeployments,
  ] = useState<
    DeploymentModelDto[]
  >([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null,
    );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const [
          configurationResponse,
          deploymentResponse,
        ] = await Promise.all([
          salaryGradeApi.configurations.getAll(
            {
              page: 1,
              pageSize: 100,
            },
          ),

          salaryGradeApi.deploymentModels.getAll(),
        ]);

        if (cancelled) {
          return;
        }

        setRecords(
          configurationResponse.data,
        );

        setDeployments(
          deploymentResponse
            .filter(
              (item) =>
                item.isActive &&
                !item.isDeleted,
            )
            .sort(
              (a, b) =>
                deploymentOrder(
                  a.deploymentCode,
                ) -
                deploymentOrder(
                  b.deploymentCode,
                ),
            ),
        );
      } catch (cause) {
        if (cancelled) {
          return;
        }

        setError(
          cause instanceof Error
            ? cause.message
            : "Salary & Grade records could not be loaded.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const showingResults =
    step === STEPS.length;

  const current =
    STEPS[
      Math.min(
        step,
        STEPS.length - 1,
      )
    ];

  const options =
    useMemo<
      Record<Field, Option[]>
    >(
      () => ({
        deploymentId:
          deployments.map(
            (deployment) => ({
              id:
                deployment.deploymentId,

              label:
                deployment.deploymentName,
            }),
          ),

        categoryId:
          uniqueOptions(
            records.map(
              (record) => ({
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
            records.map(
              (record) => ({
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
            records.map(
              (record) => ({
                id:
                  record.gradeId,

                label:
                  gradeLabel(
                    record,
                  ),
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
                  tierLabel(
                    record,
                  ),
              }),
            ),
          ),

        benefitId:
          uniqueOptions(
            records.map(
              (record) => ({
                id:
                  record.benefitId,

                label:
                  record.benefitName,
              }),
            ),
          ),

        officeSetup: [
          {
            id: "yes",
            label: "Included",
          },
          {
            id: "no",
            label:
              "Not included",
          },
        ],
      }),
      [
        deployments,
        records,
      ],
    );

  const matches =
    useMemo(
      () =>
        records.filter(
          (record) =>
            record.deploymentId ===
              answers.deploymentId &&
            record.categoryId ===
              answers.categoryId &&
            record.designationId ===
              answers.designationId &&
            record.gradeId ===
              answers.gradeId &&
            record.tierId ===
              answers.tierId &&
            record.benefitId ===
              answers.benefitId &&
            record.officeSetup ===
              (answers.officeSetup ===
                "yes"),
        ),
      [
        records,
        answers,
      ],
    );

  const salaryRanges =
    useMemo(
      () =>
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
        ),
      [
        records,
        answers.gradeId,
      ],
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
    !loading &&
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
            Choose one detail at
            a time to find an
            existing Salary &amp;
            Grade configuration.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-5 overflow-y-auto px-1 py-2">
          {loading && (
            <p
              role="status"
              className="rounded-md border p-4 text-sm text-muted-foreground"
            >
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
                No Salary &amp;
                Grade
                configurations
                have been saved
                yet.
              </p>
            )}

          {!loading &&
            !error &&
            records.length >
              0 &&
            showingResults && (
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
                        className="grid grid-cols-1 gap-1 sm:grid-cols-[150px_1fr] sm:gap-3"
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

                <div className="max-h-72 space-y-3 overflow-y-auto">
                  {matches.map(
                    (record) => (
                      <article
                        key={
                          record.salaryGradeId
                        }
                        className="space-y-3 rounded-md border p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-lg">
                            {
                              record.gradeCode
                            }
                          </strong>

                          <span
                            className={
                              record.isActive
                                ? "text-sm text-emerald-700"
                                : "text-sm text-muted-foreground"
                            }
                          >
                            {record.isActive
                              ? "Active"
                              : "Inactive"}
                          </span>
                        </div>

                        <p className="text-sm">
                          {
                            record.gradeDetails
                          }
                        </p>

                        <p className="text-sm">
                          {
                            record.designationName
                          }{" "}
                          ·{" "}
                          {
                            record.categoryCode
                          }
                        </p>

                        <p className="text-sm tabular-nums">
                          {salaryLabel(
                            record,
                          )}
                        </p>

                        <p className="text-sm">
                          {
                            record.benefitName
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
                      configuration
                      has this exact
                      combination.
                      Use Back to
                      change your
                      choices, or
                      Start Again.
                    </p>
                  )}
                </div>
              </>
            )}

          {!loading &&
            !error &&
            records.length >
              0 &&
            !showingResults && (
              <>
                <p className="text-sm text-muted-foreground">
                  Step{" "}
                  {step + 1} of{" "}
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
                  "deploymentId" ||
                current.key ===
                  "officeSetup" ? (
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
                    key={
                      current.key
                    }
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
                        Saved Salary
                        Range
                      </h3>

                      <div className="max-h-28 space-y-1 overflow-y-auto text-sm tabular-nums">
                        {salaryRanges.map(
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
                        Automatically
                        displayed from
                        the saved
                        Salary &amp;
                        Grade
                        configuration.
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

          {!loading &&
            !error &&
            records.length >
              0 &&
            step > 0 && (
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
            ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}