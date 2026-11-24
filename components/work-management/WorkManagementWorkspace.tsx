
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  BriefcaseBusiness,
  CheckCheck,
  Info,
  MessageCircle,
  Plus,
  RefreshCcw,
} from "lucide-react";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

import { Button } from "@/components/ui/button";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { toast } from "@/components/ui/sonner";

import { useWorkManagement } from "@/hooks/use-work-management";

import {
  formatWorkDate,
  todayWorkDate,
  validWorkDate,
  type WorkEntry,
  type WorkReviewStatus,
} from "@/lib/work-management";

import { WorkDateNavigator } from "./WorkDateNavigator";
import { WorkEntryList } from "./WorkEntryList";

type Props = {
  initialDate?: string;
};

export function WorkManagementWorkspace({
  initialDate,
}: Props) {
  const router = useRouter();

  const [selectedDate, setSelectedDate] = useState(() =>
    initialDate &&
    validWorkDate(initialDate) &&
    initialDate <= todayWorkDate()
      ? initialDate
      : todayWorkDate(),
  );

  const [deletingId, setDeletingId] = useState<
    string | null
  >(null);

  const {
    entries,
    ready,
    needsLogin,
    loading,
    error,
    remove,
    reload,
  } = useWorkManagement();

  const datesWithWork = useMemo(
    () =>
      new Set(
        entries.map((entry) => entry.date),
      ),
    [entries],
  );

  const reviewStatusByDate = useMemo<
    Record<string, WorkReviewStatus>
  >(
    () =>
      Object.fromEntries(
        entries.map((entry) => [
          entry.date,
          entry.reviewStatus,
        ]),
      ),
    [entries],
  );

  const selectedEntry = entries.find(
    (entry) => entry.date === selectedDate,
  );

  const locked =
    selectedEntry?.reviewStatus === "accepted";

  const goAdd = () =>
    router.push(
      `/app/work-management/add?date=${encodeURIComponent(
        selectedDate,
      )}`,
    );

  const goEdit = (entry: WorkEntry) =>
    router.push(
      `/app/work-management/add?date=${encodeURIComponent(
        entry.date,
      )}&editId=${encodeURIComponent(entry.id)}`,
    );

  const onDelete = async (entry: WorkEntry) => {
    if (deletingId) return;

    setDeletingId(entry.id);

    try {
      await remove(entry.id);
      toast.success("Daily work deleted.");
    } catch (reason) {
      toast.error(
        reason instanceof Error
          ? reason.message
          : "Unable to delete daily work.",
      );

      await reload();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Work Management",
            isCurrent: true,
          },
        ]}
      />

      <div className="mx-auto w-full max-w-[1200px] space-y-5 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BriefcaseBusiness className="size-6" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#252d55]">
                Work Management
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Record your completed work once per day.
              </p>
            </div>
          </div>

          <Button
            type="button"
            disabled={
              !ready ||
              Boolean(locked) ||
              Boolean(deletingId)
            }
            onClick={
              selectedEntry
                ? () => goEdit(selectedEntry)
                : goAdd
            }
          >
            <Plus className="size-4" />
            {selectedEntry ? "Edit Work" : "Add Work"}
          </Button>
        </div>

        {!ready ? (
          <Alert
            variant={
              error ? "destructive" : "default"
            }
          >
            <Info className="size-4" />

            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {needsLogin
                  ? "Please sign in to view your daily work."
                  : error ||
                    (loading
                      ? "Loading daily work from OMS..."
                      : "Loading daily work...")}
              </span>

              {error && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void reload()}
                >
                  <RefreshCcw className="size-4" />
                  Retry
                </Button>
              )}
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <WorkDateNavigator
              selectedDate={selectedDate}
              datesWithWork={datesWithWork}
              reviewStatusByDate={reviewStatusByDate}
              onChange={setSelectedDate}
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#252d55]">
                  {formatWorkDate(selectedDate)}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {locked
                    ? "Manager accepted"
                    : selectedEntry?.reviewStatus ===
                        "inquiry"
                      ? "More inquiry requested"
                      : selectedEntry
                        ? "Submitted · pending manager acceptance"
                        : "No work entered for this date"}
                </p>
              </div>

              {locked && (
                <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  <CheckCheck className="size-4" />
                  Accepted
                </span>
              )}
            </div>

            {selectedEntry?.reviewNote && (
              <Alert
                variant="info"
                className="border-blue-200 bg-blue-50 text-blue-900"
              >
                <MessageCircle className="size-4 text-blue-600" />

                <AlertTitle className="text-blue-900">
                  {selectedEntry.reviewStatus ===
                  "inquiry"
                    ? "More Inquiry Requested"
                    : "Previous Manager Inquiry"}
                </AlertTitle>

                <AlertDescription className="whitespace-pre-wrap break-words text-sm leading-6 text-blue-900">
                  <span className="font-semibold">
                    Manager's Remarks:
                  </span>{" "}
                  {selectedEntry.reviewNote}

                  {selectedEntry.reviewStatus ===
                    "inquiry" && (
                    <p className="mt-2">
                      You can edit your daily work and save
                      it again for manager review.
                    </p>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {locked && (
              <Alert
                variant="info"
                className="border-blue-200 bg-blue-50 text-blue-900"
              >
                <CheckCheck className="size-4 text-blue-600" />

                <AlertDescription className="text-blue-900">
                  This daily work has been accepted by your
                  line manager. You can view it, but you
                  cannot edit or delete it.
                </AlertDescription>
              </Alert>
            )}

            <div
              className={
                deletingId
                  ? "pointer-events-none opacity-60"
                  : ""
              }
            >
              <WorkEntryList
                entries={
                  selectedEntry
                    ? [selectedEntry]
                    : []
                }
                onAdd={goAdd}
                onEdit={goEdit}
                onDelete={(entry) => {
                  void onDelete(entry);
                }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
