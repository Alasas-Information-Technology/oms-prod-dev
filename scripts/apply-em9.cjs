// Run once from the oms-prod-dev project root.
// node scripts/apply-em9.cjs

const fs = require("node:fs");

function rewrite(file, marker, transform) {
  if (!fs.existsSync(file)) {
    throw new Error(`File not found: ${file}`);
  }

  const original = fs
    .readFileSync(file, "utf8")
    .replace(/\r\n/g, "\n");

  if (original.includes(marker)) {
    console.log(`Already updated: ${file}`);
    return;
  }

  const updated = transform(original);

  if (updated === original) {
    throw new Error(`No changes generated: ${file}`);
  }

  fs.writeFileSync(
    `${file}.pre-em9.bak`,
    fs.readFileSync(file),
    { flag: "wx" }
  );

  fs.writeFileSync(file, updated);

  console.log(`Updated: ${file}`);
}

function replaceOnce(source, oldText, newText, label) {
  const first = source.indexOf(oldText);

  if (
    first === -1 ||
    source.indexOf(oldText, first + oldText.length) !== -1
  ) {
    throw new Error(`Unable to locate ${label} uniquely.`);
  }

  return source.replace(oldText, newText);
}

function replaceRegion(
  source,
  start,
  end,
  replacement,
  label
) {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a + start.length);

  if (a === -1 || b === -1) {
    throw new Error(`Unable to locate ${label}.`);
  }

  return (
    source.slice(0, a) +
    replacement +
    source.slice(b)
  );
}

// =====================================================
// 1. EMPLOYEE DIRECTORY
// =====================================================

