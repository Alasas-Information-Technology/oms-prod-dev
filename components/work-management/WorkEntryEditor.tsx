
"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  Check,
  CheckCheck,
  MessageCircle,
  RefreshCcw,
} from "lucide-react";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { DatePickerField } from "@/components/shared/DatePickerField";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { toast } from "@/components/ui/sonner";

import { useWorkManagement } from "@/hooks/use-work-management";

import {
  formatWorkDate,
  todayWorkDate,
  validWorkDate,
} from "@/lib/work-management";

type Props = {
  initialDate?: string;
  editId?: string;
};

function parseDate(value: string): Date | undefined {
  if (!validWorkDate(value)) return undefined;

  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
}

function toDateKey(date?: Date): string {
  if (!date) return "";

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function WorkEntryEditor({
  initialDate,
  editId,
}: Props) {
  const router = useRouter();

  const {
    entries,
    ready,
    needsLogin,
    loading,
    error,
    reload,
    save,
  } = useWorkManagement();

  const [date, setDate] = useState(() =>
    initialDate &&
    validWorkDate(initialDate) &&
    initialDate <= todayWorkDate()
      ? initialDate
      : todayWorkDate(),
  );

  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);

  const loadedDraftKey = useRef<string | null>(null);

  const original = editId
    ? entries.find((entry) => entry.id === editId)
    : null;

  const existing = entries.find(
    (entry) => entry.date === date,
  );

  const current = original ?? existing;

  const locked =
    current?.reviewStatus === "accepted" ||
    existing?.reviewStatus === "accepted";

  const missingEdit =
    ready && Boolean(editId) && !original;

  useEffect(() => {
    if (!ready) return;

    if (original && date !== original.date) {
      setDate(original.date);
      return;
    }

    const draftKey =
      `${date}:${current?.id ?? "new"}:${current?.updatedAt ?? ""}`;

    if (loadedDraftKey.current !== draftKey) {
      setDetails(current?.details ?? "");
      loadedDraftKey.current = draftKey;
    }
  }, [
    ready,
    date,
    original?.id,
    original?.date,
    current?.id,
    current?.updatedAt,
    current?.details,
  ]);

  const goBack = () =>
    router.push(
      `/app/work-management?date=${encodeURIComponent(
        date || todayWorkDate(),
      )}`,
    );

  const onSave = async () => {
    if (!ready || saving || locked || missingEdit) {
      return;
    }

    if (
      !validWorkDate(date) ||
      date > todayWorkDate()
    ) {
      toast.error(
        "Choose a valid work date that is not in the future.",
      );
      return;
    }

    if (
      !details.trim() ||
      details.trim().length > 12000
    ) {
      toast.error(
        "Enter 1 to 12,000 characters describing your work.",
      );
      return;
    }

    setSaving(true);

    try {
      await save(
        { date, details },
        current?.id,
      );

      toast.success(
        current
          ? "Daily work updated and submitted for review."
          : "Daily work saved for manager review.",
      );

      goBack();
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "Unable to save daily work.";

      toast.error(message);

      if (/accepted|locked/i.test(message)) {
        await reload();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Work Management",
            href: "/app/work-management",
          },
          {
            label: current ? "Edit Work" : "Add Work",
            isCurrent: true,
          },
        ]}
      />

      <div className="mx-auto w-full max-w-[920px] space-y-5 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={goBack}
          >
            <ArrowLeft className="size-4" />
            Back
          </Button>

          <div>
            <h1 className="text-2xl font-bold text-[#252d55]">
              {current ? "Edit Work" : "Add Work"}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Write all completed tasks in one entry for
              the selected date.
            </p>
          </div>
        </div>

        {!ready ? (
          <Alert
            variant={error ? "destructive" : "default"}
          >
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {needsLogin
                  ? "Please sign in to edit work."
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
        ) : missingEdit ? (
          <Alert variant="destructive">
            <AlertDescription>
              That work entry is not available. Return to
              Work Management and select a date.
            </AlertDescription>
          </Alert>
        ) : (
          <Card
            surface="bordered"
            className="gap-5 bg-white"
          >
            {locked && (
              <Alert
                variant="info"
                className="border-blue-200 bg-blue-50 text-blue-900"
              >
                <CheckCheck className="size-4 text-blue-600" />

                <AlertDescription className="text-blue-900">
                  This day's work has been accepted.
                  Editing and deleting are no longer allowed.
                </AlertDescription>
              </Alert>
            )}

            {current?.reviewNote && (
              <Alert
                variant="info"
                className="border-blue-200 bg-blue-50 text-blue-900"
              >
                <MessageCircle className="size-4 text-blue-600" />

                <AlertTitle className="text-blue-900">
                  {current.reviewStatus === "inquiry"
                    ? "More Inquiry Requested"
                    : "Previous Manager Inquiry"}
                </AlertTitle>

                <AlertDescription className="whitespace-pre-wrap break-words text-sm leading-6 text-blue-900">
                  <span className="font-semibold">
                    Manager's Remarks:
                  </span>{" "}
                  {current.reviewNote}
                </AlertDescription>
              </Alert>
            )}

            <form
              className="space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                void onSave();
              }}
            >
              <div className="max-w-[320px] space-y-1">
                <DatePickerField
                  label="Work Date"
                  placeholder="Select date"
                  dateFormat="dd/MM/yyyy"
                  value={parseDate(date)}
                  maxDate={parseDate(todayWorkDate())}
                  disabled={
                    Boolean(original) || Boolean(locked)
                  }
                  onChange={(value) =>
                    setDate(toDateKey(value))
                  }
                />

                <p className="text-xs text-slate-500">
                  {validWorkDate(date)
                    ? formatWorkDate(date)
                    : "Choose a date"}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="daily-work-description">
                  What work did you complete? *
                </Label>

                <p className="text-xs text-slate-500">
                  Write everything completed on that date,
                  one task per line if needed.
                </p>

                <Textarea
                  id="daily-work-description"
                  value={details}
                  onChange={(event) =>
                    setDetails(event.target.value)
                  }
                  rows={12}
                  maxLength={12000}
                  disabled={Boolean(locked) || saving}
                  required
                  placeholder="Describe the work you completed today..."
                  className="min-h-[250px] resize-y text-sm leading-7"
                />

                <p className="text-right text-xs text-slate-400">
                  {details.length.toLocaleString()} / 12,000
                  characters
                </p>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={goBack}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={
                    saving ||
                    Boolean(locked) ||
                    !validWorkDate(date) ||
                    date > todayWorkDate() ||
                    !details.trim()
                  }
                >
                  <Check className="size-4" />

                  {saving
                    ? "Saving..."
                    : current
                      ? "Save Changes"
                      : "Save Work"}
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
