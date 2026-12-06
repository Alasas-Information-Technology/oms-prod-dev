
"use client";

import * as React from "react";

import {
  Download,
  Eye,
  FileText,
  RefreshCw,
  Trash2,
} from "lucide-react";

import {
  DataTable,
  type ColumnDef,
  type RowAction,
} from "@/components/shared/DataTable";

import type { MyDocument } from "@/lib/my-docs";

import {
  formatDocDate,
  getDocumentStatus,
  hasDocumentFile,
} from "@/lib/my-docs";

import { DocumentStatusBadge } from "./DocumentStatusBadge";

type Props = {
  documents: MyDocument[];
  onView: (document: MyDocument) => void;
  onUpload: (id: string) => void;
  onDownload: (document: MyDocument) => void;
  onRemove: (document: MyDocument) => void;
};

export function DocumentsTable({
  documents,
  onView,
  onUpload,
  onDownload,
  onRemove,
}: Props) {
  const columns = React.useMemo<
    ColumnDef<MyDocument>[]
  >(
    () => [
      {
        key: "fileName",
        header: "Document Name",
        sortable: true,

        render: (_value, row) => (
          <div className="flex min-w-0 items-center gap-2">
            <FileText className="size-4 shrink-0 text-blue-600" />

            <span className="max-w-48 truncate font-medium text-slate-800">
              {row.fileName || "Not uploaded"}
            </span>
          </div>
        ),
      },
      {
        key: "category",
        header: "Document Type",
        sortable: true,
      },
      {
        key: "issueDate",
        header: "Issue Date",

        render: (_value, row) =>
          formatDocDate(row.issueDate),
      },
      {
        key: "expiryDate",
        header: "Expiry Date",

        render: (_value, row) =>
          formatDocDate(row.expiryDate),
      },
      {
        key: "verification",
        header: "Status",

        render: (_value, row) => (
          <DocumentStatusBadge
            status={getDocumentStatus(row)}
            compact
          />
        ),
      },
      {
        key: "id",
        header: "Quick Actions",

        render: (_value, row) => (
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="View document"
              aria-label={`View ${row.title}`}
              onClick={() => onView(row)}
              className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
            >
              <Eye className="size-4" />
            </button>

            <button
              type="button"
              title="Download document"
              aria-label={`Download ${row.title}`}
              disabled={!hasDocumentFile(row)}
              onClick={() => onDownload(row)}
              className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Download className="size-4" />
            </button>
          </div>
        ),
      },
    ],
    [onView, onDownload]
  );

  const rowActions = React.useMemo<
    RowAction<MyDocument>[]
  >(
    () => [
      {
        label: "View Details",
        icon: <Eye className="size-4" />,
        onClick: onView,
      },
      {
        label: "Upload / Replace",
        icon: <RefreshCw className="size-4" />,
        onClick: (row) => onUpload(row.id),
      },
      {
        label: "Remove Document",
        icon: <Trash2 className="size-4" />,
        variant: "destructive",
        onClick: onRemove,
      },
    ],
    [onView, onUpload, onRemove]
  );

  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-bold text-[#252d55]">
          All Documents
        </h2>
      </div>

      <div className="min-w-0 overflow-x-auto">
        <DataTable<MyDocument>
          columns={columns}
          data={documents}
          keyField="id"
          rowActions={rowActions}
          pageSize={5}
          pageSizeOptions={[5, 10, 20]}
          compact
          emptyMessage="No documents found."
        />
      </div>
    </section>
  );
}
