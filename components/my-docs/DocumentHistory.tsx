
import {
  Clock3,
  FileClock,
} from "lucide-react";

import type {
  MyDocument,
} from "@/lib/my-docs";

type Props = {
  documents: MyDocument[];
  compact?: boolean;
};

export function DocumentHistory({
  documents,
  compact = false,
}: Props) {
  const events = documents
    .flatMap((document) =>
      document.history.map((event) => ({
        ...event,
        documentName: document.title,
      }))
    )
    .sort(
      (a, b) =>
        new Date(b.at).getTime() -
        new Date(a.at).getTime()
    );

  if (!events.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
        <FileClock className="mb-3 size-8 text-slate-400" />

        <p className="text-sm font-semibold text-slate-700">
          No history available
        </p>
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? "space-y-3"
          : "rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      }
    >
      {!compact && (
        <h2 className="mb-5 text-base font-bold text-[#252d55]">
          Document Activity History
        </h2>
      )}

      <div className="space-y-3">
        {events.map((event) => (
          <div
            key={event.id}
            className="flex gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <Clock3 className="size-4" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800">
                {event.action}
              </p>

              <p className="mt-0.5 text-xs text-slate-600">
                {event.documentName}
              </p>

              {event.details && (
                <p className="mt-1 break-all text-xs text-slate-500">
                  {event.details}
                </p>
              )}

              <p className="mt-1 text-[11px] text-slate-400">
                {new Date(event.at).toLocaleString(
                  "en-GB"
                )}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
