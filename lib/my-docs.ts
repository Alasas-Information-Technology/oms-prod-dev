
export type VerificationStatus =
  | "verified"
  | "pending"
  | "unverified"
  | "rejected"
  | "missing";

export type DocumentStatus =
  | VerificationStatus
  | "expired"
  | "expiring"
  | "not_uploaded";

export type DocsTab =
  | "all"
  | "compliance"
  | "expiring"
  | "missing"
  | "history";

export type DocsKpi =
  | "all"
  | "verified"
  | "expiring"
  | "action"
  | "missing";

export type DocumentEvent = {
  id: string;
  action: string;
  at: string;
  details?: string;
};

export type MyDocument = {
  [key: string]: unknown;
  id: string;
  title: string;
  category: string;
  required: boolean;
  verification: VerificationStatus;
  fileName?: string;
  dataUrl?: string;
  fileSize?: number;
  issueDate?: string;
  expiryDate?: string;
  verifiedOn?: string;
  history: DocumentEvent[];
};

export type UploadDocumentInput = {
  targetId: string;
  title?: string;
  file: File;
  issueDate?: string;
  expiryDate?: string;
};

export const MY_DOCS_STORAGE_KEY =
  "diez-oms-my-docs-local-v1";

export const MAX_LOCAL_FILE_BYTES = 1024 * 1024;

// =====================================================
// DOCUMENT TEMPLATE TYPE
// =====================================================

type DocumentTemplate = Pick<
  MyDocument,
  | "id"
  | "title"
  | "category"
  | "required"
  | "verification"
>;

// =====================================================
// DOCUMENT TEMPLATES
// Required and optional documents are separate.
// =====================================================

const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: "emirates-id",
    title: "Emirates ID",
    category: "Emirates ID",
    required: true,
    verification: "missing",
  },
  {
    id: "visa",
    title: "Visa / Residence Permit",
    category: "Visa / Residence Permit",
    required: true,
    verification: "missing",
  },
  {
    id: "passport",
    title: "Passport",
    category: "Passport",
    required: true,
    verification: "missing",
  },
  {
    id: "contract",
    title: "Employment Contract",
    category: "Employment Contract",
    required: true,
    verification: "missing",
  },
  {
    id: "education",
    title: "Educational Certificate",
    category: "Educational Certificate",
    required: false,
    verification: "missing",
  },
  {
    id: "insurance",
    title: "Health Insurance",
    category: "Health Insurance",
    required: true,
    verification: "missing",
  },
  {
    id: "professional",
    title: "Professional Certificate",
    category: "Professional Certificate",
    required: false,
    verification: "missing",
  },
  {
    id: "other",
    title: "Other Documents",
    category: "Other Documents",
    required: false,
    verification: "missing",
  },
];

// =====================================================
// CREATE INITIAL DOCUMENT SLOTS
// =====================================================

export function createInitialDocuments(): MyDocument[] {
  return DOCUMENT_TEMPLATES.map(
    (item): MyDocument => ({
      ...item,
      history: [],
    })
  );
}

// =====================================================
// CHECK TEMPLATE
// =====================================================

export function isTemplateDocument(
  id: string
): boolean {
  return DOCUMENT_TEMPLATES.some(
    (document) => document.id === id
  );
}

// =====================================================
// CHECK SAVED FILE
// =====================================================

export function hasDocumentFile(
  document: MyDocument
): boolean {
  return Boolean(
    document.dataUrl &&
    document.fileName
  );
}

// =====================================================
// DATE UTILITIES
// =====================================================

export function daysRemaining(
  expiryDate?: string,
  now = new Date()
): number | null {
  if (!expiryDate) return null;

  const [year, month, day] = expiryDate
    .split("-")
    .map(Number);

  if (!year || !month || !day) {
    return null;
  }

  const expiry = Date.UTC(
    year,
    month - 1,
    day
  );

  const today = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  return Math.round(
    (expiry - today) / 86400000
  );
}

