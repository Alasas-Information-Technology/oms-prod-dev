"use client";

import {
  useEffect,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  Pencil,
  Plus,
} from "lucide-react";

import {
  DataTable,
} from "@/components/shared/DataTable";

import type {
  ColumnDef,
  RowAction,
} from "@/components/shared/DataTable";

import {
  Button,
} from "@/components/ui/button";

import {
  Input,
} from "@/components/ui/input";

import {
  Label,
} from "@/components/ui/label";

import {
  Textarea,
} from "@/components/ui/textarea";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";

import {
  clearLegacySalaryGradeBrowserData,
  readMasterRecords,
  subscribeMasterStore,
  writeMasterRecords,
  type MasterStoreKind,
  type MemoryMasterRecord,
} from "@/components/oms/salary-grade/sg-memory-store";

import styles from "@/components/oms/category-master/CategoryMaster.module.css";

type MasterKind =
  | "grade"
  | "tier"
  | "benefit";

type MasterRecord =
  Record<
    string,
    string | null
  >;

interface FieldDefinition {
  key: string;

  label: string;

  type:
    | "text"
    | "textarea"
    | "money";

  width: string;
}

interface MasterDefinition {
  title: string;

  singular: string;

  memoryKey:
    MasterStoreKind;

  idKey: string;

  uniqueKey: string;

  fields:
    FieldDefinition[];
}

const DEFINITIONS: Record<
  MasterKind,
  MasterDefinition
> = {
  grade: {
    title:
      "Grade Master",

    singular:
      "Grade",

    memoryKey:
      "grade",

    idKey:
      "grade_id",

    uniqueKey:
      "grade_code",

    fields: [
      {
        key:
          "grade_code",

        label:
          "Grade Code",

        type:
          "text",

        width:
          "18%",
      },

      {
        key:
          "grade_details",

        label:
          "Grade Details",

        type:
          "textarea",

        width:
          "42%",
      },

      {
        key:
          "min_salary",

        label:
          "Minimum Salary",

        type:
          "money",

        width:
          "20%",
      },

      {
        key:
          "max_salary",

        label:
          "Maximum Salary",

        type:
          "money",

        width:
          "20%",
      },
    ],
  },

  tier: {
    title:
      "Dependency Tier Master",

    singular:
      "Dependency Tier",

    memoryKey:
      "tier",

    idKey:
      "tier_id",

    uniqueKey:
      "tier_code",

    fields: [
      {
        key:
          "tier_code",

        label:
          "Tier Code",

        type:
          "text",

        width:
          "25%",
      },

      {
        key:
          "description",

        label:
          "Description",

        type:
          "textarea",

        width:
          "75%",
      },
    ],
  },

  benefit: {
    title:
      "Benefit Master",

    singular:
      "Benefit",

    memoryKey:
      "benefit",

    idKey:
      "benefit_id",

    uniqueKey:
      "benefit_name",

    fields: [
      {
        key:
          "benefit_name",

        label:
          "Benefit Name",

        type:
          "text",

        width:
          "30%",
      },

      {
        key:
          "benefit_description",

        label:
          "Benefit Description",

        type:
          "textarea",

        width:
          "70%",
      },
    ],
  },
};

function normalise(
  value: string,
): string {
  return value
    .trim()
    .toLowerCase();
}

function normaliseSalary(
  value: string,
): string | null {
  const trimmed =
    value.trim();

  if (
    !/^\d+(?:\.\d{1,2})?$/.test(
      trimmed,
    )
  ) {
    return null;
  }

  const [
    wholePart,
    decimalPart = "",
  ] =
    trimmed.split(
      ".",
    );

  const whole =
    wholePart.replace(
      /^0+(?=\d)/,
      "",
    );

  if (
    whole.length >
    10
  ) {
    return null;
  }

  return `${whole}.${decimalPart.padEnd(
    2,
    "0",
  )}`;
}

function salaryComparisonKey(
  value: string,
): string {
  return value
    .replace(
      ".",
      "",
    )
    .padStart(
      12,
      "0",
    );
}

function readRecords(
  definition: MasterDefinition,
): MasterRecord[] {
  return readMasterRecords(
    definition.memoryKey,
  ).map(
    (row) => ({
      ...row,
    }),
  );
}

