import { vendorDate } from "./vendorDates";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock3,
} from "lucide-react";
import { documents } from "@/lib/api/vendors";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export function useVendorDocuments(id: string) {
  return useQuery({
    queryKey: ["vendors", id, "documents"],
    queryFn: () => documents(id),
    staleTime: 30000,
    retry: false,
  });
}

function getDaysRemaining(isoDate: string, todayIso: string): number | null {
  const target = Date.parse(isoDate);
  const today = Date.parse(todayIso);
  if (Number.isNaN(target) || Number.isNaN(today)) return null;
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

export function Compliance({
  id,
  licence,
  onOpenDocuments,
}: {
  id: string;
  licence?: string;
  onOpenDocuments?: () => void;
}) {
  const result = useVendorDocuments(id);
  if (result.isPending)
    return (
      <div className="space-y-4">
        <Skeleton
          role="status"
          aria-label="Loading compliance"
          className="h-72 rounded-2xl motion-reduce:after:animate-none"
        />
        <Skeleton className="h-36 rounded-2xl motion-reduce:after:animate-none" />
      </div>
    );
  if (result.isError)
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 text-sm"
      >
        <span>Could not load document readiness.</span>
        <Button size="sm" variant="outline" onClick={() => result.refetch()}>
          Try again
        </Button>
      </div>
    );

  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Dubai",
  }).format(new Date());
  const active = result.data.filter((d) => !d.noLongerRequired);
  const required = active.filter((d) => d.mandatory);
  const isDocAccepted = (d: (typeof required)[number]) =>
    d.latest?.reviewState === "ACCEPTED" &&
    (!d.expiryDate || d.expiryDate >= today);
  const accepted = required.filter(isDocAccepted).length;
  const missingCount = Math.max(0, required.length - accepted);
  const percent = required.length
    ? Math.round((accepted / required.length) * 100)
    : 0;

  const dates = active.flatMap((d) =>
    d.expiryDate ? [{ name: d.name, date: d.expiryDate }] : [],
  );
  if (licence) dates.push({ name: "Trade licence", date: licence });
  const upcoming = dates
    .filter((d) => d.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const expiring = active.filter((d) => d.state === "EXPIRING").length;
  const expired = active.filter((d) => d.state === "EXPIRED").length;
  const daysLeft = upcoming ? getDaysRemaining(upcoming.date, today) : null;

  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <aside aria-label="Compliance overview" className="lg:w-[300px] bg-blue-400 relative">
     <div className="flex flex-col gap-4 lg:w-[300px] lg:fixed lg:top-20 lg:right-4">
       {/* Accreditation Checklist Card */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Accreditation
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {required.length > 0
                ? `${accepted} of ${required.length} documents accepted`
                : "No mandatory documents"}
            </p>
          </div>

          {required.length > 0 && (
            <div className="relative flex size-12 shrink-0 items-center justify-center">
              <svg className="size-12 -rotate-90" viewBox="0 0 44 44">
                <circle
                  cx="22"
                  cy="22"
                  r={radius}
                  fill="none"
                  strokeWidth="3.5"
                  className="stroke-muted"
                />
                <circle
                  cx="22"
                  cy="22"
                  r={radius}
                  fill="none"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="stroke-primary transition-all duration-300"
                />
              </svg>
              <span className="absolute text-[11px] font-bold tabular-nums text-foreground">
                {percent}%
              </span>
            </div>
          )}
        </div>

        {missingCount > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden
            />
            <span className="leading-snug">
              Upload the {missingCount} missing{" "}
              {missingCount === 1 ? "document" : "documents"} below to complete
              vendor accreditation.
            </span>
          </div>
        )}

        {required.length > 0 && (
          <ul className="divide-y divide-border">
            {required.map((doc) => {
              const docAccepted = isDocAccepted(doc);
              const waitingHr = doc.state === "WAITING_FOR_HR";
              return (
                <li
                  key={doc.requirementId}
                  className="flex items-center justify-between gap-2.5 py-2.5 first:pt-1 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {docAccepted ? (
                      <CheckCircle2
                        className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden
                      />
                    ) : waitingHr ? (
                      <Clock3
                        className="size-4 shrink-0 text-amber-500 dark:text-amber-400"
                        aria-hidden
                      />
                    ) : (
                      <Circle
                        className="size-4 shrink-0 text-muted-foreground/60"
                        aria-hidden
                      />
                    )}
                    <span className="truncate text-xs font-medium text-foreground">
                      {doc.name}
                    </span>
                  </div>

                  {docAccepted ? (
                    <Badge
                      tone="success"
                      className="shrink-0 rounded-full border-transparent px-2.5 py-0.5 text-[11px] font-medium"
                    >
                      Accepted
                    </Badge>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={onOpenDocuments}
                      className="h-7 shrink-0 rounded-lg px-2.5 text-[11px] font-medium"
                    >
                      {waitingHr ? "Review" : "Upload"}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Next Expiry Card */}
      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <CalendarClock className="size-4" aria-hidden />
            </span>
            <h2 className="text-sm font-bold text-foreground">Next expiry</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {expiring > 0 && (
              <Badge tone="warning" className="rounded-full text-[11px]">
                {expiring} expiring soon
              </Badge>
            )}
            {expired > 0 && (
              <Badge tone="danger" className="rounded-full text-[11px]">
                {expired} expired
              </Badge>
            )}
            {licence && licence < today && (
              <Badge tone="danger" className="rounded-full text-[11px]">
                Licence expired
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 p-3.5">
          {upcoming ? (
            <>
              <div className="min-w-0">
                <time
                  className="block text-sm font-bold tabular-nums text-foreground"
                  dateTime={upcoming.date}
                >
                  {vendorDate(upcoming.date)}
                </time>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                  <bdi>{upcoming.name}</bdi>
                </span>
              </div>
              {daysLeft !== null && (
                <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                  {daysLeft === 0
                    ? "Today"
                    : `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`}
                </span>
              )}
            </>
          ) : (
            <p className="text-xs text-muted-foreground">
              No upcoming expiry recorded.
            </p>
          )}
        </div>
      </section>
     </div>
    </aside>
  );
}
