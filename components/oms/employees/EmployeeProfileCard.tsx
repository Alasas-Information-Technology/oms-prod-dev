"use client";

import * as React from "react";
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Circle,
  CircleDashed,
  CreditCard,
  FileText,
  History,
  House,
  Lock,
  Mail,
  MapPin,
  Phone,
  UserRound,
  UsersRound,
} from "lucide-react";

import type {
  EmployeeProfile as EmployeeProfileData,
} from "@/lib/api/employees";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/components/ui/utils";

export type EmployeeProfileTab =
  | "overview"
  | "personal"
  | "career"
  | "family"
  | "documents"
  | "benefits"
  | "assignment"
  | "activity"
  | "history";

const NAV_ITEMS = [
  { key: "overview", label: "Overview", icon: House },
  { key: "personal", label: "Personal Information", icon: UserRound },
  { key: "career", label: "Career & Records", icon: BriefcaseBusiness },
  { key: "family", label: "Family & Sponsorship", icon: UsersRound },
  { key: "documents", label: "Documents", icon: FileText },
  { key: "benefits", label: "Benefits & Assets", icon: CreditCard },
  { key: "assignment", label: "Job & Assignment", icon: Building2 },
  { key: "activity", label: "Activity", icon: Activity },
  { key: "history", label: "History", icon: History },
] as const;

/**
 * Which server-side completeness sections feed each profile tab.
 * Used only to surface honest completion state next to the nav item.
 */
export const PROFILE_TAB_SECTIONS: Record<
  EmployeeProfileTab,
  readonly string[]
> = {
  overview: ["overview"],
  personal: ["personal", "contact", "languages", "additional"],
  career: ["qualification", "experience", "skills", "awards", "disciplinary"],
  family: ["family", "sponsorship"],
  documents: ["documents"],
  benefits: ["benefits", "tenancy"],
  assignment: ["assign", "approval"],
  activity: [],
  history: [],
};

type SectionState = "complete" | "partial" | "missing" | "restricted" | "none";

const TICK_COUNT = 20;

export const employeeValue = (value: unknown): string => {
  if (value && typeof value === "object") {
    if (
      "restricted" in value &&
      value.restricted === true
    ) {
      return "Restricted";
    }
    return "Not provided";
  }

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Not provided";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return String(value);
};

/**
 * Design standard T5 — segmented tick progress bar.
 * 20 discrete ticks: 2px wide × 12px tall, 2px gap, 1px radius.
 */
function TickBar({ percent }: { percent: number }) {
  const filled = Math.round(
    (Math.min(Math.max(percent, 0), 100) / 100) * TICK_COUNT
  );

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label="Record completeness"
      className="flex items-end gap-[2px]"
    >
      {Array.from({ length: TICK_COUNT }).map((_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={cn(
            "h-3 w-[2px] rounded-[1px] transition-colors duration-300",
            index < filled
              ? percent === 100
                ? "bg-emerald-500"
                : "bg-primary"
              : "bg-foreground/10"
          )}
        />
      ))}
    </div>
  );
}

function SectionIndicator({ state }: { state: SectionState }) {
  if (state === "none") {
    return null;
  }

  const config = {
    complete: {
      Icon: CheckCircle2,
      label: "Complete",
      className: "text-emerald-600 dark:text-emerald-400",
    },
    partial: {
      Icon: CircleDashed,
      label: "Partially complete",
      className: "text-amber-600 dark:text-amber-400",
    },
    missing: {
      Icon: Circle,
      label: "Not started",
      className: "text-muted-foreground/45",
    },
    restricted: {
      Icon: Lock,
      label: "Restricted for your role",
      className: "text-muted-foreground/50",
    },
  }[state];

  const Icon = config.Icon;

  return (
    <Icon
      className={cn("size-3.5 shrink-0", config.className)}
      aria-label={config.label}
    />
  );
}

