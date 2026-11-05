
"use client";

import {
  FolderOpen,
  UploadCloud,
} from "lucide-react";

import {
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";

import { useMyDocs } from "@/hooks/use-my-docs";

import { MyDocsKpiSection } from "./MyDocsKpiSection";
import { MyDocsTabs } from "./MyDocsTabs";
import { DocumentToolbar } from "./DocumentToolbar";
import { DocumentGrid } from "./DocumentGrid";
import { DocumentsTable } from "./DocumentsTable";
import { DocumentPreviewPanel } from "./DocumentPreviewPanel";
import { DocumentHistory } from "./DocumentHistory";
import { UploadDocumentDialog } from "./UploadDocumentDialog";

export function MyDocsWorkspace() {
  const docs = useMyDocs();

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "My Docs",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full min-w-0 space-y-5 px-4 py-5 sm:px-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <FolderOpen className="mt-1 size-7 shrink-0 text-blue-700" />

            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-[#252d55]">
                My Docs
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Upload, manage, and keep track of your
                personal, employment and compliance
                documents.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!docs.hydrated}
            onClick={() => docs.openUpload()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            <UploadCloud className="size-4" />
            Upload Document
          </button>
        </header>

        {!docs.hydrated ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading documents...
          </div>
        ) : (
          <>
            <MyDocsKpiSection
              counts={docs.counts}
              active={docs.kpiFilter}
              onSelect={docs.selectKpi}
            />

            <MyDocsTabs
              value={docs.activeTab}
              onChange={docs.selectTab}
              counts={docs.counts}
            >
              {docs.activeTab === "history" ? (
                <DocumentHistory
                  documents={docs.documents}
                />
              ) : (
                <div
                  className={[
                    "grid min-w-0 grid-cols-1 items-start gap-4",
                    docs.selectedDocument
                      ? "xl:grid-cols-[minmax(0,1fr)_340px]"
                      : "",
                  ].join(" ")}
                >
                  <main className="min-w-0 space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                      <DocumentToolbar
                        search={docs.search}
                        onSearchChange={docs.setSearch}
                        category={docs.categoryFilter}
                        onCategoryChange={
                          docs.setCategoryFilter
                        }
                        categories={docs.categories}
                      />
                    </div>

                    <DocumentGrid
                      documents={docs.visibleDocuments}
                      selectedId={docs.selectedId}
                      onView={(document) =>
                        docs.setSelectedId(document.id)
                      }
                      onUpload={docs.openUpload}
                    />

                    <DocumentsTable
                      documents={docs.tableDocuments}
                      onView={(document) =>
                        docs.setSelectedId(document.id)
                      }
                      onUpload={docs.openUpload}
                      onDownload={docs.downloadDocument}
                      onRemove={docs.removeDocument}
                    />
                  </main>

                  {docs.selectedDocument && (
                    <DocumentPreviewPanel
                      document={docs.selectedDocument}
                      onClose={() =>
                        docs.setSelectedId(null)
                      }
                      onReplace={docs.openUpload}
                      onDownload={
                        docs.downloadDocument
                      }
                      onRemove={docs.removeDocument}
                    />
                  )}
                </div>
              )}
            </MyDocsTabs>
          </>
        )}
      </div>

      <UploadDocumentDialog
        open={docs.uploadOpen}
        onOpenChange={docs.setUploadOpen}
        documents={docs.documents}
        initialTargetId={docs.uploadTargetId}
        onSave={docs.saveUpload}
      />
    </div>
  );
}
