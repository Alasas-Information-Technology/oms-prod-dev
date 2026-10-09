"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  ArrowRight,
  CircleCheck,
  CircleMinus,
  Eye,
  Layers,
  Plus,
  Search,
} from "lucide-react";

import { usePageBarDispatch } from "@/components/ui/layouts/page-bar-context";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DataTable,
  type ColumnDef,
} from "@/components/shared/DataTable";
import { TabsButton } from "@/components/shared/TabsButton";

import { FindGradeDialog } from "./FindGradeDialog";

import {
  salaryGradeApi,
  type DeploymentModelDto,
  type SalaryGradeConfigurationDto,
  type SalaryGradeCounts,
} from "./salary-grade.api";

import styles from "./SalaryGrade.module.css";

const CREATE_GRADE_PATH =
  "/app/administration/master-data/salary-grade/create";

type StatusFilter =
  | "all"
  | "active"
  | "inactive";

type DeploymentFilter = "all" | string;

const EMPTY_COUNTS: SalaryGradeCounts = {
  total: 0,
  active: 0,
  inactive: 0,
};

function getErrorMessage(
  error: unknown,
): string {
  if (axios.isAxiosError(error)) {
    const responseData =
      error.response?.data as
        | {
            message?: string;
            error?: {
              message?: string;
            };
          }
        | undefined;

    return (
      responseData?.error
        ?.message ??
      responseData?.message ??
      error.message ??
      "Something went wrong."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}

function deploymentOrder(
  deploymentCode: string,
): number {
  switch (deploymentCode) {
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

function deploymentColour(
  deploymentCode: string,
): string {
  switch (deploymentCode) {
    case "ONS-REM":
      return styles.green;

    case "OFF-ABR":
      return styles.blue;

    case "UAE-NAT":
      return styles.purple;

    default:
      return "";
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
  if (
    !record.categoryDetails
  ) {
    return record.categoryCode;
  }

  return `${record.categoryCode} — ${record.categoryDetails}`;
}

function designationLabel(
  record: SalaryGradeConfigurationDto,
): string {
  return `${record.designationCode} — ${record.designationName}`;
}

function gradeLabel(
  record: SalaryGradeConfigurationDto,
): string {
  if (!record.gradeDetails) {
    return record.gradeCode;
  }

  return `${record.gradeCode} — ${record.gradeDetails}`;
}

function tierLabel(
  record: SalaryGradeConfigurationDto,
): string {
  if (
    !record.tierDescription
  ) {
    return record.tierCode;
  }

  return `${record.tierCode} — ${record.tierDescription}`;
}

function coverageFor(
  record: SalaryGradeConfigurationDto,
): string[] {
  const lines: string[] =
    [];

  lines.push(
    `Dependency tier: ${
      record.tierDescription ??
      record.tierCode
    }.`,
  );

  lines.push(
    `Benefit: ${record.benefitName}.`,
  );

  if (
    record.benefitDescription
  ) {
    lines.push(
      record.benefitDescription,
    );
  }

  lines.push(
    `Office setup: ${
      record.officeSetup
        ? "included"
        : "not included"
    }.`,
  );

  return lines;
}

export function SalaryGradeWorkspace() {
  const router = useRouter();

  const {
    setCustomCrumbs,
  } = usePageBarDispatch();

  const [
    deploymentModels,
    setDeploymentModels,
  ] = useState<
    DeploymentModelDto[]
  >([]);

  const [
    records,
    setRecords,
  ] = useState<
    SalaryGradeConfigurationDto[]
  >([]);

  const [
    counts,
    setCounts,
  ] =
    useState<SalaryGradeCounts>(
      EMPTY_COUNTS,
    );

  const [
    ready,
    setReady,
  ] = useState(false);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null,
    );

  const [
    status,
    setStatus,
  ] =
    useState<StatusFilter>(
      "all",
    );

  const [
    deployment,
    setDeployment,
  ] =
    useState<DeploymentFilter>(
      "all",
    );

  const [
    findOpen,
    setFindOpen,
  ] = useState(false);

  const [
    selectedRecord,
    setSelectedRecord,
  ] =
    useState<
      SalaryGradeConfigurationDto | null
    >(null);

  useEffect(() => {
    setCustomCrumbs([
      {
        label:
          "Administration",
      },
      {
        label:
          "Salary & Grade",
        isCurrent: true,
      },
    ]);

    return () => {
      setCustomCrumbs(
        null,
      );
    };
  }, [setCustomCrumbs]);

  useEffect(() => {
    let cancelled =
      false;

    async function loadDeployments() {
      try {
        const response =
          await salaryGradeApi.deploymentModels.getAll();

        if (cancelled) {
          return;
        }

        const activeDeployments =
          response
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
            );

        setDeploymentModels(
          activeDeployments,
        );
      } catch (cause) {
        if (cancelled) {
          return;
        }

        setError(
          getErrorMessage(
            cause,
          ),
        );
      }
    }

    void loadDeployments();

    return () => {
      cancelled = true;
    };
  }, []);

  const loadRecords =
    useCallback(
      async () => {
        setLoading(true);

        try {
          const response =
            await salaryGradeApi.configurations.getAll(
              {
                deploymentId:
                  deployment ===
                  "all"
                    ? undefined
                    : deployment,

                isActive:
                  status ===
                  "all"
                    ? undefined
                    : status ===
                      "active",

                page: 1,
                pageSize: 100,
              },
            );

          setRecords(
            response.data,
          );

          setCounts(
            response.counts,
          );

          setError(null);
        } catch (cause) {
          setRecords([]);
          setCounts(
            EMPTY_COUNTS,
          );

          setError(
            getErrorMessage(
              cause,
            ),
          );
        } finally {
          setReady(true);
          setLoading(false);
        }
      },
      [
        deployment,
        status,
      ],
    );

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    function handleFocus() {
      void loadRecords();
    }

    window.addEventListener(
      "focus",
      handleFocus,
    );

    return () => {
      window.removeEventListener(
        "focus",
        handleFocus,
      );
    };
  }, [loadRecords]);

  const columns =
    useMemo<
      ColumnDef<SalaryGradeConfigurationDto>[]
    >(
      () => [
        {
          key: "gradeCode",
          header:
            "Grade Code / Grade",
          width: "17%",
          sortable: true,

          render: (
            _,
            record,
          ) => (
            <div className="space-y-1 text-sm">
              <p className="font-medium">
                {
                  record.gradeCode
                }
              </p>

              <p>
                {record.gradeDetails ??
                  "—"}
              </p>

              <p
                className={deploymentColour(
                  record.deploymentCode,
                )}
              >
                {
                  record.deploymentName
                }
              </p>
            </div>
          ),
        },

        {
          key:
            "designationName",
          header:
            "Designation / Category",
          width: "24%",
          sortable: true,

          render: (
            _,
            record,
          ) => (
            <div className="space-y-1 text-sm">
              <p>
                {
                  record.designationName
                }
              </p>

              <p className="text-muted-foreground">
                {categoryLabel(
                  record,
                )}
              </p>
            </div>
          ),
        },

        {
          key: "minSalary",
          header:
            "Salary Range",
          width: "19%",

          render: (
            _,
            record,
          ) => (
            <span className="text-sm tabular-nums">
              {salaryLabel(
                record,
              )}
            </span>
          ),
        },

        {
          key: "tierCode",
          header:
            "Dependency Tier",
          width: "17%",
          sortable: true,

          render: (
            _,
            record,
          ) => (
            <div className="space-y-1 text-sm">
              <p>
                {
                  record.tierCode
                }
              </p>

              {record.tierDescription && (
                <p className="text-muted-foreground">
                  {
                    record.tierDescription
                  }
                </p>
              )}
            </div>
          ),
        },

        {
          key:
            "benefitName",
          header: "Benefits",
          width: "23%",

          render: (
            _,
            record,
          ) => (
            <div className="space-y-1 text-sm">
              <p>
                {
                  record.benefitName
                }
              </p>

              <p className="text-muted-foreground">
                Office setup:{" "}
                {record.officeSetup
                  ? "Yes"
                  : "No"}
              </p>

              <p
                className={
                  record.isActive
                    ? "text-emerald-700"
                    : "text-muted-foreground"
                }
              >
                {record.isActive
                  ? "Active"
                  : "Inactive"}
              </p>
            </div>
          ),
        },
      ],
      [],
    );

  const cards = [
    {
      id: "all" as const,
      title:
        "Total Grades",
      count:
        counts.total,
      Icon: Layers,
      className: "",
    },

    {
      id:
        "active" as const,
      title:
        "Active Grades",
      count:
        counts.active,
      Icon: CircleCheck,
      className:
        styles.activeCard,
    },

    {
      id:
        "inactive" as const,
      title:
        "Inactive Grades",
      count:
        counts.inactive,
      Icon: CircleMinus,
      className:
        styles.inactiveCard,
    },
  ];

  const deploymentTabs =
    useMemo(
      () => [
        {
          value: "all",
          label: "All",
        },

        ...deploymentModels.map(
          (model) => ({
            value:
              model.deploymentId,

            label:
              model.deploymentName,
          }),
        ),
      ],
      [deploymentModels],
    );

  return (
    <div
      className={`${styles.workspace} min-h-full bg-background p-4 md:p-6`}
    >
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-5">
        <h1 className="text-xl font-bold text-foreground">
          Salary &amp; Grade
        </h1>

        {error && (
          <p
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div
          className={
            styles.cards
          }
        >
          {cards.map(
            (card) => (
              <Button
                key={
                  card.id
                }
                type="button"
                variant="outline"
                aria-pressed={
                  status ===
                  card.id
                }
                onClick={() =>
                  setStatus(
                    card.id,
                  )
                }
                className={[
                  styles.raised,
                  card.className,
                  "h-auto w-full justify-start whitespace-normal",

                  status ===
                  card.id
                    ? "ring-2 ring-primary ring-offset-2"
                    : "",
                ].join(" ")}
              >
                <span className="flex items-start gap-3">
                  <card.Icon
                    aria-hidden="true"
                    className="mt-1 size-7 shrink-0"
                  />

                  <span>
                    <span className="block text-sm font-medium">
                      {
                        card.title
                      }
                    </span>

                    <span className="mt-2 block text-3xl font-bold tabular-nums">
                      {ready
                        ? card.count
                        : "—"}
                    </span>
                  </span>
                </span>
              </Button>
            ),
          )}

          <Button
            type="button"
            disabled={
              !ready ||
              Boolean(error)
            }
            onClick={() =>
              router.push(
                CREATE_GRADE_PATH,
              )
            }
            className={`${styles.raised} ${styles.addCard} block h-auto w-full whitespace-normal`}
          >
            <span className="flex items-center justify-between">
              <Plus
                aria-hidden="true"
                className="size-7"
              />

              <ArrowRight
                aria-hidden="true"
                className="size-5"
              />
            </span>

            <span className="mt-3 block text-sm font-semibold">
              Add New Grade
            </span>
          </Button>
        </div>

        <section
          aria-label="Grade directory"
          className="min-w-0 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">
              Grade Directory
            </h2>

            <Button
              type="button"
              variant="outline"
              className="h-10 w-full justify-start gap-2 sm:w-80"
              disabled={
                !ready ||
                Boolean(error)
              }
              onClick={() =>
                setFindOpen(
                  true,
                )
              }
            >
              <Search
                aria-hidden="true"
                className="size-4"
              />

              Find a Grade
            </Button>
          </div>

          <div
            className={
              styles.groupTabs
            }
          >
            <TabsButton
              value={
                deployment
              }
              onValueChange={(
                value,
              ) => {
                setDeployment(
                  value,
                );

                setStatus(
                  "all",
                );
              }}
              tabs={
                deploymentTabs
              }
            />
          </div>

          <DataTable<SalaryGradeConfigurationDto>
            key={`${deployment}-${status}`}
            className={
              styles.directory
            }
            columns={
              columns
            }
            data={records}
            keyField="salaryGradeId"
            loading={
              loading ||
              !ready
            }
            pageSize={10}
            pageSizeOptions={[
              10,
              20,
              50,
            ]}
            rowActions={[
              {
                label:
                  "View Full Details",

                icon: (
                  <Eye className="size-4" />
                ),

                onClick: (
                  record,
                ) =>
                  setSelectedRecord(
                    record,
                  ),
              },
            ]}
            emptyMessage="No Salary & Grade configurations found."
          />
        </section>

        {findOpen && (
          <FindGradeDialog
            onClose={() =>
              setFindOpen(
                false,
              )
            }
            onView={(
              record,
            ) => {
              setFindOpen(
                false,
              );

              setSelectedRecord(
                record,
              );
            }}
          />
        )}

        <Dialog
          open={
            selectedRecord !==
            null
          }
          onOpenChange={(
            open,
          ) => {
            if (!open) {
              setSelectedRecord(
                null,
              );
            }
          }}
        >
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-[650px]">
            <DialogHeader>
              <DialogTitle>
                {selectedRecord
                  ? `${selectedRecord.gradeCode} — Grade Details`
                  : "Grade Details"}
              </DialogTitle>

              <DialogDescription>
                Saved Salary
                &amp; Grade
                configuration.
              </DialogDescription>
            </DialogHeader>

            {selectedRecord && (
              <div className="space-y-4 text-sm">
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
                  <dt className="text-muted-foreground">
                    Deployment
                  </dt>

                  <dd>
                    {
                      selectedRecord.deploymentName
                    }
                  </dd>

                  <dt className="text-muted-foreground">
                    Category
                  </dt>

                  <dd>
                    {categoryLabel(
                      selectedRecord,
                    )}
                  </dd>

                  <dt className="text-muted-foreground">
                    Designation
                  </dt>

                  <dd>
                    {designationLabel(
                      selectedRecord,
                    )}
                  </dd>

                  <dt className="text-muted-foreground">
                    Grade
                  </dt>

                  <dd>
                    {gradeLabel(
                      selectedRecord,
                    )}
                  </dd>

                  <dt className="text-muted-foreground">
                    Salary
                  </dt>

                  <dd className="tabular-nums">
                    {salaryLabel(
                      selectedRecord,
                    )}
                  </dd>

                  <dt className="text-muted-foreground">
                    Dependency
                    Tier
                  </dt>

                  <dd>
                    {tierLabel(
                      selectedRecord,
                    )}
                  </dd>

                  <dt className="text-muted-foreground">
                    Benefit
                  </dt>

                  <dd>
                    {
                      selectedRecord.benefitName
                    }
                  </dd>

                  <dt className="text-muted-foreground">
                    Office Setup
                  </dt>

                  <dd>
                    {selectedRecord.officeSetup
                      ? "Included"
                      : "Not included"}
                  </dd>

                  <dt className="text-muted-foreground">
                    Status
                  </dt>

                  <dd>
                    {selectedRecord.isActive
                      ? "Active"
                      : "Inactive"}
                  </dd>
                </dl>

                <section className="rounded-md border p-4">
                  <h3 className="mb-2 font-semibold">
                    Coverage
                    Preview
                  </h3>

                  <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-5">
                    {coverageFor(
                      selectedRecord,
                    ).map(
                      (line) => (
                        <li
                          key={
                            line
                          }
                        >
                          {
                            line
                          }
                        </li>
                      ),
                    )}
                  </ul>
                </section>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}