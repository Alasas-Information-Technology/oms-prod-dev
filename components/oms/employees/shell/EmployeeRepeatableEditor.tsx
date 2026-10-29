
"use client";

import React from "react";

type FieldKind =
  | "text"
  | "date"
  | "number"
  | "email"
  | "yesno";

type FieldDefinition = {
  key: string;
  label: string;
  type?: FieldKind;
  required?: boolean;
};

type SectionDefinition = {
  title: string;
  fields: FieldDefinition[];
};

type Row = Record<string, string>;

export const EM4_REPEATABLE_SECTIONS: Record<
  string,
  SectionDefinition
> = {
  contact: {
    title: "Emergency contacts",
    fields: [
      {
        key: "contactName",
        label: "Contact name",
        required: true,
      },
      {
        key: "relationship",
        label: "Relationship",
        required: true,
      },
      {
        key: "mobileNumber",
        label: "Mobile number",
        required: true,
      },
      {
        key: "phoneNumber",
        label: "Telephone number",
      },
      {
        key: "emailAddress",
        label: "Email address",
        type: "email",
      },
      {
        key: "remarks",
        label: "Remarks",
      },
    ],
  },

  languages: {
    title: "Languages",
    fields: [
      {
        key: "language",
        label: "Language",
        required: true,
      },
      {
        key: "read",
        label: "Can read",
        type: "yesno",
      },
      {
        key: "write",
        label: "Can write",
        type: "yesno",
      },
      {
        key: "speak",
        label: "Can speak",
        type: "yesno",
      },
    ],
  },

  qualification: {
    title: "Educational qualifications",
    fields: [
      {
        key: "qualification",
        label: "Qualification",
        required: true,
      },
      {
        key: "university",
        label: "University / Institute",
        required: true,
      },
      {
        key: "specialization",
        label: "Specialization",
      },
      {
        key: "country",
        label: "Country",
        required: true,
      },
      {
        key: "city",
        label: "City",
        required: true,
      },
      {
        key: "month",
        label: "Completion month (1–12)",
        type: "number",
      },
      {
        key: "year",
        label: "Completion year",
        type: "number",
        required: true,
      },
      {
        key: "marks",
        label: "Marks / Grade",
      },
      {
        key: "attested",
        label: "Attested",
        type: "yesno",
      },
    ],
  },

  experience: {
    title: "Previous employment",
    fields: [
      {
        key: "employer",
        label: "Employer",
        required: true,
      },
      {
        key: "designation",
        label: "Designation",
        required: true,
      },
      {
        key: "country",
        label: "Country",
        required: true,
      },
      {
        key: "location",
        label: "Work location",
        required: true,
      },
      {
        key: "startDate",
        label: "Start date",
        type: "date",
        required: true,
      },
      {
        key: "endDate",
        label: "End date",
        type: "date",
        required: true,
      },
      {
        key: "contactPerson",
        label: "Contact person",
      },
      {
        key: "jobProfile",
        label: "Job profile",
      },
      {
        key: "responsibility",
        label: "Responsibilities",
      },
    ],
  },

  skills: {
    title: "Employee skills",
    fields: [
      {
        key: "category",
        label: "Skill / Category",
        required: true,
      },
      {
        key: "description",
        label: "Description",
      },
      {
        key: "rating",
        label: "Rating (1–5)",
        type: "number",
      },
      {
        key: "remarks",
        label: "Remarks",
      },
    ],
  },

  family: {
    title: "Family members / Dependants",
    fields: [
      {
        key: "name",
        label: "Full name",
        required: true,
      },
      {
        key: "relation",
        label: "Relationship",
        required: true,
      },
      {
        key: "gender",
        label: "Gender",
        required: true,
      },
      {
        key: "nationality",
        label: "Nationality",
        required: true,
      },
      {
        key: "dob",
        label: "Date of birth",
        type: "date",
      },
      {
        key: "placeOfBirth",
        label: "Place of birth",
      },
      {
        key: "mobileNumber",
        label: "Mobile number",
      },
      {
        key: "emailAddress",
        label: "Email address",
        type: "email",
      },
      {
        key: "working",
        label: "Currently working",
        type: "yesno",
      },
      {
        key: "airTicket",
        label: "Air ticket eligible",
        type: "yesno",
      },
      {
        key: "insurance",
        label: "Insurance eligible",
        type: "yesno",
      },
    ],
  },
};

