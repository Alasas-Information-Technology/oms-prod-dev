"use client";

import * as React from "react";
import { useAuth } from "@/context/AuthContext";
import { useFestival } from "./FestivalProvider";
import { ChristmasBannerSnow } from "./ChristmasButtonSnow";

const dubaiDayFmt = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Dubai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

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

function getNewYearDubaiState(nowMs: number) {
  const day = dubaiDayFmt.format(new Date(nowMs));
  const year = Number(day.slice(0, 4));
  const isDec31 = day.endsWith("12-31");
  if (!isDec31) {
    return {
      isDec31: false,
      targetYear: year,
      countdown: "",
      minuteAnnouncement: "",
    };
  }
  const nextYear = year + 1;
  const midnightMs = Date.parse(`${nextYear}-01-01T00:00:00+04:00`);
  const remainingSec = Math.max(0, Math.floor((midnightMs - nowMs) / 1000));
  const hh = String(Math.floor(remainingSec / 3600)).padStart(2, "0");
  const mm = String(Math.floor((remainingSec % 3600) / 60)).padStart(2, "0");
  const ss = String(remainingSec % 60).padStart(2, "0");
  return {
    isDec31: true,
    targetYear: nextYear,
    countdown: `${hh}:${mm}:${ss} to ${nextYear} in Dubai`,
    minuteAnnouncement: `${hh}:${mm} to ${nextYear} in Dubai`,
  };
}

export function useFestivalBanner(userName: string) {
  const { user } = useAuth();
  const { festival, mode } = useFestival();
  const isActive = Boolean(festival && mode !== "off");
  const isNewYear = isActive && festival?.code === "NEW_YEAR";
  const [nowMs, setNowMs] = React.useState(() => Date.now());

  React.useEffect(() => {
    if (!isNewYear) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isNewYear]);

  return React.useMemo(() => {
    if (!isActive || !festival) {
      return {
        isFestive: false,
        code: null as string | null,
        hasPrimary: false,
        greeting: null as string | null,
        subtitle: null as string | null,
        ariaAnnouncement: null as string | null,
      };
    }

    const displayName = resolveLoggedInName(user, userName);
    const now = new Date(nowMs);
    const year = now.getFullYear();
    const nextYear = year + 1;
    const dbGreeting = festival.greeting?.trim();
    let greeting = dbGreeting ? `${dbGreeting}, ${displayName}` : `Welcome back, ${displayName}`;
    let subtitle: string | null = null;
    let ariaAnnouncement: string | null = null;

    if (festival.code === "CHRISTMAS") {
      const daysLeft = Math.max(
        1,
        Math.ceil((new Date(nextYear, 0, 1).getTime() - now.getTime()) / 86_400_000),
      );
      subtitle = `Thank you for a big year. ${daysLeft} days to ${nextYear}.`;
    } else if (festival.code === "NEW_YEAR") {
      const ny = getNewYearDubaiState(nowMs);
      if (ny.isDec31) {
        subtitle = ny.countdown;
        ariaAnnouncement = ny.minuteAnnouncement;
      } else {
        greeting = `Happy New Year, ${displayName}. Welcome to ${ny.targetYear}.`;
        subtitle = `Welcome to ${ny.targetYear}.`;
        ariaAnnouncement = `Happy New Year. Welcome to ${ny.targetYear}.`;
      }
    }

    return {
      isFestive: true,
      code: festival.code,
      hasPrimary: Boolean(festival.primaryColor),
      greeting,
      subtitle,
      ariaAnnouncement,
    };
  }, [isActive, festival, user, userName, nowMs]);
}

export function FestivalBannerBackdrop({ code }: { code: string | null }) {
  if (!code) return null;

  return (
    <>
      <div
        data-festival-decoration={`${code.toLowerCase()}-banner-art`}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl print:hidden"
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
        {code === "NEW_YEAR" && (
          <>
            <img
              src="/images/illustrations/new-year/new-year-day.avif"
              alt=""
              className="festival-banner-image absolute inset-y-0 left-0 h-full w-auto max-w-none object-left dark:hidden"
            />
            <img
              src="/images/illustrations/new-year/new-year-night.svg"
              alt=""
              className="festival-banner-image absolute inset-y-0 right-0 hidden h-full w-auto max-w-none object-right dark:block"
            />
            <div className="festival-banner-gradient absolute inset-0" />
          </>
        )}
      </div>
      {code === "CHRISTMAS" && <ChristmasBannerSnow />}
    </>
  );
}
