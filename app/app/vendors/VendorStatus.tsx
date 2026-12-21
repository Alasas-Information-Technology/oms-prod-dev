import { BadgeCheck, Clock3, CirclePause, UserRoundX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { VendorDirectoryItem as Vendor } from "@/lib/vendor-portal/types";
import { accreditation } from "./accreditation";
const accreditationStyles = {
  APPROVED: { icon: BadgeCheck, tone: "success" },
  PENDING: { icon: Clock3, tone: "warning" },
  SUSPENDED: { icon: CirclePause, tone: "danger" },
} as const;

export function Accreditation({
  v,
}: {
  v: Pick<Vendor, "accreditationStatus" | "accreditationReason">;
}) {
  const { icon: Icon, tone } = accreditationStyles[v.accreditationStatus] ?? {
    icon: Clock3,
    tone: "neutral",
  };
  return (
    <>
      <Badge
        tone={tone}
        className="min-h-6 gap-1.5 border-transparent font-semibold [&>svg]:size-3.5"
      >
        <Icon aria-hidden />
        {accreditation[v.accreditationStatus] ?? v.accreditationStatus}
      </Badge>
      {v.accreditationReason && (
        <p className="mt-1 text-xs leading-snug text-muted-foreground [overflow-wrap:anywhere]">
          {v.accreditationReason}
        </p>
      )}
    </>
  );
}

export function VendorStatus({
  v,
}: {
  v: { isActive: boolean; noAdmin?: boolean };
}) {
  return (
    <>
      <span className="flex min-h-6 items-center gap-1.5 text-xs font-semibold">
        <span
          aria-hidden
          className={
            v.isActive
              ? "size-2 rounded-full bg-emerald-600 dark:bg-emerald-400"
              : "size-2 rounded-full border-2 border-muted-foreground"
          }
        />
        {v.isActive ? "Active" : "Inactive"}
      </span>
      {v.noAdmin && (
        <p className="mt-1 flex items-start gap-1 text-xs font-medium leading-snug text-amber-800 dark:text-amber-300">
          <UserRoundX aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          No active administrator
        </p>
      )}
    </>
  );
}
