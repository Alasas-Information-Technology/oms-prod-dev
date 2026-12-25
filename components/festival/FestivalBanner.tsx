"use client";

import * as React from "react";
import { useAuth } from "@/context/AuthContext";
import { useFestival } from "./FestivalProvider";

function resolveLoggedInName(
  user: ReturnType<typeof useAuth>["user"],
  fallback: string,
): string {
  const full = user?.fullName?.trim();
  if (full && !full.includes("@")) return full;
  const uname = user?.username?.trim();
  if (uname) {
    const clean = uname.includes("@") ? uname.split("@")[0].split(/[._-]/)[0] : uname;
    if (clean) return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  return fallback;
}

export function useFestivalBanner(userName: string) {
  const { user } = useAuth();
  const { festival, mode } = useFestival();
  const isActive = Boolean(festival && mode !== "off");

  return React.useMemo(() => {
    if (!isActive || !festival) {
      return {
        isFestive: false,
        code: null as string | null,
        hasPrimary: false,
        greeting: null as string | null,
        subtitle: null as string | null,
      };
    }

    const displayName = resolveLoggedInName(user, userName);
    const now = new Date();
    const year = now.getFullYear();
    const nextYear = year + 1;
    const dbGreeting = festival.greeting?.trim();
    const greeting = dbGreeting ? `${dbGreeting}, ${displayName}` : `Welcome back, ${displayName}`;
    let subtitle: string | null = null;

    if (festival.code === "CHRISTMAS") {
      const daysLeft = Math.max(
        1,
        Math.ceil((new Date(nextYear, 0, 1).getTime() - now.getTime()) / 86_400_000),
      );
      subtitle = `Thank you for a big year. ${daysLeft} days to ${nextYear}.`;
    } else if (festival.code === "NEW_YEAR") {
      const isDec31 = now.getMonth() === 11 && now.getDate() === 31;
      const targetYear = isDec31 ? nextYear : year;
      subtitle = isDec31
        ? `${Math.max(1, Math.ceil((new Date(nextYear, 0, 1).getTime() - now.getTime()) / 3_600_000))} hours to ${nextYear}.`
        : `Welcome to ${targetYear}.`;
    }

    return {
      isFestive: true,
      code: festival.code,
      hasPrimary: Boolean(festival.primaryColor),
      greeting,
      subtitle,
    };
  }, [isActive, festival, user, userName]);
}

export function FestivalBannerBackdrop({ code }: { code: string | null }) {
  if (!code) return null;

  return (
    <div
      data-festival-decoration={`${code.toLowerCase()}-banner-art`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden print:hidden"
    >
      {code === "CHRISTMAS" && (
        <>
          <img
            src="/images/illustrations/christmas/christmas-day.avif"
            alt=""
            className="festival-banner-image absolute inset-y-0 left-0 h-full w-auto max-w-none object-left dark:hidden"
          />
          <img
            src="/images/illustrations/christmas/christmas-night.jpg"
            alt=""
            className="festival-banner-image absolute inset-y-0 right-0 hidden h-full w-auto max-w-none object-right dark:block"
          />
          <div className="festival-banner-gradient absolute inset-0" />
        </>
      )}
    </div>
  );
}
