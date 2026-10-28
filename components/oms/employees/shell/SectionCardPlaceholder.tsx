"use client";
import {
  EmployeeRepeatableEditor,
  em4RowsKey,
} from "./EmployeeRepeatableEditor";


import type {
  EmployeeFormData,
  FormSectionDef,
  SectionState,
} from "@/lib/employees/form/types";

import type { EmployeeRecord } from "@/components/oms/employees/employee-store";
import type { EmployeeLookups } from "@/lib/api/employees";

interface Props {
  section: FormSectionDef;
  state: SectionState;
  isNone: boolean;
  onToggleNone: (section: string) => void;
  data: EmployeeFormData;
  lookups: EmployeeLookups | null;
  onEmployeeField: (
    key: keyof EmployeeRecord,
    value: unknown
  ) => void;
  onExtrasField: (key: string, value: string) => void;
}

const inputStyle =
  "mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#252d55] focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100";

type Choice = {
  value: string;
  label: string;
};

type Options = {
  type?: string;
  required?: boolean;
  choices?: Choice[];
  onValue?: (value: string) => void;
};

export function SectionCardPlaceholder({
  section,
  state,
  isNone,
  onToggleNone,
  data,
  lookups,
  onEmployeeField,
  onExtrasField,
}: Props) {
  const employee = data.employee;
  const extra = data.extras.fields;

  function input(
    key: keyof EmployeeRecord,
    label: string,
    options: Options = {}
  ) {
    const value = employee[key];

    return (
      <label
        key={key}
        className="block min-w-0 text-xs font-semibold text-slate-600"
      >
        {label}
        {options.required && (
          <span className="text-rose-500"> *</span>
        )}

        {options.choices ? (
          <select
            className={inputStyle}
            value={String(value ?? "")}
            onChange={(e) =>
              onEmployeeField(key, e.target.value)
            }
          >
            <option value="">Select...</option>

            {options.choices.map((choice) => (
              <option
                key={choice.value}
                value={choice.value}
              >
                {choice.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            className={inputStyle}
            type={options.type || "text"}
            value={
              typeof value === "boolean"
                ? ""
                : String(value ?? "")
            }
            onChange={(e) =>
              onEmployeeField(key, e.target.value)
            }
          />
        )}
      </label>
    );
  }

  function extraInput(
    key: string,
    label: string,
    options: Options = {}
  ) {
    return (
      <label
        key={key}
        className="block min-w-0 text-xs font-semibold text-slate-600"
      >
        {label}
        {options.required && (
          <span className="text-rose-500"> *</span>
        )}

        {options.choices ? (
          <select
            className={inputStyle}
            value={extra[key] ?? ""}
            onChange={(e) => {
              onExtrasField(key, e.target.value);
              options.onValue?.(e.target.value);
            }}
          >
            <option value="">Select...</option>

            {options.choices.map((choice) => (
              <option
                key={choice.value}
                value={choice.value}
              >
                {choice.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            className={inputStyle}
            type={options.type || "text"}
            value={extra[key] ?? ""}
            onChange={(e) =>
              onExtrasField(key, e.target.value)
            }
          />
        )}
      </label>
    );
  }

  const choices = (items: readonly string[]): Choice[] =>
    items.map((value) => ({
      value,
      label: value.replaceAll("_", " "),
    }));

  let fields: React.ReactNode[] = [];

  let note =
    "This optional section is not yet connected to the EM4 save payload. Its data will not be saved until its form is completed.";

  switch (section.id) {
    case "identity":
      fields = [
        input("employeeId", "Employee ID", {
          required: true,
        }),
        extraInput("firstName", "First name", {
          required: true,
          onValue: (value) =>
            onEmployeeField(
              "fullName",
              [
                value,
                extra.middleName,
                extra.lastName,
              ]
                .filter(Boolean)
                .join(" ")
            ),
        }),
        extraInput("middleName", "Middle name", {
          onValue: (value) =>
            onEmployeeField(
              "fullName",
              [
                extra.firstName,
                value,
                extra.lastName,
              ]
                .filter(Boolean)
                .join(" ")
            ),
        }),
        extraInput("lastName", "Last name", {
          required: true,
          onValue: (value) =>
            onEmployeeField(
              "fullName",
              [
                extra.firstName,
                extra.middleName,
                value,
              ]
                .filter(Boolean)
                .join(" ")
            ),
        }),
      ];
      break;

    case "personal":
      fields = [
        input("dateOfBirth", "Date of birth", {
          type: "date",
          required: true,
        }),
        extraInput("nationality", "Nationality", {
          required: true,
        }),
        extraInput("gender", "Gender", {
          required: true,
          choices: choices([
            "MALE",
            "FEMALE",
            "OTHER",
          ]),
        }),
        extraInput(
          "isInternational",
          "International employee",
          {
            choices: choices(["Yes", "No"]),
          }
        ),
      ];
      break;

    case "contact":
      fields = [
        extraInput("workEmail", "Work email", {
          type: "email",
        }),
        extraInput("personalEmail", "Personal email", {
          type: "email",
        }),
        input("phone", "Mobile number"),
        extraInput(
          "presentCountry",
          "Present country",
          { required: true }
        ),
        extraInput("presentCity", "Present city", {
          required: true,
        }),
        extraInput(
          "presentFullAddress",
          "Present full address"
        ),
        extraInput(
          "sameAsPresent",
          "Permanent address same as present",
          {
            choices: choices(["Yes", "No"]),
          }
        ),
        ...(extra.sameAsPresent === "Yes"
          ? []
          : [
              extraInput(
                "permanentCountry",
                "Permanent country",
                { required: true }
              ),
              extraInput(
                "permanentCity",
                "Permanent city",
                { required: true }
              ),
              extraInput(
                "permanentFullAddress",
                "Permanent full address"
              ),
            ]),
      ];
      break;

    case "employment":
      fields = [
        extraInput(
          "offerLetter",
          "Offer letter reference",
          { required: true }
        ),
        input("dateOfJoin", "Joining date", {
          type: "date",
          required: true,
        }),
        input(
          "employmentType",
          "Employment type",
          {
            required: true,
            choices: choices([
              "PERMANENT",
              "FIXED_TERM",
              "TEMPORARY",
              "PART_TIME",
              "INTERN",
            ]),
          }
        ),
        input("status", "Employment status", {
          choices: choices([
            "ACTIVE",
            "ON_LEAVE",
            "INACTIVE",
          ]),
        }),
        <label
          key="outsourced"
          className="flex items-center gap-2 text-xs font-semibold text-slate-600"
        >
          <input
            type="checkbox"
            checked={employee.outsourced}
            onChange={(e) =>
              onEmployeeField(
                "outsourced",
                e.target.checked
              )
            }
          />
          Outsourced employee
        </label>,
      ];
      break;

    case "placement":
      fields = [
        extraInput(
          "orgUnitId",
          "Organization unit",
          {
            required: true,
            choices: (
              lookups?.orgUnits || []
            ).map((org) => ({
              value: org.id,
              label: org.path || org.name,
            })),
            onValue: (id) => {
              const org = lookups?.orgUnits.find(
                (item) => item.id === id
              );

              onEmployeeField(
                "companyName",
                org?.name || ""
              );

              onEmployeeField(
                "businessUnit",
                org?.path || ""
              );
            },
          }
        ),

        extraInput(
          "designationId",
          "Designation",
          {
            choices: (
              lookups?.designations || []
            ).map((item) => ({
              value: item.id,
              label: `${item.code} — ${item.name}`,
            })),
            onValue: (id) => {
              onEmployeeField(
                "position",
                lookups?.designations.find(
                  (item) => item.id === id
                )?.name || ""
              );
            },
          }
        ),

        extraInput("gradeId", "Grade", {
          choices: (
            lookups?.grades || []
          ).map((item) => ({
            value: item.id,
            label: `${item.code} — ${item.name}`,
          })),
          onValue: (id) => {
            const grade = lookups?.grades.find(
              (item) => item.id === id
            );

            onEmployeeField(
              "gradeNumber",
              grade?.code || ""
            );

            onEmployeeField(
              "gradeName",
              grade?.name || ""
            );
          },
        }),

        ...(employee.outsourced
          ? [
              extraInput("vendorId", "Vendor", {
                required: true,
                choices: (
                  lookups?.vendors || []
                ).map((item) => ({
                  value: item.id,
                  label: item.name,
                })),
              }),
            ]
          : []),

        extraInput(
          "reportingManagerId",
          "Reporting manager",
          {
            choices: (
              lookups?.reportingManagers || []
            ).map((item) => ({
              value: item.id,
              label: `${item.employeeId} — ${item.fullName}`,
            })),
            onValue: (id) => {
              onEmployeeField(
                "reportingManager",
                lookups?.reportingManagers.find(
                  (item) => item.id === id
                )?.fullName || ""
              );
            },
          }
        ),
      ];
      break;

    case "workSetup":
      fields = [
        input("location", "Work location"),
        input("shift", "Shift"),
        input(
          "workArrangement",
          "Work arrangement",
          {
            choices: choices([
              "ONSITE",
              "HYBRID",
              "REMOTE",
            ]),
          }
        ),
        input(
          "contractEndDate",
          "Contract end date",
          { type: "date" }
        ),
      ];
      break;

    case "documents":
      note =
        "EM5 Documents is paused. Do not upload personal documents until the document API is enabled.";
      break;
  }

  return (
    <section
      id={`sec-${section.id}`}
      tabIndex={-1}
      aria-labelledby={`heading-sec-${section.id}`}
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-400"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3
            id={`heading-sec-${section.id}`}
            className="text-base font-bold text-[#252d55]"
          >
            {section.title}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {section.description}
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          {state.replaceAll("_", " ")}
        </span>
      </div>

      {fields.length ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {fields}
        </div>
      ) : (
        <p className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
          {[
            "languages",
            "qualification",
            "experience",
            "skills",
            "family",
          ].includes(section.id)
            ? "Add records using the editor below. These records are included in the EM4 employee creation request."
            : note}
        </p>
      )}

      
      {/* EM9_REPEATABLE_EDITOR_CONNECTED */}
      {[
        "contact",
        "languages",
        "qualification",
        "experience",
        "skills",
        "family",
      ].includes(section.id) && (
        <EmployeeRepeatableEditor
          sectionId={section.id}
          value={
            data.extras.fields[
              em4RowsKey(section.id)
            ] ?? ""
          }
          onChange={(value) =>
            onExtrasField(
              em4RowsKey(section.id),
              value
            )
          }
        />
      )}

      {section.hasNoneOption && (
        <button
          type="button"
          onClick={() => onToggleNone(section.id)}
          className="mt-4 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          {isNone
            ? "Marked not applicable — undo"
            : section.noneOptionLabel
              ? `Mark: ${section.noneOptionLabel}`
              : "Mark not applicable"}
        </button>
      )}
    </section>
  );
}