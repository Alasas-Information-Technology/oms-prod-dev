"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Clock3,
  CirclePause,
  Info,
  UserRoundX,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { VendorDirectoryItem as Vendor } from "@/lib/vendor-portal/types";
import { accreditation } from "./accreditation";
const accreditationStyles = {
  APPROVED: { icon: BadgeCheck, tone: "success" },
  PENDING: { icon: Clock3, tone: "warning" },
  SUSPENDED: { icon: CirclePause, tone: "danger" },
} as const;

function parsePendingDocs(reason?: string | null): string[] {
  if (!reason) return [];
  const trimmed = reason.trim();
  const withoutPrefix = trimmed.replace(/^missing\s*:\s*/i, "");
  if (withoutPrefix === trimmed && !trimmed.includes(",")) {
    return [];
  }
  return withoutPrefix
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function Accreditation({
  v,
  hideReason = false,
  showPendingPopover = false,
}: {
  v: Pick<Vendor, "accreditationStatus" | "accreditationReason"> &
    Partial<Pick<Vendor, "totalMandatory" | "acceptedMandatory">> & {
      name?: string;
    };
  hideReason?: boolean;
  showPendingPopover?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { icon: Icon, tone } = accreditationStyles[v.accreditationStatus] ?? {
    icon: Clock3,
    tone: "neutral",
  };
  const label = accreditation[v.accreditationStatus] ?? v.accreditationStatus;
  const parsedDocs = parsePendingDocs(v.accreditationReason);
  const missingCount = Math.max(
    parsedDocs.length,
    Math.max(0, (v.totalMandatory ?? 0) - (v.acceptedMandatory ?? 0)),
  );

  if (
    showPendingPopover &&
    v.accreditationStatus !== "APPROVED" &&
    missingCount > 0
  ) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="inline-flex text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-full"
          >
            <Badge
              tone={tone}
              className="min-h-6 cursor-pointer gap-1.5 rounded-full border-current/25 px-2.5 font-semibold transition-opacity hover:opacity-85 [&>svg]:size-3.5"
            >
              <Icon aria-hidden />
              <span>
                {label} · {missingCount} {missingCount === 1 ? "doc" : "docs"}
              </span>
              <Info aria-hidden className="size-3.5 opacity-75" />
            </Badge>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-80 rounded-2xl border border-border bg-card p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {v.name || "Vendor"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {missingCount} pending{" "}
                {missingCount === 1 ? "document" : "documents"}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close pending documents"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>

          {parsedDocs.length > 0 ? (
            <ul className="mt-3 space-y-2.5">
              {parsedDocs.map((doc) => (
                <li
                  key={doc}
                  className="flex items-center gap-2.5 text-xs text-foreground"
                >
                  <span
                    aria-hidden
                    className="size-3 shrink-0 rounded-full border-2 border-amber-500 dark:border-amber-400"
                  />
                  <span className="leading-snug">{doc}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">
              {v.accreditationReason ||
                `${missingCount} required documents awaiting upload or review.`}
            </p>
          )}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <>
      <Badge
        tone={tone}
        className="min-h-6 gap-1.5 rounded-full border-transparent px-2.5 font-semibold [&>svg]:size-3.5"
      >
        <Icon aria-hidden />
        {label}
      </Badge>
      {!hideReason && v.accreditationReason && (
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
