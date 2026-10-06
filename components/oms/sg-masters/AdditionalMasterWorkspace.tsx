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
  clearLegacySalaryGradeBrowserData,
  readMasterRecords,
  subscribeMasterStore,
  writeMasterRecords,
  type MemoryMasterRecord,
} from "@/components/oms/salary-grade/sg-memory-store";

import styles from "@/components/oms/category-master/CategoryMaster.module.css";

type MasterKind =
  | "deployment"
  | "designation";

interface MasterRecord {
  id: string;

  code: string;

  name: string;

  details: string;
}

interface MasterConfig {
  title: string;

  singular: string;

  codeLabel: string;

  detailsLabel: string;
}

const CONFIG: Record<
  MasterKind,
  MasterConfig
> = {
  deployment: {
    title:
      "DEPLOYMENT MODEL",

    singular:
      "Deployment Model",

    codeLabel:
      "Deployment Code",

    detailsLabel:
      "Work Settings",
  },

  designation: {
    title:
      "DESIGNATION MASTER",

    singular:
      "Designation",

    codeLabel:
      "Designation Code",

    detailsLabel:
      "Summary",
  },
};

/*
 * Deployment Model is the
 * ONLY master with fixed data.
 */
const FIXED_DEPLOYMENTS: MasterRecord[] =
  [
    {
      id:
        "onsite",

      code:
        "ONSITE-REMOTE",

      name:
        "Onsite–Remote",

      details:
        "Onsite / Remote",
    },

    {
      id:
        "offsite",

      code:
        "OFFSITE-ABROAD",

      name:
        "Offsite–Abroad",

      details:
        "Offsite / Abroad",
    },

    {
      id:
        "national",

      code:
        "UAE-NATIONALS",

      name:
        "UAE Nationals",

      details:
        "UAE Nationals",
    },
  ];

function normalise(
  value: string,
) {
  return value
    .trim()
    .toLowerCase();
}

function readDesignationRecords(): MasterRecord[] {
  return readMasterRecords(
    "designation",
  ).map(
    (row) => ({
      id:
        row.designation_id ??
        "",

      code:
        row.designation_code ??
        "",

      name:
        row.name ??
        "",

      details:
        row.summary ??
        "",
    }),
  );
}

function writeDesignationRecords(
  records: MasterRecord[],
) {
  const rows: MemoryMasterRecord[] =
    records.map(
      (
        record,
      ) => ({
        designation_id:
          record.id,

        designation_code:
          record.code,

        name:
          record.name,

        summary:
          record.details,
      }),
    );

  writeMasterRecords(
    "designation",
    rows,
  );
}

function readRecords(
  kind: MasterKind,
): MasterRecord[] {
  if (
    kind ===
    "deployment"
  ) {
    return FIXED_DEPLOYMENTS;
  }

  return readDesignationRecords();
}

