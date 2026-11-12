
"use client";

import { SkillRating } from "./form-kit/SkillRating";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { Button } from "@/components/ui/button";
import { ORG_TIME_ZONE } from "@/lib/datetime";
import { EmployeeDocumentsSection } from "./documents";
import { addressFields, editValue, fieldAliases, listAliases, listFields, profileFields, rootFields } from "./employee-edit-fields";
import { usePermission } from "@/hooks/usePermission";

import type {
  EmployeeRecord,
} from "./employee-store";

import {
  cancelScheduledChange,
  getEmployeeProfile,
  getEmployeeLookups,
  type EmployeeLookups,
  reinstateEmployee,
  updateOmsEmployee,
  type EmployeeProfile as BackendProfile,
} from "@/lib/api/employees";

import { EmployeeHistoryTab } from "./history/EmployeeHistoryTab";

import {
  addSessionDocument,
  downloadSessionDocument,
  downloadSessionAttachment,
  putSessionAttachment,
  getSessionAttachment,
  removeSessionAttachment,
  emptyHrmsExtras,
  getSessionDocuments,
  readHrmsExtras,
  removeSessionDocument,
  saveHrmsExtras,
  type HrmsExtras,
  type HrmsRow,
  type SessionDocument,
} from "./employee-hrms";

import {
  TABS,
  SINGLE,
  REPEATING,
  CONTACT_PRESENT,
  CONTACT_EMERGENCY,
  DOCUMENT_TYPES,
  ASSIGN_GROUPS,
  ASSIGN_CONDITIONAL,
  type FieldSpec,
  type TabId,
} from "./employee-sections";

type Mode = "create" | "edit" | "view";

type DocInput = Omit<
  SessionDocument,
  "id" | "filename" | "file"
>;

const controlClass =
  "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60";

const textAreaClass =
  "min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60";

const CORE = new Set([
  "employeeId", "fullName", "position", "department",
  "shift", "location", "businessUnit", "plantManager",
  "plantAdmin", "branchHead", "dateOfJoin", "dateOfBirth",
  "phone", "email", "vehicleNumber", "status",
  "outsourced", "otEligible", "companyName", "section",
  "reportingManager", "siteCode", "costCenter",
  "gradeNumber", "gradeName", "employmentType",
  "workArrangement", "contractEndDate", "outsourceVendor",
  "attendanceRequired", "systemAccessEnabled",
]);

const BOOL = new Set([
  "outsourced",
  "otEligible",
  "attendanceRequired",
  "systemAccessEnabled",
]);

const EMPTY: EmployeeRecord = {
  id: "",
  employeeId: "",
  fullName: "",
  position: "",
  department: "",
  shift: "",
  location: "",
  businessUnit: "",
  plantManager: "",
  plantAdmin: "",
  branchHead: "",
  dateOfJoin: "",
  dateOfBirth: "",
  phone: "",
  email: "",
  vehicleNumber: "",
  status: "ACTIVE",
  outsourced: false,
  otEligible: false,
  companyName: "",
  section: "",
  reportingManager: "",
  siteCode: "",
  costCenter: "",
  gradeNumber: "",
  gradeName: "",
  employmentType: undefined,
  workArrangement: undefined,
  contractEndDate: "",
  outsourceVendor: "",
  attendanceRequired: true,
  systemAccessEnabled: false,
};

const EMPTY_DOC: DocInput = {
  documentType: "",
  linkedPerson: "",
  documentCode: "",
  documentNumber: "",
  status: "ACTIVE",
  issueDate: "",
  expiryDate: "",
  placeIssued: "",
};

const filled = (value: unknown) =>
  String(value ?? "").trim().length > 0;

const today = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: ORG_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

function ageFrom(dob: string): string {
  if (!dob) return "—";

  const birth = new Date(`${dob}T12:00:00`);

  if (Number.isNaN(birth.getTime())) {
    return "—";
  }

  const now = new Date();

  let age = now.getFullYear() - birth.getFullYear();

  if (
    now.getMonth() < birth.getMonth() ||
    (
      now.getMonth() === birth.getMonth() &&
      now.getDate() < birth.getDate()
    )
  ) {
    age--;
  }

  return age >= 0 ? `${age} years` : "—";
}

