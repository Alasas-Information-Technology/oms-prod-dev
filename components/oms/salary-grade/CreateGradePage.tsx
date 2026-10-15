"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import axios from "axios";

import {
  ArrowLeft,
  Check,
  CheckCircle2,
} from "lucide-react";

import {
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";

import {
  Button,
} from "@/components/ui/button";

import {
  Input,
} from "@/components/ui/input";

import {
  Label,
} from "@/components/ui/label";

import {
  MasterSearch,
} from "./MasterSearch";

import {
  salaryGradeApi,
  type CategoryDto,
  type DeploymentModelDto,
  type DesignationDto,
  type GradeDto,
} from "./salary-grade.api";

interface Selection {
  deploymentId:
    string;

  categoryId:
    string;

  designationId:
    string;

  gradeId:
    string;
}

interface Masters {
  deployments:
    DeploymentModelDto[];

  categories:
    CategoryDto[];

  designations:
    DesignationDto[];

  grades:
    GradeDto[];
}

const EMPTY_SELECTION:
  Selection = {
    deploymentId:
      "",

    categoryId:
      "",

    designationId:
      "",

    gradeId:
      "",
  };

const STEPS = [
  "Grade Details",
  "Review & Save",
] as const;

const SALARY_GRADE_PATH =
  "/app/administration/master-data/salary-grade";

/* =========================================================
   ERROR
   ========================================================= */

function getErrorMessage(
  error:
    unknown,
): string {
  if (
    axios.isAxiosError(
      error,
    )
  ) {
    const responseData =
      error.response?.data as
        | {
            message?:
              string;

            error?: {
              message?:
                string;
            };
          }
        | undefined;

    return (
      responseData
        ?.error
        ?.message ??
      responseData
        ?.message ??
      error.message ??
      "Something went wrong."
    );
  }

  return error instanceof
    Error
    ? error.message
    : "Something went wrong.";
}

/* =========================================================
   MONEY
   ========================================================= */

function money(
  value:
    number,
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

/* =========================================================
   LABELS
   ========================================================= */

function categoryLabel(
  category:
    CategoryDto,
): string {
  return category.categoryDetails
    ? `${category.categoryCode} — ${category.categoryDetails}`
    : category.categoryCode;
}

function designationLabel(
  designation:
    DesignationDto,
): string {
  return `${designation.designationCode} — ${designation.designationName}`;
}

function gradeLabel(
  grade:
    GradeDto,
): string {
  return grade.gradeDetails
    ? `${grade.gradeCode} — ${grade.gradeDetails}`
    : grade.gradeCode;
}

/* =========================================================
   MODE OF OUTSOURCE COLOUR

   Uses code first, then name.

   That means newly-added names such as
   "Offsite abroad" still receive the
   blue theme even with a different code.
   ========================================================= */

function deploymentTone(
  deployment:
    DeploymentModelDto,
):
  | "green"
  | "blue"
  | "purple"
  | "default" {
  const code =
    deployment.deploymentCode
      .trim()
      .toUpperCase();

  const name =
    deployment.deploymentName
      .trim()
      .toLowerCase();

  if (
    code ===
      "ONS-REM" ||
    name.includes(
      "onsite",
    ) ||
    name.includes(
      "remote",
    )
  ) {
    return "green";
  }

  if (
    code ===
      "OFF-ABR" ||
    name.includes(
      "offsite",
    ) ||
    name.includes(
      "abroad",
    )
  ) {
    return "blue";
  }

  if (
    code ===
      "UAE-NAT" ||
    name.includes(
      "uae",
    ) ||
    name.includes(
      "national",
    )
  ) {
    return "purple";
  }

  return "default";
}

/* =========================================================
   BUTTON STYLE

   SELECTED = FILLED COLOUR
   NOT SELECTED = LIGHT BORDER
   ========================================================= */

function deploymentButtonClass(
  deployment:
    DeploymentModelDto,

  selected:
    boolean,
): string {
  const base =
    "relative h-12 justify-center whitespace-normal rounded-lg border px-4 text-sm font-semibold transition-all duration-200";

  const tone =
    deploymentTone(
      deployment,
    );

  if (
    selected
  ) {
    if (
      tone ===
      "green"
    ) {
      return `${base} border-emerald-500 bg-emerald-100 text-emerald-800 shadow-sm ring-2 ring-emerald-200 ring-offset-1 hover:bg-emerald-100`;
    }

    if (
      tone ===
      "blue"
    ) {
      return `${base} border-blue-500 bg-blue-100 text-blue-800 shadow-sm ring-2 ring-blue-200 ring-offset-1 hover:bg-blue-100`;
    }

    if (
      tone ===
      "purple"
    ) {
      return `${base} border-violet-500 bg-violet-100 text-violet-800 shadow-sm ring-2 ring-violet-200 ring-offset-1 hover:bg-violet-100`;
    }

    return `${base} border-primary bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/25 ring-offset-1 hover:bg-primary`;
  }

  if (
    tone ===
    "green"
  ) {
    return `${base} border-emerald-200 bg-background text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50`;
  }

  if (
    tone ===
    "blue"
  ) {
    return `${base} border-blue-200 bg-background text-blue-700 hover:border-blue-300 hover:bg-blue-50`;
  }

  if (
    tone ===
    "purple"
  ) {
    return `${base} border-violet-200 bg-background text-violet-700 hover:border-violet-300 hover:bg-violet-50`;
  }

  return `${base} border-border bg-background text-foreground hover:bg-muted/40`;
}

/* =========================================================
   ORDER
   ========================================================= */

function deploymentOrder(
  code:
    string,
): number {
  switch (
    code
  ) {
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
   PAGE
   ========================================================= */

export function CreateGradePage() {
  const router =
    useRouter();

  const {
    setCustomCrumbs,
  } =
    usePageBarDispatch();

  const [
    step,
    setStep,
  ] =
    useState(
      0,
    );

  const [
    masters,
    setMasters,
  ] =
    useState<
      Masters | null
    >(
      null,
    );

  const [
    selection,
    setSelection,
  ] =
    useState<Selection>(
      EMPTY_SELECTION,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(
      true,
    );

  const [
    saving,
    setSaving,
  ] =
    useState(
      false,
    );

  const [
    loadError,
    setLoadError,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    error,
    setError,
  ] =
    useState<
      string | null
    >(
      null,
    );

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

        href:
          SALARY_GRADE_PATH,
      },

      {
        label:
          "Create New Grade",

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
     LOAD MASTERS
     ========================================================= */

  useEffect(() => {
    let cancelled =
      false;

    async function loadMasters() {
      setLoading(
        true,
      );

      setLoadError(
        null,
      );

      try {
        const [
          deployments,
          categories,
          designations,
          grades,
        ] =
          await Promise.all([
            salaryGradeApi
              .deploymentModels
              .getAll(),

            salaryGradeApi
              .categories
              .getAll({
                isActive:
                  true,

                page:
                  1,

                pageSize:
                  100,
              }),

            salaryGradeApi
              .designations
              .getAll({
                isActive:
                  true,

                page:
                  1,

                pageSize:
                  100,
              }),

            salaryGradeApi
              .grades
              .getAll({
                isActive:
                  true,

                page:
                  1,

                pageSize:
                  100,
              }),
          ]);

        if (
          cancelled
        ) {
          return;
        }

        setMasters({
          deployments:
            deployments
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

          categories:
            categories.data.filter(
              (
                item,
              ) =>
                item.isActive &&
                !item.isDeleted,
            ),

          designations:
            designations.data.filter(
              (
                item,
              ) =>
                item.isActive &&
                !item.isDeleted,
            ),

          grades:
            grades.data.filter(
              (
                item,
              ) =>
                item.isActive &&
                !item.isDelete,
            ),
        });
      } catch (
        cause
      ) {
        if (
          !cancelled
        ) {
          setLoadError(
            getErrorMessage(
              cause,
            ),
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

    void loadMasters();

    return () => {
      cancelled =
        true;
    };
  }, []);

  /* =========================================================
     SELECTED VALUES
     ========================================================= */

  const selectedDeployment =
    masters?.deployments.find(
      (
        item,
      ) =>
        item.deploymentId ===
        selection.deploymentId,
    );

  const selectedCategory =
    masters?.categories.find(
      (
        item,
      ) =>
        item.categoryId ===
        selection.categoryId,
    );

  const selectedDesignation =
    masters?.designations.find(
      (
        item,
      ) =>
        item.designationId ===
        selection.designationId,
    );

  const selectedGrade =
    masters?.grades.find(
      (
        item,
      ) =>
        item.gradeId ===
        selection.gradeId,
    );

  /* =========================================================
     SEARCH OPTIONS
     ========================================================= */

  const categoryOptions =
    useMemo(
      () =>
        masters?.categories.map(
          (
            item,
          ) => ({
            id:
              item.categoryId,

            label:
              categoryLabel(
                item,
              ),
          }),
        ) ?? [],
      [
        masters,
      ],
    );

  const designationOptions =
    useMemo(
      () =>
        masters?.designations.map(
          (
            item,
          ) => ({
            id:
              item.designationId,

            label:
              designationLabel(
                item,
              ),
          }),
        ) ?? [],
      [
        masters,
      ],
    );

  const gradeOptions =
    useMemo(
      () =>
        masters?.grades.map(
          (
            item,
          ) => ({
            id:
              item.gradeId,

            label:
              gradeLabel(
                item,
              ),
          }),
        ) ?? [],
      [
        masters,
      ],
    );

  /* =========================================================
     SALARY RANGE
     ========================================================= */

  const salaryRange =
    useMemo(
      () => {
        if (
          !selectedGrade
        ) {
          return "Select a grade to view its salary range";
        }

        if (
          selectedGrade.minSalary ===
            null ||
          selectedGrade.maxSalary ===
            null
        ) {
          return "Salary range not configured";
        }

        return `AED ${money(
          selectedGrade.minSalary,
        )} – AED ${money(
          selectedGrade.maxSalary,
        )}`;
      },
      [
        selectedGrade,
      ],
    );

  /* =========================================================
     CHANGE
     ========================================================= */

  function change<
    K extends keyof Selection,
  >(
    key:
      K,

    value:
      Selection[K],
  ) {
    setSelection(
      (
        current,
      ) => ({
        ...current,

        [key]:
          value,
      }),
    );

    setError(
      null,
    );
  }

  /* =========================================================
     VALIDATE
     ========================================================= */

  function validate():
    boolean {
    if (
      !selectedDeployment
    ) {
      setError(
        "Choose a Mode of Outsource to continue.",
      );

      return false;
    }

    if (
      !selectedCategory
    ) {
      setError(
        "Choose a category to continue.",
      );

      return false;
    }

    if (
      !selectedDesignation
    ) {
      setError(
        "Choose a designation to continue.",
      );

      return false;
    }

    if (
      !selectedGrade
    ) {
      setError(
        "Choose a grade to continue.",
      );

      return false;
    }

    if (
      selectedGrade.minSalary ===
        null ||
      selectedGrade.maxSalary ===
        null
    ) {
      setError(
        "The selected grade does not have a complete salary range. Update it in Grade Master first.",
      );

      return false;
    }

    if (
      selectedGrade.minSalary >
      selectedGrade.maxSalary
    ) {
      setError(
        "The selected grade has an invalid salary range. Update it in Grade Master first.",
      );

      return false;
    }

    return true;
  }

  function continueToReview() {
    if (
      !validate()
    ) {
      return;
    }

    setError(
      null,
    );

    setStep(
      1,
    );
  }

  /* =========================================================
     SAVE
     ========================================================= */

  async function save() {
    if (
      !validate()
    ) {
      return;
    }

    if (
      !selectedDeployment ||
      !selectedCategory ||
      !selectedDesignation ||
      !selectedGrade
    ) {
      return;
    }

    setSaving(
      true,
    );

    setError(
      null,
    );

    try {
      await salaryGradeApi
        .configurations
        .create({
          deploymentId:
            selectedDeployment
              .deploymentId,

          categoryId:
            selectedCategory
              .categoryId,

          designationId:
            selectedDesignation
              .designationId,

          gradeId:
            selectedGrade
              .gradeId,

          isActive:
            true,
        });

      router.push(
        SALARY_GRADE_PATH,
      );

      router.refresh();
    } catch (
      cause
    ) {
      setError(
        getErrorMessage(
          cause,
        ),
      );

      setSaving(
        false,
      );
    }
  }

  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <main className="min-h-full bg-background p-4 md:p-6">

      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-7">

        {/* HEADER */}

        <header className="flex items-center gap-3 border-b pb-5">

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Back to Salary and Grade"
            onClick={() => {
              router.push(
                SALARY_GRADE_PATH,
              );
            }}
          >
            <ArrowLeft className="size-4" />
          </Button>

          <div>

            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Salary &amp;
              Grade
            </p>

            <h1 className="mt-1 text-xl font-bold text-foreground">
              Create New
              Grade
            </h1>

          </div>

        </header>

        {/* STEPS */}

        <ol
          className="grid grid-cols-2 gap-3"
          aria-label="Creation steps"
        >
          {STEPS.map(
            (
              label,
              index,
            ) => {
              const complete =
                index <
                step;

              const current =
                index ===
                step;

              return (
                <li
                  key={
                    label
                  }
                  aria-current={
                    current
                      ? "step"
                      : undefined
                  }
                  className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${
                    current
                      ? "border-primary bg-primary/5 text-foreground"
                      : complete
                        ? "border-emerald-200 bg-emerald-50/60 text-emerald-800"
                        : "text-muted-foreground"
                  }`}
                >

                  <span
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      current
                        ? "border-primary bg-primary text-primary-foreground"
                        : complete
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-border bg-background"
                    }`}
                  >
                    {complete ? (
                      <Check className="size-4" />
                    ) : (
                      index +
                      1
                    )}
                  </span>

                  {
                    label
                  }

                </li>
              );
            },
          )}
        </ol>

        {/* LOAD ERROR */}

        {loadError && (
          <p
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {
              loadError
            }
          </p>
        )}

        {/* FORM */}

        <section className="rounded-xl border bg-card p-5 shadow-sm md:p-7">

          <div className="mb-7 border-b pb-5">

            <h2 className="text-lg font-semibold">
              {
                STEPS[
                  step
                ]
              }
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {step ===
              0
                ? "Choose Mode of Outsource, Category, Designation and Grade. Salary is inherited from Grade Master."
                : "Review the configuration before saving it."}
            </p>

          </div>

          {loading && (
            <p className="text-sm text-muted-foreground">
              Loading Salary
              &amp; Grade
              masters...
            </p>
          )}

          {/* ===================================================
              STEP 1
              =================================================== */}

          {!loading &&
            masters &&
            step ===
              0 && (
              <div className="grid gap-6">

                {/* MODE OF OUTSOURCE */}

                <fieldset className="space-y-3">

                  <legend className="text-sm font-medium">
                    Mode of
                    Outsource{" "}

                    <span className="text-destructive">
                      *
                    </span>
                  </legend>

                  <div className="grid gap-3 sm:grid-cols-3">

                    {masters.deployments.map(
                      (
                        item,
                      ) => {
                        const selected =
                          selection.deploymentId ===
                          item.deploymentId;

                        return (
                          <Button
                            key={
                              item.deploymentId
                            }
                            type="button"
                            variant="outline"
                            aria-pressed={
                              selected
                            }
                            className={deploymentButtonClass(
                              item,
                              selected,
                            )}
                            onClick={() => {
                              change(
                                "deploymentId",
                                item.deploymentId,
                              );
                            }}
                          >
                            {
                              item.deploymentName
                            }
                          </Button>
                        );
                      },
                    )}

                  </div>

                </fieldset>

                {/* CATEGORY + DESIGNATION */}

                <div className="grid gap-6 lg:grid-cols-2">

                  <MasterSearch
                    label="Category"
                    value={
                      selection.categoryId
                    }
                    options={
                      categoryOptions
                    }
                    onChange={(
                      value,
                    ) => {
                      change(
                        "categoryId",
                        value,
                      );
                    }}
                  />

                  <MasterSearch
                    label="Designation"
                    value={
                      selection.designationId
                    }
                    options={
                      designationOptions
                    }
                    onChange={(
                      value,
                    ) => {
                      change(
                        "designationId",
                        value,
                      );
                    }}
                  />

                </div>

                {/* GRADE + SALARY */}

                <div className="grid gap-6 lg:grid-cols-2">

                  <MasterSearch
                    label="Grade"
                    value={
                      selection.gradeId
                    }
                    options={
                      gradeOptions
                    }
                    onChange={(
                      value,
                    ) => {
                      change(
                        "gradeId",
                        value,
                      );
                    }}
                  />

                  <div className="space-y-2">

                    <Label htmlFor="salary-range">
                      Salary
                      Range
                    </Label>

                    <Input
                      id="salary-range"
                      readOnly
                      aria-readonly="true"
                      value={
                        salaryRange
                      }
                      className="h-11 bg-muted/40 font-medium"
                    />

                    <p className="text-xs text-muted-foreground">
                      Read only ·
                      inherited
                      from Grade
                      Master
                    </p>

                  </div>

                </div>

              </div>
            )}

          {/* ===================================================
              REVIEW
              =================================================== */}

          {!loading &&
            masters &&
            step ===
              1 && (
              <div className="space-y-6">

                <dl className="divide-y rounded-lg border">

                  {[
                    [
                      "Mode of Outsource",
                      selectedDeployment
                        ?.deploymentName ??
                        "—",
                    ],

                    [
                      "Category",
                      selectedCategory
                        ? categoryLabel(
                            selectedCategory,
                          )
                        : "—",
                    ],

                    [
                      "Designation",
                      selectedDesignation
                        ? designationLabel(
                            selectedDesignation,
                          )
                        : "—",
                    ],

                    [
                      "Grade",
                      selectedGrade
                        ? gradeLabel(
                            selectedGrade,
                          )
                        : "—",
                    ],

                    [
                      "Salary Range",
                      salaryRange,
                    ],

                    [
                      "Initial Status",
                      "Active",
                    ],
                  ].map(
                    (
                      [
                        label,
                        value,
                      ],
                    ) => (
                      <div
                        key={
                          label
                        }
                        className="grid gap-1 px-4 py-4 sm:grid-cols-[180px_1fr] sm:gap-4"
                      >
                        <dt className="text-sm font-medium text-muted-foreground">
                          {
                            label
                          }
                        </dt>

                        <dd className="text-sm font-semibold text-foreground">
                          {
                            value
                          }
                        </dd>
                      </div>
                    ),
                  )}

                </dl>

                <div className="rounded-lg border bg-muted/30 p-4">

                  <div className="flex items-center gap-2 text-sm font-semibold">

                    <CheckCircle2 className="size-4" />

                    Ready to
                    Save

                  </div>

                  <p className="mt-2 text-sm text-muted-foreground">
                    This will
                    create a
                    Salary &amp;
                    Grade
                    configuration
                    using only
                    Mode of
                    Outsource,
                    Category,
                    Designation
                    and Grade.
                  </p>

                </div>

              </div>
            )}

          {/* ERROR */}

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {
                error
              }
            </p>
          )}

          {/* FOOTER */}

          <footer className="mt-8 flex flex-col-reverse justify-between gap-3 border-t pt-5 sm:flex-row">

            <Button
              type="button"
              variant="outline"
              disabled={
                saving
              }
              onClick={() => {
                if (
                  step ===
                  0
                ) {
                  router.push(
                    SALARY_GRADE_PATH,
                  );
                } else {
                  setError(
                    null,
                  );

                  setStep(
                    0,
                  );
                }
              }}
            >
              {step ===
              0
                ? "Cancel"
                : "Back"}
            </Button>

            {step ===
            0 ? (
              <Button
                type="button"
                disabled={
                  loading ||
                  !masters ||
                  Boolean(
                    loadError,
                  )
                }
                onClick={
                  continueToReview
                }
              >
                Next:
                Review
              </Button>
            ) : (
              <Button
                type="button"
                disabled={
                  saving ||
                  Boolean(
                    loadError,
                  )
                }
                onClick={() => {
                  void save();
                }}
              >
                {saving
                  ? "Saving..."
                  : "Save New Grade"}
              </Button>
            )}

          </footer>

        </section>

      </div>

    </main>
  );
}