rewrite(
  "components/oms/employees/EmployeesWorkspace.tsx",
  "EM9_LIVE_DIRECTORY",
  (original) => {
    let s = original;

    s = replaceOnce(
      s,
      `import {
  readEmployees,
  type EmployeeRecord,
  type EmployeeStatus,
} from "./employee-store";`,
      `import type {
  EmployeeRecord,
  EmployeeStatus,
} from "./employee-store";

import {
  asEmployeeRecord,
  downloadEmployeeExcel,
  getEmployees,
  getEmployeeKpis,
  getEmployeeFilterOptions,
  type EmployeeKpis,
  type EmployeeFilters,
} from "@/lib/api/employees";`,
      "Employee store import"
    );

    s = s.replace(
      'import { faker } from "@faker-js/faker";\n',
      ""
    );

    s = s.replaceAll(
      '<AvatarImage src={faker.image.personPortrait()} alt="@shadcn" />',
      ""
    );

    const start = `  // ==========================================
  // STATE
  // ==========================================`;

    const end = `  // ==========================================
  // KPI FILTER
  // ==========================================`;

    const state = `  // EM9_LIVE_DIRECTORY
  const [employees, setEmployees] =
    React.useState<EmployeeRecord[]>([]);

  const [viewMode, setViewMode] =
    React.useState<ViewMode>("cards");

  const [kpiFilter, setKpiFilter] =
    React.useState<KpiFilter>("ALL");

  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] =
    React.useState("");

  const [showFilters, setShowFilters] =
    React.useState(false);

  const [jobTitle, setJobTitle] =
    React.useState("ALL");

  const [department, setDepartment] =
    React.useState("ALL");

  const [sortAscending, setSortAscending] =
    React.useState(true);

  const [page, setPage] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);

  const [kpiCounts, setKpiCounts] =
    React.useState<EmployeeKpis>({
      ALL: 0,
      ACTIVE: 0,
      ON_LEAVE: 0,
      INACTIVE: 0,
    });

  const [jobTitles, setJobTitles] =
    React.useState<string[]>([]);

  const [departments, setDepartments] =
    React.useState<string[]>([]);

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");

  const [exportError, setExportError] =
    React.useState("");

  const [exporting, setExporting] =
    React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    let alive = true;

    getEmployeeFilterOptions()
      .then((options) => {
        if (!alive) return;

        setJobTitles(options.jobTitles);
        setDepartments(options.departments);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  const requestFilters =
    React.useMemo<EmployeeFilters>(
      () => ({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status:
          kpiFilter === "ALL"
            ? undefined
            : kpiFilter,
        jobTitle:
          jobTitle === "ALL"
            ? undefined
            : jobTitle,
        department:
          department === "ALL"
            ? undefined
            : department,
        sortBy: "employeeId",
        sortOrder:
          sortAscending ? "ASC" : "DESC",
      }),
      [
        page,
        debouncedSearch,
        kpiFilter,
        jobTitle,
        department,
        sortAscending,
      ]
    );

  React.useEffect(() => {
    let alive = true;

    setLoading(true);
    setLoadError("");

    const {
      status: _status,
      page: _page,
      pageSize: _pageSize,
      sortBy: _sortBy,
      sortOrder: _sortOrder,
      ...kpiFilters
    } = requestFilters;

    Promise.all([
      getEmployees(requestFilters),
      getEmployeeKpis(kpiFilters),
    ])
      .then(([directory, kpis]) => {
        if (!alive) return;

        setEmployees(
          directory.items.map(asEmployeeRecord)
        );

        setTotal(directory.pagination.total);

        setTotalPages(
          Math.max(
            1,
            directory.pagination.totalPages
          )
        );

        setKpiCounts(kpis);
      })
      .catch((error: unknown) => {
        if (!alive) return;

        setEmployees([]);
        setTotal(0);
        setTotalPages(1);

        setKpiCounts({
          ALL: 0,
          ACTIVE: 0,
          ON_LEAVE: 0,
          INACTIVE: 0,
        });

        setLoadError(
          error instanceof Error
            ? error.message
            : "Cannot load employees."
        );
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [requestFilters]);

  const filtered = employees;
  const visible = employees;

  const currentPage = page;

  const start = total
    ? (page - 1) * PAGE_SIZE + 1
    : 0;

  const end = Math.min(
    page * PAGE_SIZE,
    total
  );

`;

    s = replaceRegion(
      s,
      start,
      end,
      state,
      "directory state"
    );

    const exportStart = "  async function exportExcel() {";

    const exportEnd = `  // ==========================================
  // MAIN PAGE
  // ==========================================`;

    const exportFunction = `  async function exportExcel() {
    if (exporting) return;

    setExporting(true);
    setExportError("");

    try {
      await downloadEmployeeExcel({
        ...requestFilters,
        page: undefined,
        pageSize: undefined,
      });
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "Could not export employees."
      );
    } finally {
      setExporting(false);
    }
  }

`;

    s = replaceRegion(
      s,
      exportStart,
      exportEnd,
      exportFunction,
      "Excel export"
    );

    const index = s.indexOf(exportEnd);

    if (index === -1) {
      throw new Error("Cannot locate main directory JSX.");
    }

    s =
      s.slice(0, index) +
      s.slice(index).replace(/filtered\.length/g, "total");

    s = replaceOnce(
      s,
      "        {/* PAGE HEADER */}",
      `        {loadError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {loadError}
          </p>
        )}

        {loading && (
          <p
            role="status"
            className="text-sm text-slate-500"
          >
            Loading employee records...
          </p>
        )}

        {/* PAGE HEADER */}`,
      "directory error display"
    );

    s = replaceOnce(
      s,
      `          UI demonstration only. Employee records are
          stored in this browser and are not connected
          to HRMS or the OMS database.`,
      `          Employee records are loaded from DIEZ OMS
          according to your authorized access.`,
      "demo message"
    );

    s = s.replace(
      /\/\/ Prevent spreadsheet formula execution in exports\.[\s\S]*?function getStatusStyle\(/,
      "function getStatusStyle("
    );

    return s;
  }
);

// =====================================================
// 2. SIX-STEP EMPLOYEE CREATION SHELL
// =====================================================

rewrite(
  "components/oms/employees/shell/EmployeeFormShell.tsx",
  "EM9_CREATE_INTEGRATION",
  (original) => {
    let s = original;

    s = replaceOnce(
      s,
      'import { SectionCardPlaceholder } from "./SectionCardPlaceholder";',
      `import { SectionCardPlaceholder } from "./SectionCardPlaceholder";
import {
  getEmployeeLookups,
  type EmployeeLookups,
} from "@/lib/api/employees";`,
      "Employee form API import"
    );

    s = replaceOnce(
      s,
      "  // Auto-save debounce timer ref",
      `  // EM9_CREATE_INTEGRATION
  const [lookups, setLookups] =
    useState<EmployeeLookups | null>(null);

  const [lookupError, setLookupError] =
    useState("");

  const [saveError, setSaveError] =
    useState("");

  const [savingEmployee, setSavingEmployee] =
    useState(false);

  useEffect(() => {
    let alive = true;

    getEmployeeLookups()
      .then((result) => {
        if (alive) setLookups(result);
      })
      .catch((error: unknown) => {
        if (alive) {
          setLookupError(
            error instanceof Error
              ? error.message
              : "Cannot load Employee lookups."
          );
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  // Auto-save debounce timer ref`,
      "form lookup state"
    );

    const createStart =
      "  const handleCreate = useCallback(async () => {";

    const createEnd =
      '  return (\n    <div className="min-h-screen';

    const createHandler = `  const handleCreate = useCallback(async () => {
    if (savingEmployee) return;

    if (!onSave) {
      setSaveError(
        "Employee creation needs a backend save handler."
      );
      return;
    }

    setSaveError("");
    setSavingEmployee(true);

    try {
      await onSave(state.data);

      if (activeDraftId) {
        await draftStore.clear(activeDraftId);
      }

      setShowCreatedModal(true);

      setLiveAnnouncement(
        "Employee created successfully in OMS."
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not create Employee.";

      setSaveError(message);
      setLiveAnnouncement(message);
    } finally {
      setSavingEmployee(false);
    }
  }, [
    onSave,
    state.data,
    activeDraftId,
    savingEmployee,
  ]);

`;

    s = replaceRegion(
      s,
      createStart,
      createEnd,
      createHandler,
      "create handler"
    );

    const cardStart =
      "                <SectionCardPlaceholder\n";

    const cardEnd =
      "                />\n              ))}";

    s = replaceRegion(
      s,
      cardStart,
      cardEnd,
      `                <SectionCardPlaceholder
                  key={section.id}
                  section={section}
                  state={
                    sectionStates[section.id] ||
                    "not_started"
                  }
                  isNone={
                    !!state.ui.noneFlags[section.id]
                  }
                  onToggleNone={toggleNoneFlag}
                  data={state.data}
                  lookups={lookups}
                  onEmployeeField={setEmployeeField}
                  onExtrasField={setExtrasField}
`,
      "form section controls"
    );

    s = replaceOnce(
      s,
      "      {/* 3. Responsive Controls */}",
      `      {lookupError && (
        <p
          role="alert"
          className="mx-auto max-w-[1600px] rounded-lg bg-amber-50 px-6 py-3 text-sm text-amber-800"
        >
          Cannot load master data: {lookupError}
        </p>
      )}

      {saveError && (
        <p
          role="alert"
          className="mx-auto max-w-[1600px] rounded-lg bg-red-50 px-6 py-3 text-sm text-red-700"
        >
          {saveError}
        </p>
      )}

      {savingEmployee && (
        <p
          role="status"
          className="mx-auto max-w-[1600px] px-6 py-2 text-sm text-slate-600"
        >
          Creating employee in OMS...
        </p>
      )}

      {/* 3. Responsive Controls */}`,
      "form error display"
    );

    // Disable localStorage drafts for actual employee PII.
    // A secure server-side draft API can be added later.

    const draftStart = `  // --------------------------------------------------------------------------
  // Draft Save Implementation`;

    const draftEnd = `  // --------------------------------------------------------------------------
  // Navigation & Focus Management`;

    const draftHandler = `  // --------------------------------------------------------------------------
  // Browser draft storage disabled for live Employee PII.
  // --------------------------------------------------------------------------

  const handleSaveDraft = useCallback(async () => {
    setDraftStatus("unsaved");

    setLiveAnnouncement(
      "Browser draft saving is disabled for live Employee data."
    );
  }, []);

  useEffect(() => {
    setDraftStatus("unsaved");
  }, [state.data]);

`;

    s = replaceRegion(
      s,
      draftStart,
      draftEnd,
      draftHandler,
      "draft storage"
    );

    return s;
  }
);

// =====================================================
// 3. EMPLOYEE PROFILE AND EDIT
// =====================================================

rewrite(
  "components/oms/employees/EmployeeForm.tsx",
  "EM9_PROFILE_EDIT",
  (original) => {
    let s = original;

    s = replaceOnce(
      s,
      `import {
  createEmployee,
  readEmployees,
  updateEmployee,
  type EmployeeRecord,
} from "./employee-store";`,
      `import type {
  EmployeeRecord,
} from "./employee-store";

import {
  getEmployeeProfile,
  updateOmsEmployee,
  type EmployeeProfile as BackendProfile,
} from "@/lib/api/employees";`,
      "profile store import"
    );

    const loadStart = `  // ---------------------------------------
  // LOAD EMPLOYEE
  // ---------------------------------------`;

    const loadEnd = `  // ---------------------------------------
  // READ FIELD VALUE`;

    const loadHandler = `  // EM9_PROFILE_EDIT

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

    setLoaded(false);
    setNotFound(false);
    setProfileError("");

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
                  typeof row.id === "string"
                    ? row.id
                    : "row-" + index,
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
                  item[column] = String(entry);
                }
              }

              return item;
            });
        }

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
  }, [employeeId]);

`;

    s = replaceRegion(
      s,
      loadStart,
      loadEnd,
      loadHandler,
      "Employee profile loading"
    );

    const saveStart = `  function save(
    e: React.FormEvent<HTMLFormElement>
  ) {`;

    const saveEnd = `  // ---------------------------------------
  // LOADING / NOT FOUND`;

    const saveHandler = `  async function save(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (readonly || saving) return;

    if (!employeeId || !backendProfile?.version) {
      setError(
        "Employee profile or version not available."
      );
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (docFile || docs.length) {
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

      const changes: Record<string, unknown> = {};
      const fields: Record<string, unknown> = {};

      const original = backendProfile.employee;
      const oldFields = backendProfile.extras.fields;

      const string = (value: unknown) =>
        value == null ? "" : String(value);

      const root = (key: string, current: string) => {
        if (string(original[key]) !== current) {
          changes[key] = current || null;
        }
      };

      const field = (
        key: string,
        current: unknown
      ) => {
        const previous = oldFields[key];

        if (
          previous === current ||
          (previous == null && current === "")
        ) {
          return;
        }

        fields[key] =
          current === "" ? null : current;
      };

      root("firstName", valueOf("firstName"));
      root("middleName", valueOf("middleName"));
      root("lastName", valueOf("lastName"));
      root("offerLetter", valueOf("offerLetter"));

      root("dateOfJoin", employee.dateOfJoin);

      root(
        "employmentType",
        employee.employmentType || ""
      );

      root("status", employee.status);

      field("dateOfBirth", employee.dateOfBirth);
      field("workEmail", employee.email);
      field("mobile", employee.phone);
      field("location", employee.location);
      field("shift", employee.shift);
      field("siteCode", employee.siteCode || "");

      field(
        "workArrangement",
        employee.workArrangement || ""
      );

      field(
        "contractEndDate",
        employee.contractEndDate || ""
      );

      field("outsourced", employee.outsourced);
      field("otEligible", employee.otEligible);

      for (
        const key of [
          "nationality",
          "gender",
          "personalEmail",
          "alternateMobile",
          "residencePhone",
          "orgUnitId",
          "designationId",
          "gradeId",
          "vendorId",
        ]
      ) {
        if (key in extras.fields) {
          field(key, extras.fields[key]);
        }
      }

      if (
        !Object.keys(changes).length &&
        !Object.keys(fields).length
      ) {
        throw new Error(
          "No supported Employee changes detected."
        );
      }

      await updateOmsEmployee(employeeId, {
        version: backendProfile.version,
        employee: changes,
        extras: { fields },
      });

      router.push(
        "/app/employees/" +
          encodeURIComponent(employeeId)
      );

      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not save employee changes."
      );

      setSaving(false);
    }
  }

`;

    s = replaceRegion(
      s,
      saveStart,
      saveEnd,
      saveHandler,
      "Employee update submission"
    );

    s = s.replace(
      'Employee not found.{" "}',
      '{profileError || "Employee not found."}{" "}'
    );

    return s;
  }
);

console.log("EM9 integration changes applied.");