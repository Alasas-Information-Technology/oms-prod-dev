import { useId, useState } from "react";
import { CloudUpload, FileCheck2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader } from "@/components/ui/loader";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { upload, failure } from "@/lib/api/vendors";
import { companyUpload } from "@/lib/vendor-portal/api";
import type { ManagedDocument } from "@/lib/vendor-portal/types";

const types = { PDF: "application/pdf", JPEG: "image/jpeg", PNG: "image/png" };

export function DocumentUpload({
  id,
  doc,
  refresh,
}: {
  id: string;
  doc: ManagedDocument;
  refresh: () => void;
}) {
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File>();
  const [dragging, drag] = useState(false);
  const [saving, busy] = useState(false);
  const [error, show] = useState("");
  const [done, complete] = useState(false);
  const rules = doc.rules;
  function changeOpen(next: boolean) {
    if (saving) return;
    setOpen(next);
    show("");
    setFile(undefined);
    drag(false);
    complete(false);
  }
  function choose(files: FileList) {
    const selected = files[0];
    setFile(undefined);
    show("");
    if (files.length !== 1) return show("Choose one file at a time.");
    if (!selected.size) return show("This file is empty. Choose another file.");
    if (!rules.fileTypes.some((t) => types[t] === selected.type))
      return show("Choose a supported file type.");
    if (selected.size > rules.maxSizeMb * 1024 * 1024)
      return show(`Choose a file no larger than ${rules.maxSizeMb} MB.`);
    setFile(selected);
  }
  return (
    <Collapsible className="contents" open={open} onOpenChange={changeOpen}>
      <div className="flex flex-wrap items-center gap-2 md:col-start-2 md:row-start-1 md:justify-end">
        <CollapsibleTrigger asChild>
          <Button
            disabled={saving}
            size="sm"
            variant={
              open
                ? "outline"
                : (doc.mandatory && doc.state === "MISSING") ||
                    doc.state === "REJECTED" ||
                    doc.state === "EXPIRED"
                  ? "default"
                  : "outline"
            }
            className="max-md:min-h-11"
            aria-label={
              open
                ? `Cancel upload for ${doc.name}`
                : `${doc.latest ? "Upload new version" : "Upload document"} for ${doc.name}`
            }
          >
            {!open && <Upload aria-hidden />}
            {open
              ? "Cancel"
              : doc.latest
                ? "Upload new version"
                : "Upload document"}
          </Button>
        </CollapsibleTrigger>
        {done && (
          <span
            role="status"
            className="text-xs text-emerald-800 dark:text-emerald-300"
          >
            Document uploaded.
          </span>
        )}
      </div>
      <CollapsibleContent className="col-span-full min-w-0">
        <form
          className="rounded-lg border border-border/80 bg-muted/20 p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!file || saving) return;
            const data = new FormData(e.currentTarget);
            const issued = String(data.get("issueDate") ?? ""),
              expires = String(data.get("expiryDate") ?? "");
            if (issued && expires && issued > expires)
              return show("Expiry must be on or after the issue date.");
            busy(true);
            show("");
            try {
              await upload(
                id,
                doc.requirementId,
                companyUpload(
                  file,
                  doc,
                  String(data.get("documentNumber") ?? ""),
                  issued,
                  expires,
                ),
              );
              setFile(undefined);
              setOpen(false);
              complete(true);
              refresh();
            } catch (err) {
              show(failure(err));
            } finally {
              busy(false);
            }
          }}
        >
          <fieldset
            disabled={saving}
            className="grid min-w-0 items-end gap-3 sm:grid-cols-2 xl:grid-cols-4"
          >
            <Label
              htmlFor={inputId}
              onDragOver={(e) => {
                e.preventDefault();
                if (!saving) drag(true);
              }}
              onDragLeave={() => drag(false)}
              onDrop={(e) => {
                e.preventDefault();
                drag(false);
                if (!saving) choose(e.dataTransfer.files);
              }}
              className={`col-span-full flex min-w-0 cursor-pointer flex-col justify-center gap-1 rounded-lg border border-dashed p-3 text-center text-sm hover:border-primary focus-within:ring-2 focus-within:ring-primary ${dragging ? "border-primary bg-primary/15" : "border-primary/60 bg-card"}`}
            >
              <Input
                id={inputId}
                type="file"
                aria-label="Choose file"
                className="sr-only"
                accept={rules.fileTypes.map((t) => types[t]).join(",")}
                onChange={(e) => {
                  if (e.target.files?.length) choose(e.target.files);
                  e.target.value = "";
                }}
              />
              {file ? (
                <>
                  <FileCheck2
                    aria-hidden
                    className="size-5 text-emerald-700 dark:text-emerald-300"
                  />
                  <bdi className="max-w-full">{file.name}</bdi>
                  <span className="text-xs font-normal">
                    {Math.ceil(file.size / 1024)} KB · Choose another file
                  </span>
                </>
              ) : (
                <>
                  <CloudUpload
                    aria-hidden
                    className="size-5 text-secondary dark:text-primary"
                  />
                  Choose a file or drop it here
                </>
              )}
              <span className="text-xs font-normal text-muted-foreground">
                {rules.fileTypes.join(", ")} · Up to {rules.maxSizeMb} MB
              </span>
            </Label>
            {rules.documentNumber !== "NONE" && (
              <Label className="grid min-w-0 gap-1 text-xs">
                Document number (optional)
                <Input name="documentNumber" inputSize="md" />
              </Label>
            )}
            {rules.issueDate !== "NONE" && (
              <Label className="grid min-w-0 gap-1 text-xs">
                Issue date (optional)
                <Input type="date" name="issueDate" inputSize="md" />
              </Label>
            )}
            {rules.expiryRule !== "NONE" && (
              <Label className="grid min-w-0 gap-1 text-xs">
                Expiry date{" "}
                {rules.expiryRule === "REQUIRED" ? "(required)" : "(optional)"}
                <Input
                  type="date"
                  name="expiryDate"
                  required={rules.expiryRule === "REQUIRED"}
                  inputSize="md"
                />
              </Label>
            )}
            <Button
              type="submit"
              disabled={!file || saving}
              className="max-md:min-h-11"
            >
              {saving && <Loader decorative size={16} />}
              {saving ? "Uploading…" : "Upload"}
            </Button>
          </fieldset>
          {error && (
            <p role="alert" className="mt-2 text-xs text-destructive">
              {error}
            </p>
          )}
        </form>
      </CollapsibleContent>
    </Collapsible>
  );
}
