"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import axios from "axios";

import {
  Pencil,
  Plus,
} from "lucide-react";

import {
  DataTable,
  type ColumnDef,
  type RowAction,
} from "@/components/shared/DataTable";

import {
  Button,
} from "@/components/ui/button";

import {
  Checkbox,
} from "@/components/ui/checkbox";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";

import {
  salaryGradeApi,
  type CategoryDto,
  type DeploymentModelDto,
  type DesignationDto,
  type GradeDto,
} from "../salary-grade.api";

export type SGMasterKind =
  | "deployment"
  | "category"
  | "designation"
  | "grade";

interface SGMasterDataWorkspaceProps {
  kind:
    SGMasterKind;

  embedded?:
    boolean;
}

interface MasterRow {
  id:
    string;

  code:
    string;

  name:
    string;

  details:
    string;

  minSalary:
    number | null;

  maxSalary:
    number | null;

  isActive:
    boolean;
}

interface MasterConfig {
  title:
    string;

  singular:
    string;

  codeLabel:
    string;

  nameLabel:
    string;

  detailsLabel:
    string;
}

const CONFIG:
  Record<
    SGMasterKind,
    MasterConfig
  > = {
    deployment: {
      title:
        "Mode of Outsource",

      singular:
        "Mode of Outsource",

      codeLabel:
        "Mode Code",

      nameLabel:
        "Mode of Outsource",

      detailsLabel:
        "Work Settings",
    },

    category: {
      title:
        "Category Master",

      singular:
        "Category",

      codeLabel:
        "Category Code",

      nameLabel:
        "",

      detailsLabel:
        "Category Summary",
    },

    designation: {
      title:
        "Designation Master",

      singular:
        "Designation",

      codeLabel:
        "Designation Code",

      nameLabel:
        "Designation Name",

      detailsLabel:
        "Designation Summary",
    },

    grade: {
      title:
        "Grade Master",

      singular:
        "Grade",

      codeLabel:
        "Grade Code",

      nameLabel:
        "",

      detailsLabel:
        "Grade Summary",
    },
  };

/* =========================================================
   ERROR
   ========================================================= */

function getErrorMessage(
  error:
    unknown,
): string {
  if (
    axios.isAxiosError(
      error,
    )
  ) {
    const responseData =
      error.response?.data as
        | {
            message?:
              string;

            error?: {
              message?:
                string;
            };
          }
        | undefined;

    return (
      responseData
        ?.error
        ?.message ??
      responseData
        ?.message ??
      error.message ??
      "Something went wrong."
    );
  }

  return error instanceof
    Error
    ? error.message
    : "Something went wrong.";
}

/* =========================================================
   MONEY
   ========================================================= */

function money(
  value:
    number | null,
): string {
  if (
    value === null
  ) {
    return "—";
  }

  return `AED ${value.toLocaleString(
    "en-AE",
    {
      minimumFractionDigits:
        2,

      maximumFractionDigits:
        2,
    },
  )}`;
}

/* =========================================================
   ROW CONVERTERS
   ========================================================= */

function deploymentToRow(
  record:
    DeploymentModelDto,
): MasterRow {
  return {
    id:
      record.deploymentId,

    code:
      record.deploymentCode,

    name:
      record.deploymentName,

    details:
      record.workSettings ??
      "",

    minSalary:
      null,

    maxSalary:
      null,

    isActive:
      record.isActive,
  };
}

function categoryToRow(
  record:
    CategoryDto,
): MasterRow {
  return {
    id:
      record.categoryId,

    code:
      record.categoryCode,

    name:
      "",

    details:
      record.categoryDetails ??
      "",

    minSalary:
      null,

    maxSalary:
      null,

    isActive:
      record.isActive,
  };
}

function designationToRow(
  record:
    DesignationDto,
): MasterRow {
  return {
    id:
      record.designationId,

    code:
      record.designationCode,

    name:
      record.designationName,

    details:
      record.designationSummary ??
      "",

    minSalary:
      null,

    maxSalary:
      null,

    isActive:
      record.isActive,
  };
}

function gradeToRow(
  record:
    GradeDto,
): MasterRow {
  return {
    id:
      record.gradeId,

    code:
      record.gradeCode,

    name:
      "",

    details:
      record.gradeDetails ??
      "",

    minSalary:
      record.minSalary,

    maxSalary:
      record.maxSalary,

    isActive:
      record.isActive,
  };
}