export function formatDocDate(
  value?: string
): string {
  if (!value) return "Not applicable";

  const [year, month, day] = value
    .split("-")
    .map(Number);

  if (!year || !month || !day) {
    return "Not applicable";
  }

  return new Date(
    Date.UTC(year, month - 1, day)
  ).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// =====================================================
// DOCUMENT STATUS
// Mandatory without file = Missing
// Optional without file = Not Uploaded
// =====================================================

export function getDocumentStatus(
  document: MyDocument,
  now = new Date()
): DocumentStatus {

  // FIX: Different status for optional documents.
  if (!hasDocumentFile(document)) {
    return document.required
      ? "missing"
      : "not_uploaded";
  }

  if (document.verification === "rejected") {
    return "rejected";
  }

  const days = daysRemaining(
    document.expiryDate,
    now
  );

  if (days !== null && days < 0) {
    return "expired";
  }

  if (document.verification === "pending") {
    return "pending";
  }

  if (document.verification === "unverified") {
    return "unverified";
  }

  if (days !== null && days <= 90) {
    return "expiring";
  }

  return "verified";
}

// =====================================================
// ACTION REQUIRED
// =====================================================

export function isActionRequired(
  status: DocumentStatus
): boolean {
  return [
    "expired",
    "rejected",
    "unverified",
  ].includes(status);
}

// =====================================================
// KPI COUNTS
// Missing = mandatory documents without a saved file.
// Total = actual uploaded documents.
// =====================================================

export function getDocCounts(
  documents: MyDocument[]
) {
  const uploaded = documents.filter(
    hasDocumentFile
  );

  const statuses = uploaded.map(
    (document) => getDocumentStatus(document)
  );

  return {
    all: uploaded.length,

    verified: statuses.filter(
      (status) => status === "verified"
    ).length,

    expiring: statuses.filter(
      (status) => status === "expiring"
    ).length,

    action: statuses.filter(
      isActionRequired
    ).length,

    missing: documents.filter(
      (document) =>
        document.required &&
        getDocumentStatus(document) === "missing"
    ).length,

    pending: statuses.filter(
      (status) => status === "pending"
    ).length,
  };
}

// =====================================================
// READ FROM LOCAL STORAGE
// =====================================================

export function readLocalDocuments(): MyDocument[] {
  const initial = createInitialDocuments();

  if (typeof window === "undefined") {
    return initial;
  }

  try {
    const raw = window.localStorage.getItem(
      MY_DOCS_STORAGE_KEY
    );

    if (!raw) return initial;

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return initial;
    }

    const saved = parsed.filter(
      (item): item is MyDocument =>
        item !== null &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.category === "string" &&
        Array.isArray(item.history) &&
        (
          item.dataUrl === undefined ||
          (
            typeof item.dataUrl === "string" &&
            item.dataUrl.startsWith("data:")
          )
        )
    );

    const mergedTemplates: MyDocument[] =
      initial.map(
        (template): MyDocument => {
          const existing = saved.find(
            (item) => item.id === template.id
          );

          if (!existing) {
            return template;
          }

          return {
            ...template,
            ...existing,
            title: template.title,
            category: template.category,
            required: template.required,
          };
        }
      );

    const customDocuments = saved.filter(
      (document) =>
        !isTemplateDocument(document.id)
    );

    return [
      ...mergedTemplates,
      ...customDocuments,
    ];
  } catch (error) {
    console.error(
      "Failed to load local documents:",
      error
    );

    return initial;
  }
}

// =====================================================
// WRITE TO LOCAL STORAGE
// =====================================================

export function writeLocalDocuments(
  documents: MyDocument[]
): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    MY_DOCS_STORAGE_KEY,
    JSON.stringify(documents)
  );
}

// =====================================================
// FILE TO DATA URL
// =====================================================

export function fileToDataUrl(
  file: File
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Unable to read file."));
      }
    };

    reader.onerror = () => {
      reject(new Error("Unable to read file."));
    };

    reader.readAsDataURL(file);
  });
}

// =====================================================
// DATA URL TO BLOB
// =====================================================

export function dataUrlToBlob(
  dataUrl: string
): Blob {
  const commaIndex = dataUrl.indexOf(",");

  if (commaIndex < 0) {
    throw new Error("Invalid saved file.");
  }

  const header = dataUrl.slice(
    0,
    commaIndex
  );

  const content = dataUrl.slice(
    commaIndex + 1
  );

  const mimeType =
    header.match(
      /^data:([^;]+);base64$/i
    )?.[1] ||
    "application/octet-stream";

  const decoded = window.atob(content);

  const bytes = new Uint8Array(
    decoded.length
  );

  for (
    let index = 0;
    index < decoded.length;
    index++
  ) {
    bytes[index] = decoded.charCodeAt(index);
  }

  return new Blob(
    [bytes],
    {
      type: mimeType,
    }
  );
}