function writeRecords(
  definition: MasterDefinition,

  records: MasterRecord[],
) {
  const rows: MemoryMasterRecord[] =
    records.map(
      (
        record,
      ) => ({
        ...record,
      }),
    );

  writeMasterRecords(
    definition.memoryKey,
    rows,
  );
}

interface SGMasterDataWorkspaceProps {
  kind: MasterKind;

  embedded?: boolean;
}

export function SGMasterDataWorkspace({
  kind,

  embedded = true,
}: SGMasterDataWorkspaceProps) {
  const definition =
    DEFINITIONS[kind];

  const {
    setCustomCrumbs,
  } = usePageBarDispatch();

  const [
    records,
    setRecords,
  ] =
    useState<
      MasterRecord[]
    >([]);

  const [
    ready,
    setReady,
  ] = useState(false);

  const [
    open,
    setOpen,
  ] = useState(false);

  const [
    editingId,
    setEditingId,
  ] = useState<string | null>(
    null,
  );

  const [
    form,
    setForm,
  ] =
    useState<
      Record<
        string,
        string
      >
    >({});

  const [
    dirty,
    setDirty,
  ] = useState(false);

  const [
    confirmDiscard,
    setConfirmDiscard,
  ] = useState(false);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(
    null,
  );

  const [
    message,
    setMessage,
  ] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (embedded) {
      return;
    }

    setCustomCrumbs([
      {
        label:
          "Salary & Grade",
      },

      {
        label:
          "S&G Masters",
      },

      {
        label:
          definition.title,

        isCurrent:
          true,
      },
    ]);

    return () => {
      setCustomCrumbs(
        null,
      );
    };
  }, [
    embedded,
    definition.title,
    setCustomCrumbs,
  ]);

  useEffect(() => {
    clearLegacySalaryGradeBrowserData();

    function load() {
      setRecords(
        readRecords(
          definition,
        ),
      );

      setReady(true);
    }

    load();

    return subscribeMasterStore(
      load,
    );
  }, [definition]);

  const columns: ColumnDef<MasterRecord>[] =
    definition.fields.map(
      (field) => ({
        key:
          field.key,

        header:
          field.label,

        sortable:
          field.type !==
          "money",

        width:
          field.width,

        align:
          field.type ===
          "money"
            ? "right"
            : "left",

        render: (
          _value,
          row,
        ) => (
          <span
            className={
              field.type ===
              "textarea"
                ? styles.details
                : styles.code
            }
          >
            {row[
              field.key
            ] ?? "—"}
          </span>
        ),
      }),
    );

  function openForm(
    record?: MasterRecord,
  ) {
    const values: Record<
      string,
      string
    > = {};

    for (
      const field of
      definition.fields
    ) {
      values[
        field.key
      ] =
        record?.[
          field.key
        ] ?? "";
    }

    setEditingId(
      record?.[
        definition.idKey
      ] ?? null,
    );

    setForm(
      values,
    );

    setError(
      null,
    );

    setMessage(
      null,
    );

    setDirty(
      false,
    );

    setConfirmDiscard(
      false,
    );

    setOpen(
      true,
    );
  }

  function changeField(
    key: string,

    value: string,
  ) {
    setForm(
      (
        current,
      ) => ({
        ...current,

        [key]:
          value,
      }),
    );

    setDirty(
      true,
    );

    setError(
      null,
    );

    setConfirmDiscard(
      false,
    );
  }

  function formatSalaryField(
    key: string,
  ) {
    const current =
      form[key] ??
      "";

    const formatted =
      normaliseSalary(
        current,
      );

    if (
      formatted !==
        null &&
      formatted !==
        current
    ) {
      setForm(
        (
          values,
        ) => ({
          ...values,

          [key]:
            formatted,
        }),
      );
    }
  }

  function requestClose() {
    if (saving) {
      return;
    }

    if (dirty) {
      setConfirmDiscard(
        true,
      );

      return;
    }

    setOpen(false);
  }

  function handleSave(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (saving) {
      return;
    }

    setError(null);

    setConfirmDiscard(
      false,
    );

    if (!ready) {
      setError(
        "This master is not ready. Reload the page.",
      );

      return;
    }

    const values: Record<
      string,
      string
    > = {};

    for (
      const field of
      definition.fields
    ) {
      const value =
        (
          form[
            field.key
          ] ?? ""
        ).trim();

      if (!value) {
        setError(
          `Please enter ${field.label.toLowerCase()}.`,
        );

        return;
      }

      if (
        field.type ===
        "money"
      ) {
        const salary =
          normaliseSalary(
            value,
          );

        if (
          salary ===
          null
        ) {
          setError(
            `${field.label} must be between 0.00 and 9999999999.99, with no more than two decimal places.`,
          );

          return;
        }

        values[
          field.key
        ] = salary;
      } else {
        values[
          field.key
        ] = value;
      }
    }

    if (
      kind ===
        "grade" &&
      salaryComparisonKey(
        values.min_salary,
      ) >
        salaryComparisonKey(
          values.max_salary,
        )
    ) {
      setError(
        "Maximum salary must be greater than or equal to minimum salary.",
      );

      return;
    }

    setSaving(true);

    try {
      const latest =
        readRecords(
          definition,
        );

      const duplicate =
        latest.find(
          (
            record,
          ) =>
            record[
              definition.idKey
            ] !==
              editingId &&
            normalise(
              record[
                definition.uniqueKey
              ] ?? "",
            ) ===
              normalise(
                values[
                  definition.uniqueKey
                ],
              ),
        );

      if (duplicate) {
        const label =
          definition.fields.find(
            (
              field,
            ) =>
              field.key ===
              definition.uniqueKey,
          )?.label ??
          "Value";

        setError(
          `${label} "${duplicate[definition.uniqueKey]}" already exists. Edit the existing record or enter a different value.`,
        );

        return;
      }

      if (
        editingId !==
          null &&
        !latest.some(
          (
            record,
          ) =>
            record[
              definition.idKey
            ] ===
            editingId,
        )
      ) {
        setError(
          "This record no longer exists. Close the form and try again.",
        );

        return;
      }

      /*
       * IMPORTANT:
       *
       * We only create the
       * internal master ID here.
       *
       * We NEVER create or
       * generate Grade Code.
       *
       * grade_code is entered
       * manually by the user.
       */
      const saved: MasterRecord =
        {
          [definition.idKey]:
            editingId ??
            window.crypto.randomUUID(),

          ...values,
        };

      const nextRecords =
        editingId ===
        null
          ? [
              ...latest,

              saved,
            ]
          : latest.map(
              (
                record,
              ) =>
                record[
                  definition.idKey
                ] ===
                editingId
                  ? saved
                  : record,
            );

      writeRecords(
        definition,

        nextRecords,
      );

      setRecords(
        nextRecords,
      );

      setMessage(
        `${definition.singular} ${
          editingId ===
          null
            ? "created"
            : "updated"
        } successfully.`,
      );

      setDirty(
        false,
      );

      setOpen(
        false,
      );
    } catch {
      setError(
        `${definition.singular} could not be saved.`,
      );
    } finally {
      setSaving(
        false,
      );
    }
  }

  const available =
    ready;

  const actions: RowAction<MasterRecord>[] =
    available
      ? [
          {
            label: `Edit ${definition.singular}`,

            icon: (
              <Pencil className="h-4 w-4" />
            ),

            onClick: (
              record,
            ) =>
              openForm(
                record,
              ),
          },
        ]
      : [];

  return (
    <div
      className={
        styles.page
      }
    >
      <div
        className={
          styles.header
        }
      >
        <div
          className={
            styles.heading
          }
        >
          <h1
            className={
              styles.title
            }
          >
            {definition.title.toUpperCase()}
          </h1>
        </div>

        <Button
          type="button"
          className={
            styles.primaryButton
          }
          onClick={() =>
            openForm()
          }
          disabled={
            !available
          }
        >
          <span
            className={
              styles.plusCircle
            }
          >
            <Plus className="h-3.5 w-3.5" />
          </span>

          Add{" "}
          {
            definition.singular
          }
        </Button>
      </div>

      {message && (
        <div
          className={
            styles.successNotice
          }
          role="status"
        >
          {message}
        </div>
      )}

      <DataTable<MasterRecord>
        className={
          styles.table
        }
        columns={
          columns
        }
        data={
          records
        }
        keyField={
          definition.idKey
        }
        loading={
          !ready
        }
        rowActions={
          actions
        }
        enableSearch
        searchPlaceholder="Search..."
        globalFilterFields={definition.fields.map(
          (
            field,
          ) =>
            field.key,
        )}
        enableExport={
          false
        }
        pageSize={
          10
        }
        pageSizeOptions={[
          10,
          20,
          50,
        ]}
        emptyMessage={`No records found. Click Add ${definition.singular} to create one.`}
      />

      <Dialog
        open={
          open
        }
        onOpenChange={(
          nextOpen,
        ) => {
          if (
            !nextOpen
          ) {
            requestClose();
          }
        }}
      >
        <DialogContent
          className={
            styles.popup
          }
        >
          <DialogHeader
            className={
              styles.popupHeader
            }
          >
            <DialogTitle
              className={
                styles.popupTitle
              }
            >
              {editingId ===
              null
                ? "ADD"
                : "EDIT"}{" "}
              {definition.singular.toUpperCase()}
            </DialogTitle>

            <DialogDescription className="sr-only">
              Complete
              the fields
              and save
              your
              changes.
            </DialogDescription>
          </DialogHeader>

          <form
            className={
              styles.form
            }
            onSubmit={
              handleSave
            }
            noValidate
          >
            {definition.fields.map(
              (
                field,
              ) => {
                const fieldId = `${kind}-${field.key}`;

                const value =
                  form[
                    field.key
                  ] ?? "";

                return (
                  <div
                    key={
                      field.key
                    }
                    className={
                      styles.field
                    }
                  >
                    <Label
                      htmlFor={
                        fieldId
                      }
                      className={
                        styles.label
                      }
                    >
                      {
                        field.label
                      }
                    </Label>

                    {field.type ===
                    "textarea" ? (
                      <Textarea
                        id={
                          fieldId
                        }
                        name={
                          field.key
                        }
                        className={
                          styles.textarea
                        }
                        value={
                          value
                        }
                        onChange={(
                          event,
                        ) =>
                          changeField(
                            field.key,

                            event
                              .target
                              .value,
                          )
                        }
                        rows={
                          2
                        }
                        disabled={
                          saving
                        }
                        required
                      />
                    ) : (
                      <Input
                        id={
                          fieldId
                        }
                        name={
                          field.key
                        }
                        className={
                          styles.input
                        }
                        type="text"
                        inputMode={
                          field.type ===
                          "money"
                            ? "decimal"
                            : "text"
                        }
                        placeholder={
                          field.type ===
                          "money"
                            ? "0.00"
                            : undefined
                        }
                        value={
                          value
                        }
                        onChange={(
                          event,
                        ) =>
                          changeField(
                            field.key,

                            event
                              .target
                              .value,
                          )
                        }
                        onBlur={() => {
                          if (
                            field.type ===
                            "money"
                          ) {
                            formatSalaryField(
                              field.key,
                            );
                          }
                        }}
                        autoComplete="off"
                        disabled={
                          saving
                        }
                        required
                      />
                    )}
                  </div>
                );
              },
            )}

            {error && (
              <div
                className={
                  styles.formError
                }
                role="alert"
              >
                {
                  error
                }
              </div>
            )}

            {confirmDiscard && (
              <div
                className={
                  styles.discardNotice
                }
                role="alert"
              >
                You have
                unsaved
                changes.
                Discard
                them?

                <div
                  className={
                    styles.discardActions
                  }
                >
                  <Button
                    type="button"
                    variant="outline"
                    className={
                      styles.secondaryButton
                    }
                    onClick={() =>
                      setConfirmDiscard(
                        false,
                      )
                    }
                  >
                    Keep
                    Editing
                  </Button>

                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      setDirty(
                        false,
                      );

                      setConfirmDiscard(
                        false,
                      );

                      setOpen(
                        false,
                      );
                    }}
                  >
                    Discard
                    Changes
                  </Button>
                </div>
              </div>
            )}

            <div
              className={
                styles.formFooter
              }
            >
              <Button
                type="submit"
                className={`${styles.primaryButton} ${styles.saveButton}`}
                disabled={
                  saving ||
                  !available
                }
              >
                {saving
                  ? "Saving..."
                  : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}