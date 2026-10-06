import {
  readMasterRecords,
  type MemoryMasterRecord,
} from "./sg-memory-store";

export type Deployment =
  | "onsite"
  | "offsite"
  | "national";

export interface Option {
  id: string;
  label: string;
}

export interface GradeOption
  extends Option {
  code: string;
  details: string;

  minimum: string | null;
  maximum: string | null;

  unlimited: boolean;
}

export interface Masters {
  categories: Option[];
  designations: Option[];
  grades: GradeOption[];
  tiers: Option[];
  packages: Option[];
}

export interface Selection {
  deployment: Deployment | "";

  categoryId: string;
  designationId: string;
  gradeId: string;

  tierId: string;
  packageId: string;

  officeSetup: boolean;
}

export interface Configuration
  extends Selection {
  id: string;

  active: boolean;

  category: string;
  designation: string;

  gradeCode: string;
  gradeDetails: string;
  grade: string;

  tier: string;
  package: string;

  minimum: string;
  maximum: string | null;

  unlimited: boolean;

  coverage: string[];
}

interface ConfigurationStore {
  records: Configuration[];

  listeners: Set<() => void>;
}

type ConfigurationGlobal =
  typeof globalThis & {
    __omsSalaryGradeConfigurationStore__?: ConfigurationStore;
  };

export const DEPLOYMENTS: Option[] = [
  {
    id: "onsite",
    label: "Onsite–Remote",
  },

  {
    id: "offsite",
    label: "Offsite–Abroad",
  },

  {
    id: "national",
    label: "UAE Nationals",
  },
];

function getConfigurationStore(): ConfigurationStore {
  const scope =
    globalThis as ConfigurationGlobal;

  if (
    !scope.__omsSalaryGradeConfigurationStore__
  ) {
    scope.__omsSalaryGradeConfigurationStore__ =
      {
        records: [],

        listeners: new Set(),
      };
  }

  return scope.__omsSalaryGradeConfigurationStore__;
}

function emitConfigurations() {
  for (const listener of getConfigurationStore()
    .listeners) {
    listener();
  }
}

function required(
  row: MemoryMasterRecord,
  key: string,
): string {
  const value = row[key];

  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new Error(
      `Invalid master field: ${key}.`,
    );
  }

  return value.trim();
}

function distinct<T extends Option>(
  items: T[],
): T[] {
  const ids = new Set<string>();

  for (const item of items) {
    if (ids.has(item.id)) {
      throw new Error(
        "Duplicate master IDs.",
      );
    }

    ids.add(item.id);
  }

  return items;
}

export function normalise(
  value: string,
): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function decimal(
  value: unknown,
): string | null {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  if (
    typeof value !== "string" ||
    !/^\d{1,10}(?:\.\d{1,2})?$/.test(
      value,
    )
  ) {
    throw new Error(
      "Invalid salary in Grade Master.",
    );
  }

  const [whole, fraction = ""] =
    value.split(".");

  return `${whole}.${fraction.padEnd(
    2,
    "0",
  )}`;
}

export function readMasters(): Masters {
  const categories =
    readMasterRecords("category");

  const designations =
    readMasterRecords("designation");

  const grades =
    readMasterRecords("grade");

  const tiers =
    readMasterRecords("tier");

  const benefits =
    readMasterRecords("benefit");

  return {
    categories: distinct(
      categories.map((row) => ({
        id: required(
          row,
          "category_id",
        ),

        label: `${required(
          row,
          "cat_code",
        )} — ${required(
          row,
          "cat_details",
        )}`,
      })),
    ),

    designations: distinct(
      designations.map((row) => ({
        id: required(
          row,
          "designation_id",
        ),

        label: `${required(
          row,
          "designation_code",
        )} — ${required(
          row,
          "name",
        )}`,
      })),
    ),

    grades: distinct(
      grades.map((row) => {
        /*
         * IMPORTANT:
         *
         * Grade Code is NOT generated.
         *
         * It comes directly from what
         * the user entered in Grade Master.
         */
        const code = required(
          row,
          "grade_code",
        );

        const details = required(
          row,
          "grade_details",
        );

        return {
          id: required(
            row,
            "grade_id",
          ),

          code,

          details,

          label: `${code} — ${details}`,

          minimum: decimal(
            row.min_salary,
          ),

          maximum: decimal(
            row.max_salary,
          ),

          unlimited: false,
        };
      }),
    ),

    tiers: distinct(
      tiers.map((row) => ({
        id: required(
          row,
          "tier_id",
        ),

        label: `${required(
          row,
          "tier_code",
        )} — ${required(
          row,
          "description",
        )}`,
      })),
    ),

    packages: distinct(
      benefits.map((row) => ({
        id: required(
          row,
          "benefit_id",
        ),

        label: required(
          row,
          "benefit_name",
        ),
      })),
    ),
  };
}

