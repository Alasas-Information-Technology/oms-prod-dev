import { cn } from "@/components/ui/utils";
import { RequestActualStatus } from "./request.types";

interface StatusStyle {
  pill: string;
  dot: string;
}

const STATUS_STYLES: Record<RequestActualStatus, StatusStyle> = {
  Draft: {
    pill: "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    dot: "bg-slate-400",
  },
  "Department Approval": {
    pill: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800",
    dot: "bg-amber-500",
  },
  "More Information Required": {
    pill: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800",
    dot: "bg-amber-500",
  },
  "HR Approved": {
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800",
    dot: "bg-emerald-500",
  },
  Procurement: {
    pill: "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:ring-indigo-800",
    dot: "bg-indigo-500",
  },
  "Candidate Review": {
    pill: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-800",
    dot: "bg-blue-500",
  },
  Onboarding: {
    pill: "bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:ring-purple-800",
    dot: "bg-purple-500",
  },
  "Active Engagement": {
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800",
    dot: "bg-emerald-500",
  },
  Closed: {
    pill: "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    dot: "bg-slate-400",
  },
};

interface RequestStatusBadgeProps {
  status: RequestActualStatus;
  className?: string;
}

export function RequestStatusBadge({
  status,
  className,
}: RequestStatusBadgeProps) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Draft;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
        style.pill,
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full shrink-0", style.dot)} />
      {status}
    </span>
  );
}