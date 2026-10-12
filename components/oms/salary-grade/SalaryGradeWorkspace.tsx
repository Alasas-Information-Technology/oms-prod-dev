"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import axios from "axios";

import {
  ArrowRight,
  CircleCheck,
  CircleMinus,
  Layers,
  Plus,
  Search,
} from "lucide-react";

import { usePageBarDispatch } from "@/components/ui/layouts/page-bar-context";
import { Button } from "@/components/ui/button";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  TabsButton,
} from "@/components/shared/TabsButton";

import {
  FindGradeDialog,
} from "./FindGradeDialog";

import {
  SalaryGradeDirectoryTable,
  SalaryGradeStatusBadge,
} from "./SalaryGradeDirectoryTable";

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

const EMPTY_COUNTS:
  SalaryGradeCounts = {
    total: 0,
    active: 0,
    inactive: 0,
  };

function getErrorMessage(
  error: unknown,
): string {
  if (
    axios.isAxiosError(
      error,
    )
  ) {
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

  return error instanceof
    Error
    ? error.message
    : "Something went wrong.";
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

function deploymentColour(
  code: string,
): string {
  switch (code) {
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

export function SalaryGradeWorkspace() {
  const router =
    useRouter();

  const {
    setCustomCrumbs,
  } =
    usePageBarDispatch();

  const [
    deploymentModels,
    setDeploymentModels,
  ] =
    useState<
      DeploymentModelDto[]
    >([]);

  const [
    records,
    setRecords,
  ] =
    useState<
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
  ] =
    useState(false);

  const [
    loading,
    setLoading,
  ] =
    useState(false);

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
    deploymentId,
    setDeploymentId,
  ] =
    useState(
      "all",
    );

  const [
    findOpen,
    setFindOpen,
  ] =
    useState(false);

  const [
    selectedRecord,
    setSelectedRecord,
  ] =
    useState<
      SalaryGradeConfigurationDto | null
    >(
      null,
    );

  const [
    statusTarget,
    setStatusTarget,
  ] =
    useState<
      SalaryGradeConfigurationDto | null
    >(
      null,
    );

  const [
    statusSaving,
    setStatusSaving,
  ] =
    useState(false);

  /* =========================================================
     BREADCRUMBS
     ========================================================= */

  useEffect(() => {
    setCustomCrumbs([
      {
        label:
          "Administration",
      },

      {
        label:
          "Salary & Grade",

        isCurrent:
          true,
      },
    ]);

    return () => {
      setCustomCrumbs(
        null,
      );
    };
  }, [
    setCustomCrumbs,
  ]);

  /* =========================================================
     LOAD DEPLOYMENT MODELS
     ========================================================= */

  useEffect(() => {
    let cancelled =
      false;

    async function loadDeployments() {
      try {
        const response =
          await salaryGradeApi
            .deploymentModels
            .getAll();

        if (
          cancelled
        ) {
          return;
        }

        setDeploymentModels(
          response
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
          cancelled
        ) {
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
      cancelled =
        true;
    };
  }, []);

  /* =========================================================
     LOAD SALARY & GRADE CONFIGURATIONS
     ========================================================= */

  const loadRecords =
    useCallback(
      async () => {
        setLoading(
          true,
        );

        try {
          const response =
            await salaryGradeApi
              .configurations
              .getAll({
                deploymentId:
                  deploymentId ===
                  "all"
                    ? undefined
                    : deploymentId,

                isActive:
                  status ===
                  "all"
                    ? undefined
                    : status ===
                      "active",

                page:
                  1,

                pageSize:
                  100,
              });

          setRecords(
            response.data,
          );

          setCounts(
            response.counts,
          );

          setError(
            null,
          );
        } catch (
          cause
        ) {
          setRecords(
            [],
          );

          setCounts(
            EMPTY_COUNTS,
          );

          setError(
            getErrorMessage(
              cause,
            ),
          );
        } finally {
          setReady(
            true,
          );

          setLoading(
            false,
          );
        }
      },
      [
        deploymentId,
        status,
      ],
    );

  useEffect(() => {
    void loadRecords();
  }, [
    loadRecords,
  ]);

  useEffect(() => {
    const handleFocus =
      () => {
        void loadRecords();
      };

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
  }, [
    loadRecords,
  ]);

  /* =========================================================
     CHANGE ACTIVE / INACTIVE STATUS
     ========================================================= */

  async function confirmStatusChange() {
    if (
      !statusTarget ||
      statusSaving
    ) {
      return;
    }

    setStatusSaving(
      true,
    );

    setError(
      null,
    );

    try {
      const updated =
        await salaryGradeApi
          .configurations
          .update(
            statusTarget
              .salaryGradeId,

            {
              isActive:
                !statusTarget
                  .isActive,
            },
          );

      setSelectedRecord(
        (
          current,
        ) => {
          if (
            current
              ?.salaryGradeId ===
            updated
              .salaryGradeId
          ) {
            return updated;
          }

          return current;
        },
      );

      setStatusTarget(
        null,
      );

      await loadRecords();
    } catch (
      cause
    ) {
      setError(
        getErrorMessage(
          cause,
        ),
      );
    } finally {
      setStatusSaving(
        false,
      );
    }
  }

  /* =========================================================
     KPI CARDS
     ========================================================= */

  const cards = [
    {
      id:
        "all" as const,

      title:
        "Total Grades",

      count:
        counts.total,

      Icon:
        Layers,

      cardClass:
        styles.totalCard,
    },

    {
      id:
        "active" as const,

      title:
        "Active Grades",

      count:
        counts.active,

      Icon:
        CircleCheck,

      cardClass:
        styles.activeCard,
    },

    {
      id:
        "inactive" as const,

      title:
        "Inactive Grades",

      count:
        counts.inactive,

      Icon:
        CircleMinus,

      cardClass:
        styles.inactiveCard,
    },
  ];

  /* =========================================================
     DEPLOYMENT FILTER TABS
     ========================================================= */

  const deploymentTabs =
    useMemo(
      () => [
        {
          value:
            "all",

          label:
            "All",
        },

        ...deploymentModels.map(
          (
            model,
          ) => ({
            value:
              model.deploymentId,

            label:
              model.deploymentName,
          }),
        ),
      ],
      [
        deploymentModels,
      ],
    );

  /* =========================================================
     RENDER
     ========================================================= */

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

        {/* =====================================================
            FULL COLOURED 3D KPI CARDS
            ===================================================== */}

        <div
          className={
            styles.cards
          }
        >
          {cards.map(
            (
              card,
            ) => {
              const selected =
                status ===
                card.id;

              return (
                <button
                  key={
                    card.id
                  }
                  type="button"
                  aria-pressed={
                    selected
                  }
                  onClick={() => {
                    setStatus(
                      card.id,
                    );
                  }}
                  className={[
                    styles.kpiCard,

                    card.cardClass,

                    selected
                      ? styles.selectedKpi
                      : "",
                  ].join(
                    " ",
                  )}
                >
                  <span
                    className={
                      styles.kpiContent
                    }
                  >
                    <card.Icon
                      aria-hidden="true"
                      className={
                        styles.kpiIcon
                      }
                    />

                    <span
                      className={
                        styles.kpiText
                      }
                    >
                      <span
                        className={
                          styles.kpiTitle
                        }
                      >
                        {
                          card.title
                        }
                      </span>

                      <span
                        className={
                          styles.kpiNumber
                        }
                      >
                        {ready
                          ? card.count
                          : "—"}
                      </span>
                    </span>
                  </span>
                </button>
              );
            },
          )}

          {/* ADD NEW GRADE 3D CARD */}

          <button
            type="button"
            disabled={
              !ready ||
              Boolean(
                error,
              )
            }
            onClick={() => {
              router.push(
                CREATE_GRADE_PATH,
              );
            }}
            className={`${styles.kpiCard} ${styles.addCard}`}
          >
            <span
              className={
                styles.addCardContent
              }
            >
              <span
                className={
                  styles.addCardTop
                }
              >
                <Plus
                  aria-hidden="true"
                  className={
                    styles.kpiIcon
                  }
                />

                <ArrowRight
                  aria-hidden="true"
                  className="size-6 text-white"
                />
              </span>

              <span
                className={
                  styles.addCardLabel
                }
              >
                Add New Grade
              </span>
            </span>
          </button>
        </div>

        {/* =====================================================
            GRADE DIRECTORY
            ===================================================== */}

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
                Boolean(
                  error,
                )
              }
              onClick={() => {
                setFindOpen(
                  true,
                );
              }}
            >
              <Search
                aria-hidden="true"
                className="size-4"
              />

              Find a Grade
            </Button>
          </div>

          {/* DEPLOYMENT FILTER */}

          <div
            className={
              styles.groupTabs
            }
          >
            <TabsButton
              value={
                deploymentId
              }
              onValueChange={(
                value,
              ) => {
                setDeploymentId(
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

          {/* DIRECTORY TABLE */}

          <SalaryGradeDirectoryTable
            records={
              records
            }
            loading={
              loading ||
              !ready
            }
            selectedRecordId={
              selectedRecord
                ?.salaryGradeId ??
              null
            }
            onView={(
              record,
            ) => {
              setSelectedRecord(
                record,
              );
            }}
            onRequestStatusChange={(
              record,
            ) => {
              setStatusTarget(
                record,
              );
            }}
          />
        </section>

        {/* =====================================================
            FIND GRADE DIALOG
            ===================================================== */}

        {findOpen && (
          <FindGradeDialog
            onClose={() => {
              setFindOpen(
                false,
              );
            }}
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

        {/* =====================================================
            RIGHT DETAILS DRAWER
            ===================================================== */}

        <Sheet
          open={
            selectedRecord !==
            null
          }
          onOpenChange={(
            open,
          ) => {
            if (
              !open
            ) {
              setSelectedRecord(
                null,
              );
            }
          }}
        >
          <SheetContent
            side="right"
            className="w-[92vw] overflow-y-auto p-0 sm:max-w-[460px]"
          >
            {selectedRecord && (
              <>
                <SheetHeader className="border-b border-border/70 px-6 py-5 pr-16">

                  <SheetTitle className="sr-only">
                    Grade Details
                  </SheetTitle>

                  <SheetDescription className="sr-only">
                    Full details
                    for grade{" "}
                    {
                      selectedRecord
                        .gradeCode
                    }
                    .
                  </SheetDescription>

                  <div className="flex min-h-8 items-center">
                    <SalaryGradeStatusBadge
                      active={
                        selectedRecord
                          .isActive
                      }
                      large
                    />
                  </div>
                </SheetHeader>

                <div className="space-y-6 px-6 py-6">

                  {/* DEPLOYMENT */}

                  <section
                    className={
                      styles.drawerSection
                    }
                  >
                    <p
                      className={
                        styles.drawerLabel
                      }
                    >
                      Deployment
                    </p>

                    <p
                      className={`${styles.drawerValue} ${deploymentColour(
                        selectedRecord
                          .deploymentCode,
                      )}`}
                    >
                      {
                        selectedRecord
                          .deploymentName
                      }
                    </p>
                  </section>

                  {/* CATEGORY */}

                  <section
                    className={
                      styles.drawerSection
                    }
                  >
                    <p
                      className={
                        styles.drawerLabel
                      }
                    >
                      Category
                    </p>

                    <p
                      className={
                        styles.drawerValue
                      }
                    >
                      {
                        selectedRecord
                          .categoryCode
                      }
                    </p>

                    <p
                      className={
                        styles.drawerLabel
                      }
                      style={{
                        marginTop:
                          "22px",
                      }}
                    >
                      Category
                      Summary
                    </p>

                    <p
                      className={
                        styles.drawerSummary
                      }
                    >
                      {selectedRecord
                        .categoryDetails ??
                        "No category summary has been provided."}
                    </p>
                  </section>

                  {/* GRADE */}

                  <section
                    className={
                      styles.drawerSection
                    }
                  >
                    <p
                      className={
                        styles.drawerLabel
                      }
                    >
                      Grade Code
                    </p>

                    <p className="text-xl font-bold text-foreground">
                      {
                        selectedRecord
                          .gradeCode
                      }
                    </p>

                    <p
                      className={
                        styles.drawerLabel
                      }
                      style={{
                        marginTop:
                          "22px",
                      }}
                    >
                      Grade
                      Summary
                    </p>

                    <p
                      className={
                        styles.drawerSummary
                      }
                    >
                      {selectedRecord
                        .gradeDetails ??
                        "No grade summary has been provided."}
                    </p>
                  </section>

                  {/* PRICE RANGE */}

                  <section
                    className={
                      styles.priceCard
                    }
                  >
                    <p
                      className={
                        styles.drawerLabel
                      }
                    >
                      Price Range
                    </p>

                    <p className="mt-2 text-lg font-bold tabular-nums text-foreground">
                      {salaryLabel(
                        selectedRecord,
                      )}
                    </p>
                  </section>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* =====================================================
            ACTIVE / INACTIVE CONFIRMATION
            ===================================================== */}

        <AlertDialog
          open={
            statusTarget !==
            null
          }
          onOpenChange={(
            open,
          ) => {
            if (
              !open &&
              !statusSaving
            ) {
              setStatusTarget(
                null,
              );
            }
          }}
        >
          <AlertDialogContent>

            <AlertDialogHeader>

              <AlertDialogTitle>
                {statusTarget
                  ?.isActive
                  ? "Change to Inactive?"
                  : "Change to Active?"}
              </AlertDialogTitle>

              <AlertDialogDescription>
                {statusTarget
                  ? `${
                      statusTarget
                        .gradeCode
                    } will be changed from ${
                      statusTarget
                        .isActive
                        ? "Active to Inactive"
                        : "Inactive to Active"
                    }. Are you sure you want to continue?`
                  : "Confirm the status change."}
              </AlertDialogDescription>

            </AlertDialogHeader>

            <AlertDialogFooter>

              <AlertDialogCancel
                disabled={
                  statusSaving
                }
              >
                Cancel
              </AlertDialogCancel>

              <AlertDialogAction
                disabled={
                  statusSaving
                }
                className={
                  statusTarget
                    ?.isActive
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                }
                onClick={(
                  event,
                ) => {
                  event.preventDefault();

                  void confirmStatusChange();
                }}
              >
                {statusSaving
                  ? "Updating..."
                  : statusTarget
                        ?.isActive
                    ? "Change to Inactive"
                    : "Change to Active"}
              </AlertDialogAction>

            </AlertDialogFooter>

          </AlertDialogContent>
        </AlertDialog>

      </div>
    </div>
  );
}