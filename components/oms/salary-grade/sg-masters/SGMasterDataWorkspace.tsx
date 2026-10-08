"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FormEvent } from "react";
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

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { usePageBarDispatch } from "@/components/ui/layouts/page-bar-context";

import {
  salaryGradeApi,
  type BenefitDto,
  type CategoryDto,
  type DependencyTierDto,
  type DeploymentModelDto,
  type DesignationDto,
  type GradeDto,
} from "@/components/oms/salary-grade/salary-grade.api";

import styles from "@/components/oms/salary-grade/category-master/CategoryMaster.module.css";

export type SGMasterKind =
  | "deployment"
  | "category"
  | "designation"
  | "grade"
  | "tier"
  | "benefit";

interface SGMasterDataWorkspaceProps {
  kind: SGMasterKind;
  embedded?: boolean;
}

interface MasterRow {
  id: string;
  code: string;
  name: string;
  details: string;
  minSalary: number | null;
  maxSalary: number | null;
  isActive: boolean;
}

interface MasterConfig {
  title: string;
  singular: string;
  codeLabel: string;
  nameLabel: string;
  detailsLabel: string;
}

const CONFIG: Record<
  SGMasterKind,
  MasterConfig
> = {
  deployment: {
    title: "Deployment Model",
    singular: "Deployment Model",
    codeLabel: "Deployment Code",
    nameLabel: "Deployment Name",
    detailsLabel: "Work Settings",
  },

  category: {
    title: "Category Master",
    singular: "Category",
    codeLabel: "Category Code",
    nameLabel: "",
    detailsLabel: "Category Details",
  },

  designation: {
    title: "Designation Master",
    singular: "Designation",
    codeLabel: "Designation Code",
    nameLabel: "Designation Name",
    detailsLabel: "Designation Summary",
  },

  grade: {
    title: "Grade Master",
    singular: "Grade",
    codeLabel: "Grade Code",
    nameLabel: "",
    detailsLabel: "Grade Details",
  },

  tier: {
    title: "Dependency Tier Master",
    singular: "Dependency Tier",
    codeLabel: "Tier Code",
    nameLabel: "",
    detailsLabel: "Description",
  },

  benefit: {
    title: "Benefit Master",
    singular: "Benefit",
    codeLabel: "",
    nameLabel: "Benefit Name",
    detailsLabel: "Benefit Description",
  },
};

