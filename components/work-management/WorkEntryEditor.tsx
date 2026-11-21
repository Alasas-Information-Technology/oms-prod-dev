
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
};

export function WorkEntryEditor({
  initialDate,
}: Props) {
  const router = useRouter();

  const {
    entries,
    ready,
    needsLogin,
    save,
  } = useWorkManagement();

  const [date, setDate] = useState(
    initialDate &&
      validWorkDate(initialDate) &&
      initialDate <= todayWorkDate()
      ? initialDate
      : todayWorkDate(),
  );

  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);

  const existing = entries.find(
    (entry) => entry.date === date,
  );

  useEffect(() => {
    if (ready) {
      setDetails(existing?.details ?? "");
    }
  }, [ready, date, existing?.details]);

  const goBack = () => {
    router.push(
      `/app/work-management?date=${encodeURIComponent(date)}`,
    );
  };

  const saveDay = () => {
    if (
      !ready ||
      saving ||
      !details.trim() ||
      !validWorkDate(date) ||
      date > todayWorkDate()
    ) {
      return;
    }

    setSaving(true);

    try {
      save({ date, details });

      toast.success(
        existing
          ? "Daily work updated."
          : "Daily work saved.",
      );

      goBack();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save daily work.",
      );
    } finally {
      setSaving(false);
    }
  };

  const breadcrumbs = [
    {
      label: "Work Management",
      href: "/app/work-management",
    },
    {
      label: existing ? "Edit Work" : "Add Work",
      isCurrent: true,
    },
  ];

  return (
    <div className="min-h-full w-full bg-background pb-10">
      <PageBarBreadcrumbs crumbs={breadcrumbs} />

      <div className="mx-auto max-w-[1024px] space-y-5 px-4 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={goBack}
          >
            <ArrowLeft className="mr-1 size-4" />
            Back
          </Button>

          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BriefcaseBusiness className="size-5" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-[#252d55]">
                {existing ? "Edit Work" : "Add Work"}
              </h1>

              <p className="text-sm text-slate-500">
                Record all your work for a day in a single submission.
              </p>
            </div>
          </div>
        </div>

        {needsLogin ? (
          <Card surface="bordered">
            <CardContent className="text-sm text-slate-600">
              Please sign in before recording work.
            </CardContent>
          </Card>
        ) : !ready ? (
          <Card surface="bordered">
            <CardContent className="text-sm text-slate-500">
              Loading...
            </CardContent>
          </Card>
        ) : (
          <Card
            surface="bordered"
            className="bg-white p-5 sm:p-7"
          >
            <CardContent>
              <form
                className="space-y-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveDay();
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="work-date">
                    Work Date
                  </Label>

                  <Input
                    id="work-date"
                    type="date"
                    value={date}
                    max={todayWorkDate()}
                    onChange={(event) =>
                      setDate(event.target.value)
                    }
                    required
                    inputSize="md"
                    className="max-w-xs"
                  />

                  <p className="text-xs text-slate-500">
                    {validWorkDate(date)
                      ? formatWorkDate(date)
                      : "Choose a valid date"}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="work-details">
                    What work did you complete? *
                  </Label>

                  <p className="text-xs text-slate-500">
                    Write all the tasks you worked on today.
                    Put each task on a new line or write a short summary.
                  </p>

                  <Textarea
                    id="work-details"
                    value={details}
                    onChange={(event) =>
                      setDetails(event.target.value)
                    }
                    maxLength={12000}
                    rows={12}
                    required
                    className="min-h-[260px] resize-y text-sm leading-7"
                    placeholder="Write everything you worked on today. You can put each task on a new line."
                  />

                  <p className="text-right text-xs text-slate-400">
                    {details.length.toLocaleString()} / 12,000 characters
                  </p>
                </div>

                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5">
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
                      !details.trim() ||
                      !validWorkDate(date) ||
                      date > todayWorkDate()
                    }
                  >
                    <Check className="mr-1 size-4" />
                    {existing
                      ? "Save Changes"
                      : "Save Work"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
