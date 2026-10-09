"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
} from "lucide-react";

import { usePageBarDispatch } from "@/components/ui/layouts/page-bar-context";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

import { MasterSearch } from "./MasterSearch";
import {
  salaryGradeApi,
  type BenefitDto,
  type CategoryDto,
  type DependencyTierDto,
  type DeploymentModelDto,
  type DesignationDto,
  type GradeDto,
} from "./salary-grade.api";

import styles from "./SalaryGrade.module.css";

interface Selection {
  deploymentId: string;
  categoryId: string;
  designationId: string;
  gradeId: string;
  tierId: string;
  benefitId: string;
  officeSetup: boolean;
}

interface Masters {
  deployments: DeploymentModelDto[];
  categories: CategoryDto[];
  designations: DesignationDto[];
  grades: GradeDto[];
  tiers: DependencyTierDto[];
  benefits: BenefitDto[];
}

const EMPTY: Selection = {
  deploymentId: "",
  categoryId: "",
  designationId: "",
  gradeId: "",
  tierId: "",
  benefitId: "",
  officeSetup: false,
};

const STEPS = [
  "Grade Details",
  "Benefits",
  "Review & Save",
];

const SALARY_GRADE_PATH =
  "/app/administration/master-data/salary-grade";

function money(value: number): string {
  return value.toLocaleString("en-AE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data as
      | {
          message?: string;
          error?: {
            message?: string;
          };
        }
      | undefined;

    return (
      responseData?.message ??
      responseData?.error?.message ??
      error.message ??
      "Something went wrong."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}

function categoryLabel(category: CategoryDto): string {
  return category.categoryDetails
    ? `${category.categoryCode} — ${category.categoryDetails}`
    : category.categoryCode;
}

function designationLabel(
  designation: DesignationDto,
): string {
  return `${designation.designationCode} — ${designation.designationName}`;
}

function gradeLabel(grade: GradeDto): string {
  return grade.gradeDetails
    ? `${grade.gradeCode} — ${grade.gradeDetails}`
    : grade.gradeCode;
}

function tierLabel(tier: DependencyTierDto): string {
  return tier.description
    ? `${tier.tierCode} — ${tier.description}`
    : tier.tierCode;
}

function deploymentStyle(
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

export function CreateGradePage() {
  const router = useRouter();

  const { setCustomCrumbs } =
    usePageBarDispatch();

  const [step, setStep] = useState(0);

  const [masters, setMasters] =
    useState<Masters | null>(null);

  const [value, setValue] =
    useState<Selection>(EMPTY);

  const [loading, setLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [saving, setSaving] =
    useState(false);

  useEffect(() => {
    setCustomCrumbs([
      {
        label: "Administration",
      },
      {
        label: "Salary & Grade",
        href: SALARY_GRADE_PATH,
      },
      {
        label: "Create New Grade",
        isCurrent: true,
      },
    ]);

    return () => {
      setCustomCrumbs(null);
    };
  }, [setCustomCrumbs]);

  useEffect(() => {
    let cancelled = false;

    async function loadMasters() {
      setLoading(true);
      setLoadError(null);

      try {
        const [
          deployments,
          categoriesResponse,
          designationsResponse,
          gradesResponse,
          tiersResponse,
          benefitsResponse,
        ] = await Promise.all([
          salaryGradeApi.deploymentModels.getAll(),

          salaryGradeApi.categories.getAll({
            isActive: true,
            page: 1,
            pageSize: 100,
          }),

          salaryGradeApi.designations.getAll({
            isActive: true,
            page: 1,
            pageSize: 100,
          }),

          salaryGradeApi.grades.getAll({
            isActive: true,
            page: 1,
            pageSize: 100,
          }),

          salaryGradeApi.dependencyTiers.getAll({
            isActive: true,
            page: 1,
            pageSize: 100,
          }),

          salaryGradeApi.benefits.getAll({
            isActive: true,
            page: 1,
            pageSize: 100,
          }),
        ]);

        if (cancelled) {
          return;
        }

        setMasters({
          deployments: deployments
            .filter(
              (deployment) =>
                deployment.isActive &&
                !deployment.isDeleted,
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

          categories:
            categoriesResponse.data.filter(
              (category) =>
                category.isActive &&
                !category.isDeleted,
            ),

          designations:
            designationsResponse.data.filter(
              (designation) =>
                designation.isActive &&
                !designation.isDeleted,
            ),

          grades:
            gradesResponse.data.filter(
              (grade) =>
                grade.isActive &&
                !grade.isDelete,
            ),

          tiers:
            tiersResponse.data.filter(
              (tier) =>
                tier.isActive &&
                !tier.isDeleted,
            ),

          benefits:
            benefitsResponse.data.filter(
              (benefit) =>
                benefit.isActive &&
                !benefit.isDeleted,
            ),
        });
      } catch (loadMasterError) {
        if (cancelled) {
          return;
        }

        setLoadError(
          getErrorMessage(loadMasterError),
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadMasters();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedDeployment =
    masters?.deployments.find(
      (deployment) =>
        deployment.deploymentId ===
        value.deploymentId,
    );

  const selectedCategory =
    masters?.categories.find(
      (category) =>
        category.categoryId ===
        value.categoryId,
    );

  const selectedDesignation =
    masters?.designations.find(
      (designation) =>
        designation.designationId ===
        value.designationId,
    );

  const selectedGrade =
    masters?.grades.find(
      (grade) =>
        grade.gradeId === value.gradeId,
    );

  const selectedTier =
    masters?.tiers.find(
      (tier) =>
        tier.tierId === value.tierId,
    );

  const selectedBenefit =
    masters?.benefits.find(
      (benefit) =>
        benefit.benefitId ===
        value.benefitId,
    );

  const deploymentOptions =
    useMemo(
      () =>
        masters?.deployments.map(
          (deployment) => ({
            id: deployment.deploymentId,
            label: deployment.deploymentName,
          }),
        ) ?? [],
      [masters],
    );

  const categoryOptions =
    useMemo(
      () =>
        masters?.categories.map(
          (category) => ({
            id: category.categoryId,
            label: categoryLabel(category),
          }),
        ) ?? [],
      [masters],
    );

  const designationOptions =
    useMemo(
      () =>
        masters?.designations.map(
          (designation) => ({
            id: designation.designationId,
            label:
              designationLabel(
                designation,
              ),
          }),
        ) ?? [],
      [masters],
    );

  const gradeOptions =
    useMemo(
      () =>
        masters?.grades.map((grade) => ({
          id: grade.gradeId,
          label: gradeLabel(grade),
        })) ?? [],
      [masters],
    );

  const tierOptions =
    useMemo(
      () =>
        masters?.tiers.map((tier) => ({
          id: tier.tierId,
          label: tierLabel(tier),
        })) ?? [],
      [masters],
    );

  const benefitOptions =
    useMemo(
      () =>
        masters?.benefits.map(
          (benefit) => ({
            id: benefit.benefitId,
            label: benefit.benefitName,
          }),
        ) ?? [],
      [masters],
    );

  const salaryText = useMemo(() => {
    if (!selectedGrade) {
      return "Automatically shown from the selected grade";
    }

    if (
      selectedGrade.minSalary === null ||
      selectedGrade.maxSalary === null
    ) {
      return "Salary range not configured";
    }

    return `AED ${money(
      selectedGrade.minSalary,
    )} – ${money(
      selectedGrade.maxSalary,
    )}`;
  }, [selectedGrade]);

  const coverage = useMemo(() => {
    const lines: string[] = [];

    if (selectedTier) {
      lines.push(
        `Dependency tier: ${
          selectedTier.description ??
          selectedTier.tierCode
        }.`,
      );
    } else {
      lines.push(
        "Select a dependency tier.",
      );
    }

    if (selectedBenefit) {
      lines.push(
        `Benefit: ${selectedBenefit.benefitName}.`,
      );

      if (
        selectedBenefit.benefitDescription
      ) {
        lines.push(
          selectedBenefit.benefitDescription,
        );
      }
    } else {
      lines.push(
        "Select a benefit from Benefit Master.",
      );
    }

    lines.push(
      `Office setup: ${
        value.officeSetup
          ? "included"
          : "not included"
      }.`,
    );

    return lines;
  }, [
    selectedTier,
    selectedBenefit,
    value.officeSetup,
  ]);

  function change<
    K extends keyof Selection,
  >(
    key: K,
    next: Selection[K],
  ) {
    setValue((current) => ({
      ...current,
      [key]: next,
    }));

    setError(null);
  }

  function continueToBenefits() {
    if (!selectedDeployment) {
      setError(
        "Choose a deployment type to continue.",
      );

      return;
    }

    if (!selectedCategory) {
      setError(
        "Choose a category from Category Master.",
      );

      return;
    }

    if (!selectedDesignation) {
      setError(
        "Choose a designation from Designation Master.",
      );

      return;
    }

    if (!selectedGrade) {
      setError(
        "Choose a grade from Grade Master.",
      );

      return;
    }

    if (
      selectedGrade.minSalary === null ||
      selectedGrade.maxSalary === null
    ) {
      setError(
        "This grade has no complete salary range. Set its minimum and maximum salary in Grade Master first.",
      );

      return;
    }

    if (
      selectedGrade.minSalary >
      selectedGrade.maxSalary
    ) {
      setError(
        "This grade has an invalid salary range. Correct it in Grade Master first.",
      );

      return;
    }

    setError(null);
    setStep(1);
  }

  function continueToReview() {
    if (!selectedTier) {
      setError(
        "Choose a dependency tier to continue.",
      );

      return;
    }

    if (!selectedBenefit) {
      setError(
        "Choose a benefit from Benefit Master.",
      );

      return;
    }

    setError(null);
    setStep(2);
  }

  async function save() {
    if (
      !selectedDeployment ||
      !selectedCategory ||
      !selectedDesignation ||
      !selectedGrade ||
      !selectedTier ||
      !selectedBenefit
    ) {
      setError(
        "Complete all required fields before saving.",
      );

      return;
    }

    setSaving(true);
    setError(null);

    try {
      await salaryGradeApi.configurations.create(
        {
          deploymentId:
            selectedDeployment.deploymentId,

          categoryId:
            selectedCategory.categoryId,

          designationId:
            selectedDesignation.designationId,

          gradeId:
            selectedGrade.gradeId,

          tierId:
            selectedTier.tierId,

          benefitId:
            selectedBenefit.benefitId,

          officeSetup:
            value.officeSetup,

          isActive: true,
        },
      );

      router.push(SALARY_GRADE_PATH);
      router.refresh();
    } catch (saveError) {
      setError(
        getErrorMessage(saveError),
      );

      setSaving(false);
    }
  }

  return (
    <main
      className={`${styles.workspace} min-h-full bg-background p-4 md:p-6`}
    >
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-7">
        <header className="flex items-center gap-3 border-b pb-5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Back to Salary and Grade"
            onClick={() =>
              router.push(
                SALARY_GRADE_PATH,
              )
            }
          >
            <ArrowLeft
              aria-hidden="true"
              className="size-4"
            />
          </Button>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Salary &amp; Grade
            </p>

            <h1 className="mt-1 text-xl font-bold text-foreground">
              Create New Grade
            </h1>
          </div>
        </header>

        <ol
          className={styles.wizardSteps}
          aria-label="Grade configuration steps"
        >
          {STEPS.map(
            (label, index) => {
              const complete =
                index < step;

              const current =
                index === step;

              return (
                <li
                  key={label}
                  className={`${styles.wizardStep} ${
                    current
                      ? styles.wizardStepCurrent
                      : ""
                  } ${
                    complete
                      ? styles.wizardStepComplete
                      : ""
                  }`}
                  aria-current={
                    current
                      ? "step"
                      : undefined
                  }
                >
                  <span
                    className={
                      styles.wizardNumber
                    }
                  >
                    {complete ? (
                      <Check
                        aria-hidden="true"
                        className="size-4"
                      />
                    ) : (
                      index + 1
                    )}
                  </span>

                  <span>{label}</span>
                </li>
              );
            },
          )}
        </ol>

        {loadError && (
          <p
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {loadError}
          </p>
        )}

        {loading && (
          <p
            role="status"
            className="text-sm text-muted-foreground"
          >
            Loading Salary &amp; Grade
            masters...
          </p>
        )}

        <section
          className={
            styles.wizardPanel
          }
          aria-labelledby="step-heading"
        >
          <div className="mb-7 border-b pb-5">
            <h2
              id="step-heading"
              className="text-lg font-semibold"
            >
              {STEPS[step]}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {step === 0 &&
                "Choose the deployment and existing master records. Salary fills from the selected grade."}

              {step === 1 &&
                "Choose one dependency tier and one existing benefit. Office setup is separate."}

              {step === 2 &&
                "Check the selected details, then save the new grade configuration."}
            </p>
          </div>

          {masters &&
            step === 0 && (
              <div
                className={
                  styles.formFields
                }
              >
                <fieldset className="space-y-3">
                  <legend className="text-sm font-medium">
                    Deployment Type{" "}
                    <span className="text-destructive">
                      *
                    </span>
                  </legend>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {masters.deployments.map(
                      (deployment) => (
                        <Button
                          key={
                            deployment.deploymentId
                          }
                          type="button"
                          variant="outline"
                          aria-pressed={
                            value.deploymentId ===
                            deployment.deploymentId
                          }
                          className={`h-12 ${deploymentStyle(
                            deployment.deploymentCode,
                          )} ${
                            value.deploymentId ===
                            deployment.deploymentId
                              ? "border-current ring-1 ring-current"
                              : ""
                          }`}
                          onClick={() =>
                            change(
                              "deploymentId",
                              deployment.deploymentId,
                            )
                          }
                        >
                          {
                            deployment.deploymentName
                          }
                        </Button>
                      ),
                    )}
                  </div>
                </fieldset>

                <MasterSearch
                  label="Category"
                  value={
                    value.categoryId
                  }
                  options={
                    categoryOptions
                  }
                  onChange={(id) =>
                    change(
                      "categoryId",
                      id,
                    )
                  }
                />

                <MasterSearch
                  label="Designation"
                  value={
                    value.designationId
                  }
                  options={
                    designationOptions
                  }
                  onChange={(id) =>
                    change(
                      "designationId",
                      id,
                    )
                  }
                />

                <MasterSearch
                  label="Existing Grade"
                  value={value.gradeId}
                  options={gradeOptions}
                  onChange={(id) =>
                    change(
                      "gradeId",
                      id,
                    )
                  }
                />

                <div className="space-y-2">
                  <Label htmlFor="grade-salary-range">
                    Salary Range (AED)
                  </Label>

                  <Input
                    id="grade-salary-range"
                    readOnly
                    aria-readonly="true"
                    aria-live="polite"
                    className={
                      styles.autoSalary
                    }
                    value={salaryText}
                  />

                  <p className="text-xs text-muted-foreground">
                    Read only ·
                    Automatically filled
                    from Grade Master
                  </p>
                </div>
              </div>
            )}

          {masters &&
            step === 1 && (
              <div
                className={
                  styles.formFields
                }
              >
                <MasterSearch
                  label="Dependency Tier"
                  value={value.tierId}
                  options={tierOptions}
                  onChange={(id) =>
                    change("tierId", id)
                  }
                />

                <MasterSearch
                  label="Benefit"
                  value={
                    value.benefitId
                  }
                  options={
                    benefitOptions
                  }
                  onChange={(id) =>
                    change(
                      "benefitId",
                      id,
                    )
                  }
                />

                {!benefitOptions.length && (
                  <p
                    role="status"
                    className="text-sm text-amber-700"
                  >
                    No active benefits
                    are available in
                    Benefit Master.
                  </p>
                )}

                <div className="space-y-2">
                  <div className="flex items-start gap-3 rounded-md border p-4">
                    <Checkbox
                      id="configuration-office"
                      checked={
                        value.officeSetup
                      }
                      onCheckedChange={(
                        checked,
                      ) =>
                        change(
                          "officeSetup",
                          checked === true,
                        )
                      }
                    />

                    <div className="space-y-1">
                      <Label htmlFor="configuration-office">
                        Include Office
                        Setup
                      </Label>

                      <p className="text-sm text-muted-foreground">
                        This is
                        independent of
                        the selected
                        benefit.
                      </p>
                    </div>
                  </div>
                </div>

                <section
                  aria-label="Coverage preview"
                  className="rounded-lg border bg-muted/30 p-4"
                >
                  <h3 className="mb-2 text-sm font-semibold">
                    Coverage Preview
                  </h3>

                  <ul
                    className="max-h-36 list-disc space-y-1 overflow-y-auto pl-5 text-sm"
                    aria-live="polite"
                  >
                    {coverage.map(
                      (line, index) => (
                        <li
                          key={`${index}-${line}`}
                        >
                          {line}
                        </li>
                      ),
                    )}
                  </ul>
                </section>
              </div>
            )}

          {masters &&
            step === 2 && (
              <div
                className={
                  styles.reviewContent
                }
              >
                <dl
                  className={
                    styles.reviewList
                  }
                >
                  {[
                    [
                      "Deployment Type",
                      selectedDeployment?.deploymentName ??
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
                      selectedGrade &&
                      selectedGrade.minSalary !==
                        null &&
                      selectedGrade.maxSalary !==
                        null
                        ? `AED ${money(
                            selectedGrade.minSalary,
                          )} – ${money(
                            selectedGrade.maxSalary,
                          )}`
                        : "Not configured",
                    ],
                    [
                      "Dependency Tier",
                      selectedTier
                        ? tierLabel(
                            selectedTier,
                          )
                        : "—",
                    ],
                    [
                      "Benefit",
                      selectedBenefit?.benefitName ??
                        "—",
                    ],
                    [
                      "Office Setup",
                      value.officeSetup
                        ? "Included"
                        : "Not included",
                    ],
                  ].map(
                    ([label, text]) => (
                      <div
                        key={label}
                        className={
                          styles.reviewRow
                        }
                      >
                        <dt>{label}</dt>

                        <dd>{text}</dd>
                      </div>
                    ),
                  )}
                </dl>

                <section
                  aria-label="Coverage preview"
                  className="rounded-lg border bg-muted/30 p-4"
                >
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle2 className="size-4" />
                    Coverage Preview
                  </h3>

                  <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-5 text-sm">
                    {coverage.map(
                      (line, index) => (
                        <li
                          key={`${index}-${line}`}
                        >
                          {line}
                        </li>
                      ),
                    )}
                  </ul>
                </section>
              </div>
            )}

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <footer className="mt-8 flex flex-col-reverse justify-between gap-3 border-t pt-5 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => {
                if (step === 0) {
                  router.push(
                    SALARY_GRADE_PATH,
                  );

                  return;
                }

                setError(null);
                setStep(
                  (current) =>
                    current - 1,
                );
              }}
            >
              {step === 0
                ? "Cancel"
                : "Back"}
            </Button>

            {step === 0 && (
              <Button
                type="button"
                disabled={
                  loading ||
                  !masters ||
                  Boolean(loadError)
                }
                onClick={
                  continueToBenefits
                }
              >
                Next: Benefits
              </Button>
            )}

            {step === 1 && (
              <Button
                type="button"
                disabled={
                  loading ||
                  !masters ||
                  Boolean(loadError)
                }
                onClick={
                  continueToReview
                }
              >
                Next: Review
              </Button>
            )}

            {step === 2 && (
              <Button
                type="button"
                disabled={
                  saving ||
                  Boolean(loadError)
                }
                onClick={() =>
                  void save()
                }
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