function getErrorMessage(
  error: unknown,
): string {
  if (axios.isAxiosError(error)) {
    const responseData =
      error.response?.data as
        | {
            message?: string;
            error?: {
              message?: string;
            };
          }
        | undefined;

    return (
      responseData?.error?.message ??
      responseData?.message ??
      error.message ??
      "Something went wrong."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}

function money(
  value: number | null,
): string {
  if (value === null) {
    return "—";
  }

  return value.toLocaleString(
    "en-AE",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function categoryToRow(
  record: CategoryDto,
): MasterRow {
  return {
    id: record.categoryId,
    code: record.categoryCode,
    name: "",
    details:
      record.categoryDetails ?? "",
    minSalary: null,
    maxSalary: null,
    isActive: record.isActive,
  };
}

function designationToRow(
  record: DesignationDto,
): MasterRow {
  return {
    id: record.designationId,
    code:
      record.designationCode,
    name:
      record.designationName,
    details:
      record.designationSummary ??
      "",
    minSalary: null,
    maxSalary: null,
    isActive: record.isActive,
  };
}

function gradeToRow(
  record: GradeDto,
): MasterRow {
  return {
    id: record.gradeId,
    code: record.gradeCode,
    name: "",
    details:
      record.gradeDetails ?? "",
    minSalary:
      record.minSalary,
    maxSalary:
      record.maxSalary,
    isActive: record.isActive,
  };
}

function tierToRow(
  record: DependencyTierDto,
): MasterRow {
  return {
    id: record.tierId,
    code: record.tierCode,
    name: "",
    details:
      record.description ?? "",
    minSalary: null,
    maxSalary: null,
    isActive: record.isActive,
  };
}

function benefitToRow(
  record: BenefitDto,
): MasterRow {
  return {
    id: record.benefitId,
    code: "",
    name: record.benefitName,
    details:
      record.benefitDescription ??
      "",
    minSalary: null,
    maxSalary: null,
    isActive: record.isActive,
  };
}

function deploymentToRow(
  record: DeploymentModelDto,
): MasterRow {
  return {
    id: record.deploymentId,
    code:
      record.deploymentCode,
    name:
      record.deploymentName,
    details:
      record.workSettings ?? "",
    minSalary: null,
    maxSalary: null,
    isActive: record.isActive,
  };
}

export function SGMasterDataWorkspace({
  kind,
  embedded = false,
}: SGMasterDataWorkspaceProps) {
  const config =
    CONFIG[kind];

  const {
    setCustomCrumbs,
  } = usePageBarDispatch();

  const [
    records,
    setRecords,
  ] = useState<MasterRow[]>([]);

  const [
    ready,
    setReady,
  ] = useState(false);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    loadError,
    setLoadError,
  ] =
    useState<string | null>(
      null,
    );

  const [
    message,
    setMessage,
  ] =
    useState<string | null>(
      null,
    );

  const [
    dialogOpen,
    setDialogOpen,
  ] = useState(false);

  const [
    editingId,
    setEditingId,
  ] =
    useState<string | null>(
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
    minSalary,
    setMinSalary,
  ] = useState("");

  const [
    maxSalary,
    setMaxSalary,
  ] = useState("");

  const [
    isActive,
    setIsActive,
  ] = useState(true);

  const [
    formError,
    setFormError,
  ] =
    useState<string | null>(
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
        label: "Administration",
      },
      {
        label: "Salary & Grade",
      },
      {
        label:
          config.title,
        isCurrent: true,
      },
    ]);

    return () => {
      setCustomCrumbs(null);
    };
  }, [
    embedded,
    config.title,
    setCustomCrumbs,
  ]);

  const loadRecords =
    useCallback(
      async () => {
        setLoading(true);

        try {
          let next: MasterRow[] =
            [];

          switch (kind) {
            case "deployment": {
              const response =
                await salaryGradeApi.deploymentModels.getAll();

              next =
                response
                  .filter(
                    (item) =>
                      !item.isDeleted,
                  )
                  .map(
                    deploymentToRow,
                  );

              break;
            }

            case "category": {
              const response =
                await salaryGradeApi.categories.getAll(
                  {
                    page: 1,
                    pageSize: 100,
                  },
                );

              next =
                response.data
                  .filter(
                    (item) =>
                      !item.isDeleted,
                  )
                  .map(
                    categoryToRow,
                  );

              break;
            }

            case "designation": {
              const response =
                await salaryGradeApi.designations.getAll(
                  {
                    page: 1,
                    pageSize: 100,
                  },
                );

              next =
                response.data
                  .filter(
                    (item) =>
                      !item.isDeleted,
                  )
                  .map(
                    designationToRow,
                  );

              break;
            }

            case "grade": {
              const response =
                await salaryGradeApi.grades.getAll(
                  {
                    page: 1,
                    pageSize: 100,
                  },
                );

              next =
                response.data
                  .filter(
                    (item) =>
                      !item.isDelete,
                  )
                  .map(
                    gradeToRow,
                  );

              break;
            }

            case "tier": {
              const response =
                await salaryGradeApi.dependencyTiers.getAll(
                  {
                    page: 1,
                    pageSize: 100,
                  },
                );

              next =
                response.data
                  .filter(
                    (item) =>
                      !item.isDeleted,
                  )
                  .map(
                    tierToRow,
                  );

              break;
            }

            case "benefit": {
              const response =
                await salaryGradeApi.benefits.getAll(
                  {
                    page: 1,
                    pageSize: 100,
                  },
                );

              next =
                response.data
                  .filter(
                    (item) =>
                      !item.isDeleted,
                  )
                  .map(
                    benefitToRow,
                  );

              break;
            }
          }

          setRecords(next);
          setLoadError(null);
        } catch (cause) {
          setRecords([]);

          setLoadError(
            getErrorMessage(
              cause,
            ),
          );
        } finally {
          setReady(true);
          setLoading(false);
        }
      },
      [kind],
    );

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const columns =
    useMemo<
      ColumnDef<MasterRow>[]
    >(() => {
      const statusColumn: ColumnDef<MasterRow> =
        {
          key: "isActive",
          header: "Status",
          width: "12%",
          sortable: true,

          render: (
            _,
            row,
          ) => (
            <span
              className={
                row.isActive
                  ? "font-medium text-emerald-700"
                  : "font-medium text-muted-foreground"
              }
            >
              {row.isActive
                ? "Active"
                : "Inactive"}
            </span>
          ),
        };

      if (
        kind === "grade"
      ) {
        return [
          {
            key: "code",
            header:
              "Grade Code",
            width: "18%",
            sortable: true,

            render: (
              _,
              row,
            ) => (
              <span
                className={
                  styles.code
                }
              >
                {row.code}
              </span>
            ),
          },

          {
            key: "details",
            header:
              "Grade Details",
            width: "30%",
            sortable: true,

            render: (
              _,
              row,
            ) => (
              <p
                className={
                  styles.details
                }
              >
                {row.details ||
                  "—"}
              </p>
            ),
          },

          {
            key:
              "minSalary",
            header:
              "Minimum Salary",
            width: "20%",

            render: (
              _,
              row,
            ) => (
              <span className="tabular-nums">
                AED{" "}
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
            width: "20%",

            render: (
              _,
              row,
            ) => (
              <span className="tabular-nums">
                AED{" "}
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
        kind === "benefit"
      ) {
        return [
          {
            key: "name",
            header:
              "Benefit Name",
            width: "35%",
            sortable: true,

            render: (
              _,
              row,
            ) => (
              <p
                className={
                  styles.details
                }
              >
                {row.name}
              </p>
            ),
          },

          {
            key: "details",
            header:
              "Benefit Description",
            width: "53%",

            render: (
              _,
              row,
            ) => (
              <p
                className={
                  styles.details
                }
              >
                {row.details ||
                  "—"}
              </p>
            ),
          },

          statusColumn,
        ];
      }

      if (
        kind ===
          "designation" ||
        kind ===
          "deployment"
      ) {
        return [
          {
            key: "code",
            header:
              config.codeLabel,
            width: "20%",
            sortable: true,

            render: (
              _,
              row,
            ) => (
              <span
                className={
                  styles.code
                }
              >
                {row.code}
              </span>
            ),
          },

          {
            key: "name",
            header:
              config.nameLabel,
            width: "28%",
            sortable: true,

            render: (
              _,
              row,
            ) => (
              <p
                className={
                  styles.details
                }
              >
                {row.name}
              </p>
            ),
          },

          {
            key: "details",
            header:
              config.detailsLabel,
            width: "40%",

            render: (
              _,
              row,
            ) => (
              <p
                className={
                  styles.details
                }
              >
                {row.details ||
                  "—"}
              </p>
            ),
          },

          statusColumn,
        ];
      }

      return [
        {
          key: "code",
          header:
            config.codeLabel,
          width: "25%",
          sortable: true,

          render: (
            _,
            row,
          ) => (
            <span
              className={
                styles.code
              }
            >
              {row.code}
            </span>
          ),
        },

        {
          key: "details",
          header:
            config.detailsLabel,
          width: "63%",

          render: (
            _,
            row,
          ) => (
            <p
              className={
                styles.details
              }
            >
              {row.details ||
                "—"}
            </p>
          ),
        },

        statusColumn,
      ];
    }, [
      kind,
      config,
    ]);

  function resetForm() {
    setCode("");
    setName("");
    setDetails("");
    setMinSalary("");
    setMaxSalary("");
    setIsActive(true);
    setFormError(null);
    setDirty(false);
    setConfirmDiscard(
      false,
    );
  }

  function openAdd() {
    resetForm();

    setEditingId(null);
    setMessage(null);
    setDialogOpen(true);
  }

  function openEdit(
    record: MasterRow,
  ) {
    setEditingId(
      record.id,
    );

    setCode(
      record.code,
    );

    setName(
      record.name,
    );

    setDetails(
      record.details,
    );

    setMinSalary(
      record.minSalary ===
        null
        ? ""
        : String(
            record.minSalary,
          ),
    );

    setMaxSalary(
      record.maxSalary ===
        null
        ? ""
        : String(
            record.maxSalary,
          ),
    );

    setIsActive(
      record.isActive,
    );

    setFormError(null);
    setMessage(null);
    setDirty(false);
    setConfirmDiscard(
      false,
    );

    setDialogOpen(true);
  }

  function markChanged() {
    setDirty(true);
    setFormError(null);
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

    setDialogOpen(false);
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      saving ||
      kind ===
        "deployment"
    ) {
      return;
    }

    setFormError(null);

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
      kind !==
        "benefit" &&
      !cleanCode
    ) {
      setFormError(
        `Please enter ${config.codeLabel.toLowerCase()}.`,
      );

      return;
    }

    if (
      (kind ===
        "designation" ||
        kind ===
          "benefit") &&
      !cleanName
    ) {
      setFormError(
        `Please enter ${config.nameLabel.toLowerCase()}.`,
      );

      return;
    }

    let parsedMin:
      | number
      | null = null;

    let parsedMax:
      | number
      | null = null;

    if (
      kind === "grade"
    ) {
      if (
        !minSalary.trim() ||
        !maxSalary.trim()
      ) {
        setFormError(
          "Please enter both minimum and maximum salary.",
        );

        return;
      }

      parsedMin =
        Number(
          minSalary,
        );

      parsedMax =
        Number(
          maxSalary,
        );

      if (
        !Number.isFinite(
          parsedMin,
        ) ||
        !Number.isFinite(
          parsedMax,
        ) ||
        parsedMin < 0 ||
        parsedMax < 0
      ) {
        setFormError(
          "Salary values must be valid positive numbers.",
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

    setSaving(true);

    try {
      switch (kind) {
        case "category": {
          const payload = {
            categoryCode:
              cleanCode,

            categoryDetails:
              cleanDetails,

            isActive,
          };

          if (editingId) {
            await salaryGradeApi.categories.update(
              editingId,
              payload,
            );
          } else {
            await salaryGradeApi.categories.create(
              payload,
            );
          }

          break;
        }

        case "designation": {
          const payload = {
            designationCode:
              cleanCode,

            designationName:
              cleanName,

            designationSummary:
              cleanDetails,

            isActive,
          };

          if (editingId) {
            await salaryGradeApi.designations.update(
              editingId,
              payload,
            );
          } else {
            await salaryGradeApi.designations.create(
              payload,
            );
          }

          break;
        }

        case "grade": {
          const payload = {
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

          if (editingId) {
            await salaryGradeApi.grades.update(
              editingId,
              payload,
            );
          } else {
            await salaryGradeApi.grades.create(
              payload,
            );
          }

          break;
        }

        case "tier": {
          const payload = {
            tierCode:
              cleanCode,

            description:
              cleanDetails,

            isActive,
          };

          if (editingId) {
            await salaryGradeApi.dependencyTiers.update(
              editingId,
              payload,
            );
          } else {
            await salaryGradeApi.dependencyTiers.create(
              payload,
            );
          }

          break;
        }

        case "benefit": {
          const payload = {
            benefitName:
              cleanName,

            benefitDescription:
              cleanDetails,

            isActive,
          };

          if (editingId) {
            await salaryGradeApi.benefits.update(
              editingId,
              payload,
            );
          } else {
            await salaryGradeApi.benefits.create(
              payload,
            );
          }

          break;
        }
      }

      setMessage(
        `${config.singular} ${
          editingId
            ? "updated"
            : "created"
        } successfully.`,
      );

      setDirty(false);
      setDialogOpen(false);

      await loadRecords();
    } catch (cause) {
      setFormError(
        getErrorMessage(
          cause,
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  const available =
    ready &&
    loadError === null;

  const editable =
    available &&
    kind !==
      "deployment";

  const rowActions: RowAction<MasterRow>[] =
    editable
      ? [
          {
            label: `Edit ${config.singular}`,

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
          <h1
            className={
              styles.title
            }
          >
            {config.title}
          </h1>
        </div>

        {kind !==
          "deployment" && (
          <Button
            type="button"
            className={
              styles.primaryButton
            }
            onClick={
              openAdd
            }
            disabled={
              !editable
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

      {loadError && (
        <div
          className={
            styles.errorNotice
          }
          role="alert"
        >
          {loadError}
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

      <DataTable<MasterRow>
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
          loading ||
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
        pageSize={10}
        pageSizeOptions={[
          10,
          20,
          50,
        ]}
        emptyMessage={`No ${config.title} records found.`}
      />

      {kind !==
        "deployment" && (
        <Dialog
          open={
            dialogOpen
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
                {editingId
                  ? "EDIT"
                  : "ADD"}{" "}
                {config.singular.toUpperCase()}
              </DialogTitle>

              <DialogDescription className="sr-only">
                Complete the
                fields and save
                your changes.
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
              {kind !==
                "benefit" && (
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
              )}

              {(kind ===
                "designation" ||
                kind ===
                  "benefit") && (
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
                    {
                      config.nameLabel
                    }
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
              )}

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
                  rows={3}
                  disabled={
                    saving
                  }
                />
              </div>

              {kind ===
                "grade" && (
                <>
                  <div
                    className={
                      styles.field
                    }
                  >
                    <Label
                      htmlFor="grade-min-salary"
                      className={
                        styles.label
                      }
                    >
                      Minimum
                      Salary
                    </Label>

                    <Input
                      id="grade-min-salary"
                      type="number"
                      min="0"
                      step="0.01"
                      className={
                        styles.input
                      }
                      value={
                        minSalary
                      }
                      onChange={(
                        event,
                      ) => {
                        setMinSalary(
                          event
                            .target
                            .value,
                        );

                        markChanged();
                      }}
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
                      htmlFor="grade-max-salary"
                      className={
                        styles.label
                      }
                    >
                      Maximum
                      Salary
                    </Label>

                    <Input
                      id="grade-max-salary"
                      type="number"
                      min="0"
                      step="0.01"
                      className={
                        styles.input
                      }
                      value={
                        maxSalary
                      }
                      onChange={(
                        event,
                      ) => {
                        setMaxSalary(
                          event
                            .target
                            .value,
                        );

                        markChanged();
                      }}
                      disabled={
                        saving
                      }
                      required
                    />
                  </div>
                </>
              )}

              <div
                className={`${styles.field} flex items-center gap-3`}
              >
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

                    markChanged();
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

              {formError && (
                <div
                  className={
                    styles.formError
                  }
                  role="alert"
                >
                  {formError}
                </div>
              )}

              {confirmDiscard && (
                <div
                  className={
                    styles.discardNotice
                  }
                  role="alert"
                >
                  You have unsaved
                  changes. Discard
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
                      Keep Editing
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

                        setDialogOpen(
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
                    : editingId
                      ? "Save Changes"
                      : `Add ${config.singular}`}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}