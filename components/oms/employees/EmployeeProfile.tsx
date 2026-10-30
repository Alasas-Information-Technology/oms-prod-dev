
"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import {
  getEmployeeLookups,
  getEmployeeProfile,
  updateOmsEmployee,
  type EmployeeLookups,
  type EmployeeProfile as ProfileData,
} from "@/lib/api/employees";
import {
  Archive,
  ArrowLeft,
  ChevronRight,
  Pencil,
  RefreshCw,
  Save,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import {
  EmployeeProfileCard,
  employeeValue,
  type EmployeeProfileTab,
} from "./EmployeeProfileCard";
import { EmployeeHistoryTab } from "./history/EmployeeHistoryTab";

type Scalar = string | number | boolean | null | undefined;
type Kind =
  | "text" | "date" | "number" | "boolean" | "email"
  | "status" | "arrangement" | "employment"
  | "org" | "designation" | "grade" | "manager" | "vendor";

type EditField = {
  scope: "employee" | "field";
  key: string;
  kind?: Kind;
};

type InfoRow = {
  label: string;
  value: unknown;
  edit?: EditField;
};

type RecordData = Record<string, unknown>;
type ListColumn = { label: string; key: string; kind?: Kind };

type Card = {
  id: string;
  title: string;
  rows?: InfoRow[];
  records?: RecordData[];
  columns?: ListColumn[];
  listKey?: string;
  message?: string;
};

const TITLES: Record<EmployeeProfileTab, string> = {
  overview: "Overview",
  personal: "Personal Information",
  career: "Career & Records",
  family: "Family & Sponsorship",
  documents: "Documents",
  benefits: "Benefits & Assets",
  assignment: "Job & Assignment",
  activity: "Activity",
  history: "History",
};

const ACTIVITY_MESSAGE =
  "The Employee audit activity feed is not connected yet. No demo activity is shown.";

const DOCUMENT_MESSAGE =
  "EM5 Documents is paused. Uploading, editing and downloading documents is unavailable.";

const field = (key: string, kind: Kind = "text"): EditField => ({
  scope: "field",
  key,
  kind,
});

const root = (key: string, kind: Kind = "text"): EditField => ({
  scope: "employee",
  key,
  kind,
});

const info = (
  label: string,
  value: unknown,
  edit?: EditField
): InfoRow => ({ label, value, edit });

const col = (
  label: string,
  key: string,
  kind: Kind = "text"
): ListColumn => ({ label, key, kind });

const WRITEABLE_LIST_FIELDS: Record<string, string[]> = {
  emergencyContacts: [
    "name", "relation", "phone", "mobile",
    "email", "priority", "primary", "remarks",
  ],
  languages: [
    "language", "read", "write", "speak", "active",
  ],
  qualification: [
    "qualification", "university", "specialization",
    "thesis", "description", "country", "city",
    "completionMonth", "year", "marks",
    "attested", "attestedDetail",
  ],
  experience: [
    "employer", "designation", "country", "location",
    "startDate", "endDate", "contactPerson",
    "contactDetails", "jobProfile", "responsibility",
  ],
  skills: [
    "category", "description", "rating", "remarks",
  ],
  family: [
    "title", "name", "relation", "gender", "dob",
    "nationality", "placeOfBirth", "phone", "mobile",
    "email", "working", "airTicket", "insurance",
    "otherEligibility",
  ],
  awards: ["type", "year", "remarks", "date"],
  disciplinary: ["type", "date", "remarks", "status"],
  sponsorship: [
    "familyMemberId", "name", "relation", "mobile",
    "email", "visaStartDate", "visaEndDate",
    "passportExpiryDate", "origin", "active",
  ],
  benefits: [
    "beneficiary", "beneficiaryFamilyMemberId",
    "benefit", "frequency", "startDate", "endDate",
    "sector", "amount", "currency",
  ],
};

function asDate(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}/.test(value)
  ) {
    return employeeValue(value);
  }

  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  const date = new Date(y, m - 1, d);

  return Number.isNaN(date.getTime())
    ? employeeValue(value)
    : date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
}

function friendly(value: unknown): string {
  const text = employeeValue(value);

  if (text === "Not provided" || text === "Restricted") {
    return text;
  }

  return text
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, ch => ch.toUpperCase());
}

function list(value: unknown): RecordData[] {
  return Array.isArray(value)
    ? value.filter(
      (x): x is RecordData =>
        x !== null &&
        typeof x === "object" &&
        !Array.isArray(x)
    )
    : [];
}

// =====================================================
// EMPLOYEE PROFILE SECTIONS
// =====================================================

