"use client";

import {
  CalendarDays,
  ClipboardList,
  CheckCheck,
  MessageSquareText,
} from "lucide-react";
import {
  FestivalBannerBackdrop,
  useFestivalBanner,
} from "@/components/festival/FestivalBanner";

interface RequestorWelcomeBannerProps {
  userName: string;
  sectionName: string;
  sectionHeadName: string;

  summary: {
    total: number;
    draft: number;
    pending: number;
    approved: number;
    rejected: number;
    returned: number;
  };
}

const CONTRACT_STATUS = [
  {
    label: "Valid",
    value: 14,
    color: "#8ed1cf",
    description: "Valid for more than 30 days",
  },
  {
    label: "Expiring soon",
    value: 3,
    color: "#d6a34d",
    description: "Expiring within 30 days",
  },
  {
    label: "Expired",
    value: 1,
    color: "#c66c6c",
    description: "Already expired",
  },
];

export function RequestorWelcomeBanner({
  userName,
  sectionName,
  sectionHeadName,
  summary,
}: RequestorWelcomeBannerProps) {
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dubai",
  }).format(new Date());

  const fest = useFestivalBanner(userName);
  const greeting = fest.greeting ?? `Welcome back, ${userName}`;

  const facts = [
    {
      label: "Section",
      value: sectionName,
    },
    {
      label: "Section Head",
      value: sectionHeadName,
    },
    {
      label: "Role",
      value: "Requestor",
    },
  ];

  const status =
    summary.pending > 0
      ? {
          Icon: ClipboardList,
          label: `${summary.pending} pending approval`,
          note:
            summary.returned > 0
              ? `${summary.returned} returned for amendment`
              : "Awaiting approval decisions.",
          iconClass: "text-primary-light",
        }
      : summary.returned > 0
        ? {
            Icon: MessageSquareText,
            label: `${summary.returned} returned`,
            note: "Review and resubmit requisitions.",
            iconClass: "text-warning",
          }
        : {
            Icon: CheckCheck,
            label: "No pending approvals",
            note: "No requisitions awaiting approval.",
            iconClass: "text-primary-light",
          };

  const StatusIcon = status.Icon;

  const totalContracts = CONTRACT_STATUS.reduce(
    (total, contract) => total + contract.value,
    0,
  );

  return (
    <section
      className={`relative isolate overflow-hidden rounded-2xl bg-secondary text-white ${
        fest.hasPrimary ? "festival-welcome-banner" : ""
      }`}
    >
      {/* BACKGROUND DECORATIONS */}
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

      <div className="relative px-5 py-6 sm:px-8 sm:py-7">
        {/* WELCOME CONTENT AND REQUISITION STATUS */}

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <div className="min-w-0">
            <p
              className="banner-rise flex items-center gap-2 text-xs font-medium text-white/75 sm:text-sm"
              style={{ animationDelay: "60ms" }}
            >
              <CalendarDays
                className="size-4 shrink-0"
                aria-hidden="true"
              />

              <span>{date}</span>
            </p>

            <div
              className="banner-rise"
              style={{ animationDelay: "100ms" }}
            >
              <h2 className="mt-2 text-balance text-2xl font-bold leading-tight tracking-tight text-white sm:text-[1.75rem]">
                <span
                  key={greeting}
                  className="banner-swap inline-block"
                >
                  {greeting}
                </span>
              </h2>
            </div>

            <p
              className="banner-rise mt-1.5 max-w-lg text-sm leading-6 text-white/85"
              style={{ animationDelay: "150ms" }}
            >
              {fest.subtitle ?? (
                <>
                  Here&apos;s an overview of your section and
                  recent requisitions.
                </>
              )}
            </p>
          </div>

          <div
            className="festival-status-card banner-rise flex shrink-0 items-center gap-3 rounded-xl border border-white/15 bg-white/[0.07] px-3.5 py-3 sm:max-w-[288px]"
            style={{ animationDelay: "200ms" }}
          >
            <span
              key={`icon-${status.label}`}
              className="banner-icon-settle flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10"
            >
              <StatusIcon
                className={`size-[18px] ${status.iconClass}`}
                aria-hidden="true"
              />
            </span>

            <div
              key={`text-${status.label}`}
              className="banner-swap min-w-0"
            >
              <p className="text-xs font-medium text-white/70">
                Requisitions
              </p>

              <p className="text-sm font-semibold text-white">
                {status.label}
              </p>

              <p className="mt-0.5 line-clamp-2 text-xs leading-4 text-white/70">
                {status.note}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION INFORMATION AND CONTRACT STATUS */}

        <div className="mt-6 flex flex-col gap-5 border-t border-white/12 pt-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 sm:gap-x-10">
            {facts.map((fact, index) => (
              <div
                key={fact.label}
                className="banner-rise min-w-0"
                style={{
                  animationDelay: `${260 + index * 35}ms`,
                }}
              >
                <dt className="text-xs font-medium text-white/65">
                  {fact.label}
                </dt>

                <dd
                  key={fact.value}
                  className="banner-swap mt-1 break-words text-sm font-semibold text-white"
                >
                  {fact.value || "—"}
                </dd>
              </div>
            ))}
          </dl>

          {/* OUTSOURCE CONTRACT STATUS */}

          <div
            className="festival-contract-panel banner-rise min-w-0 shrink-0 lg:w-[300px]"
            style={{ animationDelay: "330ms" }}
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-xs font-medium text-white/65">
                Outsource Contract Status
              </p>

              <p className="text-xs font-semibold text-white/90 tabular-nums">
                {totalContracts} contracts
              </p>
            </div>

            {/* ANIMATED CONTRACT STATUS BAR */}

            <div className="mt-2 flex items-center gap-1">
              {CONTRACT_STATUS.filter(
                (contract) => contract.value > 0,
              ).map((contract, index, items) => (
                <button
                  key={contract.label}
                  type="button"
                  aria-label={`${contract.label}: ${contract.value} contracts. ${contract.description}`}
                  className="group relative flex h-5 min-w-0 cursor-default items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  style={{
                    flexGrow: contract.value,
                    flexBasis: 0,
                  }}
                >
                  {/* ANIMATED SEGMENT */}

                  <span className="block h-[7px] w-full overflow-hidden rounded-full">
                    <span
                      className="banner-seg block h-full w-full rounded-full transition-[filter] duration-150 group-hover:brightness-125"
                      style={{
                        backgroundColor: contract.color,
                        animationDelay: `${340 + index * 35}ms`,
                      }}
                    />
                  </span>

                  {/* HOVER TOOLTIP */}

                  <span
                    aria-hidden="true"
                    className={`
                      pointer-events-none absolute bottom-full z-30 mb-2
                      invisible w-max max-w-[200px]
                      rounded-lg border border-border bg-popover
                      px-3 py-2.5 text-left text-popover-foreground
                      opacity-0 shadow-lg
                      transition-opacity duration-150
                      group-hover:visible group-hover:opacity-100
                      group-focus:visible group-focus:opacity-100
                      motion-reduce:transition-none
                      ${
                        index === 0
                          ? "left-0"
                          : index === items.length - 1
                            ? "right-0"
                            : "left-1/2 -translate-x-1/2"
                      }
                    `}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: contract.color,
                        }}
                      />

                      <span className="text-xs font-medium">
                        {contract.label}
                      </span>
                    </span>

                    <span className="mt-1.5 block text-lg font-semibold leading-none tabular-nums">
                      {contract.value}{" "}
                      <span className="text-xs font-medium text-muted-foreground">
                        {contract.value === 1
                          ? "contract"
                          : "contracts"}
                      </span>
                    </span>

                    <span className="mt-1.5 block text-[11px] font-normal text-muted-foreground">
                      {contract.description}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            {/* LEGEND WITHOUT NUMBERS */}

            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              {CONTRACT_STATUS.map((contract) => (
                <div
                  key={contract.label}
                  className="flex items-center gap-1.5"
                >
                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: contract.color,
                    }}
                  />

                  <span className="text-[11px] font-medium text-white/70">
                    {contract.label}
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