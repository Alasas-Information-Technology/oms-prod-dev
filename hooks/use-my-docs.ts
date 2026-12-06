
"use client";

import { useConfirm } from "@/hooks/use-confirm";
import * as React from "react";
import { toast } from "@/components/ui/sonner";

import {
  type MyDocument,
  type DocsTab,
  type DocsKpi,
  type UploadDocumentInput,
  MAX_LOCAL_FILE_BYTES,
  createInitialDocuments,
  readLocalDocuments,
  writeLocalDocuments,
  fileToDataUrl,
  dataUrlToBlob,
  hasDocumentFile,
  isTemplateDocument,
  getDocumentStatus,
  getDocCounts,
  isActionRequired,
} from "@/lib/my-docs";

export function useMyDocs() {
  const confirm = useConfirm();
  const [documents, setDocuments] =
    React.useState<MyDocument[]>(
      createInitialDocuments
    );

  const [hydrated, setHydrated] =
    React.useState(false);

  const [selectedId, setSelectedId] =
    React.useState<string | null>(null);

  const [activeTab, setActiveTab] =
    React.useState<DocsTab>("all");

  const [kpiFilter, setKpiFilter] =
    React.useState<DocsKpi>("all");

  const [search, setSearch] =
    React.useState("");

  const [categoryFilter, setCategoryFilter] =
    React.useState("all");

  const [uploadOpen, setUploadOpen] =
    React.useState(false);

  const [uploadTargetId, setUploadTargetId] =
    React.useState("new");

  React.useEffect(() => {
    const savedDocuments = readLocalDocuments();

    setDocuments(savedDocuments);
    setHydrated(true);
  }, []);

  const selectedDocument = React.useMemo(
    () =>
      documents.find(
        (document) => document.id === selectedId
      ) ?? null,
    [documents, selectedId]
  );

  const counts = React.useMemo(
    () => getDocCounts(documents),
    [documents]
  );

  const categories = React.useMemo(
    () =>
      Array.from(
        new Set(
          documents.map(
            (document) => document.category
          )
        )
      ),
    [documents]
  );

  function persistDocuments(
    nextDocuments: MyDocument[]
  ): boolean {
    try {
      writeLocalDocuments(nextDocuments);
      setDocuments(nextDocuments);
      return true;
    } catch (error) {
      console.error(
        "Document storage failed:",
        error
      );

      toast.error(
        "Unable to save the document. Try a smaller file."
      );

      return false;
    }
  }

  const visibleDocuments = React.useMemo(() => {
    return documents.filter((document) => {
      const status = getDocumentStatus(document);

      if (
        activeTab === "expiring" &&
        status !== "expiring"
      ) {
        return false;
      }

      if (
        activeTab === "missing" &&
        !(
          document.required &&
          status === "missing"
        )
      ) {
        return false;
      }

      if (
        kpiFilter === "verified" &&
        status !== "verified"
      ) {
        return false;
      }

      if (
        kpiFilter === "expiring" &&
        status !== "expiring"
      ) {
        return false;
      }

      if (
        kpiFilter === "missing" &&
        !(
          document.required &&
          status === "missing"
        )
      ) {
        return false;
      }

      if (
        kpiFilter === "action" &&
        !isActionRequired(status)
      ) {
        return false;
      }

      if (
        categoryFilter !== "all" &&
        document.category !== categoryFilter
      ) {
        return false;
      }

      const query = search.trim().toLowerCase();

      if (!query) return true;

      return [
        document.title,
        document.category,
        document.fileName || "",
        status,
      ].some((value) =>
        value.toLowerCase().includes(query)
      );
    });
  }, [
    documents,
    activeTab,
    kpiFilter,
    categoryFilter,
    search,
  ]);

  const tableDocuments = React.useMemo(() => {
    if (
      activeTab === "all" &&
      kpiFilter === "all"
    ) {
      return visibleDocuments.filter(
        hasDocumentFile
      );
    }

    return visibleDocuments;
  }, [visibleDocuments, activeTab, kpiFilter]);

  function selectTab(tab: DocsTab) {
    setActiveTab(tab);
    setKpiFilter("all");
    setSearch("");
    setCategoryFilter("all");
  }

  function selectKpi(kpi: DocsKpi) {
    setKpiFilter(kpi);
    setActiveTab("all");
    setSearch("");
    setCategoryFilter("all");
  }

  function openUpload(targetId = "new") {
    setUploadTargetId(targetId);
    setUploadOpen(true);
  }

  async function saveUpload(
    input: UploadDocumentInput
  ): Promise<boolean> {
    if (
      input.file.size > MAX_LOCAL_FILE_BYTES
    ) {
      toast.error(
        "Maximum file size is 1 MB."
      );
      return false;
    }

    if (
      !/\.(pdf|png|jpg|jpeg|webp|docx)$/i.test(
        input.file.name
      )
    ) {
      toast.error(
        "Unsupported document format."
      );
      return false;
    }

    if (
      input.issueDate &&
      input.expiryDate &&
      input.expiryDate < input.issueDate
    ) {
      toast.error(
        "Expiry date cannot be before issue date."
      );
      return false;
    }

    try {
      const dataUrl = await fileToDataUrl(
        input.file
      );

      const now = new Date().toISOString();

      const documentId =
        input.targetId === "new"
          ? `custom-${crypto.randomUUID()}`
          : input.targetId;

      const existing = documents.find(
        (document) =>
          document.id === input.targetId
      );

      if (
        input.targetId !== "new" &&
        !existing
      ) {
        toast.error(
          "Document type was not found."
        );
        return false;
      }

      const event = {
        id: crypto.randomUUID(),
        action:
          existing && hasDocumentFile(existing)
            ? "Document replaced"
            : "Document uploaded",
        at: now,
        details: input.file.name,
      };

      let nextDocuments: MyDocument[];

      if (existing) {
        nextDocuments = documents.map(
          (document) => {
            if (
              document.id !== existing.id
            ) {
              return document;
            }

            return {
              ...document,
              fileName: input.file.name,
              fileSize: input.file.size,
              dataUrl,
              issueDate:
                input.issueDate || undefined,
              expiryDate:
                input.expiryDate || undefined,
              verification: "pending" as const,
              verifiedOn: undefined,
              history: [
                event,
                ...document.history,
              ],
            };
          }
        );
      } else {
        const newDocument: MyDocument = {
          id: documentId,
          title:
            input.title?.trim() ||
            input.file.name,
          category: "Other Documents",
          required: false,
          verification: "pending",
          fileName: input.file.name,
          fileSize: input.file.size,
          dataUrl,
          issueDate:
            input.issueDate || undefined,
          expiryDate:
            input.expiryDate || undefined,
          history: [event],
        };

        nextDocuments = [
          ...documents,
          newDocument,
        ];
      }

      const saved = persistDocuments(
        nextDocuments
      );

      if (!saved) return false;

      setSelectedId(documentId);
      setActiveTab("all");
      setKpiFilter("all");
      setSearch("");
      setCategoryFilter("all");

      toast.success(
        "Document uploaded successfully."
      );

      return true;
    } catch (error) {
      console.error(
        "Document upload failed:",
        error
      );

      toast.error(
        "Unable to upload the document."
      );

      return false;
    }
  }

  function downloadDocument(
    document: MyDocument
  ) {
    if (
      !document.dataUrl ||
      !document.fileName
    ) {
      toast.error(
        "Document file not available."
      );
      return;
    }

    try {
      const blob = dataUrlToBlob(
        document.dataUrl
      );

      const url = URL.createObjectURL(
        blob
      );

      const anchor =
        window.document.createElement("a");

      anchor.href = url;
      anchor.download = document.fileName;

      window.document.body.appendChild(
        anchor
      );

      anchor.click();
      anchor.remove();

      window.setTimeout(
        () => URL.revokeObjectURL(url),
        1000
      );
    } catch (error) {
      console.error(
        "Document download failed:",
        error
      );

      toast.error(
        "Unable to download the document."
      );
    }
  }

  function confirmRemoveDocument(document: MyDocument, anchor?: HTMLElement) {
    if (!hasDocumentFile(document)) return;
    confirm({
      title: `Remove "${document.title}"?`,
      description: "The uploaded file will be removed from My Docs.",
      confirmLabel: "Remove document",
      variant: "destructive",
      successMessage: "Document removed.",
    }, () => removeDocument(document))(anchor);
  }

  function removeDocument(document: MyDocument) {
    const event = {
      id: crypto.randomUUID(),
      action: "Document removed",
      at: new Date().toISOString(),
      details: document.fileName,
    };

    let nextDocuments: MyDocument[];

    if (isTemplateDocument(document.id)) {
      nextDocuments = documents.map(
        (item) => {
          if (
            item.id !== document.id
          ) {
            return item;
          }

          return {
            id: item.id,
            title: item.title,
            category: item.category,
            required: item.required,
            verification: "missing" as const,
            history: [
              event,
              ...item.history,
            ],
          };
        }
      );
    } else {
      nextDocuments = documents.filter(
        (item) =>
          item.id !== document.id
      );
    }

    const saved = persistDocuments(
      nextDocuments
    );

    if (!saved) return false;

    setSelectedId(null);
  }

  return {
    hydrated,
    documents,
    visibleDocuments,
    tableDocuments,
    selectedDocument,
    selectedId,
    counts,
    categories,
    activeTab,
    kpiFilter,
    search,
    categoryFilter,
    uploadOpen,
    uploadTargetId,

    setSelectedId,
    setSearch,
    setCategoryFilter,
    setUploadOpen,

    selectTab,
    selectKpi,
    openUpload,
    saveUpload,
    downloadDocument,
    removeDocument: confirmRemoveDocument,
  };
}
