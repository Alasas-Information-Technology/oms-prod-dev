import { vendorDate } from "./vendorDates";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, FileCheck2 } from "lucide-react";
import { documents } from "@/lib/api/vendors";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export function useVendorDocuments(id: string) {
  return useQuery({
    queryKey: ["vendors", id, "documents"],
    queryFn: () => documents(id),
    staleTime: 30000,
    retry: false,
  });
}

export function Compliance({ id, licence }: { id: string; licence?: string }) {
  const result = useVendorDocuments(id);
  if (result.isPending)
    return (
      <Skeleton
        role="status"
        aria-label="Loading compliance"
        className="h-24 motion-reduce:after:animate-none"
      />
    );
  if (result.isError)
    return (
      <div role="alert" className="flex items-center gap-3 text-sm">
        Could not load document readiness.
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
  const accepted = required.filter(
    (d) =>
      d.latest?.reviewState === "ACCEPTED" &&
      (!d.expiryDate || d.expiryDate >= today),
  ).length;
  const dates = active.flatMap((d) =>
    d.expiryDate ? [{ name: d.name, date: d.expiryDate }] : [],
  );
  if (licence) dates.push({ name: "Trade licence", date: licence });
  const upcoming = dates
    .filter((d) => d.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const expiring = active.filter((d) => d.state === "EXPIRING").length;
  const expired = active.filter((d) => d.state === "EXPIRED").length;
  return (
    <section
      aria-label="Compliance overview"
      className="grid gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm sm:grid-cols-2 sm:px-6"
    >
      <div className="space-y-2 sm:pe-6">
        <h2 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
          <FileCheck2
            className="size-4 text-secondary dark:text-primary"
            aria-hidden
          />
          Required documents
          {required.length > 0 && (
            <span className="whitespace-nowrap text-xs tabular-nums md:ms-auto">
              {accepted} of {required.length} accepted
            </span>
          )}
        </h2>
        {required.length ? (
          <Progress
            aria-label="Required documents accepted"
            aria-valuetext={`${accepted} of ${required.length} accepted`}
            value={(100 * accepted) / required.length}
            className="h-1.5 bg-border motion-reduce:[&>*]:transition-none"
          />
        ) : (
          <p className="text-xs text-muted-foreground">
            No mandatory documents.
          </p>
        )}
      </div>
      <div className="min-w-0 space-y-1.5 border-t pt-3 sm:border-s sm:border-t-0 sm:ps-6 sm:pt-0">
        <h2 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
          <CalendarClock
            aria-hidden
            className="size-4 text-secondary dark:text-primary"
          />
          Next expiry
          {expiring > 0 && (
            <Badge tone="warning">{expiring} expiring soon</Badge>
          )}
          {expired > 0 && (
            <Badge tone="danger">
              {expired} expired {expired === 1 ? "document" : "documents"}
            </Badge>
          )}
          {licence && licence < today && (
            <Badge tone="danger">Trade licence expired</Badge>
          )}
        </h2>
        <p className="text-xs">
          {upcoming ? (
            <>
              <time
                className="font-semibold tabular-nums"
                dateTime={upcoming.date}
              >
                {vendorDate(upcoming.date)}
              </time>{" "}
              · <bdi>{upcoming.name}</bdi>
            </>
          ) : (
            "No upcoming expiry recorded."
          )}
        </p>
      </div>
    </section>
  );
}