/* =========================================================
   COMPONENT
   ========================================================= */

export function SGMasterDataWorkspace({
  kind,
  embedded = false,
}: SGMasterDataWorkspaceProps) {
  const config =
    CONFIG[kind];

  const {
    setCustomCrumbs,
  } =
    usePageBarDispatch();

  const [
    records,
    setRecords,
  ] =
    useState<
      MasterRow[]
    >([]);

  const [
    loading,
    setLoading,
  ] =
    useState(
      true,
    );

  const [
    loadError,
    setLoadError,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    message,
    setMessage,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    dialogOpen,
    setDialogOpen,
  ] =
    useState(
      false,
    );

  const [
    editingId,
    setEditingId,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    code,
    setCode,
  ] =
    useState("");

  const [
    name,
    setName,
  ] =
    useState("");

  const [
    details,
    setDetails,
  ] =
    useState("");

  const [
    minSalary,
    setMinSalary,
  ] =
    useState("");

  const [
    maxSalary,
    setMaxSalary,
  ] =
    useState("");

  const [
    isActive,
    setIsActive,
  ] =
    useState(
      true,
    );

  const [
    formError,
    setFormError,
  ] =
    useState<
      string | null
    >(
      null,
    );

  const [
    saving,
    setSaving,
  ] =
    useState(
      false,
    );

  /* =========================================================
     BREADCRUMBS
     ========================================================= */

  useEffect(() => {
    if (
      embedded
    ) {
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
          config.title,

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
    config.title,
    embedded,
    setCustomCrumbs,
  ]);

  /* =========================================================
     LOAD
     ========================================================= */

  const loadRecords =
    useCallback(
      async () => {
        setLoading(
          true,
        );

        setLoadError(
          null,
        );

        try {
          if (
            kind ===
            "deployment"
          ) {
            const response =
              await salaryGradeApi
                .deploymentModels
                .getAll();

            setRecords(
              response
                .filter(
                  (
                    item,
                  ) =>
                    !item.isDeleted,
                )
                .map(
                  deploymentToRow,
                ),
            );
          } else if (
            kind ===
            "category"
          ) {
            const response =
              await salaryGradeApi
                .categories
                .getAll({
                  page:
                    1,

                  pageSize:
                    100,
                });

            setRecords(
              response.data
                .filter(
                  (
                    item,
                  ) =>
                    !item.isDeleted,
                )
                .map(
                  categoryToRow,
                ),
            );
          } else if (
            kind ===
            "designation"
          ) {
            const response =
              await salaryGradeApi
                .designations
                .getAll({
                  page:
                    1,

                  pageSize:
                    100,
                });

            setRecords(
              response.data
                .filter(
                  (
                    item,
                  ) =>
                    !item.isDeleted,
                )
                .map(
                  designationToRow,
                ),
            );
          } else {
            const response =
              await salaryGradeApi
                .grades
                .getAll({
                  page:
                    1,

                  pageSize:
                    100,
                });

            setRecords(
              response.data
                .filter(
                  (
                    item,
                  ) =>
                    !item.isDelete,
                )
                .map(
                  gradeToRow,
                ),
            );
          }
        } catch (
          cause
        ) {
          setRecords(
            [],
          );

          setLoadError(
            getErrorMessage(
              cause,
            ),
          );
        } finally {
          setLoading(
            false,
          );
        }
      },
      [
        kind,
      ],
    );

  useEffect(() => {
    void loadRecords();
  }, [
    loadRecords,
  ]);

  /* =========================================================
     COLUMNS
     ========================================================= */

  const columns =
    useMemo<
      ColumnDef<MasterRow>[]
    >(
      () => {
        const statusColumn:
          ColumnDef<MasterRow> =
          {
            key:
              "isActive",

            header:
              "Status",

            width:
              "14%",

            sortable:
              true,

            render: (
              _,
              row,
            ) => (
              <span className="inline-flex items-center gap-2 font-medium text-foreground">

                <span
                  className={`size-1.5 rounded-full ${
                    row.isActive
                      ? "bg-emerald-500"
                      : "bg-red-500"
                  }`}
                />

                {row.isActive
                  ? "Active"
                  : "Inactive"}

              </span>
            ),
          };

        if (
          kind ===
          "grade"
        ) {
          return [
            {
              key:
                "code",

              header:
                "Grade Code",

              width:
                "18%",

              sortable:
                true,

              render: (
                _,
                row,
              ) => (
                <span className="font-semibold">
                  {
                    row.code
                  }
                </span>
              ),
            },

            {
              key:
                "details",

              header:
                "Grade Summary",

              width:
                "28%",

              sortable:
                true,

              render: (
                _,
                row,
              ) =>
                row.details ||
                "—",
            },

            {
              key:
                "minSalary",

              header:
                "Minimum Salary",

              width:
                "20%",

              render: (
                _,
                row,
              ) => (
                <span className="tabular-nums">
                  {money(
                    row.minSalary,
                  )}
                </span>
              ),
            },

            {
              key:
                "maxSalary",

              header:
                "Maximum Salary",

              width:
                "20%",

              render: (
                _,
                row,
              ) => (
                <span className="tabular-nums">
                  {money(
                    row.maxSalary,
                  )}
                </span>
              ),
            },

            statusColumn,
          ];
        }

        if (
          kind ===
            "deployment" ||
          kind ===
            "designation"
        ) {
          return [
            {
              key:
                "code",

              header:
                config.codeLabel,

              width:
                "20%",

              sortable:
                true,

              render: (
                _,
                row,
              ) => (
                <span className="font-semibold">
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
                config.nameLabel,

              width:
                "28%",

              sortable:
                true,
            },

            {
              key:
                "details",

              header:
                config.detailsLabel,

              width:
                "38%",

              render: (
                _,
                row,
              ) =>
                row.details ||
                "—",
            },

            statusColumn,
          ];
        }

        return [
          {
            key:
              "code",

            header:
              config.codeLabel,

            width:
              "28%",

            sortable:
              true,

            render: (
              _,
              row,
            ) => (
              <span className="font-semibold">
                {
                  row.code
                }
              </span>
            ),
          },

          {
            key:
              "details",

            header:
              config.detailsLabel,

            width:
              "58%",

            render: (
              _,
              row,
            ) =>
              row.details ||
              "—",
          },

          statusColumn,
        ];
      },
      [
        config,
        kind,
      ],
    );

  /* =========================================================
     FORM
     ========================================================= */

  function resetForm() {
    setCode("");
    setName("");
    setDetails("");
    setMinSalary("");
    setMaxSalary("");

    setIsActive(
      true,
    );

    setFormError(
      null,
    );
  }

  function openAdd() {
    resetForm();

    setEditingId(
      null,
    );

    setMessage(
      null,
    );

    setDialogOpen(
      true,
    );
  }

  function openEdit(
    row:
      MasterRow,
  ) {
    setEditingId(
      row.id,
    );

    setCode(
      row.code,
    );

    setName(
      row.name,
    );

    setDetails(
      row.details,
    );

    setMinSalary(
      row.minSalary ===
        null
        ? ""
        : String(
            row.minSalary,
          ),
    );

    setMaxSalary(
      row.maxSalary ===
        null
        ? ""
        : String(
            row.maxSalary,
          ),
    );

    setIsActive(
      row.isActive,
    );

    setFormError(
      null,
    );

    setMessage(
      null,
    );

    setDialogOpen(
      true,
    );
  }

  /* =========================================================
     SAVE
     ========================================================= */

  async function handleSave(
    event:
      FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      saving
    ) {
      return;
    }

    const cleanCode =
      code.trim();

    const cleanName =
      name.trim();

    const cleanDetails =
      details.trim();

    if (
      !cleanCode
    ) {
      setFormError(
        `Please enter ${config.codeLabel.toLowerCase()}.`,
      );

      return;
    }

    if (
      (
        kind ===
          "deployment" ||
        kind ===
          "designation"
      ) &&
      !cleanName
    ) {
      setFormError(
        kind ===
          "deployment"
          ? "Please enter Mode of Outsource."
          : "Please enter designation name.",
      );

      return;
    }

    let parsedMin:
      number | null =
      null;

    let parsedMax:
      number | null =
      null;

    if (
      kind ===
      "grade"
    ) {
      parsedMin =
        Number(
          minSalary,
        );

      parsedMax =
        Number(
          maxSalary,
        );

      if (
        !minSalary.trim() ||
        !maxSalary.trim() ||
        !Number.isFinite(
          parsedMin,
        ) ||
        !Number.isFinite(
          parsedMax,
        ) ||
        parsedMin <
          0 ||
        parsedMax <
          0
      ) {
        setFormError(
          "Enter valid minimum and maximum salary values.",
        );

        return;
      }

      if (
        parsedMax <
        parsedMin
      ) {
        setFormError(
          "Maximum salary cannot be lower than minimum salary.",
        );

        return;
      }
    }

    setSaving(
      true,
    );

    setFormError(
      null,
    );

    try {
      /* =====================================================
         MODE OF OUTSOURCE
         ===================================================== */

      if (
        kind ===
        "deployment"
      ) {
        const payload =
          {
            deploymentCode:
              cleanCode,

            deploymentName:
              cleanName,

            workSettings:
              cleanDetails,

            isActive,
          };

        if (
          editingId
        ) {
          await salaryGradeApi
            .deploymentModels
            .update(
              editingId,
              payload,
            );
        } else {
          await salaryGradeApi
            .deploymentModels
            .create(
              payload,
            );
        }
      }

      /* =====================================================
         CATEGORY
         ===================================================== */

      else if (
        kind ===
        "category"
      ) {
        const payload =
          {
            categoryCode:
              cleanCode,

            categoryDetails:
              cleanDetails,

            isActive,
          };

        if (
          editingId
        ) {
          await salaryGradeApi
            .categories
            .update(
              editingId,
              payload,
            );
        } else {
          await salaryGradeApi
            .categories
            .create(
              payload,
            );
        }
      }

      /* =====================================================
         DESIGNATION
         ===================================================== */

      else if (
        kind ===
        "designation"
      ) {
        const payload =
          {
            designationCode:
              cleanCode,

            designationName:
              cleanName,

            designationSummary:
              cleanDetails,

            isActive,
          };

        if (
          editingId
        ) {
          await salaryGradeApi
            .designations
            .update(
              editingId,
              payload,
            );
        } else {
          await salaryGradeApi
            .designations
            .create(
              payload,
            );
        }
      }

      /* =====================================================
         GRADE
         ===================================================== */

      else {
        const payload =
          {
            gradeCode:
              cleanCode,

            gradeDetails:
              cleanDetails,

            minSalary:
              parsedMin,

            maxSalary:
              parsedMax,

            isActive,
          };

        if (
          editingId
        ) {
          await salaryGradeApi
            .grades
            .update(
              editingId,
              payload,
            );
        } else {
          await salaryGradeApi
            .grades
            .create(
              payload,
            );
        }
      }

      setDialogOpen(
        false,
      );

      setMessage(
        `${config.singular} ${
          editingId
            ? "updated"
            : "created"
        } successfully.`,
      );

      await loadRecords();
    } catch (
      cause
    ) {
      setFormError(
        getErrorMessage(
          cause,
        ),
      );
    } finally {
      setSaving(
        false,
      );
    }
  }

  /* =========================================================
     THREE-DOT ACTIONS

     Deployment is INCLUDED now.
     This is what makes the three dots appear.
     ========================================================= */

  const rowActions =
    useMemo<
      RowAction<MasterRow>[]
    >(
      () => [
        {
          label:
            `Edit ${config.singular}`,

          icon: (
            <Pencil className="size-4" />
          ),

          onClick:
            openEdit,
        },
      ],
      [
        config.singular,
      ],
    );

  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <div className="w-full min-w-0 p-4 md:p-6">

      {/* HEADER */}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="text-lg font-bold text-foreground">
            {
              config.title
            }
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Create and
            maintain{" "}
            {
              config.singular.toLowerCase()
            }{" "}
            records.
          </p>
        </div>

        <Button
          type="button"
          onClick={
            openAdd
          }
        >
          <Plus className="mr-2 size-4" />

          Add{" "}
          {
            config.singular
          }
        </Button>

      </div>

      {/* LOAD ERROR */}

      {loadError && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {
            loadError
          }
        </p>
      )}

      {/* SUCCESS */}

      {message && (
        <p className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {
            message
          }
        </p>
      )}

      {/* TABLE */}

      <DataTable<MasterRow>
        columns={
          columns
        }
        data={
          records
        }
        keyField="id"
        loading={
          loading
        }
        rowActions={
          rowActions
        }
        enableSearch
        searchPlaceholder={`Search ${config.title.toLowerCase()}...`}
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
        emptyMessage={`No ${config.title} records found.`}
      />

      {/* CREATE / EDIT DIALOG */}

      <Dialog
        open={
          dialogOpen
        }
        onOpenChange={
          setDialogOpen
        }
      >
        <DialogContent className="sm:max-w-[620px]">

          <DialogHeader>

            <DialogTitle>
              {editingId
                ? `Edit ${config.singular}`
                : `Add ${config.singular}`}
            </DialogTitle>

            <DialogDescription>
              Complete the
              fields below and
              save the record.
            </DialogDescription>

          </DialogHeader>

          <form
            onSubmit={
              handleSave
            }
            className="space-y-5"
          >

            {/* CODE */}

            <div className="space-y-2">

              <Label
                htmlFor={`${kind}-code`}
              >
                {
                  config.codeLabel
                }
              </Label>

              <Input
                id={`${kind}-code`}
                value={
                  code
                }
                onChange={(
                  event,
                ) => {
                  setCode(
                    event.target.value,
                  );
                }}
                disabled={
                  saving
                }
                required
              />

            </div>

            {/* NAME */}

            {(
              kind ===
                "deployment" ||
              kind ===
                "designation"
            ) && (
              <div className="space-y-2">

                <Label
                  htmlFor={`${kind}-name`}
                >
                  {
                    config.nameLabel
                  }
                </Label>

                <Input
                  id={`${kind}-name`}
                  value={
                    name
                  }
                  onChange={(
                    event,
                  ) => {
                    setName(
                      event.target.value,
                    );
                  }}
                  disabled={
                    saving
                  }
                  required
                />

              </div>
            )}

            {/* DETAILS */}

            <div className="space-y-2">

              <Label
                htmlFor={`${kind}-details`}
              >
                {
                  config.detailsLabel
                }
              </Label>

              <Textarea
                id={`${kind}-details`}
                value={
                  details
                }
                onChange={(
                  event,
                ) => {
                  setDetails(
                    event.target.value,
                  );
                }}
                disabled={
                  saving
                }
                rows={
                  4
                }
              />

            </div>

            {/* SALARY */}

            {kind ===
              "grade" && (
              <div className="grid gap-4 sm:grid-cols-2">

                <div className="space-y-2">

                  <Label htmlFor="min-salary">
                    Minimum
                    Salary
                  </Label>

                  <Input
                    id="min-salary"
                    type="number"
                    min="0"
                    step="0.01"
                    value={
                      minSalary
                    }
                    onChange={(
                      event,
                    ) => {
                      setMinSalary(
                        event.target.value,
                      );
                    }}
                    disabled={
                      saving
                    }
                    required
                  />

                </div>

                <div className="space-y-2">

                  <Label htmlFor="max-salary">
                    Maximum
                    Salary
                  </Label>

                  <Input
                    id="max-salary"
                    type="number"
                    min="0"
                    step="0.01"
                    value={
                      maxSalary
                    }
                    onChange={(
                      event,
                    ) => {
                      setMaxSalary(
                        event.target.value,
                      );
                    }}
                    disabled={
                      saving
                    }
                    required
                  />

                </div>

              </div>
            )}

            {/* ACTIVE / INACTIVE */}

            <div className="flex items-center gap-3 rounded-lg border p-3">

              <Checkbox
                id={`${kind}-active`}
                checked={
                  isActive
                }
                onCheckedChange={(
                  checked,
                ) => {
                  setIsActive(
                    checked ===
                      true,
                  );
                }}
                disabled={
                  saving
                }
              />

              <Label
                htmlFor={`${kind}-active`}
                className="mb-0"
              >
                Active
              </Label>

            </div>

            {kind ===
              "deployment" &&
              editingId && (
                <p className="text-xs text-muted-foreground">
                  Uncheck
                  Active and
                  save to make
                  this Mode of
                  Outsource
                  inactive.
                </p>
              )}

            {/* ERROR */}

            {formError && (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {
                  formError
                }
              </p>
            )}

            <DialogFooter>

              <Button
                type="button"
                variant="outline"
                disabled={
                  saving
                }
                onClick={() => {
                  setDialogOpen(
                    false,
                  );
                }}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={
                  saving
                }
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : `Add ${config.singular}`}
              </Button>

            </DialogFooter>

          </form>

        </DialogContent>
      </Dialog>

    </div>
  );
}