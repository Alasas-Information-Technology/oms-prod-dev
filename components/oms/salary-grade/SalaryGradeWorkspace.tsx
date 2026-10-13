"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import axios from "axios";

import {
  CircleCheck,
  CircleMinus,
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
  TabsButton,
} from "@/components/shared/TabsButton";

import {
  FindGradeDialog,
} from "./FindGradeDialog";

import {
  SalaryGradeDirectoryTable,
} from "./SalaryGradeDirectoryTable";

import {
  SalaryGradeDetailPanel,
} from "./SalaryGradeDetailPanel";

import {
  SalaryGradeKpiCard,
} from "./SalaryGradeKpiCard";

import {
  salaryGradeApi,
  type DeploymentModelDto,
  type SalaryGradeConfigurationDto,
  type SalaryGradeCounts,
} from "./salary-grade.api";

import styles from "./SalaryGrade.module.css";

const CREATE_GRADE_PATH =
  "/app/administration/master-data/salary-grade/create";

const PANEL_WIDTH =
  390;

const PANEL_ANIMATION_MS =
  300;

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

/* =========================================================
   ERROR MESSAGE
   ========================================================= */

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
      responseData?.error?.message ??
      responseData?.message ??
      error.message ??
      "Something went wrong."
    );
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong.";
}

/* =========================================================
   DEPLOYMENT ORDER
   ========================================================= */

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

/* =========================================================
   WORKSPACE
   ========================================================= */

