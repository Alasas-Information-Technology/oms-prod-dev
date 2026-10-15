"use client";

import * as React from "react";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { cn } from "@/components/ui/utils";

export interface UserAvatarProps {
  name: string;
  username?: string;
  email?: string;
  avatarUrl?: string | null;

  size?:
    | 24
    | 32
    | 36
    | 40
    | 56
    | 64;

  className?: string;
}

const TINT_PALETTE = [
  "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200",
  "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200",
  "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200",
];

function getTintForString(
  value: string,
): string {
  let hash = 0;

  for (
    let index = 0;
    index <
    value.length;
    index += 1
  ) {
    hash =
      value.charCodeAt(
        index,
      ) +
      ((hash << 5) -
        hash);
  }

  const paletteIndex =
    Math.abs(
      hash,
    ) %
    TINT_PALETTE.length;

  return TINT_PALETTE[
    paletteIndex
  ];
}

function getInitials(
  name: string,
  fallback?: string,
): string {
  const cleanName =
    name.trim();

  if (!cleanName) {
    const fallbackValue =
      fallback
        ?.trim()
        .replace(
          /[^a-zA-Z0-9]/g,
          "",
        );

    return (
      fallbackValue
        ?.substring(
          0,
          2,
        )
        .toUpperCase() ||
      "U"
    );
  }

  const parts =
    cleanName
      .split(/\s+/)
      .filter(
        Boolean,
      );

  if (
    parts.length ===
    1
  ) {
    return parts[0]
      .substring(
        0,
        2,
      )
      .toUpperCase();
  }

  return `${parts[0][0]}${
    parts[
      parts.length - 1
    ][0]
  }`.toUpperCase();
}

const SIZE_CLASSES = {
  24: "size-6 text-[10px]",
  32: "size-8 text-[11px]",
  36: "size-9 text-xs",
  40: "size-10 text-xs",
  56: "size-14 text-base",
  64: "size-16 text-lg",
};

export function UserAvatar({
  name,
  username,
  email,
  avatarUrl,
  size = 32,
  className,
}: UserAvatarProps) {
  const initials =
    getInitials(
      name,
      username ||
        email,
    );

  const tint =
    getTintForString(
      email ||
        username ||
        name ||
        "user",
    );

  return (
    <Avatar
      className={cn(
        SIZE_CLASSES[
          size
        ],
        "shrink-0 border border-border/50 bg-background shadow-2xs",
        className,
      )}
    >
      {avatarUrl && (
        <AvatarImage
          src={
            avatarUrl
          }
          alt={
            name ||
            username ||
            "User"
          }
          className="object-cover"
        />
      )}

      <AvatarFallback
        className={cn(
          "select-none font-semibold tracking-tight",
          tint,
        )}
      >
        {
          initials
        }
      </AvatarFallback>
    </Avatar>
  );
}