export function EmployeeProfileCard({
  profile,
  activeTab,
  onTabChange,
}: {
  profile: EmployeeProfileData;
  activeTab: EmployeeProfileTab;
  onTabChange: (tab: EmployeeProfileTab) => void;
}) {
  const f = profile.extras.fields;

  const sections = React.useMemo(
    () => profile.sections ?? [],
    [profile.sections]
  );

  const states = React.useMemo(() => {
    const byId = new Map(
      sections.map(section => [section.id, section])
    );

    const result = {} as Record<EmployeeProfileTab, SectionState>;

    for (const item of NAV_ITEMS) {
      const ids = PROFILE_TAB_SECTIONS[item.key];

      if (!ids.length) {
        result[item.key] = "none";
        continue;
      }

      const rows = ids
        .map(id => byId.get(id))
        .filter(
          (row): row is NonNullable<typeof row> => Boolean(row)
        );

      if (!rows.length) {
        result[item.key] = "none";
        continue;
      }

      const complete = rows.filter(
        row => row.complete && !row.restricted
      ).length;

      const restricted = rows.some(row => row.restricted);

      if (complete === rows.length) {
        result[item.key] = "complete";
      } else if (restricted && complete === 0) {
        result[item.key] = "restricted";
      } else if (complete > 0) {
        result[item.key] = "partial";
      } else {
        result[item.key] = "missing";
      }
    }

    return result;
  }, [sections]);

  const reviewable = sections.filter(
    section => !section.restricted
  );

  const completed = reviewable.filter(
    section => section.complete
  ).length;

  const outstanding = reviewable.reduce(
    (total, section) => total + (section.missing?.length ?? 0),
    0
  );

  const percent = reviewable.length
    ? Math.round((completed / reviewable.length) * 100)
    : 0;

  const email = employeeValue(f.workEmail);
  const phone = employeeValue(f.mobile);
  const department = employeeValue(f.department);
  const location = employeeValue(f.location);

  const contactItems = [
    email !== "Not provided" && email !== "Restricted"
      ? {
          icon: Mail,
          label: "Email",
          value: email,
          href: `mailto:${email}`,
        }
      : null,
    phone !== "Not provided" && phone !== "Restricted"
      ? {
          icon: Phone,
          label: "Phone",
          value: phone,
          href: `tel:${phone.replace(/\s+/g, "")}`,
        }
      : null,
    department !== "Not provided" && department !== "Restricted"
      ? {
          icon: Building2,
          label: "Department",
          value: department,
          href: null,
        }
      : null,
    location !== "Not provided" && location !== "Restricted"
      ? {
          icon: MapPin,
          label: "Location",
          value: location,
          href: null,
        }
      : null,
  ].filter(
    (
      item
    ): item is {
      icon: typeof Mail;
      label: string;
      value: string;
      href: string | null;
    } => Boolean(item)
  );

  const navRefs = React.useRef<
    Array<HTMLButtonElement | null>
  >([]);

  return (
    <Card
      padding="none"
      surface="default"
      className="min-w-0 gap-0 overflow-hidden rounded-lg min-[1100px]:sticky min-[1100px]:top-5"
    >
      {/* RECORD QUALITY */}
      {reviewable.length > 0 && (
        <div className="px-4 py-4">
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
            Record completeness
          </p>

          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground/70">
                ({percent}%)
              </span>

              <TickBar percent={percent} />
            </div>

            <span className="font-mono text-[11px] font-semibold tabular-nums text-foreground">
              {completed}/{reviewable.length}
            </span>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
            {outstanding === 0
              ? "All required details captured."
              : `${outstanding} detail${outstanding === 1 ? "" : "s"} still outstanding.`}
          </p>
        </div>
      )}

      <Separator />

      {/* PROFILE NAVIGATION */}
      <nav
        aria-label="Employee profile sections"
        className="flex gap-1 overflow-x-auto p-2 min-[1100px]:flex-col min-[1100px]:gap-0.5"
      >
        {NAV_ITEMS.map((item, index) => {
          const Icon = item.icon;
          const selected = activeTab === item.key;

          return (
            <Button
              key={item.key}
              ref={(node) => {
                navRefs.current[index] = node;
              }}
              variant="ghost"
              size="sm"
              aria-current={selected ? "page" : undefined}
              onClick={() => onTabChange(item.key)}
              onKeyDown={(event) => {
                if (
                  ![
                    "ArrowDown",
                    "ArrowUp",
                    "ArrowRight",
                    "ArrowLeft",
                    "Home",
                    "End",
                  ].includes(event.key)
                ) {
                  return;
                }

                event.preventDefault();

                const next =
                  event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? NAV_ITEMS.length - 1
                      : (index +
                          (event.key === "ArrowDown" ||
                          event.key === "ArrowRight"
                            ? 1
                            : -1) +
                          NAV_ITEMS.length) %
                        NAV_ITEMS.length;

                navRefs.current[next]?.focus();
              }}
              className={cn(
                "relative h-9 shrink-0 justify-start gap-2.5 rounded-md px-2.5 text-[12.5px] font-medium text-muted-foreground",
                "min-[1100px]:w-full",
                selected &&
                  "bg-primary/10 font-semibold text-primary hover:bg-primary/15 hover:text-primary"
              )}
            >
              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-primary"
                />
              )}

              <Icon
                className={cn(
                  "size-4 shrink-0",
                  !selected && "text-muted-foreground/60"
                )}
                aria-hidden="true"
              />

              <span className="flex-1 truncate text-left">
                {item.label}
              </span>

              <SectionIndicator state={states[item.key]} />
            </Button>
          );
        })}
      </nav>

      {/* CONTACT */}
      {contactItems.length > 0 && (
        <>
          <Separator className="mt-1" />

          <div className="hidden px-4 py-3.5 min-[1100px]:block">
            <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Contact
            </p>

            <ul className="mt-2 space-y-0.5">
              {contactItems.map(({ icon: Icon, label, value, href }) => {
                const content = (
                  <>
                    <Icon
                      className="mt-[3px] size-3.5 shrink-0 text-muted-foreground/50"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] uppercase tracking-wider text-muted-foreground/60">
                        {label}
                      </span>
                      <span className="block truncate text-xs font-medium text-foreground">
                        {value}
                      </span>
                    </span>
                  </>
                );

                return (
                  <li key={label}>
                    {href ? (
                      <a
                        href={href}
                        title={value}
                        className="flex items-start gap-2.5 rounded-md px-1 py-1 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      >
                        {content}
                      </a>
                    ) : (
                      <div
                        title={value}
                        className="flex items-start gap-2.5 px-1 py-1"
                      >
                        {content}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </Card>
  );
}