export function AdditionalMasterWorkspace({
  kind,
}: {
  kind: MasterKind;
}) {
  const config =
    CONFIG[kind];

  const fixed =
    kind ===
    "deployment";

  const [
    records,
    setRecords,
  ] = useState<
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
    code,
    setCode,
  ] = useState("");

  const [
    name,
    setName,
  ] = useState("");

  const [
    details,
    setDetails,
  ] = useState("");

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
    clearLegacySalaryGradeBrowserData();

    function load() {
      setRecords(
        readRecords(
          kind,
        ),
      );

      setReady(
        true,
      );
    }

    load();

    if (fixed) {
      return;
    }

    return subscribeMasterStore(
      load,
    );
  }, [
    fixed,
    kind,
  ]);

  const columns: ColumnDef<MasterRecord>[] =
    [
      {
        key:
          "code",

        header:
          config.codeLabel,

        width:
          "25%",

        sortable:
          true,

        render: (
          _value,
          row,
        ) => (
          <span
            className={
              styles.code
            }
          >
            {
              row.code
            }
          </span>
        ),
      },

      {
        key:
          "name",

        header:
          "Name",

        width:
          "30%",

        sortable:
          true,

        render: (
          _value,
          row,
        ) => (
          <p
            className={
              styles.details
            }
          >
            {
              row.name
            }
          </p>
        ),
      },

      {
        key:
          "details",

        header:
          config.detailsLabel,

        width:
          "45%",

        sortable:
          true,

        render: (
          _value,
          row,
        ) => (
          <p
            className={
              styles.details
            }
          >
            {
              row.details
            }
          </p>
        ),
      },
    ];

  function openForm(
    record?: MasterRecord,
  ) {
    if (fixed) {
      return;
    }

    setEditingId(
      record?.id ??
        null,
    );

    setCode(
      record?.code ??
        "",
    );

    setName(
      record?.name ??
        "",
    );

    setDetails(
      record?.details ??
        "",
    );

    setError(null);

    setMessage(null);

    setDirty(false);

    setConfirmDiscard(
      false,
    );

    setOpen(true);
  }

  function markChanged() {
    setDirty(true);

    setError(null);

    setConfirmDiscard(
      false,
    );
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

    if (
      saving ||
      fixed
    ) {
      return;
    }

    setError(null);

    setConfirmDiscard(
      false,
    );

    const cleanCode =
      code.trim();

    const cleanName =
      name.trim();

    const cleanDetails =
      details.trim();

    if (
      !cleanCode ||
      !cleanName ||
      !cleanDetails
    ) {
      setError(
        "Please complete all three fields.",
      );

      return;
    }

    if (!ready) {
      setError(
        "Designation Master is not ready. Reload the page.",
      );

      return;
    }

    setSaving(true);

    try {
      const latest =
        readDesignationRecords();

      const duplicate =
        latest.find(
          (
            record,
          ) =>
            record.id !==
              editingId &&
            normalise(
              record.code,
            ) ===
              normalise(
                cleanCode,
              ),
        );

      if (duplicate) {
        setError(
          `Designation code "${duplicate.code}" already exists for "${duplicate.name}". Use another code or edit that record.`,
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
            record.id ===
            editingId,
        )
      ) {
        setError(
          "This designation no longer exists. Close the form and try again.",
        );

        return;
      }

      const savedRecord: MasterRecord =
        {
          /*
           * Internal ID only.
           *
           * This is not a
           * Designation Code.
           */
          id:
            editingId ??
            window.crypto.randomUUID(),

          code:
            cleanCode,

          name:
            cleanName,

          details:
            cleanDetails,
        };

      const nextRecords =
        editingId ===
        null
          ? [
              ...latest,

              savedRecord,
            ]
          : latest.map(
              (
                record,
              ) =>
                record.id ===
                editingId
                  ? savedRecord
                  : record,
            );

      writeDesignationRecords(
        nextRecords,
      );

      setRecords(
        nextRecords,
      );

      setMessage(
        `Designation ${
          editingId ===
          null
            ? "created"
            : "updated"
        } successfully.`,
      );

      setDirty(false);

      setOpen(false);
    } catch {
      setError(
        "The designation could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  const available =
    ready &&
    !fixed;

  const rowActions: RowAction<MasterRecord>[] =
    available
      ? [
          {
            label:
              "Edit Designation",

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
            {
              config.title
            }
          </h1>
        </div>

        {!fixed && (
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
              config.singular
            }
          </Button>
        )}
      </div>

      {fixed && (
        <div
          className={
            styles.successNotice
          }
          role="status"
        >
          Deployment
          Model is fixed
          for Salary
          &amp; Grade.
          These three
          values are
          always
          available.
        </div>
      )}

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
        keyField="id"
        loading={
          !ready
        }
        rowActions={
          rowActions
        }
        enableSearch
        searchPlaceholder="Search..."
        globalFilterFields={[
          "code",
          "name",
          "details",
        ]}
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
        emptyMessage={
          fixed
            ? "No deployment models are available."
            : "No designations found. Click Add Designation to create one."
        }
      />

      {!fixed && (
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
                {config.singular.toUpperCase()}
              </DialogTitle>

              <DialogDescription className="sr-only">
                Complete
                the
                designation
                fields and
                save your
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
            >
              <div
                className={
                  styles.field
                }
              >
                <Label
                  htmlFor={`${kind}-code`}
                  className={
                    styles.label
                  }
                >
                  {
                    config.codeLabel
                  }
                </Label>

                <Input
                  id={`${kind}-code`}
                  className={
                    styles.input
                  }
                  value={
                    code
                  }
                  onChange={(
                    event,
                  ) => {
                    setCode(
                      event
                        .target
                        .value,
                    );

                    markChanged();
                  }}
                  autoComplete="off"
                  disabled={
                    saving
                  }
                  required
                />
              </div>

              <div
                className={
                  styles.field
                }
              >
                <Label
                  htmlFor={`${kind}-name`}
                  className={
                    styles.label
                  }
                >
                  Name
                </Label>

                <Input
                  id={`${kind}-name`}
                  className={
                    styles.input
                  }
                  value={
                    name
                  }
                  onChange={(
                    event,
                  ) => {
                    setName(
                      event
                        .target
                        .value,
                    );

                    markChanged();
                  }}
                  autoComplete="off"
                  disabled={
                    saving
                  }
                  required
                />
              </div>

              <div
                className={
                  styles.field
                }
              >
                <Label
                  htmlFor={`${kind}-details`}
                  className={
                    styles.label
                  }
                >
                  {
                    config.detailsLabel
                  }
                </Label>

                <Textarea
                  id={`${kind}-details`}
                  className={
                    styles.textarea
                  }
                  value={
                    details
                  }
                  onChange={(
                    event,
                  ) => {
                    setDetails(
                      event
                        .target
                        .value,
                    );

                    markChanged();
                  }}
                  rows={
                    3
                  }
                  disabled={
                    saving
                  }
                  required
                />
              </div>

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
      )}
    </div>
  );
}