function buildCards(
  profile: ProfileData,
  tab: EmployeeProfileTab
): Card[] {
  const e = profile.employee;
  const f: RecordData = profile.extras.fields ?? {};
  const lists: Record<string, unknown> = profile.extras.lists ?? {};

  const fullName =
    employeeValue(e.fullName) !== "Not provided"
      ? employeeValue(e.fullName)
      : [e.firstName, e.middleName, e.lastName]
        .filter(Boolean)
        .join(" ");

  const recordCard = (
    id: string,
    title: string,
    keys: string[],
    columns: ListColumn[]
  ): Card => {
    const key = keys.find(k => Array.isArray(lists[k])) ?? keys[0];

    return {
      id,
      title,
      listKey: key,
      records: list(lists[key]),
      columns,
    };
  };

  const employment: Card = {
    id: "employment",
    title: "Employment",
    rows: [
      info("Status", friendly(e.status), root("status", "status")),
      info("Employee Code", e.employeeId),
      info("Joining Date", asDate(e.dateOfJoin), root("dateOfJoin", "date")),
      info(
        "Employment Type",
        friendly(e.employmentType),
        root("employmentType", "employment")
      ),
      info("Organization", e.companyName),
      info("Organization Unit", f.businessUnit, field("orgUnitId", "org")),
      info("Department", f.department),
      info("Designation", f.position, field("designationId", "designation")),
      info("Grade", f.gradeName ?? f.gradeId, field("gradeId", "grade")),
      info("Reporting To", f.reportingManager, field("reportingManagerId", "manager")),
    ],
  };

  const personal: Card = {
    id: "personal",
    title: "Personal Information",
    rows: [
      info("Full Name", fullName),
      info("First Name", e.firstName, root("firstName")),
      info("Middle Name", e.middleName, root("middleName")),
      info("Last Name", e.lastName, root("lastName")),
      info("Date of Birth", asDate(f.dateOfBirth), field("dateOfBirth", "date")),
      info("Gender", friendly(f.gender), field("gender")),
      info("Nationality", f.nationality, field("nationality")),
      info("Religion", f.religion, field("religion")),
      info("Marital Status", friendly(f.maritalStatus), field("maritalStatus")),
      info("Place of Birth", f.placeOfBirth, field("placeOfBirth")),
      info("Country of Birth", f.countryOfBirth, field("countryOfBirth")),
      info("Mother Tongue", f.motherTongue, field("motherTongue")),
    ],
  };

  const contact: Card = {
    id: "contact",
    title: "Contact Information",
    rows: [
      info("Work Email", f.workEmail, field("workEmail", "email")),
      info("Personal Email", f.personalEmail, field("personalEmail", "email")),
      info("Mobile", f.mobile, field("mobile")),
      info("Alternative Phone", f.alternateMobile, field("alternateMobile")),
      info("Residence Phone", f.residencePhone, field("residencePhone")),
      info("Present Address", f.present_address, field("present_address")),
    ],
  };

  const location: Card = {
    id: "work-location",
    title: "Work Location",
    rows: [
      info("Office Location", f.location, field("location")),
      info("Business Unit", f.businessUnit),
      info("Department", f.department),
      info("Section", f.section),
      info("Site Code", f.siteCode, field("siteCode")),
      info("Shift", f.shift, field("shift")),
      info(
        "Arrangement",
        friendly(f.workArrangement),
        field("workArrangement", "arrangement")
      ),
    ],
  };

  switch (tab) {
    case "overview":
      return [
        {
          id: "activity-preview",
          title: "Recent Activity",
          message: ACTIVITY_MESSAGE,
        },
        employment,
        personal,
        contact,
        location,
      ];

    case "personal":
      return [
        personal,
        {
          id: "present",
          title: "Present Address",
          rows: [
            info("Full Address", f.present_address, field("present_address")),
            info("Flat", f.present_flat, field("present_flat")),
            info("Building", f.present_building, field("present_building")),
            info("Street", f.present_street, field("present_street")),
            info("City", f.present_city, field("present_city")),
            info("Country", f.present_country, field("present_country")),
            info("PO Box", f.present_poBox, field("present_poBox")),
          ],
        },
        {
          id: "permanent",
          title: "Permanent Address",
          rows: [
            info("Address", f.permanent_address, field("permanent_address")),
            info("Flat", f.permanent_flat, field("permanent_flat")),
            info("Building", f.permanent_building, field("permanent_building")),
            info("Street", f.permanent_street, field("permanent_street")),
            info("City", f.permanent_city, field("permanent_city")),
            info("Country", f.permanent_country, field("permanent_country")),
          ],
        },
        contact,
        recordCard(
          "emergency",
          "Emergency Contacts",
          ["emergencyContacts"],
          [
            col("Name", "name"),
            col("Relationship", "relation"),
            col("Mobile", "mobile"),
            col("Email", "email", "email"),
            col("Priority", "priority", "number"),
          ]
        ),
        recordCard(
          "languages",
          "Languages",
          ["languages"],
          [
            col("Language", "language"),
            col("Read", "read", "boolean"),
            col("Write", "write", "boolean"),
            col("Speak", "speak", "boolean"),
          ]
        ),
      ];

    case "career":
      return [
        recordCard(
          "qualification",
          "Qualifications",
          ["qualification", "qualifications"],
          [
            col("Qualification", "qualification"),
            col("Institute", "university"),
            col("Specialization", "specialization"),
            col("Year", "year", "number"),
            col("Marks", "marks"),
          ]
        ),
        recordCard(
          "experience",
          "Work Experience",
          ["experience"],
          [
            col("Employer", "employer"),
            col("Designation", "designation"),
            col("Location", "location"),
            col("Start Date", "startDate", "date"),
            col("End Date", "endDate", "date"),
          ]
        ),
        recordCard(
          "skills",
          "Skills",
          ["skills"],
          [
            col("Category", "category"),
            col("Description", "description"),
            col("Rating", "rating", "number"),
            col("Remarks", "remarks"),
          ]
        ),
        recordCard(
          "awards",
          "Awards",
          ["awards"],
          [
            col("Award", "type"),
            col("Year", "year", "number"),
            col("Date", "date", "date"),
            col("Remarks", "remarks"),
          ]
        ),
        recordCard(
          "disciplinary",
          "Disciplinary Records",
          ["disciplinary"],
          [
            col("Type", "type"),
            col("Date", "date", "date"),
            col("Status", "status"),
            col("Remarks", "remarks"),
          ]
        ),
      ];

    case "family":
      return [
        recordCard(
          "family",
          "Family Members & Dependants",
          ["family"],
          [
            col("Name", "name"),
            col("Relationship", "relation"),
            col("Gender", "gender"),
            col("Date of Birth", "dob", "date"),
            col("Nationality", "nationality"),
            col("Insurance", "insurance", "boolean"),
          ]
        ),
        recordCard(
          "sponsorship",
          "Family Sponsorship",
          ["sponsorship"],
          [
            col("Name", "name"),
            col("Relationship", "relation"),
            col("Visa Start", "visaStartDate", "date"),
            col("Visa Expiry", "visaEndDate", "date"),
          ]
        ),
      ];

    case "documents":
      return [
        {
          id: "documents",
          title: "Documents",
          message: DOCUMENT_MESSAGE,
        },
      ];

    case "benefits":
      return [
        recordCard(
          "benefits",
          "Benefits",
          ["benefits"],
          [
            col("Benefit", "benefit"),
            col("Beneficiary", "beneficiary"),
            col("Frequency", "frequency"),
            col("Amount", "amount", "number"),
            col("Currency", "currency"),
          ]
        ),
        {
          id: "housing",
          title: "Housing / Tenancy",
          rows: [
            info("Tenancy Type", f.tenancyType, field("tenancyType")),
            info("Contract Holder", f.tenancyName, field("tenancyName")),
            info(
              "Start Date",
              asDate(f.tenancyStartDate),
              field("tenancyStartDate", "date")
            ),
            info(
              "End Date",
              asDate(f.tenancyEndDate),
              field("tenancyEndDate", "date")
            ),
            info("Address", f.tenancyAddress, field("tenancyAddress")),
          ],
        },
        {
          id: "assets",
          title: "Assets",
          message:
            "Assets are not supplied by this Employee API and cannot be edited here.",
        },
      ];

    case "assignment":
      return [
        {
          id: "organization",
          title: "Organization & Assignment",
          rows: [
            info("Organization", e.companyName),
            info("Business Unit", f.businessUnit),
            info("Department", f.department),
            info("Section", f.section),
            info("Organization Unit", f.orgUnitId, field("orgUnitId", "org")),
            info("Designation", f.position, field("designationId", "designation")),
            info("Grade", f.gradeName ?? f.gradeId, field("gradeId", "grade")),
            info(
              "Reporting Manager",
              f.reportingManager,
              field("reportingManagerId", "manager")
            ),
            info("Cost Center", f.costCenter),
            info("Site Code", f.siteCode, field("siteCode")),
          ],
        },
        {
          id: "work",
          title: "Work Arrangement",
          rows: [
            info("Work Location", f.location, field("location")),
            info(
              "Arrangement",
              friendly(f.workArrangement),
              field("workArrangement", "arrangement")
            ),
            info("Shift", f.shift, field("shift")),
            info(
              "Contract End",
              asDate(f.contractEndDate),
              field("contractEndDate", "date")
            ),
            info("Outsourced", f.outsourced, field("outsourced", "boolean")),
            info(
              "Overtime Eligible",
              f.otEligible,
              field("otEligible", "boolean")
            ),
            info(
              "Attendance Required",
              f.attendanceRequired,
              field("attendanceRequired", "boolean")
            ),
            info("Vendor", f.vendorId, field("vendorId", "vendor")),
          ],
        },
        recordCard(
          "approvals",
          "Approval Rights",
          ["approval"],
          [
            col("Application", "applicationType"),
            col("Approver", "approver"),
            col("Priority", "priority", "number"),
            col("Effective From", "effectiveFrom", "date"),
            col("Effective To", "effectiveTo", "date"),
          ]
        ),
      ];

    case "activity":
      return [
        {
          id: "activity",
          title: "Employee Activity",
          message: ACTIVITY_MESSAGE,
        },
      ];

    default:
      return [];
  }
}

