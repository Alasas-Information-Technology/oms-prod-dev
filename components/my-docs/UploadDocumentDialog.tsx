
"use client";

import * as React from "react";
import { FileUp, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  type MyDocument,
  type UploadDocumentInput,
  MAX_LOCAL_FILE_BYTES,
} from "@/lib/my-docs";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documents: MyDocument[];
  initialTargetId: string;
  onSave: (
    input: UploadDocumentInput
  ) => Promise<boolean>;
};

export function UploadDocumentDialog({
  open,
  onOpenChange,
  documents,
  initialTargetId,
  onSave,
}: Props) {
  const [targetId, setTargetId] =
    React.useState(initialTargetId);

  const [title, setTitle] = React.useState("");
  const [file, setFile] =
    React.useState<File | null>(null);

  const [issueDate, setIssueDate] =
    React.useState("");

  const [expiryDate, setExpiryDate] =
    React.useState("");

  const [error, setError] =
    React.useState("");

  const [saving, setSaving] =
    React.useState(false);

  const fileInputRef =
    React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;

    const selected = documents.find(
      (doc) => doc.id === initialTargetId
    );

    setTargetId(initialTargetId);
    setTitle("");
    setFile(null);
    setIssueDate(selected?.issueDate ?? "");
    setExpiryDate(selected?.expiryDate ?? "");
    setError("");
    setSaving(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [open, initialTargetId, documents]);

  function changeTarget(id: string) {
    const selected = documents.find(
      (doc) => doc.id === id
    );

    setTargetId(id);
    setFile(null);
    setTitle("");
    setIssueDate(selected?.issueDate ?? "");
    setExpiryDate(selected?.expiryDate ?? "");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (!file) {
      setError("Please select a file.");
      return;
    }

    if (
      !/\.(pdf|png|jpg|jpeg|webp|docx)$/i.test(
        file.name
      )
    ) {
      setError(
        "Supported formats: PDF, PNG, JPG, WEBP and DOCX."
      );
      return;
    }

    if (file.size > MAX_LOCAL_FILE_BYTES) {
      setError(
        "Maximum file size is 1 MB."
      );
      return;
    }

    if (targetId === "new" && !title.trim()) {
      setError("Please enter a document name.");
      return;
    }

    if (
      issueDate &&
      expiryDate &&
      expiryDate < issueDate
    ) {
      setError(
        "Expiry date cannot be before issue date."
      );
      return;
    }

    setSaving(true);

    try {
      const saved = await onSave({
        targetId,
        title:
          targetId === "new"
            ? title.trim()
            : undefined,
        file,
        issueDate: issueDate || undefined,
        expiryDate: expiryDate || undefined,
      });

      if (saved) {
        onOpenChange(false);
      } else {
        setError(
          "Unable to save the document. Please try again."
        );
      }
    } catch (err) {
      console.error(err);
      setError(
        "An unexpected error occurred. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!saving) {
          onOpenChange(value);
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UploadCloud className="size-5 text-blue-600" />
            Upload Document
          </DialogTitle>

          <DialogDescription>
            Select a document category and attach
            the required file.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="my-docs-type">
              Document Type
            </Label>

            <select
              id="my-docs-type"
              disabled={saving}
              value={targetId}
              onChange={(event) =>
                changeTarget(event.target.value)
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              {documents
                .filter(
                  (doc) =>
                    !doc.id.startsWith("custom-")
                )
                .map((document) => (
                  <option
                    key={document.id}
                    value={document.id}
                  >
                    {document.title}
                  </option>
                ))}

              <option value="new">
                Other / New Document
              </option>
            </select>
          </div>

          {targetId === "new" && (
            <div className="space-y-2">
              <Label htmlFor="my-docs-title">
                Document Name
              </Label>

              <Input
                id="my-docs-title"
                disabled={saving}
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                placeholder="Enter document name"
                maxLength={100}
                required
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="my-docs-file">
              Select File
            </Label>

            <label
              htmlFor="my-docs-file"
              className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 p-6 text-center hover:bg-blue-50"
            >
              <FileUp className="size-8 text-blue-600" />

              <span className="max-w-full break-all text-sm font-semibold text-blue-700">
                {file
                  ? file.name
                  : "Choose a document"}
              </span>

              <span className="text-xs text-slate-500">
                PDF, PNG, JPG, WEBP, DOCX
              </span>

              <span className="text-xs text-slate-500">
                Maximum file size: 1 MB
              </span>
            </label>

            <input
              ref={fileInputRef}
              id="my-docs-file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.docx"
              className="sr-only"
              disabled={saving}
              onChange={(event) => {
                setFile(
                  event.target.files?.[0] ?? null
                );
                setError("");
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="my-docs-issue">
                Issue Date
              </Label>

              <Input
                id="my-docs-issue"
                type="date"
                disabled={saving}
                value={issueDate}
                onChange={(event) =>
                  setIssueDate(event.target.value)
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="my-docs-expiry">
                Expiry Date
              </Label>

              <Input
                id="my-docs-expiry"
                type="date"
                disabled={saving}
                value={expiryDate}
                onChange={(event) =>
                  setExpiryDate(event.target.value)
                }
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() =>
                onOpenChange(false)
              }
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={saving}
              className="gap-2 bg-blue-600 hover:bg-blue-700"
            >
              <UploadCloud className="size-4" />

              {saving
                ? "Saving..."
                : "Save Document"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