export function SalaryGradeWorkspace() {
  const router =
    useRouter();

  const {
    setCustomCrumbs,
  } =
    usePageBarDispatch();

  const closeTimerRef =
    useRef<
      ReturnType<
        typeof setTimeout
      > | null
    >(
      null,
    );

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
    panelOpen,
    setPanelOpen,
  ] =
    useState(false);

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
     TIMER CLEANUP
     ========================================================= */

  useEffect(() => {
    return () => {
      if (
        closeTimerRef.current
      ) {
        clearTimeout(
          closeTimerRef.current,
        );
      }
    };
  }, []);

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
     OPEN DETAIL PANEL
     ========================================================= */

  function openDetailPanel(
    record:
      SalaryGradeConfigurationDto,
  ) {
    if (
      closeTimerRef.current
    ) {
      clearTimeout(
        closeTimerRef.current,
      );

      closeTimerRef.current =
        null;
    }

    setSelectedRecord(
      record,
    );

    requestAnimationFrame(
      () => {
        setPanelOpen(
          true,
        );
      },
    );
  }

  /* =========================================================
     CLOSE DETAIL PANEL
     ========================================================= */

  function closeDetailPanel() {
    setPanelOpen(
      false,
    );

    closeTimerRef.current =
      setTimeout(
        () => {
          setSelectedRecord(
            null,
          );

          closeTimerRef.current =
            null;
        },
        PANEL_ANIMATION_MS,
      );
  }

  /* =========================================================
     LOAD CONFIGURATIONS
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

          setSelectedRecord(
            (
              current,
            ) => {
              if (
                !current
              ) {
                return null;
              }

              const refreshed =
                response.data.find(
                  (
                    item,
                  ) =>
                    item.salaryGradeId ===
                    current.salaryGradeId,
                );

              return (
                refreshed ??
                current
              );
            },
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

  /* =========================================================
     REFRESH ON WINDOW FOCUS
     ========================================================= */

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
     STATUS CHANGE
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
     DEPLOYMENT TABS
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
    <div className="min-h-full w-full min-w-0 bg-background p-4 md:p-6">

      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-5">

        {/* =====================================================
            PAGE TITLE
            ===================================================== */}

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
            KPI CARDS
            ===================================================== */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <SalaryGradeKpiCard
            title="Total Grades"
            value={
              ready
                ? counts.total
                : "—"
            }
            description="All salary-grade configurations"
            icon={
              Layers
            }
            tone="total"
            selected={
              status ===
              "all"
            }
            onClick={() => {
              setStatus(
                "all",
              );
            }}
          />

          <SalaryGradeKpiCard
            title="Active Grades"
            value={
              ready
                ? counts.active
                : "—"
            }
            description="Currently active configurations"
            icon={
              CircleCheck
            }
            tone="active"
            selected={
              status ===
              "active"
            }
            onClick={() => {
              setStatus(
                "active",
              );
            }}
          />

          <SalaryGradeKpiCard
            title="Inactive Grades"
            value={
              ready
                ? counts.inactive
                : "—"
            }
            description="Currently inactive configurations"
            icon={
              CircleMinus
            }
            tone="inactive"
            selected={
              status ===
              "inactive"
            }
            onClick={() => {
              setStatus(
                "inactive",
              );
            }}
          />

          <SalaryGradeKpiCard
            title="Add New Grade"
            value="Create"
            description="Create a salary-grade configuration"
            icon={
              Plus
            }
            tone="add"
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
          />

        </div>

        {/* =====================================================
            GRADE DIRECTORY
            ===================================================== */}

        <section className="min-w-0">

          {/* ===================================================
              TITLE
              =================================================== */}

          <h2 className="mb-3 text-base font-semibold">
            Grade Directory
          </h2>

          {/* ===================================================
              TABLE + SIDE PANEL
              =================================================== */}

          <div
            className="
              grid
              min-w-0
              items-start
              gap-0
              transition-[grid-template-columns,column-gap]
              duration-300
              ease-in-out
            "
            style={{
              gridTemplateColumns:
                panelOpen
                  ? `minmax(0,1fr) ${PANEL_WIDTH}px`
                  : "minmax(0,1fr) 0px",

              columnGap:
                panelOpen
                  ? "20px"
                  : "0px",
            }}
          >

            {/* =================================================
                LEFT SIDE
                ================================================= */}

            <div className="min-w-0">

              {/* ===============================================
                  TABS + FIND A GRADE
                  SAME LINE
                  =============================================== */}

              <div
                className="
                  mb-3
                  flex
                  min-w-0
                  flex-col
                  gap-3
                  sm:flex-row
                  sm:items-center
                  sm:justify-between
                "
              >

                {/* DEPLOYMENT TABS */}

                <div
                  className="min-w-0 shrink-0"
                >
                  <div
                    className={
                      styles.groupTabs
                    }
                    style={{
                      width:
                        "auto",
                    }}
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

                        if (
                          panelOpen
                        ) {
                          closeDetailPanel();
                        }
                      }}
                      tabs={
                        deploymentTabs
                      }
                    />
                  </div>
                </div>

                {/* FIND GRADE */}

                <Button
                  type="button"
                  variant="outline"
                  className="
                    h-10
                    w-full
                    shrink-0
                    justify-start
                    gap-2
                    sm:w-[260px]
                  "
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
                  <Search className="size-4" />

                  Find a Grade
                </Button>

              </div>

              {/* ===============================================
                  TABLE
                  =============================================== */}

              <SalaryGradeDirectoryTable
                records={
                  records
                }
                loading={
                  loading ||
                  !ready
                }
                selectedRecordId={
                  panelOpen
                    ? selectedRecord
                        ?.salaryGradeId ??
                      null
                    : null
                }
                onView={(
                  record,
                ) => {
                  openDetailPanel(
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

            </div>

            {/* =================================================
                RIGHT SUMMARY PANEL
                ================================================= */}

            <aside
              className={`
                min-w-0
                overflow-hidden
                transition-all
                duration-300
                ease-in-out

                ${
                  panelOpen
                    ? "translate-x-0 opacity-100"
                    : "pointer-events-none translate-x-5 opacity-0"
                }
              `}
            >
              {selectedRecord && (
                <div
                  style={{
                    width:
                      `${PANEL_WIDTH}px`,
                  }}
                >
                  <SalaryGradeDetailPanel
                    record={
                      selectedRecord
                    }
                    onClose={
                      closeDetailPanel
                    }
                    onRequestStatusChange={(
                      record,
                    ) => {
                      setStatusTarget(
                        record,
                      );
                    }}
                  />
                </div>
              )}
            </aside>

          </div>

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

              openDetailPanel(
                record,
              );
            }}
          />
        )}

        {/* =====================================================
            STATUS CONFIRMATION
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