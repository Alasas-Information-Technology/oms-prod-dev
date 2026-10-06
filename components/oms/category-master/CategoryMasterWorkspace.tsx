"use client";

import {
  useEffect,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import Link from "next/link";

import {
  ArrowLeft,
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
  type MemoryMasterRecord,
} from "@/components/oms/salary-grade/sg-memory-store";

import styles from "./CategoryMaster.module.css";

interface CategoryMasterWorkspaceProps {
  embedded?: boolean;
}

interface CategoryMasterRecord {
  category_id: string;

  cat_code: string;

  cat_details: string;
}

function normaliseCode(
  value: string,
): string {
  return value
    .trim()
    .toLowerCase();
}

function readCategories(): CategoryMasterRecord[] {
  return readMasterRecords(
    "category",
  ).map(
    (row) => ({
      category_id:
        row.category_id ??
        "",

      cat_code:
        row.cat_code ??
        "",

      cat_details:
        row.cat_details ??
        "",
    }),
  );
}

function saveCategories(
  categories: CategoryMasterRecord[],
): void {
  const rows: MemoryMasterRecord[] =
    categories.map(
      (
        category,
      ) => ({
        category_id:
          category.category_id,

        cat_code:
          category.cat_code,

        cat_details:
          category.cat_details,
      }),
    );

  writeMasterRecords(
    "category",

    rows,
  );
}

const columns: ColumnDef<CategoryMasterRecord>[] =
  [
    {
      key:
        "cat_code",

      header:
        "Category Code",

      sortable:
        true,

      width:
        "25%",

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
            row.cat_code
          }
        </span>
      ),
    },

    {
      key:
        "cat_details",

      header:
        "Category Details",

      sortable:
        true,

      width:
        "75%",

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
            row.cat_details
          }
        </p>
      ),
    },
  ];

