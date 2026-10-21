
// DEMO ONLY.
// Do not enter genuine employee personal,
// passport, medical, or payroll information.

export type HrmsRow = {
  id: string;
  [key: string]: string;
};

export interface HrmsExtras {
  fields: Record<string, string>;
  lists: Record<string, HrmsRow[]>;
  reviewed: Record<string, boolean>;
}

const PREFIX = "diez-oms-hrms-demo-v3:";

export const emptyHrmsExtras = (): HrmsExtras => ({
  fields: {},
  lists: {},
  reviewed: {},
});

export function readHrmsExtras(
  id: string
): HrmsExtras {
  if (typeof window === "undefined") {
    return emptyHrmsExtras();
  }

  try {
    // Supports data created with the earlier v2 demo.
    const text =
      window.sessionStorage.getItem(PREFIX + id) ||
      window.sessionStorage.getItem(
        "diez-oms-hrms-demo-v2:" + id
      );

    if (!text) return emptyHrmsExtras();

    const parsed: unknown = JSON.parse(text);

    if (!parsed || typeof parsed !== "object") {
      return emptyHrmsExtras();
    }

    const p = parsed as Partial<HrmsExtras>;

    return {
      fields:
        p.fields && !Array.isArray(p.fields)
          ? p.fields
          : {},
      lists:
        p.lists && !Array.isArray(p.lists)
          ? p.lists
          : {},
      reviewed:
        p.reviewed && !Array.isArray(p.reviewed)
          ? p.reviewed
          : {},
    };
  } catch {
    return emptyHrmsExtras();
  }
}

export function saveHrmsExtras(
  id: string,
  data: HrmsExtras
) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  window.sessionStorage.setItem(
    PREFIX + id,
    JSON.stringify(data)
  );
}

export type DocumentStatus = "ACTIVE" | "IDLE";

export interface SessionDocument {
  id: string;
  documentType: string;
  linkedPerson: string;
  documentCode: string;
  documentNumber: string;
  status: DocumentStatus;
  issueDate: string;
  expiryDate: string;
  placeIssued: string;
  filename: string;
  file: File;
}

const documentStore =
  new Map<string, SessionDocument[]>();

const attachmentStore =
  new Map<string, File>();

// Optional Family photo / Qualification /
// Experience supporting documents.

export function putSessionAttachment(
  rowId: string,
  file: File
) {
  attachmentStore.set(rowId, file);
}

export function getSessionAttachment(
  rowId: string
): File | undefined {
  return attachmentStore.get(rowId);
}

export function removeSessionAttachment(
  rowId: string
) {
  attachmentStore.delete(rowId);
}

export function downloadSessionAttachment(
  rowId: string
) {
  const file = attachmentStore.get(rowId);

  if (!file) {
    throw new Error(
      "This attachment is no longer in this browser session."
    );
  }

  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = file.name;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  );
}

export function getSessionDocuments(
  id: string
): SessionDocument[] {
  return [...(documentStore.get(id) || [])];
}

export function addSessionDocument(
  id: string,
  doc: SessionDocument
) {
  documentStore.set(
    id,
    [...getSessionDocuments(id), doc]
  );
}

export function removeSessionDocument(
  id: string,
  docId: string
) {
  documentStore.set(
    id,
    getSessionDocuments(id).filter(
      (d) => d.id !== docId
    )
  );
}

export function downloadSessionDocument(
  doc: SessionDocument
) {
  const url = URL.createObjectURL(doc.file);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = doc.filename;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  );
}
