
"use client";

import { Download, Plus } from "lucide-react";

type Props = {
  onExport: () => void;
  onLog: () => void;
  disabled?: boolean;
};

export function AttendanceHeader({ onExport, onLog, disabled }: Props) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={onExport}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-45"
        >
          <Download className="size-4" /> Export
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onLog}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-45"
        >
          <Plus className="size-4" /> Log Attendance
        </button>
      </div>
    </header>
  );
}
