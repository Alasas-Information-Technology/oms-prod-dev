
import {
  AlertTriangle,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Clock3,
  Hourglass,
  ShieldCheck,
} from "lucide-react";

import type { AttendanceDisplayStatus } from "@/lib/attendance";

type Props = {
  status: AttendanceDisplayStatus;
  compact?: boolean;
};

const config = {
  present: {
    text: "Present",
    icon: CheckCircle2,
    style: "bg-emerald-50 text-emerald-700",
  },
  late: {
    text: "Late",
    icon: Clock3,
    style: "bg-amber-50 text-amber-700",
  },
  absent: {
    text: "Absent",
    icon: CalendarOff,
    style: "bg-rose-50 text-rose-700",
  },
  leave: {
    text: "On Leave",
    icon: CalendarDays,
    style: "bg-violet-50 text-violet-700",
  },
  "in-progress": {
    text: "In Progress",
    icon: Hourglass,
    style: "bg-blue-50 text-blue-700",
  },
  "missing-out": {
    text: "Missing Clock Out",
    icon: AlertTriangle,
    style: "bg-orange-50 text-orange-700",
  },
  "pending-approval": {
    text: "Pending Approval",
    icon: ShieldCheck,
    style: "bg-indigo-50 text-indigo-700",
  },
};

export function AttendanceStatusBadge({
  status,
  compact = false,
}: Props) {
  const item = config[status];
  const Icon = item.icon;

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ${item.style} ${
        compact ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
      }`}
    >
      <Icon className="size-3.5" />
      {item.text}
    </span>
  );
}
