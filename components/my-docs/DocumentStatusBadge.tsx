
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FilePlus2,
  FileQuestion,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";

import type {
  DocumentStatus,
} from "@/lib/my-docs";

type Props = {
  status: DocumentStatus;
  compact?: boolean;
};

type StatusConfig = {
  label: string;
  icon: LucideIcon;
  className: string;
};

const styles: Record<DocumentStatus, StatusConfig> = {
  verified: {
    label: "Verified",
    icon: CheckCircle2,
    className: "bg-emerald-50 text-emerald-700",
  },
  expiring: {
    label: "Expiring Soon",
    icon: Clock3,
    className: "bg-orange-50 text-orange-700",
  },
  expired: {
    label: "Expired",
    icon: AlertTriangle,
    className: "bg-red-50 text-red-700",
  },
  missing: {
    label: "Missing",
    icon: FileQuestion,
    className: "bg-rose-50 text-rose-700",
  },
  not_uploaded: {
    label: "Not Uploaded",
    icon: FilePlus2,
    className: "bg-slate-100 text-slate-600",
  },
  pending: {
    label: "Pending Review",
    icon: Clock3,
    className: "bg-blue-50 text-blue-700",
  },
  rejected: {
    label: "Rejected",
    icon: ShieldAlert,
    className: "bg-red-50 text-red-700",
  },
  unverified: {
    label: "Not Verified",
    icon: AlertCircle,
    className: "bg-slate-100 text-slate-600",
  },
};

export function DocumentStatusBadge({
  status,
  compact = false,
}: Props) {
  const config = styles[status];
  const Icon = config.icon;

  return (
    <span
      className={[
        "inline-flex w-fit items-center gap-1 rounded-full",
        "whitespace-nowrap font-semibold",
        compact
          ? "px-2 py-0.5 text-[10px]"
          : "px-3 py-1 text-xs",
        config.className,
      ].join(" ")}
    >
      <Icon className="size-3.5" />
      {config.label}
    </span>
  );
}