export function CategoryMasterWorkspace({
  embedded = false,
}: CategoryMasterWorkspaceProps) {
  const {
    setCustomCrumbs,
  } = usePageBarDispatch();

  const [
    categories,
    setCategories,
  ] = useState<
    CategoryMasterRecord[]
  >([]);

  const [
    ready,
    setReady,
  ] = useState(false);

  const [
    dialogOpen,
    setDialogOpen,
  ] = useState(false);

  const [
    editingId,
    setEditingId,
  ] = useState<string | null>(
    null,
  );

  const [
    categoryCode,
    setCategoryCode,
  ] = useState("");

  const [
    categoryDetails,
    setCategoryDetails,
  ] = useState("");

  const [
    formError,
    setFormError,
  ] = useState<string | null>(
    null,
  );

  const [
    message,
    setMessage,
  ] = useState<string | null>(
    null,
  );

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    dirty,
    setDirty,
  ] = useState(false);

  const [
    confirmDiscard,
    setConfirmDiscard,
  ] = useState(false);

  useEffect(() => {
    if (embedded) {
      return;
    }

    setCustomCrumbs([
      {
        label:
          "Administration",
      },

      {
        label:
          "Salary & Grade",
      },

      {
        label:
          "Category Master",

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
    setCustomCrumbs,
  ]);

  useEffect(() => {
    clearLegacySalaryGradeBrowserData();

    function loadCategories() {
      setCategories(
        readCategories(),
      );

      setReady(
        true,
      );
    }

    loadCategories();

    return subscribeMasterStore(
      loadCategories,
    );
  }, []);

  function openAdd() {
    setEditingId(
      null,
    );

    setCategoryCode(
      "",
    );

    setCategoryDetails(
      "",
    );

    setFormError(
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

    setDialogOpen(
      true,
    );
  }

  function openEdit(
    category: CategoryMasterRecord,
  ) {
    setEditingId(
      category.category_id,
    );

    setCategoryCode(
      category.cat_code,
    );

    setCategoryDetails(
      category.cat_details,
    );

    setFormError(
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

    setDialogOpen(
      true,
    );
  }

  function markChanged() {
    setDirty(
      true,
    );

    setFormError(
      null,
    );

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

    setDialogOpen(
      false,
    );
  }

  function discardChanges() {
    setDirty(
      false,
    );

    setConfirmDiscard(
      false,
    );

    setFormError(
      null,
    );

    setDialogOpen(
      false,
    );
  }

  function handleSave(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (saving) {
      return;
    }

    setFormError(
      null,
    );

    setConfirmDiscard(
      false,
    );

    const code =
      categoryCode.trim();

    const details =
      categoryDetails.trim();

    if (!code) {
      setFormError(
        "Please enter a category code.",
      );

      return;
    }

    if (!details) {
      setFormError(
        "Please enter the category details.",
      );

      return;
    }

    if (!ready) {
      setFormError(
        "Category Master is not ready. Reload the page.",
      );

      return;
    }

    setSaving(
      true,
    );

    try {
      const latestCategories =
        readCategories();

      const duplicate =
        latestCategories.find(
          (
            category,
          ) =>
            category.category_id !==
              editingId &&
            normaliseCode(
              category.cat_code,
            ) ===
              normaliseCode(
                code,
              ),
        );

      if (duplicate) {
        setFormError(
          `Category code "${duplicate.cat_code}" already exists. Use another code or edit the existing category.`,
        );

        return;
      }

      let nextCategories: CategoryMasterRecord[];

      if (
        editingId !==
        null
      ) {
        const existingCategory =
          latestCategories.find(
            (
              category,
            ) =>
              category.category_id ===
              editingId,
          );

        if (
          !existingCategory
        ) {
          setFormError(
            "This category no longer exists. Close the form and try again.",
          );

          return;
        }

        nextCategories =
          latestCategories.map(
            (
              category,
            ) =>
              category.category_id ===
              editingId
                ? {
                    ...category,

                    cat_code:
                      code,

                    cat_details:
                      details,
                  }
                : category,
          );
      } else {
        const newCategory: CategoryMasterRecord =
          {
            /*
             * Internal ID only.
             * Category Code is still
             * entered manually.
             */
            category_id:
              window.crypto.randomUUID(),

            cat_code:
              code,

            cat_details:
              details,
          };

        nextCategories =
          [
            ...latestCategories,

            newCategory,
          ];
      }

      saveCategories(
        nextCategories,
      );

      setCategories(
        nextCategories,
      );

      setMessage(
        editingId ===
        null
          ? "Category created successfully."
          : "Category updated successfully.",
      );

      setDirty(
        false,
      );

      setConfirmDiscard(
        false,
      );

      setDialogOpen(
        false,
      );
    } catch {
      setFormError(
        "The category could not be saved.",
      );
    } finally {
      setSaving(
        false,
      );
    }
  }

  const canSave =
    ready;

  const rowActions: RowAction<CategoryMasterRecord>[] =
    canSave
      ? [
          {
            label:
              "Edit Category",

            icon: (
              <Pencil className="h-4 w-4" />
            ),

            onClick:
              openEdit,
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
          {!embedded && (
            <Link
              href="/app/administration/master-data/salary-grade"
              className={
                styles.backButton
              }
              aria-label="Back to Salary & Grade"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
          )}

          <h1
            className={
              styles.title
            }
          >
            CATEGORY
            MASTER
          </h1>
        </div>

        <Button
          type="button"
          className={
            styles.primaryButton
          }
          onClick={
            openAdd
          }
          disabled={
            !canSave
          }
        >
          <span
            className={
              styles.plusCircle
            }
          >
            <Plus className="h-3.5 w-3.5" />
          </span>

          Add
          Category
        </Button>
      </div>

      {message && (
        <div
          className={
            styles.successNotice
          }
          role="status"
        >
          {
            message
          }
        </div>
      )}

      <DataTable<CategoryMasterRecord>
        className={
          styles.table
        }
        columns={
          columns
        }
        data={
          categories
        }
        keyField="category_id"
        loading={
          !ready
        }
        rowActions={
          rowActions
        }
        enableSearch
        searchPlaceholder="Search..."
        globalFilterFields={[
          "cat_code",
          "cat_details",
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
        emptyMessage="No categories found. Click Add Category to create one."
      />

      <Dialog
        open={
          dialogOpen
        }
        onOpenChange={(
          open,
        ) => {
          if (!open) {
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
                ? "ADD CATEGORY"
                : "EDIT CATEGORY"}
            </DialogTitle>

            <DialogDescription className="sr-only">
              Enter the
              category
              code and
              category
              details,
              then save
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
          >
            <div
              className={
                styles.field
              }
            >
              <Label
                htmlFor="category-master-code"
                className={
                  styles.label
                }
              >
                Category
                Code
              </Label>

              <Input
                id="category-master-code"
                name="cat_code"
                className={
                  styles.input
                }
                value={
                  categoryCode
                }
                onChange={(
                  event,
                ) => {
                  setCategoryCode(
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
                htmlFor="category-master-details"
                className={
                  styles.label
                }
              >
                Category
                Details
              </Label>

              <Textarea
                id="category-master-details"
                name="cat_details"
                className={
                  styles.textarea
                }
                value={
                  categoryDetails
                }
                onChange={(
                  event,
                ) => {
                  setCategoryDetails(
                    event
                      .target
                      .value,
                  );

                  markChanged();
                }}
                rows={
                  2
                }
                disabled={
                  saving
                }
                required
              />
            </div>

            {formError && (
              <div
                className={
                  styles.formError
                }
                role="alert"
              >
                {
                  formError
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
                Do you
                want to
                discard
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
                    onClick={
                      discardChanges
                    }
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
                  !canSave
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