export function EmployeeForm({
  employeeId,
  canonicalEmployeeId,
  mode: suppliedMode,
  editSection,
  editField,
  onCancel,
  onSaved,
  onSavingChange,
}: {
  employeeId?: string;
  canonicalEmployeeId?: string;
  mode?: Mode;
  editSection?: string;
  editField?: string | null;
  onCancel?: () => void;
  onSaved?: (scheduled: boolean) => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const router = useRouter();

  const mode: Mode =
    suppliedMode ??
    (employeeId ? "edit" : "create");

  const readonly = mode === "view";
  const embedded = Boolean(onCancel);
  const editedFields = React.useRef(new Set<string>());
  const [editingRows, setEditingRows] = React.useState<Record<string, string>>({});
  const initialLists = React.useRef<HrmsExtras["lists"]>({});
  const editorBody = React.useRef<HTMLDivElement>(null);
  const [lookups, setLookups] = React.useState<EmployeeLookups | null>(null);
  const [lookupError, setLookupError] = React.useState(false);

  // ---------------------------------------
  // FORM STATE
  // ---------------------------------------

  const [loaded, setLoaded] =
    React.useState(false);

  const [notFound, setNotFound] =
    React.useState(false);

  const [activeTab, setActiveTab] =
    React.useState<TabId>(embedded ? "personal" : "overview");

  React.useEffect(() => {
    if (!embedded || activeTab !== "assign" || lookups || lookupError) return;
    let active = true;
    getEmployeeLookups().then((result) => {
      if (active) setLookups(result);
    }).catch(() => {
      if (active) setLookupError(true);
    });
    return () => { active = false; };
  }, [activeTab, embedded, lookups, lookupError]);

  const [employee, setEmployee] =
    React.useState<EmployeeRecord>(EMPTY);

  const [extras, setExtras] =
    React.useState<HrmsExtras>(emptyHrmsExtras);

  const [answered, setAnswered] =
    React.useState<string[]>([]);

  const [drafts, setDrafts] =
    React.useState<
      Record<string, Record<string, string>>
    >({});

  const [rowFiles, setRowFiles] =
    React.useState<
      Record<string, File | null>
    >({});

  const [docs, setDocs] =
    React.useState<SessionDocument[]>([]);

  const [docData, setDocData] =
    React.useState<DocInput>(EMPTY_DOC);

  const [docFile, setDocFile] =
    React.useState<File | null>(null);

  const [docFilter, setDocFilter] =
    React.useState("ALL");

  const [error, setError] =
    React.useState("");

  const [saving, setSaving] =
    React.useState(false);

  const [openedRow, setOpenedRow] =
    React.useState<string | null>(null);

  const [conflictError, setConflictError] =
    React.useState("");

  const [changeEffectiveDate, setChangeEffectiveDate] =
    React.useState(today());

  const [changeReason, setChangeReason] =
    React.useState("");

  const [changeDetailsOpen, setChangeDetailsOpen] =
    React.useState(true);

  const [reloadTrigger, setReloadTrigger] =
    React.useState(0);

  const reloadProfile = React.useCallback(() => {
    setLoaded(false);
    setReloadTrigger((prev) => prev + 1);
  }, []);

  const { can } = usePermission();
  const canViewHistory = can("EMPLOYEE_HISTORY_VIEW");
  const canViewSensitive = can("EMPLOYEE_SENSITIVE_VIEW");

  // EM9_PROFILE_EDIT

  const [backendProfile, setBackendProfile] =
    React.useState<BackendProfile | null>(null);

  const [profileError, setProfileError] =
    React.useState("");

  React.useEffect(() => {
    let active = true;

    if (!employeeId) {
      setProfileError(
        "Use New Employee to create records."
      );
      setLoaded(true);

      return () => {
        active = false;
      };
    }

    setNotFound(false);
    setProfileError("");
    setConflictError("");

    getEmployeeProfile(employeeId)
      .then((profile) => {
        if (!active) return;

        const root = profile.employee;
        const fields = profile.extras.fields;

        const text = (value: unknown) =>
          typeof value === "string" ||
          typeof value === "number"
            ? String(value)
            : "";

        const value = (key: string) =>
          text(fields[key]);

        const record: EmployeeRecord = {
          ...EMPTY,

          id: employeeId,
          employeeId: text(root.employeeId),

          fullName:
            text(root.fullName) ||
            [
              root.firstName,
              root.middleName,
              root.lastName,
            ]
              .filter(Boolean)
              .join(" "),

          dateOfJoin: text(root.dateOfJoin),
          dateOfBirth: value("dateOfBirth"),

          position: value("position"),
          department: value("department"),
          businessUnit: value("businessUnit"),
          companyName: text(root.companyName),

          status: (
            root.status === "INACTIVE" ||
            root.status === "ON_LEAVE"
              ? root.status
              : "ACTIVE"
          ) as EmployeeRecord["status"],

          employmentType:
            text(root.employmentType) as
              EmployeeRecord["employmentType"],

          location: value("location"),
          shift: value("shift"),
          phone: value("mobile"),
          email: value("workEmail"),

          outsourced: fields.outsourced === true,
          otEligible: fields.otEligible === true,

          siteCode: value("siteCode"),
          reportingManager:
            value("reportingManager"),

          plantAdmin: value("plantAdmin"),
          plantManager: value("plantManager"),
          branchHead: value("branchHead"),

          gradeNumber: value("gradeId"),

          workArrangement:
            text(fields.workArrangement) as
              EmployeeRecord["workArrangement"],

          contractEndDate:
            value("contractEndDate"),

          vehicleNumber:
            value("vehicleNumber"),

          attendanceRequired:
            fields.attendanceRequired === true,

          systemAccessEnabled:
            fields.systemAccessEnabled === true,
        };

        const formFields: Record<string, string> = {};

        for (const [key, entry] of Object.entries(fields)) {
          if (
            ["string", "number", "boolean"].includes(
              typeof entry
            )
          ) {
            formFields[key] = String(entry);
          }
        }

        formFields.firstName = text(root.firstName);
        formFields.middleName = text(root.middleName);
        formFields.lastName = text(root.lastName);
        formFields.offerLetter = text(root.offerLetter);

        const lists: HrmsExtras["lists"] = {};

        for (
          const [key, rows] of
          Object.entries(profile.extras.lists)
        ) {
          lists[key] = rows
            .filter((row) => row.restricted !== true)
            .map((row, index) => {
              const item: HrmsRow = {
                id:
                  typeof row.itemKey === "string"
                    ? row.itemKey
                    : typeof row.id === "string" ? row.id : "row-" + index,
              };

              for (
                const [column, entry] of
                Object.entries(row)
              ) {
                if (
                  ["string", "number", "boolean"].includes(
                    typeof entry
                  )
                ) {
                  item[column] = typeof entry === "boolean"
                    ? entry ? "Yes" : "No"
                    : String(entry);
                  if (embedded) {
                    const alias = Object.keys(listAliases).find((name) => listAliases[name] === column);
                    if (alias) item[alias] = column === "completionMonth" && Number(entry) >= 1 && Number(entry) <= 12
                      ? new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" })
                          .format(new Date(Date.UTC(2020, Number(entry) - 1, 1)))
                      : item[column];
                  }
                }
              }

              return item;
            });
        }

        if (embedded && lists.emergencyContacts) {
          lists.emergency = lists.emergencyContacts;
        }
        initialLists.current = lists;
        editedFields.current.clear();
        setEditingRows({});
        setDrafts({});
        setError("");
        setBackendProfile(profile);
        setEmployee(record);

        setExtras({
          fields: formFields,
          lists,
          reviewed: {},
        });

        // EM5 document integration remains paused.
        setDocs([]);

        setAnswered([...BOOL]);
      })
      .catch((error: unknown) => {
        if (!active) return;

        setNotFound(true);

        setProfileError(
          error instanceof Error
            ? error.message
            : "Could not load employee."
        );
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [employeeId, reloadTrigger]);

  // Deep-linking support for employeeFixLink: ?tab=<section>#<fieldKey>
  React.useEffect(() => {
    if (!loaded) return;

    const searchParams = new URLSearchParams(window.location.search);
    const requestedTab = editSection || searchParams.get("tab");
    const tabParam = ({
      assignment: "assign",
      career: "qualification",
      emergency: "contact",
      emergencyContacts: "contact",
      qualifications: "qualification",
    } as Record<string, TabId>)[requestedTab || ""] || requestedTab as TabId | null;
    const fieldParam = editField || searchParams.get("field") || window.location.hash.slice(1);
    const controlKey = fieldParam === "joiningDate"
      ? "dateOfJoin"
      : Object.keys(fieldAliases).find((key) => fieldAliases[key] === fieldParam) || fieldParam;

    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      const restricted = ["disciplinary", "sponsorship", "religiousLeave"].includes(tabParam);
      setActiveTab(embedded && (tabParam === "history" || (restricted && !canViewSensitive))
        ? "personal" : tabParam);
    }

    if (fieldParam) {
      const timer = setTimeout(() => {
        const target =
          document.getElementById(`emp-${controlKey}`) ||
          document.getElementById(controlKey);

        if (target) {
          (target as HTMLElement).focus?.();
          target.scrollIntoView?.({ block: "center" });
        }
      }, 350);

      return () => clearTimeout(timer);
    }
  }, [loaded, editField, editSection, embedded, canViewSensitive]);

  // ---------------------------------------
  // READ FIELD VALUE
  // ---------------------------------------

  function valueOf(key: string): string {
    if (embedded && !editedFields.current.has(key)) {
      const storedKey = fieldAliases[key] || key;
      const stored = rootFields.has(storedKey)
        ? backendProfile?.employee[storedKey] ?? backendProfile?.extras.fields[storedKey]
        : backendProfile?.extras.fields[storedKey];
      if (typeof stored === "boolean") return stored ? "Yes" : "No";
      if (typeof stored === "string" || typeof stored === "number") return String(stored);
      return "";
    }
    if (
      ["firstName", "middleName", "lastName"].includes(
        key
      )
    ) {
      if (extras.fields[key] !== undefined) {
        return extras.fields[key];
      }

      const parts = employee.fullName
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      if (key === "firstName") {
        return parts[0] || "";
      }

      if (key === "lastName") {
        return parts.slice(1).join(" ");
      }

      return "";
    }

    if (CORE.has(key)) {
      const raw = (
        employee as unknown as Record<
          string,
          unknown
        >
      )[key];

      if (BOOL.has(key)) {
        if (
          mode === "create" &&
          !answered.includes(key)
        ) {
          return "";
        }

        return raw === true
          ? "Yes"
          : raw === false
            ? "No"
            : "";
      }

      return String(raw ?? "");
    }

    return extras.fields[key] || "";
  }

  // ---------------------------------------
  // CHANGE FIELD VALUE
  // ---------------------------------------

  function changeField(
    key: string,
    value: string
  ) {
    setError("");
    editedFields.current.add(key);

    if (CORE.has(key)) {
      const mapped =
        BOOL.has(key)
          ? value === "Yes"
          : value;

      setEmployee(
        (prev) =>
          ({
            ...prev,
            [key]: mapped,
          }) as EmployeeRecord
      );

      if (BOOL.has(key)) {
        setAnswered((prev) =>
          prev.includes(key)
            ? prev
            : [...prev, key]
        );
      }
    } else {
      setExtras((prev) => {
        const fields: Record<string, string> = {
          ...prev.fields,
          [key]: value,
        };

        if (
          key.startsWith("present_") &&
          fields.sameAsPresent === "Yes"
        ) {
          editedFields.current.add(`permanent_${key.slice("present_".length)}`);
          fields[
            `permanent_${key.slice(
              "present_".length
            )}`
          ] = value;
        }

        return {
          ...prev,
          fields,
        };
      });
    }
  }

  // ---------------------------------------
  // RENDER FIELD
  // ---------------------------------------

  function fieldControl(
    def: FieldSpec,
    prefix = ""
  ) {
    const key = prefix + def.key;
    const id = `emp-${key}`;
    const rawValue = valueOf(key);
    const value = def.type === "date" ? rawValue.slice(0, 10) : rawValue;
    const apiKey = fieldAliases[key] || key;
    if (embedded && (
      (!rootFields.has(apiKey) && !profileFields.has(apiKey) && !/^(present|permanent)_/.test(key)) ||
      ((apiKey === "religion" || apiKey === "dateOfDeath") && !canViewSensitive)
    )) return null;

    const masterOptions = embedded ? {
      orgUnitId: lookups?.orgUnits,
      designationId: lookups?.designations,
      gradeId: lookups?.grades,
      vendorId: lookups?.vendors,
      reportingManagerId: lookups?.reportingManagers
        ?.filter((option) => option.id.toLowerCase() !== String(canonicalEmployeeId || backendProfile?.employee.id).toLowerCase())
        .map((option) => ({ id: option.id, name: option.fullName })),
    } : {};
    const usesLookup = Object.hasOwn(masterOptions, apiKey);
    const choices = masterOptions[apiKey as keyof typeof masterOptions];

    return (
      <div
        key={key}
        className={
          def.wide ? "md:col-span-2" : ""
        }
      >
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-semibold text-slate-600"
        >
          {def.label}

          {def.required && (!embedded || ["firstName", "lastName"].includes(key)) && (
            <span className="ml-1 text-rose-500">
              *
            </span>
          )}
        </label>

        {usesLookup ? (
          <select id={id} value={value} disabled={readonly || !choices} className={controlClass}
            onChange={(event) => changeField(key, event.target.value)}>
            <option value="">{lookupError ? "Options unavailable" : choices ? "Select…" : "Loading options…"}</option>
            {value && !choices?.some((option) => option.id === value) && (
              <option value={value}>Current selection</option>
            )}
            {choices?.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
        ) : def.type === "select" ? (
          <select
            id={id}
            disabled={readonly}
            value={value}
            onChange={(e) =>
              changeField(key, e.target.value)
            }
            className={controlClass}
          >
            <option value="">Select...</option>

            {value && !def.options?.includes(value) && <option value={value}>{value}</option>}
            {(def.options || []).map((option) => (
              <option key={option} value={option}>
                {option.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        ) : def.type === "textarea" ? (
          <textarea
            id={id}
            disabled={readonly}
            rows={3}
            className={textAreaClass}
            value={value}
            onChange={(e) =>
              changeField(key, e.target.value)
            }
          />
        ) : (
          <input
            id={id}
            disabled={readonly}
            type={def.type || "text"}
            value={value}
            onChange={(e) =>
              changeField(key, e.target.value)
            }
            className={controlClass}
          />
        )}

        {def.hint && (
          <p className="mt-1 text-[11px] text-slate-500">
            {def.hint}
          </p>
        )}
      </div>
    );
  }

  function renderFields(
    fields: FieldSpec[],
    prefix = ""
  ) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((def) =>
          fieldControl(def, prefix)
        )}
      </div>
    );
  }

  // ---------------------------------------
  // CONDITIONAL REQUIRED FIELDS
  // ---------------------------------------

  function extraRequiredFields(
    section: TabId
  ): string[] {
    if (section === "assign") {
      const required: string[] = [];

      if (valueOf("outsourced") === "Yes") {
        required.push("outsourceVendor");
      }

      if (
        valueOf("outsourced") === "No" &&
        ["PERMANENT", "FIXED_TERM"].includes(
          valueOf("employmentType")
        )
      ) {
        required.push(
          "gradeNumber",
          "gradeName"
        );
      }

      if (
        ["FIXED_TERM", "TEMPORARY"].includes(
          valueOf("employmentType")
        )
      ) {
        required.push("contractEndDate");
      }

      if (valueOf("probationApplicable") === "Yes") {
        required.push("probationMonths");
      }

      return required;
    }

    return [];
  }

  // ---------------------------------------
  // TAB COMPLETION STATUS
  // ---------------------------------------

  function isComplete(
    section: TabId
  ): boolean {
    if (section === "history") {
      return false;
    }

    if (section === "documents") {
      return docs.length > 0;
    }

    if (REPEATING[section]) {
      return (
        extras.lists[section]?.length || 0
      ) > 0;
    }

    if (section === "contact") {
      const addressOk = CONTACT_PRESENT
        .filter((f) => f.required)
        .every((f) =>
          filled(
            valueOf(`present_${f.key}`)
          )
        );

      const contactOk =
        (extras.lists.emergency?.length || 0) > 0;

      return addressOk && contactOk;
    }

    const fields = SINGLE[section] || [];

    const required = fields
      .filter((f) => f.required)
      .map((f) => f.key)
      .concat(
        extraRequiredFields(section)
      );

    if (required.length) {
      return required.every(
        (key) => filled(valueOf(key))
      );
    }

    // Optional-only tabs require explicit review.
    return extras.reviewed[section] === true;
  }

  const visibleTabs = TABS.filter((item) => {
    if (embedded && ["history", "disciplinary", "sponsorship", "religiousLeave"].includes(item.id)) {
      return item.id !== "history" && canViewSensitive;
    }
    if (item.id === "history") {
      return mode !== "create" && Boolean(employee.id) && canViewHistory;
    }
    return true;
  });

  const completeCount = visibleTabs.filter(
    (item) => item.id !== "history" && isComplete(item.id)
  ).length;

  function switchTab(tab: TabId) {
    setActiveTab(tab);
    editorBody.current?.scrollTo({ top: 0 });
    setError("");
    setOpenedRow(null);
  }

  // ---------------------------------------
  // REPEATING RECORD VALIDATION
  // ---------------------------------------

  function validateRow(
    section: string,
    row: Record<string, string>,
    fields: FieldSpec[]
  ): string | null {
    const missing = fields.find(
      (f) =>
        f.required &&
        !filled(row[f.key])
    );

    if (missing) {
      return `${missing.label} is required.`;
    }

    if (
      section === "benefits" &&
      row.benefit === "Air Ticket" &&
      (
        !filled(row.sector) ||
        !filled(row.amount)
      )
    ) {
      return (
        "Air Ticket benefits require Eligibility " +
        "Sector and Eligibility Amount."
      );
    }

    for (const [a, b] of [
      ["start", "end"],
      ["visaStart", "visaEnd"],
    ]) {
      if (
        row[a] &&
        row[b] &&
        row[b] < row[a]
      ) {
        return "End date cannot be before start date.";
      }
    }

    return null;
  }

  // ---------------------------------------
  // ADD REPEATING RECORD
  // ---------------------------------------

  function addRow(
    section: string,
    fields: FieldSpec[]
  ) {
    const row = drafts[section] || {};

    const issue = validateRow(
      section,
      row,
      fields
    );

    if (issue) {
      setError(issue);
      return;
    }

    const editingId = editingRows[section];
    const entry: HrmsRow = {
      ...row,
      id: editingId || crypto.randomUUID(),
    };

    const file = rowFiles[section];

    if (file) {
      const acceptImageOnly =
        section === "family";

      const allowed = acceptImageOnly
        ? [
            "image/png",
            "image/jpeg",
          ]
        : [
            "application/pdf",
            "image/png",
            "image/jpeg",
          ];

      if (
        !allowed.includes(file.type) ||
        file.size > 10 * 1024 * 1024
      ) {
        setError(
          "Attachment must be a PNG/JPG image or (for qualifications and experience) PDF, maximum 10 MB."
        );
        return;
      }

      entry.attachmentName = file.name;

      putSessionAttachment(
        entry.id,
        file
      );
    }

    setRowFiles((prev) => ({
      ...prev,
      [section]: null,
    }));

    setExtras((prev) => ({
      ...prev,
      lists: {
        ...prev.lists,
        [section]: editingId
          ? (prev.lists[section] || []).map((item) => item.id === editingId ? entry : item)
          : [...(prev.lists[section] || []), entry],
      },
    }));

    clearRowDraft(section);
    setError("");
  }

  function clearRowDraft(section: string) {
    setDrafts((prev) => ({ ...prev, [section]: {} }));
    setEditingRows((prev) => ({ ...prev, [section]: "" }));
  }

  function startRowEdit(section: string, row: HrmsRow, firstField: string) {
    setEditingRows((prev) => ({ ...prev, [section]: row.id }));
    setDrafts((prev) => ({ ...prev, [section]: { ...row } }));
    document.getElementById(`employee-row-${section}-${firstField}`)?.focus();
  }

  function removeRow(
    section: string,
    id: string
  ) {
    removeSessionAttachment(id);
    if (editingRows[section] === id) clearRowDraft(section);

    setExtras((prev) => ({
      ...prev,
      lists: {
        ...prev.lists,
        [section]: (
          prev.lists[section] || []
        ).filter(
          (row) => row.id !== id
        ),
      },
    }));
  }

  // ---------------------------------------
  // REPEATING RECORD TAB
  // ---------------------------------------

  function repeatingTab(
    section: TabId
  ) {
    const config = REPEATING[section];

    if (!config) return null;

    const rows =
      extras.lists[section] || [];

    const draft =
      drafts[section] || {};

    const availableFields = embedded
      ? config.fields.filter((field) => listFields[section]?.includes(listAliases[field.key] || field.key))
      : config.fields;
    const fields =
      section === "benefits" &&
      draft.benefit !== "Air Ticket"
        ? availableFields.filter(
            (f) =>
              !["sector", "amount"].includes(
                f.key
              )
          )
        : availableFields;

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            {config.title}
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Apply entry changes, then select Save changes to update the employee record.
          </p>
        </div>

        {section === "approval" && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            Approval routing is configured in the approval engine.
          </p>
        )}

        {!readonly && (
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <div className="grid gap-4 md:grid-cols-2">
              {fields.map((def) => (
                <div
                  key={def.key}
                  className={
                    def.wide ? "md:col-span-2" : ""
                  }
                >
                  <label htmlFor={`employee-row-${section}-${def.key}`} className="mb-1 block text-xs font-semibold text-muted-foreground">
                    {def.label}

                    {def.required && (
                      <span className="text-rose-500">
                        {" "}*
                      </span>
                    )}
                  </label>

                  {section === "skills" && def.key === "rating" ? (
                    <SkillRating
                      id={`employee-row-${section}-${def.key}`}
                      name="employee-skill-rating"
                      value={draft[def.key]}
                      onChange={(value) => setDrafts((prev) => ({
                        ...prev,
                        [section]: { ...prev[section], [def.key]: value },
                      }))}
                    />
                  ) : def.type === "select" ? (
                    <select
                      id={`employee-row-${section}-${def.key}`}
                      className={controlClass}
                      value={
                        draft[def.key] || ""
                      }
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [section]: {
                            ...prev[section],
                            [def.key]: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="">
                        Select...
                      </option>

                      {(def.options || []).map(
                        (value) => (
                          <option
                            key={value}
                            value={value}
                          >
                            {value}
                          </option>
                        )
                      )}
                    </select>
                  ) : def.type === "textarea" ? (
                    <textarea
                      id={`employee-row-${section}-${def.key}`}
                      rows={2}
                      className={textAreaClass}
                      value={
                        draft[def.key] || ""
                      }
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [section]: {
                            ...prev[section],
                            [def.key]: e.target.value,
                          },
                        }))
                      }
                    />
                  ) : (
                    <input
                      id={`employee-row-${section}-${def.key}`}
                      className={controlClass}
                      type={def.type || "text"}
                      value={
                        draft[def.key] || ""
                      }
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [section]: {
                            ...prev[section],
                            [def.key]: e.target.value,
                          },
                        }))
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            {!embedded && [
              "family",
              "qualification",
              "experience",
            ].includes(section) && (
              <label className="mt-4 block text-xs font-semibold text-muted-foreground">
                {section === "family"
                  ? "Family Photo (optional)"
                  : "Supporting Document (optional)"}

                <input
                  type="file"
                  accept={
                    section === "family"
                      ? ".png,.jpg,.jpeg"
                      : ".pdf,.png,.jpg,.jpeg"
                  }
                  className="mt-2 block w-full rounded-lg border border-dashed border-blue-200 bg-card p-2 text-xs"
                  onChange={(e) =>
                    setRowFiles((prev) => ({
                      ...prev,
                      [section]:
                        e.target.files?.[0] || null,
                    }))
                  }
                />
              </label>
            )}

            <button
              type="button"
              onClick={() =>
                addRow(section, availableFields)
              }
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground"
            >
              <Plus className="size-4" />
              {editingRows[section] ? "Apply changes" : `Add ${config.title}`}
            </button>
            {embedded && Object.values(draft).some(Boolean) && (
              <Button type="button" variant="ghost" className="ms-2" onClick={() => clearRowDraft(section)}>
                Clear entry
              </Button>
            )}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-muted text-foreground">
              <tr>
                {config.fields
                  .slice(0, 4)
                  .map((def) => (
                    <th
                      key={def.key}
                      className="px-3 py-3"
                    >
                      {def.label}
                    </th>
                  ))}

                <th className="px-3 py-3">
                  Details
                </th>

                {!readonly && (
                  <th className="px-3 py-3">
                    Action
                  </th>
                )}
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      readonly ? 5 : 6
                    }
                    className="px-3 py-8 text-center text-slate-400"
                  >
                    No records to display
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <React.Fragment key={row.id}>
                    <tr className="border-t border-border">
                      {config.fields
                        .slice(0, 4)
                        .map((def) => (
                          <td
                            key={def.key}
                            className="max-w-44 truncate px-3 py-3"
                            title={row[def.key]}
                          >
                            {section === "skills" && def.key === "rating" ? <SkillRating value={row[def.key]} /> : row[def.key] || "—"}
                          </td>
                        ))}

                      <td className="px-3 py-3">
                        <button
                          type="button"
                          className="text-blue-700"
                          onClick={() =>
                            setOpenedRow(
                              openedRow === row.id
                                ? null
                                : row.id
                            )
                          }
                        >
                          {openedRow === row.id
                            ? "Hide"
                            : "View"}
                        </button>
                      </td>

                      {!readonly && (
                        <td className="space-x-2 px-3 py-3">
                          {embedded && !row.id.startsWith("row-") && (
                            <Button type="button" variant="ghost" size="sm"
                              onClick={() => startRowEdit(section, row, fields[0].key)}>
                              Edit
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              removeRow(
                                section,
                                row.id
                              )
                            }
                            className="inline-flex items-center gap-1 text-rose-600"
                          >
                            <Trash2 className="size-3" />
                            Remove
                          </button>
                        </td>
                      )}
                    </tr>

                    {openedRow === row.id && (
                      <tr className="bg-slate-50">
                        <td
                          colSpan={
                            readonly ? 5 : 6
                          }
                          className="p-4"
                        >
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {config.fields.map((def) => (
                              <div key={def.key}>
                                <p className="text-[11px] text-muted-foreground">
                                  {def.label}
                                </p>

                                <p className="break-words font-semibold">
                                  {section === "skills" && def.key === "rating" ? <SkillRating value={row[def.key]} /> : row[def.key] || "—"}
                                </p>
                              </div>
                            ))}

                            {row.attachmentName && (
                              <div>
                                <p className="text-[11px] text-muted-foreground">
                                  Attachment
                                </p>

                                {getSessionAttachment(
                                  row.id
                                ) ? (
                                  <button
                                    type="button"
                                    className="font-semibold text-blue-700"
                                    onClick={() =>
                                      downloadSessionAttachment(
                                        row.id
                                      )
                                    }
                                  >
                                    Download{" "}
                                    {row.attachmentName}
                                  </button>
                                ) : (
                                  <span className="text-slate-400">
                                    {row.attachmentName}
                                    {" "}(file not available
                                    after refresh)
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ---------------------------------------
  // CONTACT TAB
  // ---------------------------------------

  function contactTab() {
    const same = extras.fields.sameAsPresent === "Yes";
    const addressControls: FieldSpec[] = embedded
      ? [...CONTACT_PRESENT, { key: "street", label: "Street" }, { key: "poBox", label: "PO box" }]
      : CONTACT_PRESENT;

    return (
      <div className="space-y-5">
        <h2 className="text-base font-semibold text-[var(--foreground)]">
          Contact Details
        </h2>

        {embedded && renderFields([
          { key: "email", label: "Work email", type: "email" },
          { key: "personalEmail", label: "Personal email", type: "email" },
          { key: "phone", label: "Mobile", type: "tel" },
          { key: "alternateMobile", label: "Alternate mobile", type: "tel" },
          { key: "residencePhone", label: "Residence phone", type: "tel" },
        ])}
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="rounded-xl border border-border p-4">
            <h3 className="mb-4 text-sm font-semibold text-[var(--foreground)]">
              Present Address
            </h3>

            {renderFields(
              addressControls,
              "present_"
            )}
          </section>

          <section className="rounded-xl border border-border p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">
                Permanent Address
              </h3>

              <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  disabled={readonly}
                  checked={same}
                  onChange={(e) => {
                    const checked =
                      e.target.checked;
                    if (embedded && checked) {
                      addressControls.forEach((field) => editedFields.current.add(`permanent_${field.key}`));
                    }

                    setExtras((prev) => {
                      const fields: Record<
                        string,
                        string
                      > = {
                        ...prev.fields,
                        sameAsPresent: checked
                          ? "Yes"
                          : "No",
                      };

                      if (checked) {
                        addressControls.forEach(
                          (f) => {
                            fields[
                              `permanent_${f.key}`
                            ] =
                              fields[
                                `present_${f.key}`
                              ] || "";
                          }
                        );
                      }

                      return {
                        ...prev,
                        fields,
                      };
                    });
                  }}
                />

                Same as present
              </label>
            </div>

            {same ? (
              <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
                The permanent address matches
                the present address.
              </p>
            ) : (
              renderFields(
                addressControls.map((f) => ({
                  ...f,
                  required: false,
                })),
                "permanent_"
              )
            )}
          </section>
        </div>

        <div className="border-t border-border pt-5">
          {emergencyContacts()}
        </div>
      </div>
    );
  }

  // ---------------------------------------
  // EMERGENCY CONTACTS
  // ---------------------------------------

  function emergencyContacts() {
    const key = "emergency";

    const rows = extras.lists[key] || [];
    const draft = drafts[key] || {};

    return (
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[var(--foreground)]">
          Emergency Contacts
        </h3>

        {!readonly && (
          <div className="rounded-xl bg-muted/40 p-4">
            <div className="grid gap-4 md:grid-cols-2">
              {CONTACT_EMERGENCY.map((f) => (
                <div key={f.key}>
                  <label htmlFor={`employee-row-${key}-${f.key}`} className="mb-1 block text-xs font-semibold text-muted-foreground">
                    {f.label}
                    {f.required && " *"}
                  </label>

                  {f.type === "select" ? (
                    <select
                      id={`employee-row-${key}-${f.key}`}
                      value={draft[f.key] || ""}
                      className={controlClass}
                      onChange={(e) =>
                        setDrafts((p) => ({
                          ...p,
                          [key]: {
                            ...p[key],
                            [f.key]: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="">
                        Select...
                      </option>

                      {(f.options || []).map((v) => (
                        <option key={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`employee-row-${key}-${f.key}`}
                      type={f.type || "text"}
                      value={draft[f.key] || ""}
                      className={controlClass}
                      onChange={(e) =>
                        setDrafts((p) => ({
                          ...p,
                          [key]: {
                            ...p[key],
                            [f.key]: e.target.value,
                          },
                        }))
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                addRow(
                  key,
                  CONTACT_EMERGENCY
                )
              }
              className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
            >
              {editingRows[key] ? "Apply changes" : "Add contact"}
            </button>
            {embedded && Object.values(draft).some(Boolean) && (
              <Button type="button" variant="ghost" className="ms-2" onClick={() => clearRowDraft(key)}>
                Clear entry
              </Button>
            )}
          </div>
        )}

        <div className="space-y-2">
          {rows.length ? (
            rows.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-xs"
              >
                <span>
                  <strong>{row.name || row.contactName || "Contact"}</strong>
                  {" "}· {row.relation || row.relationship || "Relation"}
                  {" "}· {row.mobile || row.mobileNumber || "—"}
                </span>

                {!readonly && (
                  <div className="flex items-center gap-2">
                    {embedded && !row.id.startsWith("row-") && (
                      <Button type="button" variant="ghost" size="sm"
                        onClick={() => startRowEdit(key, row, CONTACT_EMERGENCY[0].key)}>
                        Edit
                      </Button>
                    )}
                    <button
                      type="button"
                      className="text-rose-600 font-medium hover:underline text-xs"
                      onClick={() =>
                        removeRow(
                          key,
                          row.id
                        )
                      }
                    >
                      Remove
                    </button>

                  </div>
                )}
              </div>
            ))
          ) : (
            <p className="rounded-xl border border-dashed border-border p-4 text-xs text-slate-400">
              No emergency contacts added.
            </p>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------
  // ADD DOCUMENT
  // ---------------------------------------

  function addDocument() {
    if (
      !docFile ||
      !docData.documentType ||
      !docData.documentCode.trim() ||
      !docData.documentNumber.trim()
    ) {
      setError(
        "Select document type, code, number, and a file before adding."
      );
      return;
    }

    if (
      docData.issueDate &&
      docData.expiryDate &&
      docData.expiryDate < docData.issueDate
    ) {
      setError(
        "Document expiry date must not precede its issue date."
      );
      return;
    }

    if (
      !/\.(pdf|png|jpg|jpeg)$/i.test(docFile.name) ||
      ![
        "application/pdf",
        "image/jpeg",
        "image/png",
      ].includes(docFile.type) ||
      docFile.size > 10 * 1024 * 1024
    ) {
      setError(
        "Only PDF, JPG or PNG files of 10 MB or less are accepted."
      );
      return;
    }

    addSessionDocument(employee.id, {
      ...docData,
      id: crypto.randomUUID(),
      filename: docFile.name,
      file: docFile,
    });

    setDocs(
      getSessionDocuments(employee.id)
    );

    setDocData(EMPTY_DOC);
    setDocFile(null);
    setError("");
  }

  // ---------------------------------------
  // DOCUMENTS TAB
  // ---------------------------------------

  function documentsTab() {
    const input = (
      key: keyof DocInput,
      label: string,
      type: "text" | "date" = "text"
    ) => (
      <label className="text-xs font-semibold text-muted-foreground">
        {label}
        <input
          type={type}
          className={`${controlClass} mt-1.5`}
          value={docData[key]}
          onChange={(e) =>
            setDocData((p) => ({
              ...p,
              [key]: e.target.value,
            }))
          }
        />
      </label>
    );

    const family = extras.lists.family || [];

    const filtered = docs.filter(
      (d) =>
        docFilter === "ALL" ||
        docFilter === d.status
    );

    return (
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[var(--foreground)]">
          Employee Documents
        </h2>

        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          Demo only: documents and document
          numbers stay in memory during the
          current open session, not on your
          server. Do not upload real employee
          documents.
        </p>

        {!readonly && (
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className="text-xs font-semibold text-muted-foreground">
                Document Type *

                <select
                  value={docData.documentType}
                  onChange={(e) =>
                    setDocData((p) => ({
                      ...p,
                      documentType: e.target.value,
                    }))
                  }
                  className={`${controlClass} mt-1.5`}
                >
                  <option value="">
                    Select...
                  </option>

                  {DOCUMENT_TYPES.map((v) => (
                    <option key={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-semibold text-muted-foreground">
                Linked Family Member

                <select
                  value={docData.linkedPerson}
                  onChange={(e) =>
                    setDocData((p) => ({
                      ...p,
                      linkedPerson: e.target.value,
                    }))
                  }
                  className={`${controlClass} mt-1.5`}
                >
                  <option value="">
                    Employee (self)
                  </option>

                  {family.map((f) => (
                    <option
                      key={f.id}
                      value={f.name}
                    >
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>

              {input(
                "documentCode",
                "Document Code *"
              )}

              {input(
                "documentNumber",
                "Document Number *"
              )}

              <label className="text-xs font-semibold text-muted-foreground">
                Status

                <select
                  value={docData.status}
                  onChange={(e) =>
                    setDocData((p) => ({
                      ...p,
                      status:
                        e.target.value as DocInput["status"],
                    }))
                  }
                  className={`${controlClass} mt-1.5`}
                >
                  <option value="ACTIVE">
                    Active
                  </option>

                  <option value="IDLE">
                    Idle
                  </option>
                </select>
              </label>

              {input(
                "placeIssued",
                "Place Issued"
              )}

              {input(
                "issueDate",
                "Issue Date",
                "date"
              )}

              {input(
                "expiryDate",
                "Expiry Date",
                "date"
              )}

              <label className="text-xs font-semibold text-muted-foreground md:col-span-2 xl:col-span-3">
                Upload File * (PDF/JPG/PNG,
                max 10 MB)

                <input
                  key={`${docData.documentCode}-${docs.length}`}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="mt-1.5 block w-full rounded-xl border border-dashed border-blue-200 bg-card p-3 text-xs"
                  onChange={(e) =>
                    setDocFile(
                      e.target.files?.[0] || null
                    )
                  }
                />
              </label>
            </div>

            <button
              type="button"
              onClick={addDocument}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground"
            >
              <Plus className="size-4" />
              Add Document
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            Uploaded Document Register
            {" "}({filtered.length})
          </h3>

          <select
            className={`${controlClass} w-36`}
            value={docFilter}
            onChange={(e) =>
              setDocFilter(e.target.value)
            }
          >
            <option value="ALL">
              All statuses
            </option>

            <option value="ACTIVE">
              Active
            </option>

            <option value="IDLE">
              Idle
            </option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[990px] text-left text-xs">
            <thead className="bg-muted text-foreground">
              <tr>
                {[
                  "Type",
                  "Code",
                  "Family",
                  "Document No",
                  "Status",
                  "Issue",
                  "Expiry",
                  "Place",
                  "File",
                  ...(!readonly ? ["Action"] : []),
                ].map((h) => (
                  <th
                    key={h}
                    className="px-3 py-3"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.length ? (
                filtered.map((doc) => {
                  const expired =
                    doc.expiryDate &&
                    doc.expiryDate < today();

                  const soon =
                    doc.expiryDate &&
                    !expired &&
                    doc.expiryDate <=
                      new Date(
                        Date.now() + 30 * 86400000
                      )
                        .toISOString()
                        .slice(0, 10);

                  return (
                    <tr
                      key={doc.id}
                      className="border-t border-border"
                    >
                      <td className="px-3 py-3">
                        {doc.documentType}
                      </td>

                      <td className="px-3 py-3">
                        {doc.documentCode}
                      </td>

                      <td className="px-3 py-3">
                        {doc.linkedPerson || "Employee"}
                      </td>

                      <td className="px-3 py-3">
                        {doc.documentNumber}
                      </td>

                      <td className="px-3 py-3">
                        {doc.status}
                      </td>

                      <td className="px-3 py-3">
                        {doc.issueDate || "—"}
                      </td>

                      <td
                        className={`px-3 py-3 ${
                          expired
                            ? "font-semibold text-rose-600"
                            : soon
                              ? "text-amber-700"
                              : ""
                        }`}
                      >
                        {doc.expiryDate || "—"}

                        {expired
                          ? " · Expired"
                          : soon
                            ? " · Soon"
                            : ""}
                      </td>

                      <td className="px-3 py-3">
                        {doc.placeIssued || "—"}
                      </td>

                      <td className="px-3 py-3">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-blue-700"
                          onClick={() =>
                            downloadSessionDocument(doc)
                          }
                        >
                          <Download className="size-3" />
                          Download
                        </button>
                      </td>

                      {!readonly && (
                        <td className="px-3 py-3">
                          <div className="flex flex-col">
                            <button
                              type="button"
                              onClick={() => {
                                removeSessionDocument(
                                  employee.id,
                                  doc.id
                                );

                                setDocs(
                                  getSessionDocuments(
                                    employee.id
                                  )
                                );
                              }}
                              className="font-medium text-rose-600 hover:underline text-xs"
                            >
                              Remove
                            </button>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              The record is kept in history from {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            </span>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={
                      readonly ? 9 : 10
                    }
                    className="p-8 text-center text-slate-400"
                  >
                    No records to display
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =======================================
  // ASSIGN TAB — INSIDE EMPLOYEE FORM
  // =======================================

  function assignTab() {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-[var(--foreground)]">
            Assign Employee
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Configure department, grade, workplace,
            shift and employment terms.
          </p>
        </div>

        {ASSIGN_GROUPS.map((group, index) => {
          const dynamic: FieldSpec[] = [];

          // Shift / Attendance conditional fields
          if (index === 2) {
            if (valueOf("otEligible") === "Yes") {
              dynamic.push(
                ASSIGN_CONDITIONAL.overtimeRate
              );
            }

            if (valueOf("outsourced") === "Yes") {
              dynamic.push(
                ASSIGN_CONDITIONAL.outsourceVendor
              );
            }

            if (
              valueOf("accommodationProvided") === "Yes"
            ) {
              dynamic.push(
                ASSIGN_CONDITIONAL.accommodationDetails
              );
            }
          }

          // Probation conditional fields
          if (
            index === 3 &&
            valueOf("probationApplicable") === "Yes"
          ) {
            dynamic.push(
              ASSIGN_CONDITIONAL.probationMonths,
              ASSIGN_CONDITIONAL.probationEndDate
            );
          }

          const displayedFields = [
            ...group.fields,
            ...dynamic,
          ].map((item) => ({
            ...item,
            required:
              item.required ||
              extraRequiredFields("assign").includes(
                item.key
              ),
          }));

          return (
            <section
              key={group.title}
              className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_4px_18px_rgba(30,41,75,.05)]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-5 py-4">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">
                    {group.title}
                  </h3>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {group.description}
                  </p>
                </div>


              </div>

              <div className="p-5">
                {renderFields(displayedFields)}
              </div>
            </section>
          );
        })}

        {lookupError && embedded && <Button type="button" variant="outline" onClick={() => setLookupError(false)}>Retry loading assignment options</Button>}
        {!embedded && <p className="rounded-xl border border-border bg-blue-50 p-4 text-xs leading-relaxed text-blue-800">
          Assignment category, department, designation,
          grade, vendor and shift are provisional form
          fields. They will use the real OMS master-table
          IDs once the backend is connected. The approval
          role here is a legacy reference only and does
          not grant permissions.
        </p>}
      </div>
    );
  }

  // ---------------------------------------
  // ACTIVE SECTION
  // ---------------------------------------

  function renderSection() {
    if (activeTab === "history") {
      return (
        <EmployeeHistoryTab
          employeeId={employee.id}
          currentVersion={Number(backendProfile?.version || 1)}
          archivedOn={backendProfile?.archivedOn}
          onReload={reloadProfile}
        />
      );
    }

    if (activeTab === "assign") {
      return assignTab();
    }

    if (activeTab === "contact") {
      return contactTab();
    }

    if (activeTab === "documents") {
      return embedded ? (
        <EmployeeDocumentsSection
          mode="edit"
          employeeId={canonicalEmployeeId || employee.id}
          canManage={can("EMPLOYEE_DOCUMENT_MANAGE")}
          canViewSensitive={canViewSensitive}
        />
      ) : documentsTab();
    }

    if (REPEATING[activeTab]) {
      return repeatingTab(activeTab);
    }

    const fields = embedded && activeTab === "personal"
      ? [...(SINGLE.overview || []).filter((field) =>
          ["salutation", "firstName", "middleName", "lastName"].includes(field.key)),
        ...(SINGLE.personal || [])]
      : SINGLE[activeTab] || [];

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            {TABS.find(
              (x) => x.id === activeTab
            )?.title}
          </h2>

          {!embedded && <p className="mt-1 text-xs text-muted-foreground">
            Fields marked * are required for this section.
          </p>}
        </div>

        {renderFields(fields)}

        {activeTab === "personal" && (
          <div className="rounded-xl bg-blue-50 p-3 text-xs text-blue-800">
            Calculated age:{" "}
            <strong>
              {ageFrom(
                valueOf("dateOfBirth")
              )}
            </strong>
          </div>
        )}

        {!embedded && activeTab === "additional" && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            Access passwords and national ID numbers
            must not be collected in this browser demo;
            use secure identity and HRMS services
            in production.
          </p>
        )}

        {!embedded && !readonly &&
          !fields.some((f) => f.required) && (
            <button
              type="button"
              onClick={() =>
                setExtras((p) => ({
                  ...p,
                  reviewed: {
                    ...p.reviewed,
                    [activeTab]:
                      !p.reviewed[activeTab],
                  },
                }))
              }
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-[var(--foreground)]"
            >
              {extras.reviewed[activeTab]
                ? "Mark as Not Reviewed"
                : "Mark This Optional Section Complete"}
            </button>
          )}
      </div>
    );
  }

  // ---------------------------------------
  // VALIDATE EMPLOYEE
  // ---------------------------------------

  function validate(): {
    tab: TabId;
    message: string;
  } | null {
    for (const tab of [
      "overview",
      "assign",
    ] as TabId[]) {
      const list = (
        SINGLE[tab] || []
      )
        .filter((f) => f.required)
        .map((f) => f.key)
        .concat(
          extraRequiredFields(tab)
        );

      const missing = list.find(
        (key) => !filled(valueOf(key))
      );

      if (missing) {
        return {
          tab,
          message: `${
            (
              SINGLE[tab] || []
            ).find(
              (f) => f.key === missing
            )?.label || missing
          } is required.`,
        };
      }
    }

    if (
      valueOf("dateOfBirth") &&
      valueOf("dateOfBirth") > today()
    ) {
      return {
        tab: "personal",
        message:
          "Birth date cannot be in the future.",
      };
    }

    if (
      valueOf("dateOfBirth") &&
      valueOf("dateOfJoin") &&
      valueOf("dateOfBirth") >=
        valueOf("dateOfJoin")
    ) {
      return {
        tab: "personal",
        message:
          "Birth date must be earlier than joining date.",
      };
    }

    if (
      valueOf("contractEndDate") &&
      valueOf("contractEndDate") <
        valueOf("dateOfJoin")
    ) {
      return {
        tab: "assign",
        message:
          "Contract end date must not precede joining date.",
      };
    }

    if (
      valueOf("offerDate") &&
      valueOf("dateOfJoin") &&
      valueOf("offerDate") >
        valueOf("dateOfJoin")
    ) {
      return {
        tab: "assign",
        message:
          "Offer date cannot be after joining date.",
      };
    }

    if (
      valueOf("confirmationDate") &&
      valueOf("dateOfJoin") &&
      valueOf("confirmationDate") <
        valueOf("dateOfJoin")
    ) {
      return {
        tab: "assign",
        message:
          "Confirmation date cannot be before joining date.",
      };
    }

    if (
      valueOf("probationApplicable") === "Yes" &&
      Number(valueOf("probationMonths")) <= 0
    ) {
      return {
        tab: "assign",
        message:
          "Probation period must be greater than zero months.",
      };
    }

    if (
      valueOf("probationApplicable") === "Yes" &&
      valueOf("probationEndDate") &&
      valueOf("dateOfJoin") &&
      valueOf("probationEndDate") <
        valueOf("dateOfJoin")
    ) {
      return {
        tab: "assign",
        message:
          "Probation end date cannot precede joining date.",
      };
    }

    if (
      valueOf("tenancyStart") &&
      valueOf("tenancyEnd") &&
      valueOf("tenancyEnd") <
        valueOf("tenancyStart")
    ) {
      return {
        tab: "tenancy",
        message:
          "Tenancy end date cannot precede start date.",
      };
    }

    return null;
  }

  // ---------------------------------------
  // SAVE EMPLOYEE
  // ---------------------------------------

  async function save(
    e: React.FormEvent<HTMLFormElement>
  ) {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();

    if (readonly || saving || backendProfile?.archivedOn) return;

    if (!employeeId || !backendProfile?.version) {
      setError(
        "Employee profile or version not available."
      );
      return;
    }

    setSaving(true);
    onSavingChange?.(true);
    setError("");

    try {
      if (!embedded && (docFile || docs.length)) {
        throw new Error(
          "EM5 document uploads are paused."
        );
      }

      if (
        employee.employeeId !==
        String(backendProfile.employee.employeeId ?? "")
      ) {
        throw new Error(
          "Employee ID cannot be changed."
        );
      }

      const pendingEntry = Object.keys(drafts).find((section) => Object.values(drafts[section]).some(Boolean));
      if (pendingEntry) {
        setActiveTab(pendingEntry === "emergency" ? "contact" : pendingEntry as TabId);
        throw new Error("Apply or clear the entry you are editing before saving.");
      }

      const changes: Record<string, unknown> = {};
      const fields: Record<string, unknown> = {};

      const lists: Record<string, unknown[]> = {};
      for (const key of editedFields.current) {
        const apiKey = fieldAliases[key] || key;
        const value = editValue(apiKey, valueOf(key));
        const address = /^(?:present|permanent)_(.+)$/.exec(apiKey);
        if (rootFields.has(apiKey)) {
          if (String(backendProfile.employee[apiKey] ?? "") !== String(value ?? "")) changes[apiKey] = value;
        } else if (profileFields.has(apiKey) || (address && addressFields.has(address[1]))) {
          if (String(backendProfile.extras.fields[apiKey] ?? "") !== String(value ?? "")) fields[apiKey] = value;
        }
      }

      for (const [section, rows] of Object.entries(extras.lists)) {
        const listName = section === "emergency" ? "emergencyContacts" : section;
        if (!listFields[listName] || (embedded && section === "emergencyContacts")) continue;
        const original = initialLists.current[section] || [];
        const originalById = new Map(original.map((row) => [row.id, row]));
        const currentIds = new Set(rows.map((row) => row.id));
        const operations: unknown[] = original
          .filter((row) => !currentIds.has(row.id) && !row.id.startsWith("row-"))
          .map((row) => ({ itemKey: row.id, _delete: true }));
        for (const row of rows) {
          const before = originalById.get(row.id);
          const entry: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(row)) {
            const apiKey = listAliases[key] || key;
            if (listFields[listName].includes(apiKey) && (before ? value !== before[key] : Boolean(value))) {
              entry[apiKey] = editValue(apiKey, value);
            }
          }
          if (Object.keys(entry).length) {
            operations.push(before ? { ...entry, itemKey: row.id } : entry);
          }
        }
        if (operations.length) lists[listName] = operations;
      }

      for (const key of ["firstName", "lastName"]) {
        if (Object.hasOwn(changes, key) && !String(changes[key] || "").trim()) {
          setActiveTab("personal");
          document.getElementById(`emp-${key}`)?.focus();
          throw new Error(key === "firstName" ? "Enter a first name." : "Enter a last name.");
        }
      }
      if (!Object.keys(changes).length && !Object.keys(fields).length && !Object.keys(lists).length) {
        throw new Error("Make a change before saving.");
      }

      if (changeEffectiveDate && changeEffectiveDate < today()) {
        setError("Effective date cannot be in the past.");
        return;
      }

      await updateOmsEmployee(employeeId, {
        version: backendProfile.version,
        expectedVersion: Number.isInteger(Number(backendProfile.version))
          ? Number(backendProfile.version)
          : undefined,
        effectiveDate: changeEffectiveDate,
        reason: changeReason || undefined,
        employee: changes,
        extras: { fields, lists },
      });

      if (onSaved) {
        onSaved(changeEffectiveDate > today());
      } else {
        router.push(`/app/employees/${encodeURIComponent(employeeId)}`);
        router.refresh();
      }
    } catch (error: unknown) {
      const err = error as { status?: number; code?: string; message?: string };
      if (err?.code === "VERSION_CONFLICT" || (err?.status === 409 && !err.code)) {
        setConflictError("Changed by someone else, reload");
      } else {
        setError(
          err?.code === "WORK_EMAIL_CHANGE_VIA_IDENTITY"
            ? "Change this employee’s work email through Portal access on the Overview."
            : error instanceof Error ? error.message : "Could not save employee changes."
        );
      }

    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  }

  // ---------------------------------------
  // LOADING / NOT FOUND
  // ---------------------------------------

  if (!loaded) {
    return (
      <p role="status" className="p-8 text-sm text-muted-foreground">
        Loading employee...
      </p>
    );
  }

  if (notFound) {
    return (
      <p role="alert" className="p-8 text-sm text-destructive">
        {profileError || "Employee not found."}{" "}

        {embedded ? (
          <Button type="button" variant="outline" onClick={reloadProfile}>Try again</Button>
        ) : (
          <Link className="underline" href="/app/employees">Back to Employees</Link>
        )}
      </p>
    );
  }

  if (embedded) {
    return (
      <form onSubmit={save} className="employee-profile-editor flex min-h-0 flex-1 flex-col bg-background">
        <div className="border-b border-border px-4 py-3 sm:px-6">
          <label htmlFor="employee-edit-section" className="mb-1 block text-xs font-medium text-muted-foreground">
            Section
          </label>
          <select
            id="employee-edit-section"
            className={controlClass}
            value={activeTab}
            disabled={saving}
            onChange={(event) => switchTab(event.target.value as TabId)}
          >
            {visibleTabs.map((tab) => (
              <option key={tab.id} value={tab.id}>
                {tab.id === "overview" ? "Employment" : tab.id === "assign" ? "Job and assignment" :
                  tab.id === "additional" ? "Additional information" : tab.title}
              </option>
            ))}
          </select>
        </div>
        <div ref={editorBody} className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {backendProfile?.archivedOn ? (
            <p role="alert" className="text-sm text-muted-foreground">This employee record is archived.</p>
          ) : (
            <fieldset disabled={saving} className="min-w-0 space-y-5">
              {renderSection()}
            </fieldset>
          )}
        </div>
        <footer className="space-y-3 border-t border-border bg-card px-4 py-3 sm:px-6">
          {conflictError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-destructive">
              <span>This employee was updated. Reload to start with the latest record.</span>
              <Button type="button" variant="outline" onClick={reloadProfile}>Reload record</Button>
            </div>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {!backendProfile?.archivedOn && (
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground">Effective date and reason</summary>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">Effective date
                  <input type="date" min={today()} required disabled={saving} value={changeEffectiveDate} className={controlClass}
                    onChange={(event) => {
                      setChangeEffectiveDate(event.target.value);
                      setError("");
                    }} />
                </label>
                <label className="space-y-1">Reason for change
                  <input value={changeReason} disabled={saving} className={controlClass}
                    onChange={(event) => setChangeReason(event.target.value)} />
                </label>
              </div>
            </details>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
              {activeTab === "documents" ? "Close editor" : "Cancel"}
            </Button>
            {!backendProfile?.archivedOn && (
              <Button type="submit" disabled={saving || Boolean(conflictError)}>
                {saving ? "Saving…" : changeEffectiveDate > today() ? "Schedule changes" : "Save changes"}
              </Button>
            )}
          </div>
        </footer>
      </form>
    );
  }

  const currentIndex = TABS.findIndex(
    (t) => t.id === activeTab
  );

  const backUrl =
    mode === "create"
      ? "/app/employees"
      : `/app/employees/${encodeURIComponent(
          employee.id
        )}`;

  // ---------------------------------------
  // PAGE LAYOUT
  // ---------------------------------------

  return (
    <div className="min-h-full min-w-0 bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Employees",
            href: "/app/employees",
          },
          {
            label:
              mode === "create"
                ? "New Employee"
                : mode === "edit"
                  ? "Edit Employee"
                  : "Employee Profile",
            isCurrent: true,
          },
        ]}
      />

      <div className="mx-auto w-full max-w-[1540px] space-y-5 px-4 py-6 sm:px-6">
        <div className="flex justify-between">
          <Link
            href={backUrl}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#344e96]"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>

          {readonly && (
            <Link
              className="rounded-xl bg-[#252d55] px-4 py-2 text-xs font-semibold text-white"
              href={`${backUrl}?edit=personal`}
            >
              Edit Employee
            </Link>
          )}
        </div>

        <form
          onSubmit={save}
          noValidate
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_7px_25px_rgba(30,41,75,.08)]"
        >
          {/* PROFILE HEADER */}

          <div className="h-20 bg-gradient-to-r from-[#cedfff] via-[#e8efff] to-[#f5f8ff]" />

          <header className="relative flex flex-wrap items-end gap-4 border-b border-slate-100 px-5 pb-5 sm:px-7">
            <div className="-mt-9 flex size-16 items-center justify-center rounded-2xl border-4 border-white bg-[#dbe7ff] text-[#334a88] shadow-md">
              <UserRound className="size-7" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500">
                {mode === "create"
                  ? "New employee registration"
                  : `Employee #${employee.employeeId}`}
              </p>

              <h1 className="mt-1 text-2xl font-semibold text-[#252d55]">
                {mode === "create"
                  ? "Create Employee"
                  : employee.fullName || "Employee"}
              </h1>

              <p className="mt-1 text-xs text-slate-500">
                {mode === "create"
                  ? "Complete the sections to register an employee"
                  : `${
                      employee.position || "Unassigned"
                    } • ${
                      employee.department || "No Department"
                    }`}
              </p>
            </div>

            <div className="text-right">
              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
                {completeCount} of {visibleTabs.filter((t) => t.id !== "history").length}
                {" "}sections complete
              </span>

              <p className="mt-2 text-[11px] text-slate-500">
                {readonly
                  ? "Read-only profile"
                  : "Browser-only demonstration"}
              </p>
            </div>
          </header>

          {/* ALL TABS VISIBLE — NO HORIZONTAL SCROLL */}

          <nav
            aria-label="Employee sections"
            className="border-b border-slate-100 bg-slate-50 p-4 sm:p-5"
          >
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6 2xl:grid-cols-9">
              {visibleTabs.map((item) => {
                const done = isComplete(item.id);
                const active = activeTab === item.id;

                return (
                  <button
                    type="button"
                    key={item.id}
                    aria-current={
                      active ? "step" : undefined
                    }
                    onClick={() =>
                      switchTab(item.id)
                    }
                    className={`flex min-h-12 items-center justify-between gap-1 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      done
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : active
                          ? "border-blue-400 bg-blue-50 text-blue-800"
                          : "border-slate-200 bg-white text-slate-600 hover:border-blue-200"
                    } ${
                      active
                        ? "ring-2 ring-blue-200"
                        : ""
                    }`}
                  >
                    <span>{item.title}</span>

                    {done && (
                      <CheckCircle2 className="size-4 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* SELECTED TAB ONLY */}

          <main className="px-5 py-6 sm:px-8">
            {/* ARCHIVED BANNER */}
            {backendProfile?.archivedOn && (
              <div
                data-testid="archived-banner-top"
                className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-300 bg-rose-50 p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <Archive className="size-5 text-rose-600" />
                  <div>
                    <p className="text-xs font-bold text-rose-900">
                      Archived Employee Record
                    </p>
                    <p className="text-[11px] text-rose-700">
                      This record was archived on {backendProfile.archivedOn}.
                    </p>
                  </div>
                </div>

                {(can("EMPLOYEE_ARCHIVE") || can("EMPLOYEE_DELETE") || can("EMPLOYEE_ROLLBACK")) && (
                  <button
                    type="button"
                    data-testid="reinstate-top-btn"
                    onClick={async () => {
                      try {
                        await reinstateEmployee(employee.id, {
                          reason: "Reinstated from profile banner",
                          expectedVersion: Number(backendProfile.version),
                        });
                        reloadProfile();
                      } catch (err: unknown) {
                        setError(err instanceof Error ? err.message : "Failed to reinstate employee.");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    <RotateCcw className="size-3.5" />
                    Reinstate
                  </button>
                )}
              </div>
            )}

            {/* VERSION CONFLICT ALERT */}
            {conflictError && (
              <div
                role="alert"
                data-testid="conflict-alert"
                className="mb-5 flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 shadow-sm"
              >
                <div className="flex items-center gap-2 font-medium text-sm">
                  <AlertTriangle className="size-5 text-amber-600 shrink-0" />
                  <span>Changed by someone else, reload</span>
                </div>
                <button
                  type="button"
                  data-testid="reload-btn"
                  onClick={() => {
                    setConflictError("");
                    reloadProfile();
                  }}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Reload
                </button>
              </div>
            )}

            {/* EXISTING SCHEDULED CHANGES ON PROFILE */}
            {backendProfile?.scheduledChanges && backendProfile.scheduledChanges.length > 0 && (
              <div className="mb-4 space-y-2">
                {backendProfile.scheduledChanges.map((sc, i) => (
                  <div
                    key={i}
                    data-testid="backend-scheduled-change"
                    className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900"
                  >
                    <span className="font-semibold">
                      Scheduled change in {sc.section} for {new Date(sc.effectiveFrom).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                    <button
                      type="button"
                      data-testid="cancel-backend-scheduled-btn"
                      onClick={async () => {
                        try {
                          await cancelScheduledChange(
                            employee.id,
                            sc.section,
                            sc.itemKey,
                            Number(backendProfile.version)
                          );
                          reloadProfile();
                        } catch (err: unknown) {
                          setError(err instanceof Error ? err.message : "Failed to cancel scheduled change.");
                        }
                      }}
                      className="rounded-lg bg-blue-200 px-2.5 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-300"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* CHANGE DETAILS (EFFECTIVE FROM, REASON, SCHEDULED CHIP) */}
            {mode === "edit" && activeTab !== "history" && (
              <div
                data-testid="change-details-panel"
                className="mb-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="size-4 text-blue-600" />
                    <span className="text-xs font-bold text-[#252d55]">
                      Change Details
                    </span>
                    {changeEffectiveDate > today() && (
                      <span
                        data-testid="scheduled-chip"
                        className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800"
                      >
                        Scheduled for {new Date(changeEffectiveDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        <button
                          type="button"
                          data-testid="cancel-scheduled-btn"
                          onClick={() => setChangeEffectiveDate(today())}
                          className="ml-1 rounded-full p-0.5 hover:bg-blue-200 text-blue-700"
                          title="Cancel scheduled change date"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setChangeDetailsOpen(!changeDetailsOpen)}
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    {changeDetailsOpen ? "Collapse" : "Edit Change Details"}
                  </button>
                </div>

                {changeDetailsOpen && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 pt-2 border-t border-slate-200/60">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Effective From
                      </label>
                      <input
                        type="date"
                        data-testid="change-effective-date-input"
                        value={changeEffectiveDate}
                        min={today()}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val && val < today()) {
                            setError("Effective date cannot be in the past.");
                            return;
                          }
                          setError("");
                          setChangeEffectiveDate(val);
                        }}
                        className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#252d55] outline-none focus:border-blue-400"
                      />
                      <p className="mt-1 text-[10px] text-slate-400">
                        Past dates are blocked. Future dates will be scheduled.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Reason for Change
                      </label>
                      <input
                        type="text"
                        data-testid="change-reason-input"
                        value={changeReason}
                        onChange={(e) => setChangeReason(e.target.value)}
                        placeholder="e.g. Promotion, Annual salary review, Role transfer..."
                        className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#252d55] outline-none focus:border-blue-400"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
              >
                {error}
              </p>
            )}

            {renderSection()}
          </main>

          {/* FORM ACTIONS */}

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-8">
            <p className="inline-flex items-center gap-2 text-xs text-slate-500">
              <FileText className="size-4" />
              Prototype only — no secure HRMS backend
              connected
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() =>
                  switchTab(
                    TABS[currentIndex - 1].id
                  )
                }
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>

              {currentIndex < TABS.length - 1 && (
                <button
                  type="button"
                  onClick={() =>
                    switchTab(
                      TABS[currentIndex + 1].id
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700"
                >
                  Next Section
                  <ArrowRight className="size-3.5" />
                </button>
              )}

              {!readonly && (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#252d55] px-5 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  <Save className="size-4" />

                  {saving
                    ? "Saving..."
                    : mode === "create"
                      ? "Create Employee"
                      : "Save Changes"}
                </button>
              )}
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