export const em4RowsKey = (sectionId: string) =>
  `__em4Rows_${sectionId}`;

export function parseEm4Rows(
  raw: string | undefined
): Row[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is Row =>
        typeof item === "object" &&
        item !== null &&
        !Array.isArray(item)
    );
  } catch {
    return [];
  }
}

interface Props {
  sectionId: string;
  value: string;
  onChange: (value: string) => void;
}

const inputClass =
  "mt-1 h-10 w-full rounded-xl border border-slate-200 " +
  "bg-white px-3 text-sm text-[#252d55] " +
  "focus:border-blue-400 focus:outline-none " +
  "focus:ring-2 focus:ring-blue-100";

export function EmployeeRepeatableEditor({
  sectionId,
  value,
  onChange,
}: Props) {
  const definition =
    EM4_REPEATABLE_SECTIONS[sectionId];

  if (!definition) return null;

  const rows = parseEm4Rows(value);

  const update = (next: Row[]) => {
    onChange(JSON.stringify(next));
  };

  const addRow = () => {
    if (rows.length >= 50) return;

    const row: Row = {};

    for (const field of definition.fields) {
      row[field.key] = "";
    }

    update([...rows, row]);
  };

  const editRow = (
    index: number,
    key: string,
    nextValue: string
  ) => {
    update(
      rows.map((row, rowIndex) =>
        rowIndex === index
          ? {
              ...row,
              [key]: nextValue,
            }
          : row
      )
    );
  };

  const removeRow = (index: number) => {
    update(
      rows.filter(
        (_, rowIndex) => rowIndex !== index
      )
    );
  };

  return (
    <div className="mt-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-[#252d55]">
            {definition.title}
          </h4>
          <p className="mt-1 text-xs text-slate-500">
            {rows.length} record
            {rows.length === 1 ? "" : "s"} added
          </p>
        </div>

        <button
          type="button"
          onClick={addRow}
          disabled={rows.length >= 50}
          className="rounded-xl bg-[#252d55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a1e38] disabled:opacity-50"
        >
          + Add record
        </button>
      </div>

      {rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
          No records added yet. This section is optional
          for initial employee creation.
        </div>
      )}

      {rows.map((row, index) => (
        <div
          key={`${sectionId}-${index}`}
          className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4"
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold text-[#252d55]">
              Record {index + 1}
            </span>

            <div className="flex flex-col items-end">
              <button
                type="button"
                onClick={() => removeRow(index)}
                className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                Remove
              </button>
              <span className="mt-1 text-[11px] text-slate-500">
                The record is kept in history from {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {definition.fields.map((field) => (
              <label
                key={field.key}
                className="block text-xs font-semibold text-slate-600"
              >
                {field.label}
                {field.required && (
                  <span className="text-rose-500">
                    {" "}*
                  </span>
                )}

                {field.type === "yesno" ? (
                  <select
                    className={inputClass}
                    value={row[field.key] ?? ""}
                    onChange={(event) =>
                      editRow(
                        index,
                        field.key,
                        event.target.value
                      )
                    }
                  >
                    <option value="">
                      Not specified
                    </option>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                ) : (
                  <input
                    className={inputClass}
                    type={field.type ?? "text"}
                    value={row[field.key] ?? ""}
                    onChange={(event) =>
                      editRow(
                        index,
                        field.key,
                        event.target.value
                      )
                    }
                    min={
                      field.key === "rating"
                        ? 1
                        : field.key === "month"
                          ? 1
                          : field.key === "year"
                            ? 1900
                            : undefined
                    }
                    max={
                      field.key === "rating"
                        ? 5
                        : field.key === "month"
                          ? 12
                          : field.key === "year"
                            ? 9999
                            : undefined
                    }
                  />
                )}
              </label>
            ))}
          </div>
        </div>
      ))}

      {sectionId === "contact" && rows.length > 0 && (
        <p className="text-xs text-slate-500">
          The first emergency contact will be marked as
          primary when creating the employee.
        </p>
      )}
    </div>
  );
}
