
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { toast } from "@/components/ui/sonner";
import { useWorkManagement } from "@/hooks/use-work-management";
import {
  formatWorkDate,
  todayWorkDate,
  validWorkDate,
  type WorkEntry,
} from "@/lib/work-management";
import { WorkDateNavigator } from "./WorkDateNavigator";
import { WorkEntryList } from "./WorkEntryList";

const CRUMBS = [
  { label: "Work Management", isCurrent: true },
];

type Props = {
  initialDate?: string;
};

export function WorkManagementWorkspace({
  initialDate,
}: Props) {
  const router = useRouter();

  const [selectedDate, setSelectedDate] = useState(
    initialDate &&
      validWorkDate(initialDate) &&
      initialDate <= todayWorkDate()
      ? initialDate
      : todayWorkDate(),
  );

  const {
    entries,
    ready,
    needsLogin,
    remove,
  } = useWorkManagement();

  const recordedDates = useMemo(
    () => new Set(entries.map((entry) => entry.date)),
    [entries],
  );

  const selectedEntry = entries.find(
    (entry) => entry.date === selectedDate,
  );

  const openWorkPage = () => {
    router.push(
      `/app/work-management/add?date=${encodeURIComponent(
        selectedDate,
      )}`,
    );
  };

  const deleteEntry = (entry: WorkEntry) => {
    try {
      remove(entry.id);
      toast.success("Work record deleted.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete the work record.",
      );
    }
  };

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">
      <PageBarBreadcrumbs crumbs={CRUMBS} />

      <div className="space-y-5 px-4 py-5 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BriefcaseBusiness className="size-6" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#252d55]">
                Work Management
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Record all the work you completed each day in one place.
              </p>
            </div>
          </div>

          <Button onClick={openWorkPage} disabled={!ready}>
            {selectedEntry ? (
              <Pencil className="mr-2 size-4" />
            ) : (
              <Plus className="mr-2 size-4" />
            )}
            {selectedEntry ? "Edit Work" : "Add Work"}
          </Button>
        </header>

        {needsLogin ? (
          <Card surface="bordered">
            <CardContent className="text-sm text-slate-600">
              Please sign in to view your work history.
            </CardContent>
          </Card>
        ) : !ready ? (
          <Card surface="bordered">
            <CardContent className="text-sm text-slate-500">
              Loading your work...
            </CardContent>
          </Card>
        ) : (
          <Card
            surface="bordered"
            className="gap-5 bg-white p-4 sm:p-6"
          >
            <CardHeader>
              <CardTitle className="text-lg text-[#252d55]">
                My Work History
              </CardTitle>

              <CardDescription>
                Choose a date to read or update your daily work.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <WorkDateNavigator
                selectedDate={selectedDate}
                datesWithWork={recordedDates}
                onChange={setSelectedDate}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <div>
                  <h2 className="text-base font-semibold text-[#252d55]">
                    {formatWorkDate(selectedDate)}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {selectedEntry
                      ? "Daily work recorded"
                      : "No work recorded for this date"}
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={openWorkPage}
                >
                  {selectedEntry ? (
                    <Pencil className="mr-1 size-4" />
                  ) : (
                    <Plus className="mr-1 size-4" />
                  )}

                  {selectedEntry
                    ? "Edit This Day"
                    : "Add Work for This Date"}
                </Button>
              </div>

              <WorkEntryList
                entries={selectedEntry ? [selectedEntry] : []}
                onAdd={openWorkPage}
                onEdit={openWorkPage}
                onDelete={deleteEntry}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