// =====================================================
// FIXED-SIZE CARD: VIEW ONLY
// =====================================================

function DetailPreview({
  card,
  onOpen,
}: {
  card: Card;
  onOpen: () => void;
}) {
  const items = card.records;

  return (
    <section className="flex h-[276px] min-w-0 flex-col overflow-hidden rounded-lg border border-border/70 bg-card shadow-sm">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-border/60 px-5 sm:px-6">
        <h3 className="truncate text-[15px] font-semibold text-foreground">
          {card.title}
        </h3>

        {items && (
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
            {items.length} records
          </span>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden px-5 py-3 sm:px-6">
        {card.message ? (
          <p className="line-clamp-4 text-sm leading-6 text-muted-foreground">
            {card.message}
          </p>
        ) : items ? (
          items.length ? (
            <div className="space-y-3">
              {items.slice(0, 2).map((item, index) => {
                const first = card.columns?.find(
                  c => employeeValue(item[c.key]) !== "Not provided"
                );

                return (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-3 border-b border-border/40 py-2 text-sm"
                  >
                    <span className="text-muted-foreground">
                      Record {index + 1}
                    </span>
                    <span className="max-w-[65%] truncate font-medium text-foreground">
                      {first
                        ? employeeValue(item[first.key])
                        : "No details"}
                    </span>
                  </div>
                );
              })}

              {items.length > 2 && (
                <p className="text-xs text-muted-foreground">
                  + {items.length - 2} more records
                </p>
              )}
            </div>
          ) : (
            <p className="py-5 text-sm text-muted-foreground">
              No records available.
            </p>
          )
        ) : (
          <dl className="divide-y divide-border/40">
            {(card.rows ?? []).slice(0, 3).map(r => (
              <div
                key={r.label}
                className="flex min-h-12 items-center gap-3 py-2 text-sm"
              >
                <dt className="w-[42%] shrink-0 truncate text-muted-foreground">
                  {r.label}
                </dt>
                <dd className="min-w-0 flex-1 truncate font-medium text-foreground">
                  {employeeValue(r.value)}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="flex h-12 shrink-0 items-center justify-end border-t border-border/60 px-5 sm:px-6">
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-1 text-sm font-semibold text-[#252d55] hover:underline"
        >
          View
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

// =====================================================
// EDIT HELPERS
// =====================================================

function draftKey(edit: EditField): string {
  return `${edit.scope}:${edit.key}`;
}

function toInput(value: unknown, kind: Kind = "text"): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (kind === "date" && typeof value === "string") {
    return value.slice(0, 10);
  }

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  return String(value);
}

function fromInput(raw: string, kind: Kind = "text"): Scalar {
  if (raw === "") {
    return null;
  }

  if (kind === "boolean") {
    return raw === "true";
  }

  if (kind === "number") {
    return Number(raw);
  }

  return raw.trim();
}

function optionsFor(
  kind: Kind,
  lookups: EmployeeLookups | null
): Array<{ value: string; label: string }> | null {
  if (kind === "boolean") {
    return [
      { value: "true", label: "Yes" },
      { value: "false", label: "No" },
    ];
  }

  if (kind === "status") {
    return ["ACTIVE", "ON_LEAVE", "INACTIVE"].map(v => ({
      value: v,
      label: friendly(v),
    }));
  }

  if (kind === "arrangement") {
    return ["ONSITE", "HYBRID", "REMOTE"].map(v => ({
      value: v,
      label: friendly(v),
    }));
  }

  if (kind === "employment") {
    return [
      "PERMANENT",
      "FIXED_TERM",
      "TEMPORARY",
      "PART_TIME",
      "INTERN",
    ].map(v => ({
      value: v,
      label: friendly(v),
    }));
  }

  if (!lookups) {
    return null;
  }

  if (kind === "org") {
    return (lookups.orgUnits ?? []).map(o => ({
      value: o.id,
      label: o.path || o.name,
    }));
  }

  if (kind === "designation") {
    return (lookups.designations ?? []).map(o => ({
      value: o.id,
      label: `${o.code} — ${o.name}`,
    }));
  }

  if (kind === "grade") {
    return (lookups.grades ?? []).map(o => ({
      value: o.id,
      label: `${o.code} — ${o.name}`,
    }));
  }

  if (kind === "manager") {
    return (lookups.reportingManagers ?? []).map(o => ({
      value: o.id,
      label: `${o.employeeId} — ${o.fullName}`,
    }));
  }

  if (kind === "vendor") {
    return (lookups.vendors ?? []).map(o => ({
      value: o.id,
      label: o.name,
    }));
  }

  return null;
}

function isLookup(kind: Kind): boolean {
  return [
    "org",
    "designation",
    "grade",
    "manager",
    "vendor",
  ].includes(kind);
}

const inputClass =
  "h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-[#252d55] focus:ring-2 focus:ring-[#252d55]/10";

function EditableInput({
  value,
  onChange,
  kind = "text",
  lookups,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  kind?: Kind;
  lookups: EmployeeLookups | null;
  disabled?: boolean;
}) {
  const options = optionsFor(kind, lookups);

  if (isLookup(kind) && !lookups) {
    return (
      <div className="text-xs text-amber-700">
        Master-data options unavailable; this field is read-only.
      </div>
    );
  }

  if (options) {
    return (
      <select
        className={inputClass}
        value={value}
        disabled={disabled}
        onChange={event => onChange(event.target.value)}
      >
        <option value="">Select...</option>

        {value &&
          !options.some(item => item.value === value) && (
            <option value={value}>Current: {value}</option>
          )}

        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }

  return (
    <input
      className={inputClass}
      disabled={disabled}
      type={
        kind === "date"
          ? "date"
          : kind === "number"
            ? "number"
            : kind === "email"
              ? "email"
              : "text"
      }
      value={value}
      onChange={event => onChange(event.target.value)}
    />
  );
}

// =====================================================
// POPUP: VIEW MODE FIRST, THEN EDIT MODE
// =====================================================

function EmployeeDetailsDialog({
  card,
  profile,
  employeeUuid,
  lookups,
  onClose,
  onSaved,
}: {
  card: Card | null;
  profile: ProfileData | null;
  employeeUuid: string;
  lookups: EmployeeLookups | null;
  onClose: () => void;
  onSaved: (updated: ProfileData) => void;
}) {
  const [values, setValues] =
    React.useState<Record<string, string>>({});

  const [recordDraft, setRecordDraft] =
    React.useState<RecordData[]>([]);

  const [saving, setSaving] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");

  const rawVersion =
    profile?.version ??
    (profile?.employee as Record<string, unknown>)?.currentVersionNo ??
    (profile?.employee as Record<string, unknown>)?.versionNo;

  const version: string | number | undefined =
    typeof rawVersion === "string" || typeof rawVersion === "number"
      ? rawVersion
      : undefined;

  // Opening a different card always starts in VIEW mode.
  React.useEffect(() => {
    const initial: Record<string, string> = {};

    if (card && profile) {
      for (const r of card.rows ?? []) {
        if (r.edit) {
          const source =
            r.edit.scope === "employee"
              ? profile.employee
              : profile.extras.fields;

          initial[draftKey(r.edit)] = toInput(
            source[r.edit.key],
            r.edit.kind
          );
        }
      }
    }

    setValues(initial);
    setRecordDraft(
      (card?.records ?? []).map(row => ({ ...row }))
    );
    setSaving(false);
    setEditing(false);
    setSaveError("");
  }, [card?.id, version]);

  const canEditRecords = Boolean(
    card?.listKey &&
    WRITEABLE_LIST_FIELDS[card.listKey] &&
    card.records?.length &&
    card.records.every(
      r =>
        typeof r.id === "string" &&
        r.id.length > 0 &&
        r.restricted !== true
    )
  );

  const editableRows = (card?.rows ?? []).filter(
    r =>
      !!r.edit &&
      !(isLookup(r.edit.kind ?? "text") && !lookups)
  );

  const listIsEdited =
    canEditRecords &&
    recordDraft.some((r, index) => {
      const original = card?.records?.[index];
      if (!original) return false;

      return (
        WRITEABLE_LIST_FIELDS[card?.listKey ?? ""] ?? []
      ).some(
        key =>
          toInput(r[key]) !== toInput(original[key])
      );
    });

  const scalarIsEdited = editableRows.some(r => {
    const edit = r.edit!;

    const original =
      edit.scope === "employee"
        ? profile?.employee[edit.key]
        : profile?.extras.fields[edit.key];

    return (
      values[draftKey(edit)] !==
      toInput(original, edit.kind)
    );
  });

  const hasChanges = Boolean(scalarIsEdited || listIsEdited);

  const hasEditableFields = Boolean(
    card &&
    !card.message &&
    version &&
    (editableRows.length > 0 || canEditRecords)
  );

  const canSave =
    editing && !!version && hasChanges && !saving;

  // Restore the original API values when editing is cancelled.
  function resetDraft() {
    const original: Record<string, string> = {};

    if (card && profile) {
      for (const r of card.rows ?? []) {
        if (r.edit) {
          const source =
            r.edit.scope === "employee"
              ? profile.employee
              : profile.extras.fields;

          original[draftKey(r.edit)] = toInput(
            source[r.edit.key],
            r.edit.kind
          );
        }
      }
    }

    setValues(original);
    setRecordDraft(
      (card?.records ?? []).map(r => ({ ...r }))
    );
    setSaveError("");
  }

  // Cancel editing but keep the popup open.
  function cancelEdit() {
    if (saving) return;

    if (
      hasChanges &&
      !window.confirm("Discard unsaved changes?")
    ) {
      return;
    }

    resetDraft();
    setEditing(false);
  }

  function close() {
    if (saving) return;

    if (
      editing &&
      hasChanges &&
      !window.confirm("Discard unsaved changes?")
    ) {
      return;
    }

    onClose();
  }

  // =============================================
  // SAVE TO THE EXISTING EMPLOYEE API
  // =============================================

  async function save() {
    if (!card || !profile || !canSave) return;

    setSaving(true);
    setSaveError("");

    try {
      const employee: Record<string, unknown> = {};
      const fields: Record<string, unknown> = {};

      for (const r of editableRows) {
        const edit = r.edit!;

        const original =
          edit.scope === "employee"
            ? profile.employee[edit.key]
            : profile.extras.fields[edit.key];

        const newValue =
          values[draftKey(edit)] ?? "";

        if (newValue === toInput(original, edit.kind)) {
          continue;
        }

        const converted = fromInput(newValue, edit.kind);

        if (
          ["firstName", "lastName"].includes(edit.key) &&
          edit.scope === "employee" &&
          !converted
        ) {
          throw new Error(`${r.label} cannot be empty.`);
        }

        (edit.scope === "employee" ? employee : fields)[
          edit.key
        ] = converted;
      }

      const lists: Record<string, unknown[]> = {};

      if (listIsEdited && card.listKey) {
        const keys = WRITEABLE_LIST_FIELDS[card.listKey];

        lists[card.listKey] = recordDraft.map((r, index) => {
          const original = card.records?.[index] ?? {};
          const output: Record<string, unknown> = {
            id: original.id,
          };

          for (const k of keys) {
            const column = card.columns?.find(c => c.key === k);

            const kind =
              column?.kind ??
              (typeof r[k] === "boolean" ? "boolean" : "text");

            if (k in r) {
              output[k] =
                r[k] === original[k]
                  ? r[k]
                  : fromInput(toInput(r[k], kind), kind);
            }
          }

          return output;
        });
      }

      await updateOmsEmployee(employeeUuid, {
        version,
        ...(Object.keys(employee).length
          ? { employee }
          : {}),
        ...(Object.keys(fields).length || Object.keys(lists).length
          ? {
            extras: {
              ...(Object.keys(fields).length
                ? { fields }
                : {}),
              ...(Object.keys(lists).length
                ? { lists }
                : {}),
            },
          }
          : {}),
      });

      const fresh = await getEmployeeProfile(employeeUuid);
      onSaved(fresh);
    } catch (error: unknown) {
      const err = error as Record<string, unknown> | undefined;
      if (
        err?.code === "VERSION_CONFLICT" ||
        (error instanceof Error && error.message.includes("someone else"))
      ) {
        setSaveError("Changed by someone else, reload");
      } else {
        setSaveError(
          error instanceof Error
            ? error.message
            : "Unable to save changes."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={card !== null}
      onOpenChange={open => {
        if (!open) close();
      }}
    >
      <DialogContent
        onEscapeKeyDown={event => {
          if (saving || hasChanges) {
            event.preventDefault();
            if (!saving) close();
          }
        }}
        onInteractOutside={event => {
          if (saving || hasChanges) {
            event.preventDefault();
          }
        }}
        className="flex max-h-[86vh] w-[calc(100vw-2rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
      >
        {/* POPUP HEADER */}

        <DialogHeader className="shrink-0 border-b border-border/60 px-6 py-5 pr-14 text-left">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <DialogTitle>
                {card?.title ?? "Employee Details"}
              </DialogTitle>

              <DialogDescription>
                {editing
                  ? "Make your changes, then save."
                  : "View full employee details."}
              </DialogDescription>
            </div>

            {/* EDIT BUTTON: VIEW MODE ONLY */}

            {!editing && hasEditableFields && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex shrink-0 items-center gap-2 rounded-md border border-[#252d55]/20 px-3 py-1.5 text-sm font-semibold text-[#252d55] hover:bg-[#252d55]/5"
              >
                <Pencil
                  className="size-4"
                  aria-hidden="true"
                />
                Edit
              </button>
            )}

            {editing && (
              <span className="shrink-0 rounded-md bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                Editing
              </span>
            )}
          </div>
        </DialogHeader>

        {/* SCROLLABLE CONTENT */}

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {saveError && (
            <div
              role="alert"
              data-testid="conflict-alert"
              className="mb-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
            >
              <span>{saveError}</span>
              {saveError.includes("reload") && (
                <button
                  type="button"
                  data-testid="reload-btn"
                  onClick={async () => {
                    const fresh = await getEmployeeProfile(employeeUuid);
                    onSaved(fresh);
                  }}
                  className="rounded border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100 shadow-sm"
                >
                  Reload
                </button>
              )}
            </div>
          )}

          {card?.message ? (
            <p className="py-4 text-sm leading-7 text-muted-foreground">
              {card.message}
            </p>
          ) : card?.records ? (
            card.records.length ? (
              <div className="space-y-4">
                {recordDraft.map((r, index) => {
                  const locked =
                    !canEditRecords || r.restricted === true;

                  return (
                    <section
                      key={
                        typeof r.id === "string"
                          ? r.id
                          : index
                      }
                      className="rounded-lg border border-border/70 bg-muted/10 p-4"
                    >
                      <h3 className="mb-3 text-sm font-semibold">
                        Record {index + 1}
                      </h3>

                      {r.restricted === true ? (
                        <p className="text-sm text-muted-foreground">
                          Restricted
                        </p>
                      ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
                          {(card.columns ?? []).map(c => {
                            const writable =
                              editing &&
                              !locked &&
                              !!card.listKey &&
                              WRITEABLE_LIST_FIELDS[
                                card.listKey
                              ]?.includes(c.key);

                            return (
                              <label
                                key={c.key}
                                className="block min-w-0"
                              >
                                <span className="mb-1 block text-xs text-muted-foreground">
                                  {c.label}
                                </span>

                                {writable ? (
                                  <EditableInput
                                    value={toInput(
                                      r[c.key],
                                      c.kind
                                    )}
                                    kind={c.kind}
                                    lookups={lookups}
                                    disabled={saving}
                                    onChange={next =>
                                      setRecordDraft(prev =>
                                        prev.map((entry, i) =>
                                          i === index
                                            ? {
                                              ...entry,
                                              [c.key]: next,
                                            }
                                            : entry
                                        )
                                      )
                                    }
                                  />
                                ) : (
                                  <span className="block break-words py-2 text-sm font-medium">
                                    {employeeValue(r[c.key])}
                                  </span>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            ) : (
              <p className="py-4 text-sm text-muted-foreground">
                No records available.
              </p>
            )
          ) : (
            <div className="divide-y divide-border/50">
              {(card?.rows ?? []).map((r, index) => {
                const edit = r.edit;

                const writable =
                  editing &&
                  !!edit &&
                  !(
                    isLookup(edit.kind ?? "text") &&
                    !lookups
                  );

                return (
                  <div
                    key={`${r.label}-${index}`}
                    className="grid gap-2 py-3 text-sm sm:grid-cols-[190px_minmax(0,1fr)] sm:items-center sm:gap-5"
                  >
                    <label className="text-muted-foreground">
                      {r.label}
                    </label>

                    {writable && edit ? (
                      <EditableInput
                        value={values[draftKey(edit)] ?? ""}
                        kind={edit.kind}
                        lookups={lookups}
                        disabled={saving}
                        onChange={next =>
                          setValues(prev => ({
                            ...prev,
                            [draftKey(edit)]: next,
                          }))
                        }
                      />
                    ) : (
                      <span className="min-w-0 break-words font-medium">
                        {employeeValue(r.value)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {editing &&
            !card?.message &&
            card?.listKey &&
            !canEditRecords && (
              <p className="mt-4 text-xs text-muted-foreground">
                Existing records can be edited here only
                when all entries have valid IDs and are not
                restricted. Adding or deleting records is
                not available in this popup.
              </p>
            )}
        </div>

        {/* FOOTER: DIFFERENT FOR EACH MODE */}

        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-border/60 px-6 py-4">
          {!editing ? (
            // VIEW MODE — CLOSE ONLY
            <button
              type="button"
              onClick={close}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted/50"
            >
              Close
            </button>
          ) : (
            // EDIT MODE — CANCEL AND SAVE
            <>
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted/50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={save}
                disabled={!canSave}
                className="inline-flex items-center gap-2 rounded-md bg-[#252d55] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1b2143] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="size-4" />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// =====================================================
// MAIN PROFILE PAGE
// =====================================================

export function EmployeeProfile({ id }: { id: string }) {
  const [profile, setProfile] =
    React.useState<ProfileData | null>(null);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const [activeTab, setActiveTab] =
    React.useState<EmployeeProfileTab>("overview");

  const [selectedCardId, setSelectedCardId] =
    React.useState<string | null>(null);

  const [lookups, setLookups] =
    React.useState<EmployeeLookups | null>(null);

  const [reloadKey, setReloadKey] = React.useState(0);
  const [savedNotice, setSavedNotice] = React.useState("");

  const contentRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    let alive = true;

    if (!profile) {
      setLoading(true);
    }
    setError("");

    getEmployeeProfile(id)
      .then(result => {
        if (!alive) return;

        if (!result?.employee || !result?.extras?.fields) {
          throw new Error(
            "Employee Profile response is incomplete."
          );
        }

        setProfile(result);
      })
      .catch(reason => {
        if (alive) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Cannot load profile."
          );
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [id, reloadKey]);

  React.useEffect(() => {
    let alive = true;

    getEmployeeLookups()
      .then(result => {
        if (alive) setLookups(result);
      })
      .catch(() => {
        // Lookup-dependent fields remain read-only.
      });

    return () => {
      alive = false;
    };
  }, []);

  const name = profile
    ? employeeValue(profile.employee.fullName) !== "Not provided"
      ? employeeValue(profile.employee.fullName)
      : [
        profile.employee.firstName,
        profile.employee.middleName,
        profile.employee.lastName,
      ]
        .filter(Boolean)
        .join(" ")
    : "Employee Profile";

  const crumbs = React.useMemo(
    () => [
      {
        label: "Employees",
        href: "/app/employees",
      },
      {
        label: "Employee Directory",
        href: "/app/employees?tab=directory",
      },
      {
        label: name || "Employee Profile",
        isCurrent: true,
      },
    ],
    [name]
  );

  const cards = React.useMemo(
    () =>
      profile
        ? buildCards(profile, activeTab)
        : [],
    [profile, activeTab]
  );

  const selected =
    cards.find(c => c.id === selectedCardId) ?? null;

  const changeTab = (tab: EmployeeProfileTab) => {
    setSelectedCardId(null);
    setSavedNotice("");
    setActiveTab(tab);

    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  };

  const handleSaved = (fresh: ProfileData) => {
    setProfile(fresh);
    setSelectedCardId(null);
    setSavedNotice("Employee details saved successfully.");
  };

  const isArchived = Boolean(
    profile?.archivedOn ||
    (profile?.employee as Record<string, unknown>)?.archivedOn
  );

  return (
    <div className="min-h-full space-y-5 px-4 py-5 sm:px-6">
      <PageBarBreadcrumbs crumbs={crumbs} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app/employees"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Employees
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href={`/app/employees/${encodeURIComponent(id)}/edit`}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm"
          >
            <Pencil className="size-3.5" />
            Edit Full Form
          </Link>

          {profile && activeTab !== "history" && (
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Choose <strong>View</strong> on any card, then
              select <strong>Edit</strong> in the popup to
              make changes.
            </span>
          )}
        </div>
      </div>

      {isArchived && activeTab !== "history" && (
        <div
          data-testid="archived-banner-top"
          className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900"
        >
          <div className="flex items-center gap-3">
            <Archive className="size-5 text-amber-600" />
            <div>
              <p className="font-semibold">Archived Employee Record</p>
              <p className="text-xs text-amber-700">
                This employee record is archived. Switch to the History tab to view details or reinstate.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className="rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 shadow-sm"
          >
            View History
          </button>
        </div>
      )}

      {savedNotice && !loading && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {savedNotice}
        </div>
      )}

      {loading && (
        <div
          role="status"
          className="rounded-md border bg-card p-10 text-center text-muted-foreground"
        >
          Loading employee profile...
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 p-5 text-rose-700"
        >
          {error}

          <button
            type="button"
            onClick={() => setReloadKey(n => n + 1)}
            className="mt-3 flex items-center gap-2 text-sm font-semibold underline"
          >
            <RefreshCw className="size-4" />
            Retry
          </button>
        </div>
      )}

      {!loading && !error && profile && (
        <div className="grid items-start gap-6 min-[1100px]:grid-cols-[340px_minmax(0,1fr)]">
          <EmployeeProfileCard
            profile={profile}
            activeTab={activeTab}
            onTabChange={changeTab}
          />

          {activeTab === "history" ? (
            <main
              ref={contentRef}
              aria-label="Employee history and versions"
              className="min-w-0 min-[1100px]:h-[760px] min-[1100px]:overflow-y-auto min-[1100px]:pr-1"
            >
              <EmployeeHistoryTab
                employeeId={id}
                currentVersion={Number(
                  profile.version ??
                  (profile.employee as Record<string, unknown>)?.currentVersionNo ??
                  (profile.employee as Record<string, unknown>)?.versionNo ??
                  1
                )}
                archivedOn={(() => {
                  const rawArchivedOn =
                    profile.archivedOn ??
                    (profile.employee as Record<string, unknown>)?.archivedOn;
                  return typeof rawArchivedOn === "string" ? rawArchivedOn : null;
                })()}
                onReload={() => setReloadKey(n => n + 1)}
              />
            </main>
          ) : (
            <main
              ref={contentRef}
              aria-label="Employee profile details"
              className="min-w-0 min-[1100px]:h-[760px] min-[1100px]:overflow-y-auto min-[1100px]:pr-1"
            >
              <div className="mb-4 flex min-h-10 items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#252d55]">
                  {TITLES[activeTab]}
                </h2>

                <span className="text-xs text-muted-foreground">
                  View full details in a popup
                </span>
              </div>

              <div className="grid auto-rows-[276px] grid-cols-1 gap-5 lg:grid-cols-2">
                {cards.map(card => (
                  <DetailPreview
                    key={card.id}
                    card={card}
                    onOpen={() => {
                      setSavedNotice("");
                      setSelectedCardId(card.id);
                    }}
                  />
                ))}
              </div>
            </main>
          )}
        </div>
      )}

      <EmployeeDetailsDialog
        card={selected}
        profile={profile}
        employeeUuid={id}
        lookups={lookups}
        onClose={() => setSelectedCardId(null)}
        onSaved={handleSaved}
      />
    </div>
  );
}
