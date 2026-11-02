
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
    <section
      onClick={onOpen}
      className="group flex h-[276px] min-w-0 flex-col overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm hover:shadow-md hover:border-border transition-all duration-200 cursor-pointer"
    >
      <div className="flex h-13 shrink-0 items-center justify-between border-b border-border/50 px-5 sm:px-6">
        <h3 className="truncate text-[13.5px] font-semibold text-foreground tracking-tight">
          {card.title}
        </h3>

        {items ? (
          <span className="rounded-full border border-border/60 bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
            {items.length}
          </span>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden px-5 py-3 sm:px-6">
        {card.message ? (
          <p className="line-clamp-4 text-sm leading-6 text-muted-foreground">
            {card.message}
          </p>
        ) : items ? (
          items.length ? (
            <div className="space-y-2">
              {items.slice(0, 2).map((item, index) => {
                const first = card.columns?.find(
                  c => employeeValue(item[c.key]) !== "Not provided"
                );

                return (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-3 rounded-lg bg-muted/30 px-3 py-2 text-sm"
                  >
                    <span className="text-[11px] font-medium text-muted-foreground/70 uppercase tracking-wide">
                      Record {index + 1}
                    </span>
                    <span className="max-w-[65%] truncate text-[13px] font-semibold text-foreground">
                      {first
                        ? employeeValue(item[first.key])
                        : "No details"}
                    </span>
                  </div>
                );
              })}

              {items.length > 2 && (
                <p className="pl-1 text-[11px] text-muted-foreground">
                  +{items.length - 2} more
                </p>
              )}
            </div>
          ) : (
            <p className="flex h-full items-center justify-center py-5 text-sm text-muted-foreground/60 italic">
              No records available.
            </p>
          )
        ) : (
          <dl className="divide-y divide-border/40">
            {(card.rows ?? []).slice(0, 3).map(r => (
              <div
                key={r.label}
                className="flex min-h-[44px] items-center gap-3 py-2 text-sm"
              >
                <dt className="w-[42%] shrink-0 truncate text-[12px] text-muted-foreground/80">
                  {r.label}
                </dt>
                <dd className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-foreground">
                  {employeeValue(r.value)}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="flex h-11 shrink-0 items-center justify-between border-t border-border/50 px-5 sm:px-6">
        <span className="text-[11px] text-muted-foreground/50">
          {items ? `${items.length} record${items.length !== 1 ? 's' : ''}` : `${(card.rows ?? []).length} fields`}
        </span>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpen(); }}
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary/80 group-hover:text-primary transition-colors"
        >
          Open
          <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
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

        <DialogHeader className="shrink-0 border-b border-border/60 px-6 py-4 pr-14 text-left">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex items-center gap-3">
              {editing && (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 shadow-sm">
                  <Pencil className="size-4 text-white" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0">
                <DialogTitle className="text-base font-bold tracking-tight">
                  {card?.title ?? "Employee Details"}
                </DialogTitle>
                <DialogDescription className="text-xs mt-0.5">
                  {editing
                    ? "Make your changes below, then save."
                    : "View full employee record details."}
                </DialogDescription>
              </div>
            </div>

            {/* EDIT BUTTON: VIEW MODE ONLY */}
            {!editing && hasEditableFields && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-foreground hover:bg-muted/70 shadow-xs transition-colors"
              >
                <Pencil className="size-3.5 text-muted-foreground" aria-hidden="true" />
                Edit
              </button>
            )}

            {editing && (
              <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                <span className="size-1.5 rounded-full bg-blue-500 animate-pulse" />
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
              className="mb-4 flex items-start gap-3 rounded-xl border border-rose-200/80 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:bg-rose-950/40 dark:border-rose-800/50 dark:text-rose-300"
            >
              <span className="mt-0.5 text-rose-500 shrink-0 text-base leading-none">⚠</span>
              <span className="flex-1 text-[13px] font-medium">{saveError}</span>
              {saveError.includes("reload") && (
                <button
                  type="button"
                  data-testid="reload-btn"
                  onClick={async () => {
                    const fresh = await getEmployeeProfile(employeeUuid);
                    onSaved(fresh);
                  }}
                  className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-[12px] font-bold text-rose-800 hover:bg-rose-100 shadow-xs transition-colors"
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

        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border/60 bg-muted/20 px-6 py-3.5">
          {!editing ? (
            // VIEW MODE — CLOSE ONLY
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-border bg-card px-4 py-2 text-[13px] font-semibold text-foreground hover:bg-muted/60 shadow-xs transition-colors"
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
                className="rounded-lg border border-border bg-card px-4 py-2 text-[13px] font-semibold text-foreground hover:bg-muted/60 shadow-xs transition-colors disabled:opacity-40"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={save}
                disabled={!canSave}
                className="inline-flex items-center gap-2 rounded-lg bg-[#252d55] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#1b2143] disabled:cursor-not-allowed disabled:opacity-40 shadow-sm transition-colors"
              >
                {saving ? (
                  <>
                    <span className="size-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="size-4" />
                    Save Changes
                  </>
                )}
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
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
          Back to Employees
        </Link>

        <div className="flex items-center gap-2.5">
          {profile && activeTab !== "history" && (
            <span className="hidden items-center gap-1.5 text-[11.5px] text-muted-foreground/70 sm:inline-flex">
              <span className="inline-flex size-4 items-center justify-center rounded bg-muted text-[10px] font-bold">i</span>
              Click a card to view or edit
            </span>
          )}
          <Link
            href={`/app/employees/${encodeURIComponent(id)}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-foreground hover:bg-muted/60 shadow-xs transition-colors"
          >
            <Pencil className="size-3.5 text-muted-foreground" />
            Edit Full Form
          </Link>
        </div>
      </div>

      {isArchived && activeTab !== "history" && (
        <div
          data-testid="archived-banner-top"
          className="flex items-center justify-between gap-4 rounded-xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-amber-50/60 px-5 py-4 text-amber-900 shadow-xs dark:from-amber-950/30 dark:to-amber-950/10 dark:border-amber-800/40 dark:text-amber-300"
        >
          <div className="flex items-center gap-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 border border-amber-200/60 dark:bg-amber-900/40">
              <Archive className="size-4.5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-bold">Archived Employee Record</p>
              <p className="text-[12px] text-amber-700/80 dark:text-amber-400/80 mt-0.5">
                This record is archived. View history or reinstate from the History tab.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className="shrink-0 rounded-lg border border-amber-300 bg-white px-3.5 py-1.5 text-[12px] font-bold text-amber-800 hover:bg-amber-50 shadow-xs transition-colors"
          >
            View History
          </button>
        </div>
      )}

      {savedNotice && !loading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50 to-emerald-50/40 px-4 py-3 text-sm text-emerald-800 shadow-xs dark:from-emerald-950/30 dark:border-emerald-800/40 dark:text-emerald-300"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white text-xs font-bold">✓</span>
          <span className="font-medium text-[13px]">{savedNotice}</span>
        </div>
      )}

      {loading && (
        <div
          role="status"
          className="flex items-center justify-center gap-3 rounded-xl border border-border/60 bg-card px-6 py-10 text-sm text-muted-foreground shadow-xs"
        >
          <span className="size-5 rounded-full border-2 border-border border-t-foreground/60 animate-spin" />
          Loading employee profile…
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex items-start gap-4 rounded-xl border border-rose-200/80 bg-rose-50 p-5 text-rose-800 shadow-xs dark:bg-rose-950/30 dark:border-rose-800/40 dark:text-rose-300"
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 border border-rose-200/60 dark:bg-rose-900/40 text-rose-600">
            <RefreshCw className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Failed to load profile</p>
            <p className="mt-0.5 text-[13px] text-rose-700/80 dark:text-rose-400/80">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey(n => n + 1)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-[12px] font-bold text-rose-800 hover:bg-rose-50 shadow-xs transition-colors"
            >
              <RefreshCw className="size-3.5" />
              Try Again
            </button>
          </div>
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
              <div className="mb-5 flex min-h-10 items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold tracking-tight text-foreground">
                  {TITLES[activeTab]}
                </h2>

                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground/60">
                  <span className="inline-flex size-4 items-center justify-center rounded bg-muted text-[10px] font-bold">↗</span>
                  Click any card to view or edit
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
