
"use client";

import {
  ClipboardList,
  FileText,
  Pencil,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import type { WorkEntry } from "@/lib/work-management";

type Props = {
  entries: WorkEntry[];
  onAdd: () => void;
  onEdit: (entry: WorkEntry) => void;
  onDelete: (entry: WorkEntry) => void;
};

export function WorkEntryList({
  entries,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  const entry = entries[0];

  if (!entry) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-12 text-center">
        <ClipboardList className="size-9 text-slate-400" />

        <p className="text-sm font-semibold text-[#252d55]">
          Nothing recorded for this day
        </p>

        <p className="text-xs text-slate-500">
          Write everything you worked on in a single daily entry.
        </p>

        <Button size="sm" onClick={onAdd}>
          Add Work
        </Button>
      </div>
    );
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-blue-600" />

          <h3 className="text-sm font-semibold text-[#252d55]">
            Work completed
          </h3>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => onEdit(entry)}
          >
            <Pencil className="mr-1 size-3.5" />
            Edit
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-rose-600 hover:text-rose-700"
              >
                <Trash2 className="mr-1 size-3.5" />
                Delete
              </Button>
            </AlertDialogTrigger>

            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Delete this day's work?
                </AlertDialogTitle>

                <AlertDialogDescription>
                  Everything recorded for this date will be deleted
                  from this browser. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>

              <AlertDialogFooter>
                <AlertDialogCancel>
                  Cancel
                </AlertDialogCancel>

                <AlertDialogAction
                  onClick={() => onDelete(entry)}
                  className="bg-rose-600 text-white hover:bg-rose-700"
                >
                  Delete Work
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
        {entry.details}
      </p>
    </article>
  );
}
