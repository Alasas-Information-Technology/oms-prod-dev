"use client";

import {
  Building2,
  UserRound,
  CalendarDays,
} from "lucide-react";

interface SectionHeadWelcomeBannerProps {
  userName: string;
  sectionName: string;
  departmentHead: string;
}

export function SectionHeadWelcomeBanner({
  userName,
  sectionName,
  departmentHead,
}: SectionHeadWelcomeBannerProps) {
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dubai",
  }).format(new Date());

  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-[#282c52] text-white">

      {/* BACKGROUND DECORATIONS */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-28 size-[340px] rounded-full border border-white/10"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -top-16 size-[250px] rounded-full border border-white/10"
      />

      {/* WELCOME CONTENT */}

      <div className="relative flex min-h-[142px] flex-col justify-center gap-2 px-5 py-5 sm:px-7">

        <div className="flex items-center gap-2 text-xs text-white/70">
          <CalendarDays className="size-3.5" />
          {date}
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
          Welcome back, {userName}!
        </h1>

        <p className="text-xs text-white/75 sm:text-sm">
          Manage your section, review approvals and
          monitor workforce performance.
        </p>

        <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">

          <div className="flex items-center gap-2 text-xs font-medium text-white/90">
            <Building2 className="size-3.5 text-white/70" />

            <span>{sectionName}</span>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-white/90">
            <UserRound className="size-3.5 text-white/70" />

            <span>
              <span className="text-white/65">
                Department Head:
              </span>{" "}
              {departmentHead}
            </span>
          </div>

        </div>

      </div>

    </section>
  );
}