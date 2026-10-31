
"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PageBarActions,
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";
import {
  getEmployeeLookups,
  getEmployeeProfile,
  updateOmsEmployee,
  type EmployeeLookups,
  type EmployeeProfile as ProfileData,
} from "@/lib/api/employees";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  ChevronRight,
  Info,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import {
  EmployeeProfileCard,
  employeeValue,
  PROFILE_TAB_SECTIONS,
  type EmployeeProfileTab,
} from "./EmployeeProfileCard";
import { EmployeeHistoryTab } from "./history/EmployeeHistoryTab";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/components/ui/utils";
import { StatusBadge, type OMSStatus } from "@/components/shared/StatusBadge";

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

/**
 * Section markers that are not user-facing fields.
 * The API reports them alongside real field keys.
 */
const NON_FIELD_MISSING = new Set([
  "reviewed",
  "records",
  "record",
]);

function missingLabel(raw: string): string {
  return raw
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, ch => ch.toUpperCase());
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
        employment,
        personal,
        contact,
        location,
        {
          id: "activity-preview",
          title: "Recent Activity",
          message: ACTIVITY_MESSAGE,
        },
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
// SECTION PREVIEW CARD
// =====================================================

function DetailPreview({
  card,
  onOpen,
}: {
  card: Card;
  onOpen: () => void;
}) {
  const items = card.records;
  const rows = card.rows ?? [];

  const interactive = !card.message;

  const previewRows = rows.slice(0, 4);
  const hiddenRows = rows.length - previewRows.length;

  const previewItems = (items ?? []).slice(0, 3);
  const hiddenItems = (items?.length ?? 0) - previewItems.length;

  const unitCount = items
    ? `${items.length} record${items.length === 1 ? "" : "s"}`
    : `${rows.length} field${rows.length === 1 ? "" : "s"}`;

  return (
    <Card
      padding="none"
      surface="default"
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Open ${card.title}` : undefined}
      onClick={interactive ? onOpen : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
      className={cn(
        "group min-w-0 gap-0 overflow-hidden rounded-lg",
        interactive &&
          "cursor-pointer hover:border-primary/30 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      )}
    >
      <CardHeader className="flex h-11 flex-row items-center justify-between gap-3 px-5 py-0">
        <CardTitle className="min-w-0 truncate text-sm font-semibold tracking-tight">
          {card.title}
        </CardTitle>

        <div className="flex shrink-0 items-center gap-1.5">
          {items ? (
            <Badge
              tone="neutral"
              className="tabular-nums"
            >
              {items.length}
            </Badge>
          ) : null}

          {interactive && (
            <ChevronRight
              className="size-3.5 -translate-x-1 text-muted-foreground/50 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:text-primary group-hover:opacity-100"
              aria-hidden="true"
            />
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 px-5 py-2.5">
        {card.message ? (
          <div className="flex items-start gap-2.5 rounded-lg bg-muted/40 px-3 py-2.5">
            <Info
              className="mt-px size-3.5 shrink-0 text-muted-foreground/60"
              aria-hidden="true"
            />
            <p className="text-[12.5px] leading-relaxed text-muted-foreground">
              {card.message}
            </p>
          </div>
        ) : items ? (
          items.length ? (
            <ul className="space-y-0.5">
              {previewItems.map((item, index) => {
                const present = (card.columns ?? []).filter(
                  column =>
                    employeeValue(item[column.key]) !==
                    "Not provided"
                );

                const [lead, next] = present;

                return (
                  <li
                    key={index}
                    className="flex items-baseline justify-between gap-3 py-[7px]"
                  >
                    <span className="min-w-0 truncate text-[13px] font-medium text-foreground">
                      {lead
                        ? employeeValue(item[lead.key])
                        : `Record ${index + 1}`}
                    </span>

                    {next && (
                      <span className="max-w-[45%] shrink-0 truncate text-[11.5px] text-muted-foreground">
                        {employeeValue(item[next.key])}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-5 text-center text-[12.5px] text-muted-foreground/60">
              No records yet.
            </p>
          )
        ) : (
          <dl className="divide-y divide-border/40">
            {previewRows.map(row => {
              const text = employeeValue(row.value);
              const absent =
                text === "Not provided" || text === "Restricted";

              return (
                <div
                  key={row.label}
                  className="grid grid-cols-[minmax(0,38%)_minmax(0,1fr)] items-baseline gap-3 py-[7px]"
                >
                  <dt className="truncate text-[11.5px] text-muted-foreground/80">
                    {row.label}
                  </dt>

                  <dd
                    title={text}
                    className={cn(
                      "truncate text-[13px]",
                      absent
                        ? "font-normal text-muted-foreground/50"
                        : "font-medium text-foreground"
                    )}
                  >
                    {text}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}

        {hiddenRows > 0 && (
          <p className="pt-1.5 text-[11px] font-medium text-muted-foreground/55">
            +{hiddenRows} more field{hiddenRows === 1 ? "" : "s"}
          </p>
        )}

        {hiddenItems > 0 && (
          <p className="pt-1.5 text-[11px] font-medium text-muted-foreground/55">
            +{hiddenItems} more record{hiddenItems === 1 ? "" : "s"}
          </p>
        )}
      </CardContent>

      <CardFooter className="mt-auto h-10 shrink-0 items-center justify-between border-t border-border/60 px-5 pt-0">
        <span className="text-[11px] text-muted-foreground/55">
          {card.message ? "No data source" : unitCount}
        </span>

        {interactive ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors group-hover:underline group-hover:underline-offset-4">
            Open
            <ChevronRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        ) : (
          <span className="text-[11px] font-medium text-muted-foreground/55">
            Unavailable
          </span>
        )}
      </CardFooter>
    </Card>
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
  const [discardAction, setDiscardAction] = React.useState<
    "cancel" | "close" | null
  >(null);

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
    setDiscardAction(null);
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

    if (hasChanges) {
      setDiscardAction("cancel");
      return;
    }

    resetDraft();
    setEditing(false);
  }

  function close() {
    if (saving) return;

    if (editing && hasChanges) {
      setDiscardAction("close");
      return;
    }

    onClose();
  }

  function confirmDiscard() {
    const action = discardAction;

    setDiscardAction(null);

    if (action === "close") {
      onClose();
      return;
    }

    resetDraft();
    setEditing(false);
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

  const dialog = (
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
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary shadow-sm">
                  <Pencil
                    className="size-4 text-primary-foreground"
                    aria-hidden="true"
                  />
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
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={() => setEditing(true)}
                icon={Pencil}
                iconPlacement="left"
              >
                Edit
              </Button>
            )}

            {editing && (
              <Badge tone="accent" className="shrink-0">
                <span
                  aria-hidden="true"
                  className="size-1.5 animate-pulse rounded-full bg-primary"
                />
                Editing
              </Badge>
            )}
          </div>
        </DialogHeader>

        {/* SCROLLABLE CONTENT */}

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {saveError && (
            <Alert
              variant="destructive"
              data-testid="conflict-alert"
              className="mb-4"
            >
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Could not save changes</AlertTitle>

              <AlertDescription>
                {saveError}

                {saveError.includes("reload") && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    data-testid="reload-btn"
                    icon={RefreshCw}
                    iconPlacement="left"
                    onClick={async () => {
                      const fresh = await getEmployeeProfile(employeeUuid);
                      onSaved(fresh);
                    }}
                  >
                    Reload
                  </Button>
                )}
              </AlertDescription>
            </Alert>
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
                    <Card
                      key={
                        typeof r.id === "string"
                          ? r.id
                          : index
                      }
                      padding="sm"
                      surface="bordered"
                      className="gap-0 bg-muted/10"
                    >
                      <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold tracking-tight text-foreground">
                        <span className="flex size-5 items-center justify-center rounded bg-primary/8 text-[10px] font-bold tabular-nums text-primary">
                          {index + 1}
                        </span>
                        {(card.columns ?? [])
                          .map(column =>
                            employeeValue(r[column.key])
                          )
                          .find(value =>
                            value !== "Not provided" &&
                            value !== "Restricted"
                          ) ?? "Record"}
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
                    </Card>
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
            <Button variant="outline" onClick={close}>
              Close
            </Button>
          ) : (
            // EDIT MODE — CANCEL AND SAVE
            <>
              <Button
                variant="outline"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancel
              </Button>

              <Button onClick={save} disabled={!canSave}>
                {saving ? (
                  <Loader2
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save aria-hidden="true" />
                )}
                {saving ? "Saving…" : "Save Changes"}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );

  return (
    <>
      {dialog}

      <AlertDialog
        open={discardAction !== null}
        onOpenChange={(open) => {
          if (!open) setDiscardAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>

            <AlertDialogDescription>
              Your edits in this section have not been saved yet. Leaving now
              will discard them.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>

            <AlertDialogAction
              onClick={confirmDiscard}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// =====================================================
// MAIN PROFILE PAGE
import { EmployeeDetailShell } from "./detail/EmployeeDetailShell";

// =====================================================
// DETAIL SHELL (REDESIGN DV3)
// =====================================================

export function EmployeeProfile({ id }: { id: string }) {
  return <EmployeeDetailShell id={id} />;
}

export function LegacyEmployeeProfile({ id }: { id: string }) {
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

  /** Honest, server-reported gaps for the section on screen. */
  const sectionStatus = React.useMemo(() => {
    if (!profile) {
      return { missing: [] as string[], restricted: false };
    }

    const ids = PROFILE_TAB_SECTIONS[activeTab];

    if (!ids.length) {
      return { missing: [] as string[], restricted: false };
    }

    const scoped = (profile.sections ?? []).filter(
      section => ids.includes(section.id)
    );

    const missing = Array.from(
      new Set(
        scoped.flatMap(section =>
          section.restricted ? [] : section.missing ?? []
        )
      )
    ).filter(
      name => !NON_FIELD_MISSING.has(name.toLowerCase())
    );

    return {
      missing,
      restricted: scoped.some(section => section.restricted),
    };
  }, [profile, activeTab]);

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

  const initials =
    [profile?.employee.firstName, profile?.employee.lastName]
      .map(part => String(part ?? "").trim().slice(0, 1))
      .join("")
      .toUpperCase() || "EM";

  const employeeNo = profile
    ? employeeValue(profile.employee.employeeId)
    : "";

  const roleTitle = profile
    ? employeeValue(profile.extras.fields.position)
    : "";

  const departmentName = profile
    ? employeeValue(profile.extras.fields.department)
    : "";

  const rawStatus = String(
    profile?.employee.status ?? ""
  ).toUpperCase();

  const statusTone: { status: OMSStatus; label: string } =
    rawStatus === "ACTIVE"
      ? { status: "active", label: "Active" }
      : rawStatus === "ON_LEAVE"
        ? { status: "pending", label: "On leave" }
        : { status: "cancelled", label: "Inactive" };

  const versionLabel = profile
    ? String(
        profile.version ??
          (profile.employee as Record<string, unknown>)
            .currentVersionNo ??
          1
      )
    : "";

  const metaLine = [
    employeeNo && employeeNo !== "Not provided" ? employeeNo : null,
    roleTitle && roleTitle !== "Not provided" ? roleTitle : null,
    departmentName && departmentName !== "Not provided"
      ? departmentName
      : null,
  ].filter(Boolean) as string[];

  return (
    <div className="min-h-full space-y-5 px-4 py-5 sm:px-6">
      <PageBarBreadcrumbs crumbs={crumbs} />

      {/* Page-level actions live in the 56px page bar (design standard §3.2). */}
      <PageBarActions>
        {profile && (
          <>
            <StatusBadge
              status={statusTone.status}
              label={statusTone.label}
              size="sm"
            />

            {(profile.version !== undefined ||
              (profile.employee as Record<string, unknown>)
                .currentVersionNo !== undefined) && (
              <Badge
                tone="neutral"
                className="hidden font-mono tabular-nums sm:inline-flex"
              >
                v{versionLabel}
              </Badge>
            )}

            {isArchived && (
              <Badge tone="danger" className="hidden sm:inline-flex">
                <Archive aria-hidden="true" />
                Archived
              </Badge>
            )}
          </>
        )}

        <Button asChild className="h-9">
          <Link href={`/app/employees/${encodeURIComponent(id)}/edit`}>
            <Pencil aria-hidden="true" />
            Edit employee
          </Link>
        </Button>
      </PageBarActions>

      {/* Record subject line — the page title itself is the breadcrumb (§3.2). */}
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-12 shrink-0">
          <AvatarFallback className="bg-primary/10 font-display text-base font-semibold text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0">
          <h1 className="truncate font-display text-xl font-semibold leading-tight tracking-tight text-foreground">
            {name}
          </h1>

          {metaLine.length > 0 && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              {metaLine.map((item, index) => (
                <span key={item} className="flex items-center gap-2">
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="size-1 rounded-full bg-border"
                    />
                  )}

                  <span
                    className={
                      index === 0
                        ? "font-mono tabular-nums"
                        : "font-medium text-foreground/70"
                    }
                  >
                    {item}
                  </span>
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      {isArchived && activeTab !== "history" && (
        <Alert variant="warning" data-testid="archived-banner-top">
          <Archive aria-hidden="true" />

          <div className="col-start-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <AlertTitle>Archived employee record</AlertTitle>
              <AlertDescription>
                This record is archived. View history or reinstate it from
                the History tab.
              </AlertDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveTab("history")}
            >
              View history
            </Button>
          </div>
        </Alert>
      )}

      {savedNotice && !loading && (
        <Alert variant="success" role="status">
          <CheckCircle2 aria-hidden="true" />
          <AlertTitle>{savedNotice}</AlertTitle>
        </Alert>
      )}

      {loading && (
        <div
          role="status"
          aria-label="Loading employee profile"
          className="grid gap-5 min-[1100px]:grid-cols-[340px_minmax(0,1fr)]"
        >
          <Skeleton className="h-[420px] w-full" />

          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map(index => (
              <Skeleton key={index} className="h-[188px] w-full" />
            ))}
          </div>

          <span className="sr-only">Loading employee profile…</span>
        </div>
      )}

      {!loading && error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Failed to load profile</AlertTitle>

          <AlertDescription>
            {error}

            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => setReloadKey(n => n + 1)}
              icon={RefreshCw}
              iconPlacement="left"
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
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
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
                  {TITLES[activeTab]}
                </h2>

                <Badge tone="neutral">
                  {cards.length}{" "}
                  {cards.length === 1 ? "section" : "sections"}
                </Badge>
              </div>

              {(sectionStatus.missing.length > 0 ||
                sectionStatus.restricted) && (
                <Alert variant="warning" className="mb-4">
                  <AlertCircle aria-hidden="true" />

                  <AlertTitle>
                    {sectionStatus.missing.length > 0
                      ? `${sectionStatus.missing.length} detail${sectionStatus.missing.length === 1 ? "" : "s"} still needed in this section`
                      : "Some details are restricted"}
                  </AlertTitle>

                  <AlertDescription>
                    {sectionStatus.missing.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {sectionStatus.missing
                          .slice(0, 6)
                          .map(fieldName => (
                            <Badge
                              key={fieldName}
                              tone="warning"
                              className="text-[10px] font-medium"
                            >
                              {missingLabel(fieldName)}
                            </Badge>
                          ))}

                        {sectionStatus.missing.length > 6 && (
                          <span className="self-center px-1 text-[11px] text-muted-foreground">
                            +{sectionStatus.missing.length - 6} more
                          </span>
                        )}
                      </div>
                    )}

                    {sectionStatus.restricted && (
                      <p className="text-xs">
                        Some fields are hidden for your role and cannot
                        be reviewed here.
                      </p>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 gap-4 pb-2 lg:grid-cols-2">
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
