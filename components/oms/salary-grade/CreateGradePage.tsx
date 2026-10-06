"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CheckCircle2 } from "lucide-react";

import { usePageBarDispatch } from "@/components/ui/layouts/page-bar-context";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

import { MasterSearch } from "./MasterSearch";

import {
  coverageFor,
  DEPLOYMENTS,
  duplicateKey,
  money,
  readConfigurations,
  readMasters,
  saveConfiguration,
  subscribeConfigurations,
} from "./grade-configuration";

import type {
  Configuration,
  Masters,
  Selection,
} from "./grade-configuration";

import {
  clearLegacySalaryGradeBrowserData,
  subscribeMasterStore,
} from "./sg-memory-store";

import styles from "./SalaryGrade.module.css";

const EMPTY: Selection = {
  deployment: "",
  categoryId: "",
  designationId: "",
  gradeId: "",
  tierId: "",
  packageId: "",
  officeSetup: false,
};

const STEPS = [
  "Grade Details",
  "Benefits",
  "Review & Save",
];

function deploymentName(value: string) {
  return (
    DEPLOYMENTS.find(
      (option) => option.id === value,
    )?.label ?? "—"
  );
}

export function CreateGradePage() {
  const router = useRouter();

  const { setCustomCrumbs } =
    usePageBarDispatch();

  const [step, setStep] =
    useState(0);

  const [masters, setMasters] =
    useState<Masters | null>(null);

  const [records, setRecords] =
    useState<Configuration[]>([]);

  const [value, setValue] =
    useState<Selection>(EMPTY);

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
        href: "/app/administration/master-data/salary-grade",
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
    clearLegacySalaryGradeBrowserData();

    const load = () => {
      try {
        setMasters(
          readMasters(),
        );

        setRecords(
          readConfigurations(),
        );

        setLoadError(null);
      } catch (cause) {
        setLoadError(
          cause instanceof Error
            ? cause.message
            : "Grade masters could not be loaded.",
        );
      }
    };

    load();

    const unsubscribeMasters =
      subscribeMasterStore(load);

    const unsubscribeConfigurations =
      subscribeConfigurations(load);

    return () => {
      unsubscribeMasters();
      unsubscribeConfigurations();
    };
  }, []);

  const grade =
    masters?.grades.find(
      (item) =>
        item.id === value.gradeId,
    );

  const selectedCategory =
    masters?.categories.find(
      (item) =>
        item.id === value.categoryId,
    )?.label;

  const selectedDesignation =
    masters?.designations.find(
      (item) =>
        item.id ===
        value.designationId,
    )?.label;

  const selectedPackage =
    masters?.packages.find(
      (item) =>
        item.id ===
        value.packageId,
    )?.label ?? "";

  const tierLabel =
    masters?.tiers.find(
      (item) =>
        item.id === value.tierId,
    )?.label ?? "";

  const coverage =
    useMemo(
      () =>
        coverageFor(
          selectedPackage,
          tierLabel,
          value.officeSetup,
        ),
      [
        selectedPackage,
        tierLabel,
        value.officeSetup,
      ],
    );

  const duplicate =
    records.find(
      (record) =>
        duplicateKey(record) ===
        duplicateKey(value),
    );

  function change<
    K extends keyof Selection,
  >(
    key: K,
    next: Selection[K],
  ) {
    setValue(
      (current) => ({
        ...current,
        [key]: next,
      }),
    );

    setError(null);
  }

  function continueToBenefits() {
    if (!value.deployment) {
      setError(
        "Choose a deployment type to continue.",
      );

      return;
    }

    if (
      !masters?.categories.some(
        (item) =>
          item.id ===
          value.categoryId,
      )
    ) {
      setError(
        "Choose a category from Category Master.",
      );

      return;
    }

    if (
      !masters.designations.some(
        (item) =>
          item.id ===
          value.designationId,
      )
    ) {
      setError(
        "Choose a designation from Designation Master.",
      );

      return;
    }

    if (!grade) {
      setError(
        "Choose a grade from Grade Master.",
      );

      return;
    }

    if (
      grade.minimum === null ||
      (!grade.unlimited &&
        grade.maximum === null)
    ) {
      setError(
        "This grade has no complete salary range. Set it in Grade Master first.",
      );

      return;
    }

    if (
      !grade.unlimited &&
      Number(grade.minimum) >
        Number(grade.maximum)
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
    if (
      !masters?.tiers.some(
        (item) =>
          item.id === value.tierId,
      )
    ) {
      setError(
        "Choose a dependency tier from Dependency Tier Master.",
      );

      return;
    }

    if (
      !masters.packages.some(
        (item) =>
          item.id ===
          value.packageId,
      )
    ) {
      setError(
        "Choose a benefit from Benefit Master.",
      );

      return;
    }

    if (duplicate) {
      setError(
        "This grade combination already exists. Change the deployment, category, designation, grade, or dependency tier.",
      );

      return;
    }

    setError(null);
    setStep(2);
  }

  function save() {
    if (!masters) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      saveConfiguration(value);

      router.push(
        "/app/administration/master-data/salary-grade",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not save this grade configuration.",
      );

      setSaving(false);
    }
  }

  return (
    <main
      className={`${styles.workspace} min-h-full bg-background p-4 md:p-6`}
    >
      <div className={styles.createPage}>
        {/* PAGE HEADER */}
        <header className={styles.createHeader}>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Back to Salary and Grade"
            onClick={() =>
              router.push(
                "/app/administration/master-data/salary-grade",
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

        {/* STEPS */}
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

                  <span>
                    {label}
                  </span>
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
            {loadError}
          </p>
        )}

        {/* MAIN FORM CARD */}
        <section
          className={
            styles.wizardPanel
          }
          aria-labelledby="step-heading"
        >
          <div
            className={
              styles.stepHeader
            }
          >
            <h2
              id="step-heading"
              className="text-lg font-semibold"
            >
              {STEPS[step]}
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {step === 0 &&
                "Choose the deployment and existing master records. Grade Code, Grade Details and Salary come directly from Grade Master."}

              {step === 1 &&
                "Choose the dependency tier and benefit. Office Setup is separate from the selected benefit."}

              {step === 2 &&
                "Review the selected Salary & Grade information before saving."}
            </p>
          </div>

          {/* STEP 1 */}
          {masters &&
            step === 0 && (
              <div
                className={
                  styles.formFieldsWide
                }
              >
                {/* DEPLOYMENT */}
                <fieldset
                  className={
                    styles.fullWidthField
                  }
                >
                  <legend className="mb-3 text-sm font-medium">
                    Deployment Type{" "}
                    <span className="text-destructive">
                      *
                    </span>
                  </legend>

                  <div
                    className={
                      styles.deploymentGrid
                    }
                  >
                    {DEPLOYMENTS.map(
                      (
                        option,
                        index,
                      ) => (
                        <Button
                          key={
                            option.id
                          }
                          type="button"
                          variant="outline"
                          aria-pressed={
                            value.deployment ===
                            option.id
                          }
                          className={`${styles.deploymentButton} ${
                            [
                              styles.green,
                              styles.blue,
                              styles.purple,
                            ][index]
                          } ${
                            value.deployment ===
                            option.id
                              ? styles.deploymentSelected
                              : ""
                          }`}
                          onClick={() =>
                            change(
                              "deployment",
                              option.id as Selection["deployment"],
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
                </fieldset>

                {/* CATEGORY */}
                <div
                  className={
                    styles.halfWidthField
                  }
                >
                  <MasterSearch
                    label="Category"
                    value={
                      value.categoryId
                    }
                    options={
                      masters.categories
                    }
                    onChange={(id) =>
                      change(
                        "categoryId",
                        id,
                      )
                    }
                  />
                </div>

                {/* DESIGNATION */}
                <div
                  className={
                    styles.halfWidthField
                  }
                >
                  <MasterSearch
                    label="Designation"
                    value={
                      value.designationId
                    }
                    options={
                      masters.designations
                    }
                    onChange={(id) =>
                      change(
                        "designationId",
                        id,
                      )
                    }
                  />
                </div>

                {/* GRADE */}
                <div
                  className={
                    styles.halfWidthField
                  }
                >
                  <MasterSearch
                    label="Existing Grade"
                    value={
                      value.gradeId
                    }
                    options={
                      masters.grades
                    }
                    onChange={(id) =>
                      change(
                        "gradeId",
                        id,
                      )
                    }
                  />
                </div>

                {/* SALARY */}
                <div
                  className={`${styles.halfWidthField} space-y-2`}
                >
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
                    value={
                      grade
                        ? grade.minimum ===
                            null ||
                          (!grade.unlimited &&
                            grade.maximum ===
                              null)
                          ? "Salary range not configured"
                          : `AED ${money(
                              grade.minimum,
                            )} – ${
                              grade.unlimited
                                ? "No upper limit"
                                : money(
                                    grade.maximum!,
                                  )
                            }`
                        : "Automatically shown from the selected grade"
                    }
                  />

                  <p className="text-xs text-muted-foreground">
                    Read only ·
                    Automatically
                    filled from Grade
                    Master
                  </p>
                </div>
              </div>
            )}

          {/* STEP 2 */}
          {masters &&
            step === 1 && (
              <div
                className={
                  styles.formFieldsWide
                }
              >
                {/* TIER */}
                <div
                  className={
                    styles.halfWidthField
                  }
                >
                  <MasterSearch
                    label="Dependency Tier"
                    value={
                      value.tierId
                    }
                    options={
                      masters.tiers
                    }
                    onChange={(id) =>
                      change(
                        "tierId",
                        id,
                      )
                    }
                  />
                </div>

                {/* BENEFIT */}
                <div
                  className={
                    styles.halfWidthField
                  }
                >
                  <MasterSearch
                    label="Benefit"
                    value={
                      value.packageId
                    }
                    options={
                      masters.packages
                    }
                    onChange={(id) =>
                      change(
                        "packageId",
                        id,
                      )
                    }
                  />
                </div>

                {/* OFFICE SETUP */}
                <div
                  className={
                    styles.halfWidthField
                  }
                >
                  <div
                    className={
                      styles.officeSetupCard
                    }
                  >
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
                          checked ===
                            true,
                        )
                      }
                    />

                    <div className="space-y-1">
                      <Label htmlFor="configuration-office">
                        Include Office
                        Setup
                      </Label>

                      <p className="text-sm text-muted-foreground">
                        Office Setup is
                        independent of
                        the selected
                        benefit.
                      </p>
                    </div>
                  </div>
                </div>

                {/* COVERAGE */}
                <section
                  aria-label="Coverage preview"
                  className={`${styles.halfWidthField} ${styles.coverageCard}`}
                >
                  <h3 className="mb-3 text-sm font-semibold">
                    Coverage Preview
                  </h3>

                  <ul
                    className="max-h-36 list-disc space-y-1 overflow-y-auto pl-5 text-sm"
                    aria-live="polite"
                  >
                    {coverage.map(
                      (line) => (
                        <li
                          key={
                            line
                          }
                        >
                          {line}
                        </li>
                      ),
                    )}
                  </ul>
                </section>

                {duplicate && (
                  <p
                    role="alert"
                    className={`${styles.fullWidthField} rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800`}
                  >
                    This grade
                    combination
                    already exists.
                    Change deployment,
                    category,
                    designation, grade,
                    or dependency tier
                    to create a
                    different
                    combination.
                  </p>
                )}
              </div>
            )}

          {/* STEP 3 */}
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
                      deploymentName(
                        value.deployment,
                      ),
                    ],
                    [
                      "Category",
                      selectedCategory ??
                        "—",
                    ],
                    [
                      "Designation",
                      selectedDesignation ??
                        "—",
                    ],
                    [
                      "Grade Code",
                      grade?.code ??
                        "—",
                    ],
                    [
                      "Grade Details",
                      grade?.details ??
                        "—",
                    ],
                    [
                      "Salary Range",
                      grade &&
                      grade.minimum !==
                        null
                        ? `AED ${money(
                            grade.minimum,
                          )} – ${
                            grade.unlimited
                              ? "No upper limit"
                              : grade.maximum ===
                                  null
                                ? "Not configured"
                                : money(
                                    grade.maximum,
                                  )
                          }`
                        : "Not configured",
                    ],
                    [
                      "Dependency Tier",
                      tierLabel ||
                        "—",
                    ],
                    [
                      "Benefit",
                      selectedPackage ||
                        "—",
                    ],
                    [
                      "Office Setup",
                      value.officeSetup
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
                        className={
                          styles.reviewRow
                        }
                      >
                        <dt>
                          {label}
                        </dt>

                        <dd>
                          {text}
                        </dd>
                      </div>
                    ),
                  )}
                </dl>

                <section
                  aria-label="Coverage preview"
                  className={
                    styles.reviewCoverage
                  }
                >
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle2 className="size-4" />

                    Coverage Preview
                  </h3>

                  <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-5 text-sm">
                    {coverage.map(
                      (line) => (
                        <li
                          key={
                            line
                          }
                        >
                          {line}
                        </li>
                      ),
                    )}
                  </ul>
                </section>
              </div>
            )}

          {/* ERROR */}
          {error && (
            <p
              role="alert"
              className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {/* FOOTER */}
          <footer
            className={
              styles.wizardFooter
            }
          >
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (step === 0) {
                  router.push(
                    "/app/administration/master-data/salary-grade",
                  );

                  return;
                }

                setError(null);

                setStep(
                  step - 1,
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
                  !masters ||
                  Boolean(
                    loadError,
                  )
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
                  !masters ||
                  Boolean(
                    loadError,
                  ) ||
                  Boolean(
                    duplicate,
                  )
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
                  Boolean(
                    loadError,
                  )
                }
                onClick={save}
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