
import type { MyDocument } from "@/lib/my-docs";
import { DocumentCard } from "./DocumentCard";

type Props = {
  documents: MyDocument[];
  selectedId: string | null;
  onView: (document: MyDocument) => void;
  onUpload: (id: string) => void;
};

export function DocumentGrid({
  documents,
  selectedId,
  onView,
  onUpload,
}: Props) {
  if (!documents.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center text-sm text-slate-500">
        No documents match your selected filters.
      </div>
    );
  }

  return (
    <section
      aria-label="Document categories"
      className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3"
    >
      {documents.map((document) => (
        <DocumentCard
          key={document.id}
          document={document}
          selected={selectedId === document.id}
          onView={onView}
          onUpload={onUpload}
        />
      ))}
    </section>
  );
}
