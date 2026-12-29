"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  CalendarDays,
  ClipboardCheck,
  CheckCheck,
} from "lucide-react";

import {
  HR_PROFILE,
  type HRPendingSummary,
} from "@/lib/fixtures/hr-dashboard.fixtures";
import {
  FestivalBannerBackdrop,
  useFestivalBanner,
} from "@/components/festival/FestivalBanner";

interface HRWelcomeBannerProps {
  summary: HRPendingSummary;
  profile?: typeof HR_PROFILE;
}

export function HRWelcomeBanner({
  summary,
  profile = HR_PROFILE,
}: HRWelcomeBannerProps) {
  const [date, setDate] = useState("");

  useEffect(() => {
    setDate(
      new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Dubai",
      }).format(new Date()),
    );
  }, []);

  const fest = useFestivalBanner(profile.userName);
  const greeting =
    fest.greeting ?? `Welcome back, ${profile.userName}`;

  const StatusIcon =
    summary.total > 0
      ? ClipboardCheck
      : CheckCheck;

  const facts = [
    {
      label: "Organization",
      value: profile.organization,
    },
    {
      label: "Department",
      value: profile.department,
    },
    {
      label: "Role",
      value: profile.role,
    },
  ];

  const waitingSegments = [
    {
      label: "0–1 day",
      value: summary.waitingZeroToOne,
      color: "#8ed1cf",
    },
    {
      label: "2 days",
      value: summary.waitingTwoDays,
      color: "#d6a34d",
    },
    {
      label: "3+ days",
      value: summary.waitingThreePlus,
      color: "#c66c6c",
    },
  ];

  return (
    <section
      className={`relative isolate rounded-2xl bg-secondary text-white ${
        fest.hasPrimary ? "festival-welcome-banner" : ""
      }`}
    >
      {fest.isFestive ? (
        <FestivalBannerBackdrop code={fest.code} />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="banner-glow pointer-events-none absolute inset-0 origin-top-left bg-[radial-gradient(120%_130%_at_0%_0%,rgba(111,201,200,0.22),transparent_58%)]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 size-[320px] rounded-full border border-white/10"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 size-[210px] rounded-full border border-white/10"
          />
        </>
      )}

      <div className="relative px-5 py-5 sm:px-7 sm:py-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

          {/* GREETING */}

          <div className="min-w-0">

            <p
              className="banner-rise flex items-center gap-2 text-xs font-medium text-white/80"
              style={{
                animationDelay: "60ms",
              }}
            >
              <CalendarDays
                className="size-4 shrink-0"
                aria-hidden="true"
              />

              {date || "Dubai, UAE"}
            </p>

            <div
              className="banner-rise"
              style={{
                animationDelay: "100ms",
              }}
            >
              <h2 className="mt-2 text-2xl font-bold tracking-tight !text-white sm:text-[1.75rem]">

                <span
                  key={greeting}
                  className="banner-swap inline-block"
                >
                  {greeting}
                </span>

              </h2>
            </div>

            <p
              className="banner-rise mt-1.5 text-sm leading-5 text-white/85"
              style={{
                animationDelay: "150ms",
              }}
            >
              {fest.subtitle ?? (
                <>
                  Manage workforce requirements,
                  requisitions and HR decisions.
                </>
              )}
            </p>

          </div>

          {/* APPROVAL STATUS */}

          <div
            className="festival-status-card banner-rise flex shrink-0 items-center gap-3 rounded-xl border border-white/20 bg-white/[0.07] px-3.5 py-3"
            style={{
              animationDelay: "200ms",
            }}
          >

            <div className="banner-icon-settle flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10">

              <StatusIcon
                className="size-5 text-[#8ed1cf]"
                strokeWidth={1.8}
              />

            </div>

            <div className="min-w-0">

              <p className="text-xs text-white/80">
                Awaiting your decision
              </p>

              <p className="banner-swap mt-0.5 text-base font-semibold !text-white tabular-nums">

                {summary.total > 0
                  ? `${summary.total} Requisitions`
                  : "All caught up"}

              </p>

              <p
                className={`mt-0.5 text-xs ${
                  summary.pastSLA > 0
                    ? "text-[#f1d39b]"
                    : "text-white/80"
                }`}
              >
                {summary.pastSLA > 0
                  ? `${summary.pastSLA} past review SLA`
                  : "No overdue approvals"}
              </p>

            </div>

          </div>

        </div>

        {/* BOTTOM ROW */}

        <div className="mt-5 flex flex-col gap-4 border-t border-white/15 pt-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">

          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 sm:gap-x-9">

            {facts.map((fact, index) => (
              <div
                key={fact.label}
                className="banner-rise min-w-0"
                style={{
                  animationDelay: `${
                    250 + index * 40
                  }ms`,
                }}
              >

                <dt className="text-xs font-medium text-white/70">
                  {fact.label}
                </dt>

                <dd className="banner-swap mt-1 text-sm font-semibold !text-white">
                  {fact.value}
                </dd>

              </div>
            ))}

          </dl>

          {/* APPROVAL WAITING TIME */}

          <div
            className="festival-contract-panel banner-rise min-w-0 shrink-0 lg:w-[290px]"
            style={{
              animationDelay: "320ms",
            }}
          >

            <div className="flex items-center justify-between gap-3">

              <p className="text-xs text-white/75">
                Approval Waiting Time
              </p>

              <p className="text-xs font-semibold !text-white tabular-nums">
                {summary.total} pending
              </p>

            </div>

            <div className="mt-1.5 flex items-center gap-1">

              {waitingSegments
                .filter(
                  (segment) =>
                    segment.value > 0,
                )
                .map(
                  (segment, index, segments) => (
                    <button
                      key={segment.label}
                      type="button"
                      aria-label={`${segment.value} requisitions waiting ${segment.label}`}
                      className="group relative flex h-5 min-w-0 cursor-default items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white"
                      style={{
                        flexGrow: segment.value,
                        flexBasis: 0,
                      }}
                    >

                      <span className="block h-[7px] w-full overflow-hidden rounded-full">

                        <span
                          className="banner-seg block h-full w-full rounded-full transition-[filter] group-hover:brightness-125"
                          style={{
                            backgroundColor:
                              segment.color,
                            animationDelay: `${
                              340 + index * 45
                            }ms`,
                          }}
                        />

                      </span>

                      <span
                        aria-hidden="true"
                        className={`pointer-events-none invisible absolute bottom-full z-30 mb-2 w-max max-w-[180px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-[#282c52] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100 ${
                          index === 0
                            ? "left-0"
                            : index ===
                                segments.length - 1
                              ? "right-0"
                              : "left-1/2 -translate-x-1/2"
                        }`}
                      >

                        <span className="flex items-center gap-2 text-xs font-medium">

                          <span
                            className="size-2 rounded-full"
                            style={{
                              backgroundColor:
                                segment.color,
                            }}
                          />

                          {segment.label}

                        </span>

                        <span className="mt-1 block text-lg font-semibold tabular-nums">
                          {segment.value}

                          <span className="ml-1 text-xs font-normal text-slate-600">
                            Requisitions
                          </span>

                        </span>

                      </span>

                    </button>
                  ),
                )}

              {summary.total === 0 && (
                <div className="my-1.5 h-[7px] w-full rounded-full bg-white/15" />
              )}

            </div>

            <div className="flex items-center justify-between gap-2">

              {waitingSegments.map((segment) => (
                <div
                  key={segment.label}
                  className="flex items-center gap-1.5"
                >

                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        segment.color,
                    }}
                  />

                  <span className="text-[11px] text-white/80">
                    {segment.label}
                  </span>

                </div>
              ))}

            </div>

          </div>

        </div>

      </div>

    </section>
  );
}