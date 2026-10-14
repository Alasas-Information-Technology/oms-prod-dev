"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

export type UserStatusValue =
  | "ACTIVE"
  | "INACTIVE"
  | "LOCKED"
  | "INVITED";

interface UserLike {
  isActive?: boolean;
  isDeleted?: boolean;
  failedLoginCount?: number;
  lockedUntil?: string | null;
  status?: string;
}

export interface UserStatusBadgeProps {
  status?: UserStatusValue | string;
  user?: UserLike;
  showDot?: boolean;
  showIcon?: boolean;
  className?: string;
}

function isFutureDate(value?: string | null) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() > Date.now();
}

export function computeUserStatus(user?: UserLike): UserStatusValue {
  if (!user) return "INACTIVE";

  const explicitStatus = (user.status || "").toUpperCase();

  if (
    explicitStatus === "ACTIVE" ||
    explicitStatus === "INACTIVE" ||
    explicitStatus === "LOCKED" ||
    explicitStatus === "INVITED"
  ) {
    return explicitStatus as UserStatusValue;
  }

  if (isFutureDate(user.lockedUntil)) {
    return "LOCKED";
  }

  if (user.isActive === false || user.isDeleted) {
    return "INACTIVE";
  }

  return "ACTIVE";
}

export function resolveUserStatus(
  status?: string,
  user?: UserLike,
): UserStatusValue {
  const explicitStatus = (status || "").toUpperCase();

  if (
    explicitStatus === "ACTIVE" ||
    explicitStatus === "INACTIVE" ||
    explicitStatus === "LOCKED" ||
    explicitStatus === "INVITED"
  ) {
    return explicitStatus as UserStatusValue;
  }

  return computeUserStatus(user);
}

const STATUS_STYLES: Record<
  UserStatusValue,
  {
    dot: string;
    border: string;
    bg: string;
    text: string;
  }
> = {
  ACTIVE: {
    dot: "bg-[#16C47F] shadow-[0_0_8px_rgba(22,196,127,0.65)]",
    border: "border-[#BDEED7]",
    bg: "bg-[#F6FFFB]",
    text: "text-[#18366F]",
  },

  INACTIVE: {
    dot: "bg-[#D77C7C] shadow-[0_0_8px_rgba(215,124,124,0.55)]",
    border: "border-[#EAC2C2]",
    bg: "bg-[#FFF9F9]",
    text: "text-[#18366F]",
  },

  LOCKED: {
    dot: "bg-[#7474C1] shadow-[0_0_8px_rgba(116,116,193,0.55)]",
    border: "border-[#C9C7F4]",
    bg: "bg-[#F7F6FF]",
    text: "text-[#18366F]",
  },

  INVITED: {
    dot: "bg-[#6685D5] shadow-[0_0_8px_rgba(102,133,213,0.55)]",
    border: "border-[#C9D7F7]",
    bg: "bg-[#F7FAFF]",
    text: "text-[#18366F]",
  },
};

export function UserStatusBadge({
  status,
  user,
  showDot = true,
  className,
}: UserStatusBadgeProps) {
  const finalStatus = resolveUserStatus(status, user);
  const styles = STATUS_STYLES[finalStatus];

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.04em]",
        styles.border,
        styles.bg,
        styles.text,
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(24,54,111,0.08)]",
        className,
      )}
    >
      {showDot && (
        <span
          className={cn(
            "inline-block size-2 rounded-full",
            styles.dot,
          )}
        />
      )}
      <span>{finalStatus}</span>
    </span>
  );
}