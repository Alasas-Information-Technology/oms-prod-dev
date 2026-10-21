"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  FileSpreadsheet,
  FileUp,
  Info,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import {
  useCommitImport,
  useValidateImport,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";
import { userImportApi } from "@/lib/api/authorization";
import {
  ImportValidationResultDto,
  UserImportRowDto,
} from "@/lib/types/authorization.types";

function parseCsvLine(
  line: string,
): string[] {
  const values:
    string[] = [];

  let current =
    "";

  let insideQuotes =
    false;

  for (
    let index = 0;
    index < line.length;
    index += 1
  ) {
    const char =
      line[index];

    const next =
      line[index + 1];

    if (
      char === '"'
    ) {
      if (
        insideQuotes &&
        next === '"'
      ) {
        current += '"';
        index += 1;
      } else {
        insideQuotes =
          !insideQuotes;
      }

      continue;
    }

    if (
      char === "," &&
      !insideQuotes
    ) {
      values.push(
        current.trim(),
      );

      current = "";

      continue;
    }

    current += char;
  }

  values.push(
    current.trim(),
  );

  return values;
}

function parseCsvToRows(
  text: string,
): UserImportRowDto[] {
  const lines =
    text
      .replace(
        /\r\n/g,
        "\n",
      )
      .replace(
        /\r/g,
        "\n",
      )
      .split("\n")
      .filter(
        (line) =>
          line.trim()
            .length > 0,
      );

  if (
    lines.length <= 1
  ) {
    return [];
  }

  const headers =
    parseCsvLine(
      lines[0],
    ).map(
      (header) =>
        header.trim(),
    );

  const rows:
    UserImportRowDto[] =
    [];

  for (
    let index = 1;
    index < lines.length;
    index += 1
  ) {
    const values =
      parseCsvLine(
        lines[index],
      );

    const row: any = {
      rowNumber: index,
    };

    headers.forEach(
      (
        header,
        columnIndex,
      ) => {
        const value =
          values[
            columnIndex
          ]?.trim() ||
          "";

        if (
          header ===
          "roles"
        ) {
          row.roles =
            value
              ? value
                .split(
                  ";",
                )
                .map(
                  (
                    role,
                  ) =>
                    role.trim(),
                )
                .filter(
                  Boolean,
                )
              : [];
        } else {
          row[header] =
            value;
        }
      },
    );

    rows.push(row);
  }

  return rows;
}

export default function UserImportPage() {
  const router =
    useRouter();

  const { can } =
    usePermission();

  const fileInputRef =
    React.useRef<HTMLInputElement | null>(
      null,
    );

  const [
    csvText,
    setCsvText,
  ] = React.useState("");

  const [
    fileName,
    setFileName,
  ] =
    React.useState<string | null>(
      null,
    );

  const [
    validationResult,
    setValidationResult,
  ] =
    React.useState<ImportValidationResultDto | null>(
      null,
    );

  const validateMutation =
    useValidateImport();

  const commitMutation =
    useCommitImport();

  if (
    !can(
      "USER.IMPORT",
    )
  ) {
    return (
      <div className="mx-auto max-w-md space-y-5 p-16 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-xl border border-border/70 bg-muted/50 text-muted-foreground">
          <ShieldCheck className="size-7" />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Access restricted
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            You do not have permission to import user accounts.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() =>
            router.push(
              "/app/administration/users2",
            )
          }
        >
          Back to users
        </Button>
      </div>
    );
  }

  const handleDownloadTemplate =
    async () => {
      try {
        const blob =
          await userImportApi.downloadTemplate();

        const url =
          window.URL.createObjectURL(
            blob,
          );

        const anchor =
          document.createElement(
            "a",
          );

        anchor.href =
          url;

        anchor.download =
          "user_import_template.csv";

        document.body.appendChild(
          anchor,
        );

        anchor.click();
        anchor.remove();

        window.URL.revokeObjectURL(
          url,
        );

        toast.success(
          "CSV template downloaded.",
        );
      } catch {
        toast.error(
          "Failed to download the CSV template.",
        );
      }
    };

  const handleFileChange =
    async (
      event: React.ChangeEvent<HTMLInputElement>,
    ) => {
      const file =
        event.target
          .files?.[0];

      if (!file) {
        return;
      }

      if (
        !file.name
          .toLowerCase()
          .endsWith(
            ".csv",
          )
      ) {
        toast.error(
          "Please choose a CSV file.",
        );

        event.target.value =
          "";

        return;
      }

      try {
        const text =
          await file.text();

        setCsvText(
          text,
        );

        setFileName(
          file.name,
        );

        setValidationResult(
          null,
        );

        toast.success(
          `${file.name} loaded.`,
        );
      } catch {
        toast.error(
          "Could not read the selected CSV file.",
        );
      }
    };

  const handleValidate =
    async () => {
      if (
        !csvText.trim()
      ) {
        toast.error(
          "Upload a CSV file or paste CSV data first.",
        );

        return;
      }

      const rows =
        parseCsvToRows(
          csvText,
        );

      if (
        rows.length ===
        0
      ) {
        toast.error(
          "No data rows were found in the CSV.",
        );

        return;
      }

      if (
        rows.length >
        500
      ) {
        toast.error(
          "Maximum 500 rows are allowed per import.",
        );

        return;
      }

      try {
        const result =
          await validateMutation.mutateAsync(
            {
              rows,
            },
          );

        setValidationResult(
          result,
        );

        if (
          result.invalidRows ===
          0
        ) {
          toast.success(
            `${result.validRows} rows passed validation.`,
          );
        } else {
          toast.error(
            `${result.invalidRows} row(s) need attention.`,
          );
        }
      } catch (err: any) {
        toast.error(
          err?.response
            ?.data
            ?.message ||
          err?.message ||
          "Validation failed",
        );
      }
    };

  const handleCommit =
    async () => {
      if (
        !validationResult
          ?.importToken
      ) {
        toast.error(
          "Validate the file again before committing the import.",
        );

        return;
      }

      try {
        const result =
          await commitMutation.mutateAsync(
            {
              importToken:
                validationResult.importToken,
            },
          );

        toast.success(
          `${result.importedCount} users imported and onboarding invitations dispatched.`,
        );

        router.push(
          "/app/administration/users2",
        );
      } catch (err: any) {
        toast.error(
          err?.response
            ?.data
            ?.message ||
          err?.message ||
          "Import failed",
        );
      }
    };

  const parsedRowCount =
    React.useMemo(() => {
      if (
        !csvText.trim()
      ) {
        return 0;
      }

      return parseCsvToRows(
        csvText,
      ).length;
    }, [csvText]);

  return (
    <div className="w-full space-y-5 p-6">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label:
              "Administration",
            href: "/app/administration/settings",
          },
          {
            label:
              "Users",
            href: "/app/administration/users2",
          },
          {
            label:
              "Import Users",
            isCurrent:
              true,
          },
        ]}
      />

      <button
        type="button"
        onClick={() =>
          router.push(
            "/app/administration/users2",
          )
        }
        className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        Back to users
      </button>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FileSpreadsheet className="size-5" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Import users
            </h1>

            <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
              Validate the batch first, review any errors, then commit all valid accounts in one operation.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          onClick={
            handleDownloadTemplate
          }
          className="gap-2"
        >
          <Download className="size-4" />
          Download CSV template
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-5">
          <Card className="overflow-hidden border-border/70 shadow-2xs">
            <div className="flex items-center justify-between gap-4 border-b border-border/60 px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Phase 1
                </p>

                <h2 className="mt-0.5 text-sm font-semibold text-foreground">
                  Load your CSV file
                </h2>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  Upload the file or paste its contents below.
                </p>
              </div>

              {fileName && (
                <Badge
                  variant="outline"
                  className="max-w-[220px] truncate"
                >
                  {
                    fileName
                  }
                </Badge>
              )}
            </div>

            <CardContent className="space-y-4 p-5">
              <input
                ref={
                  fileInputRef
                }
                type="file"
                accept=".csv,text/csv"
                onChange={
                  handleFileChange
                }
                className="hidden"
              />

              <button
                type="button"
                onClick={() =>
                  fileInputRef.current?.click()
                }
                className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-8 text-center transition-colors hover:border-primary/40 hover:bg-primary/[0.03]"
              >
                <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileUp className="size-5" />
                </div>

                <p className="mt-3 text-sm font-semibold text-foreground">
                  Choose CSV file
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Maximum 500 user rows per batch
                </p>
              </button>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border/60" />
                </div>

                <div className="relative flex justify-center">
                  <span className="bg-card px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                    or paste CSV
                  </span>
                </div>
              </div>

              <textarea
                rows={10}
                value={
                  csvText
                }
                onChange={(
                  event,
                ) => {
                  setCsvText(
                    event.target
                      .value,
                  );

                  setFileName(
                    null,
                  );

                  setValidationResult(
                    null,
                  );
                }}
                placeholder="employeeId,username,email,firstName,lastName,jobTitle,departmentCode,roles,scopeCode,scopeUnitCode"
                className="w-full resize-y rounded-lg border border-input bg-card dark:bg-background p-3 font-mono text-xs leading-5 outline-none transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
              />

              <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-muted-foreground">
                  {parsedRowCount >
                    0
                    ? `${parsedRowCount} data row${parsedRowCount === 1 ? "" : "s"} detected`
                    : "No user rows loaded yet"}
                </div>

                <Button
                  onClick={
                    handleValidate
                  }
                  disabled={
                    validateMutation.isPending ||
                    !csvText.trim()
                  }
                  className="gap-2"
                >
                  <Upload className="size-4" />

                  {validateMutation.isPending
                    ? "Validating..."
                    : "Validate batch"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {validationResult && (
            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <div
                className={`h-1 ${validationResult.invalidRows ===
                    0
                    ? "bg-emerald-500"
                    : "bg-rose-500"
                  }`}
              />

              <div className="flex flex-col gap-3 border-b border-border/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${validationResult.invalidRows ===
                        0
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
                      }`}
                  >
                    {validationResult.invalidRows ===
                      0 ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <AlertCircle className="size-4" />
                    )}
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      Phase 2
                    </p>

                    <h2 className="mt-0.5 text-sm font-semibold text-foreground">
                      Validation results
                    </h2>

                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {
                        validationResult.validRows
                      }{" "}
                      valid ·{" "}
                      {
                        validationResult.invalidRows
                      }{" "}
                      invalid
                    </p>
                  </div>
                </div>

                {validationResult.importToken && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 self-start sm:self-auto"
                  >
                    <Clock3 className="size-3" />
                    Validation token ready
                  </Badge>
                )}
              </div>

              <CardContent className="space-y-4 p-5">
                {validationResult.errors.length >
                  0 && (
                    <div className="space-y-2">
                      {validationResult.errors.map(
                        (
                          error,
                          index,
                        ) => (
                          <div
                            key={`${error.rowNumber}-${error.field}-${index}`}
                            className="flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50/60 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <span>
                              <strong>
                                Row{" "}
                                {
                                  error.rowNumber
                                }
                              </strong>{" "}
                              ·{" "}
                              {
                                error.field
                              }
                              :{" "}
                              {
                                error.message
                              }
                            </span>

                            <code className="shrink-0 rounded bg-background/80 px-2 py-1 text-[10px]">
                              {
                                error.errorCode
                              }
                            </code>
                          </div>
                        ),
                      )}
                    </div>
                  )}

                {validationResult.invalidRows ===
                  0 && (
                    <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />

                        <div>
                          <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                            Batch is ready to import
                          </p>

                          <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                            All{" "}
                            {
                              validationResult.totalRows
                            }{" "}
                            rows passed validation.
                          </p>
                        </div>
                      </div>

                      <Button
                        onClick={
                          handleCommit
                        }
                        disabled={
                          commitMutation.isPending
                        }
                        className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Check className="size-4" />

                        {commitMutation.isPending
                          ? "Importing..."
                          : "Commit import"}
                      </Button>
                    </div>
                  )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4 xl:sticky xl:top-5 xl:self-start">
          <Card className="overflow-hidden border-border/70 shadow-2xs">
            <div className="border-b border-border/60 px-5 py-4">
              <h2 className="text-sm font-semibold text-foreground">
                Required CSV columns
              </h2>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Use the template for the safest format.
              </p>
            </div>

            <div className="space-y-2 p-4 text-xs">
              {[
                "employeeId",
                "username",
                "email",
                "firstName",
                "lastName",
                "jobTitle",
                "departmentCode",
                "roles",
                "scopeCode",
                "scopeUnitCode",
              ].map(
                (
                  column,
                ) => (
                  <div
                    key={
                      column
                    }
                    className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2"
                  >
                    <code className="text-foreground">
                      {
                        column
                      }
                    </code>
                  </div>
                ),
              )}
            </div>
          </Card>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 size-4 shrink-0 text-blue-700 dark:text-blue-300" />

              <div>
                <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                  Two-phase import
                </p>

                <p className="mt-1 text-xs leading-relaxed text-blue-800/80 dark:text-blue-300/80">
                  Validation does not create users. Accounts are only created after you commit a batch that has passed validation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}