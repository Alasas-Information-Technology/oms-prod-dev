
"use client";

import {
  ClipboardList,
  Pencil,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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

import type {
  WorkEntry,
} from "@/lib/work-management";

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
      <Card
        surface="bordered"
        className="items-center gap-3 border-dashed bg-slate-50/50 py-10 text-center"
      >
        <ClipboardList className="size-9 text-slate-400" />

        <p className="text-sm font-semibold text-[#252d55]">
          Nothing recorded for this date
        </p>

        <p className="text-xs text-slate-500">
          Write everything you completed in one daily entry.
        </p>

        <Button
          type="button"
          size="sm"
          onClick={onAdd}
        >
          Add Work
        </Button>
      </Card>
    );
  }

  const locked =
    entry.reviewStatus === "accepted";

  return (
    <Card
      surface="bordered"
      className="gap-4 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-[#252d55]">
            Work Completed
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            {locked
              ? "Accepted · editing and deleting disabled"
              : entry.reviewStatus === "inquiry"
                ? "More inquiry · you can update and resubmit"
                : "Awaiting manager acceptance · editing and deleting allowed"}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={locked}
            onClick={() =>
              onEdit(entry)
            }
          >
            <Pencil className="size-3.5" />
            Edit
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={locked}
                className="text-rose-600"
              >
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            </AlertDialogTrigger>

            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Delete this day's work?
                </AlertDialogTitle>

                <AlertDialogDescription>
                  Your saved description for this date will be deleted.
                  You cannot undo this action.
                </AlertDialogDescription>
              </AlertDialogHeader>

              <AlertDialogFooter>
                <AlertDialogCancel>
                  Cancel
                </AlertDialogCancel>

                <AlertDialogAction
                  onClick={() =>
                    onDelete(entry)
                  }
                  className="bg-rose-600 text-white hover:bg-rose-700"
                >
                  Delete Work
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">
        {entry.details}
      </p>
    </Card>
  );
}
