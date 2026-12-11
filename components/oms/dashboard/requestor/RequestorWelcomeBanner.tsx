"use client";

import {
  CalendarDays,
  Building2,
  UserRound,
} from "lucide-react";

interface RequestorWelcomeBannerProps {
  userName: string;
  sectionName: string;
  sectionHeadName: string;
}

export function RequestorWelcomeBanner({
  userName,
  sectionName,
  sectionHeadName,
}: RequestorWelcomeBannerProps) {
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dubai",
  }).format(new Date());

  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-[#282c52] text-white">
      {/* BACKGROUND DECORATION */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-28 size-[340px] rounded-full border border-white/10"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -top-16 size-[250px] rounded-full border border-white/10"
      />

      <div className="relative flex min-h-[142px] items-center justify-between gap-4 px-5 py-4 sm:px-7">
        {/* WELCOME CONTENT */}

        <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center gap-2 text-xs text-white/70">
            <CalendarDays className="size-3.5" />

            {date}
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Welcome back, {userName}!
          </h1>

          <p className="max-w-xl text-xs text-white/75 sm:text-sm">
            Manage your section&apos;s workforce and
            requisitions.
          </p>

          {/* SECTION INFORMATION */}

          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-white/90">
              <Building2 className="size-3.5 text-white/70" />

              <span>{sectionName}</span>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-white/90">
              <UserRound className="size-3.5 text-white/70" />

              <span>
                <span className="text-white/65">
                  Section Head:
                </span>{" "}
                {sectionHeadName}
              </span>
            </div>
          </div>
        </div>

        {/* COMPUTER ILLUSTRATION */}

        <div className="hidden w-[190px] shrink-0 items-center justify-center sm:flex">
          <svg
            viewBox="0 0 120 85"
            className="h-[120px] w-full"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="65"
              cy="42"
              r="40"
              fill="#3b4169"
            />

            <rect
              x="17"
              y="15"
              width="84"
              height="57"
              rx="5"
              fill="#7896bd"
            />

            <rect
              x="22"
              y="20"
              width="74"
              height="45"
              rx="2"
              fill="#ffffff"
            />

            <rect
              x="28"
              y="26"
              width="22"
              height="32"
              rx="2"
              fill="#e1eaf8"
            />

            {[0, 1, 2].map((index) => (
              <g key={index}>
                <rect
                  x="56"
                  y={26 + index * 12}
                  width="33"
                  height="8"
                  rx="2"
                  fill="#e1eaf8"
                />

                <circle
                  cx="61"
                  cy={30 + index * 12}
                  r="2"
                  fill="#6588be"
                />

                <path
                  d={`M66 ${30 + index * 12} h18`}
                  stroke="#9fb5d3"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>
            ))}

            <path
              d="M10 72 H108 L113 78 H5 Z"
              fill="#7896bd"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}