export function coverageFor(
  benefitLabel: string,
  tierLabel: string,
  officeSetup: boolean,
): string[] {
  const result: string[] = [];

  if (tierLabel) {
    result.push(
      `Dependency tier: ${tierLabel}.`,
    );
  }

  if (benefitLabel) {
    result.push(
      `Benefit: ${benefitLabel}.`,
    );
  }

  result.push(
    `Office setup: ${
      officeSetup
        ? "included"
        : "not included"
    }.`,
  );

  return result;
}

export function duplicateKey(
  value: Selection,
): string {
  return JSON.stringify([
    value.deployment,
    value.categoryId,
    value.designationId,
    value.gradeId,
    value.tierId,
  ]);
}

export function money(
  value: string,
): string {
  return Number(
    value,
  ).toLocaleString("en-AE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function salaryLabel(
  value: {
    minimum: string | null;
    maximum: string | null;
    unlimited: boolean;
  },
): string {
  if (
    value.minimum === null ||
    (value.maximum === null &&
      !value.unlimited)
  ) {
    return "Salary range not configured";
  }

  return `AED ${money(
    value.minimum,
  )} – ${
    value.unlimited
      ? "No upper limit"
      : money(value.maximum!)
  }`;
}

export function selectionError(
  value: Selection,
  masters: Masters,
): string | null {
  if (
    !DEPLOYMENTS.some(
      (deployment) =>
        deployment.id ===
        value.deployment,
    )
  ) {
    return "Select a deployment type.";
  }

  if (
    !masters.categories.some(
      (category) =>
        category.id ===
        value.categoryId,
    )
  ) {
    return "Select an existing category from Category Master.";
  }

  if (
    !masters.designations.some(
      (designation) =>
        designation.id ===
        value.designationId,
    )
  ) {
    return "Select an existing designation from Designation Master.";
  }

  const grade =
    masters.grades.find(
      (item) =>
        item.id === value.gradeId,
    );

  if (!grade) {
    return "Select an existing grade from Grade Master.";
  }

  if (
    grade.minimum === null ||
    (!grade.unlimited &&
      grade.maximum === null)
  ) {
    return "This grade has no complete salary range. Set its salary in Grade Master first.";
  }

  if (
    !grade.unlimited &&
    Number(grade.minimum) >
      Number(grade.maximum)
  ) {
    return "This grade has an invalid salary range. Correct it in Grade Master first.";
  }

  if (
    !masters.tiers.some(
      (tier) =>
        tier.id === value.tierId,
    )
  ) {
    return "Select an existing dependency tier from Dependency Tier Master.";
  }

  if (
    !masters.packages.some(
      (item) =>
        item.id ===
        value.packageId,
    )
  ) {
    return "Select an existing benefit from Benefit Master.";
  }

  return null;
}

export function readConfigurations(): Configuration[] {
  return getConfigurationStore()
    .records;
}

export function subscribeConfigurations(
  listener: () => void,
): () => void {
  const store =
    getConfigurationStore();

  store.listeners.add(listener);

  return () => {
    store.listeners.delete(
      listener,
    );
  };
}

export function saveConfiguration(
  value: Selection,
): Configuration {
  const masters = readMasters();

  const error = selectionError(
    value,
    masters,
  );

  if (error) {
    throw new Error(error);
  }

  const store =
    getConfigurationStore();

  const duplicate =
    store.records.find(
      (record) =>
        duplicateKey(record) ===
        duplicateKey(value),
    );

  if (duplicate) {
    throw new Error(
      "This grade combination already exists. Change the deployment, category, designation, grade, or dependency tier.",
    );
  }

  const category =
    masters.categories.find(
      (item) =>
        item.id ===
        value.categoryId,
    )!;

  const designation =
    masters.designations.find(
      (item) =>
        item.id ===
        value.designationId,
    )!;

  const grade =
    masters.grades.find(
      (item) =>
        item.id === value.gradeId,
    )!;

  const tier =
    masters.tiers.find(
      (item) =>
        item.id === value.tierId,
    )!;

  const benefit =
    masters.packages.find(
      (item) =>
        item.id ===
        value.packageId,
    )!;

  const record: Configuration = {
    ...value,

    /*
     * This is only the temporary
     * frontend record ID.
     *
     * It is NOT a Grade Code.
     */
    id: duplicateKey(value),

    active: true,

    category:
      category.label,

    designation:
      designation.label,

    /*
     * These values come directly
     * from Grade Master.
     */
    gradeCode:
      grade.code,

    gradeDetails:
      grade.details,

    grade:
      grade.label,

    tier:
      tier.label,

    package:
      benefit.label,

    minimum:
      grade.minimum!,

    maximum:
      grade.maximum,

    unlimited:
      grade.unlimited,

    coverage: coverageFor(
      benefit.label,
      tier.label,
      value.officeSetup,
    ),
  };

  store.records = [
    ...store.records,
    record,
  ];

  emitConfigurations();

  return record;
}