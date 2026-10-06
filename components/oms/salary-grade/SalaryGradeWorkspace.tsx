"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  ArrowRight,
  CircleCheck,
  CircleMinus,
  Eye,
  Layers,
  Plus,
  Search,
} from "lucide-react";

import {
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";

import {
  Button,
} from "@/components/ui/button";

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

import {
  TabsButton,
} from "@/components/shared/TabsButton";

import {
  FindGradeDialog,
} from "./FindGradeDialog";

import {
  DEPLOYMENTS,
  readConfigurations,
  salaryLabel,
  subscribeConfigurations,
} from "./grade-configuration";

import type {
  Configuration,
  Deployment,
} from "./grade-configuration";

import {
  clearLegacySalaryGradeBrowserData,
} from "./sg-memory-store";

import styles from "./SalaryGrade.module.css";

const CREATE_GRADE_PATH =
  "/app/administration/master-data/salary-grade/create";

type StatusFilter =
  | "all"
  | "active"
  | "inactive";

type DeploymentFilter =
  | "all"
  | Deployment;

const deploymentColours: Record<
  Deployment,
  string
> = {
  onsite: styles.green,

  offsite:
    styles.blue,

  national:
    styles.purple,
};

function deploymentLabel(
  value: string,
) {
  return (
    DEPLOYMENTS.find(
      (deployment) =>
        deployment.id ===
        value,
    )?.label ?? value
  );
}

export function SalaryGradeWorkspace() {
  const router =
    useRouter();

  const {
    setCustomCrumbs,
  } = usePageBarDispatch();

  const [
    records,
    setRecords,
  ] = useState<
    Configuration[]
  >([]);

  const [
    ready,
    setReady,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(
    null,
  );

  const [
    status,
    setStatus,
  ] = useState<StatusFilter>(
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
  ] = useState<
    Configuration | null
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
    clearLegacySalaryGradeBrowserData();

    function loadRecords() {
      try {
        setRecords(
          readConfigurations(),
        );

        setError(null);
      } catch (cause) {
        setError(
          cause instanceof
            Error
            ? cause.message
            : "Salary & Grade data could not be loaded.",
        );
      } finally {
        setReady(true);
      }
    }

    loadRecords();

    return subscribeConfigurations(
      loadRecords,
    );
  }, []);

  const activeCount =
    records.filter(
      (record) =>
        record.active,
    ).length;

  const inactiveCount =
    records.length -
    activeCount;

  const filteredRecords =
    useMemo(
      () =>
        records.filter(
          (record) => {
            const matchesDeployment =
              deployment ===
                "all" ||
              record.deployment ===
                deployment;

            const matchesStatus =
              status ===
                "all" ||
              record.active ===
                (status ===
                  "active");

            return (
              matchesDeployment &&
              matchesStatus
            );
          },
        ),

      [
        records,
        deployment,
        status,
      ],
    );

  const columns =
    useMemo<
      ColumnDef<Configuration>[]
    >(
      () => [
        {
          key:
            "gradeCode",

          header:
            "Grade Code / Grade",

          width:
            "19%",

          sortable:
            true,

          render: (
            _,
            record,
          ) => (
            <div className="space-y-1 text-sm">
              <p className="font-semibold">
                {
                  record.gradeCode
                }
              </p>

              <p>
                {
                  record.gradeDetails
                }
              </p>

              <p
                className={
                  deploymentColours[
                    record.deployment as Deployment
                  ]
                }
              >
                {deploymentLabel(
                  record.deployment,
                )}
              </p>
            </div>
          ),
        },

        {
          key:
            "designation",

          header:
            "Designation / Category",

          width:
            "24%",

          sortable:
            true,

          render: (
            _,
            record,
          ) => (
            <div className="space-y-1 text-sm">
              <p>
                {
                  record.designation
                }
              </p>

              <p className="text-muted-foreground">
                {
                  record.category
                }
              </p>
            </div>
          ),
        },

        {
          key:
            "minimum",

          header:
            "Salary Range",

          width:
            "19%",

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
          key:
            "tier",

          header:
            "Dependency Tier",

          width:
            "17%",

          sortable:
            true,
        },

        {
          key:
            "package",

          header:
            "Benefits",

          width:
            "21%",

          render: (
            _,
            record,
          ) => (
            <div className="space-y-1 text-sm">
              <p>
                {
                  record.package
                }
              </p>

              <p className="text-muted-foreground">
                Office
                setup:{" "}
                {record.officeSetup
                  ? "Yes"
                  : "No"}
              </p>

              <p
                className={
                  record.active
                    ? "text-emerald-700"
                    : "text-muted-foreground"
                }
              >
                {record.active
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
      id:
        "all" as const,

      title:
        "Total Grades",

      count:
        records.length,

      Icon:
        Layers,

      className: "",
    },

    {
      id:
        "active" as const,

      title:
        "Active Grades",

      count:
        activeCount,

      Icon:
        CircleCheck,

      className:
        styles.activeCard,
    },

    {
      id:
        "inactive" as const,

      title:
        "Inactive Grades",

      count:
        inactiveCount,

      Icon:
        CircleMinus,

      className:
        styles.inactiveCard,
    },
  ];

  return (
    <div
      className={`${styles.workspace} min-h-full bg-background p-4 md:p-6`}
    >
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-5">
        <h1 className="text-xl font-bold text-foreground">
          Salary &amp;
          Grade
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
              Add New
              Grade
            </span>
          </Button>
        </div>

        <section
          aria-label="Grade directory"
          className="min-w-0 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">
              Grade
              Directory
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

              Find a
              Grade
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
              onValueChange={
                setDeployment
              }
              tabs={[
                {
                  value:
                    "all",

                  label:
                    "All",
                },

                {
                  value:
                    "onsite",

                  label:
                    "Onsite–Remote",
                },

                {
                  value:
                    "offsite",

                  label:
                    "Offsite–Abroad",
                },

                {
                  value:
                    "national",

                  label:
                    "UAE Nationals",
                },
              ]}
            />
          </div>

          <DataTable<Configuration>
            key={`${deployment}-${status}`}
            className={
              styles.directory
            }
            columns={
              columns
            }
            data={
              filteredRecords
            }
            keyField="id"
            loading={
              !ready
            }
            pageSize={
              10
            }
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
            emptyMessage="No Salary & Grade records found. Use Add New Grade after creating the required S&G Masters."
          />
        </section>

        {findOpen && (
          <FindGradeDialog
            records={
              records
            }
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
                  ? `${selectedRecord.gradeCode} — ${selectedRecord.gradeDetails}`
                  : "Grade Details"}
              </DialogTitle>

              <DialogDescription>
                Salary
                &amp;
                Grade
                combination
                details.
              </DialogDescription>
            </DialogHeader>

            {selectedRecord && (
              <div className="space-y-4 text-sm">
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-3">
                  {[
                    [
                      "Deployment",

                      deploymentLabel(
                        selectedRecord.deployment,
                      ),
                    ],

                    [
                      "Category",

                      selectedRecord.category,
                    ],

                    [
                      "Designation",

                      selectedRecord.designation,
                    ],

                    [
                      "Grade Code",

                      selectedRecord.gradeCode,
                    ],

                    [
                      "Grade Details",

                      selectedRecord.gradeDetails,
                    ],

                    [
                      "Salary",

                      salaryLabel(
                        selectedRecord,
                      ),
                    ],

                    [
                      "Dependency tier",

                      selectedRecord.tier,
                    ],

                    [
                      "Benefit",

                      selectedRecord.package,
                    ],

                    [
                      "Office setup",

                      selectedRecord.officeSetup
                        ? "Included"
                        : "Not included",
                    ],
                  ].map(
                    ([
                      label,
                      text,
                    ]) => (
                      <div
                        key={
                          label
                        }
                        className="contents"
                      >
                        <dt className="text-muted-foreground">
                          {
                            label
                          }
                        </dt>

                        <dd className="break-words">
                          {
                            text
                          }
                        </dd>
                      </div>
                    ),
                  )}
                </dl>

                <section className="rounded-md border p-4">
                  <h3 className="mb-2 font-semibold">
                    Coverage
                    Preview
                  </h3>

                  <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-5">
                    {selectedRecord.coverage.map(
                      (
                        line,
                      ) => (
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