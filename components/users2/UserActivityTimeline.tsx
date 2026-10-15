"use client";

import * as React from "react";
import {
  AlertTriangle,
  Clock3,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  format,
} from "date-fns";

import {
  UserPanelCard,
  UserPanelRow,
} from "@/components/users2/UserPanelCard";

interface UserActivityTimelineProps {
  userId: string;

  createdAt?: string;

  updatedAt?: string;

  failedLoginCount?: number;

  lockedUntil?:
    | string
    | null;
}

interface TimelineEvent {
  id: string;

  title: string;

  description: string;

  timestamp?:
    | string
    | null;

  icon: React.ComponentType<{
    className?: string;
  }>;

  tone:
    | "green"
    | "blue"
    | "amber"
    | "rose";
}

const EVENT_TONES = {
  green:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",

  blue:
    "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300",

  amber:
    "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",

  rose:
    "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300",
};

function formatSafeDateTime(
  value?:
    | string
    | null,
): string {
  if (!value) {
    return "—";
  }

  try {
    const parsed =
      new Date(value);

    if (
      Number.isNaN(
        parsed.getTime(),
      )
    ) {
      return "—";
    }

    return format(
      parsed,
      "dd MMM yyyy, HH:mm",
    );
  } catch {
    return "—";
  }
}

function TimelineRows({
  events,
}: {
  events: TimelineEvent[];
}) {
  if (
    events.length ===
    0
  ) {
    return (
      <div className="px-5 py-10 text-center">
        <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Clock3 className="size-5" />
        </div>

        <p className="mt-3 text-sm font-medium text-foreground">
          No activity recorded
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          No events are available from the current user data.
        </p>
      </div>
    );
  }

  return (
    <>
      {events.map(
        (event) => {
          const Icon =
            event.icon;

          return (
            <UserPanelRow
              key={
                event.id
              }
              className="items-start gap-4 py-4"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${EVENT_TONES[event.tone]}`}
                >
                  <Icon className="size-4" />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {event.title}
                  </p>

                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {event.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] text-muted-foreground">
                <Clock3 className="size-3.5" />

                {formatSafeDateTime(
                  event.timestamp,
                )}
              </div>
            </UserPanelRow>
          );
        },
      )}
    </>
  );
}

export function UserActivityTimeline({
  userId,
  createdAt,
  updatedAt,
  failedLoginCount = 0,
  lockedUntil,
}: UserActivityTimelineProps) {
  const accountEvents =
    React.useMemo<
      TimelineEvent[]
    >(() => {
      const events: TimelineEvent[] =
        [];

      if (createdAt) {
        events.push({
          id:
            "account-created",

          title:
            "Account created",

          description:
            "The OMS user account was created and became available for onboarding.",

          timestamp:
            createdAt,

          icon:
            UserCheck,

          tone:
            "green",
        });
      }

      if (
        updatedAt &&
        updatedAt !==
          createdAt
      ) {
        events.push({
          id:
            "account-updated",

          title:
            "Account updated",

          description:
            "Profile, access or security information on this account was modified.",

          timestamp:
            updatedAt,

          icon:
            ShieldCheck,

          tone:
            "blue",
        });
      }

      return events;
    }, [
      createdAt,
      updatedAt,
    ]);

  const securityEvents =
    React.useMemo<
      TimelineEvent[]
    >(() => {
      const events: TimelineEvent[] =
        [];

      if (
        failedLoginCount >
        0
      ) {
        events.push({
          id:
            "failed-logins",

          title:
            "Failed sign-in attempts",

          description: `${failedLoginCount} failed authentication attempt${
            failedLoginCount ===
            1
              ? ""
              : "s"
          } are currently recorded for this account.`,

          timestamp:
            updatedAt,

          icon:
            failedLoginCount >=
            5
              ? LockKeyhole
              : KeyRound,

          tone:
            failedLoginCount >=
            5
              ? "rose"
              : "amber",
        });
      }

      if (lockedUntil) {
        try {
          const lockDate =
            new Date(
              lockedUntil,
            );

          if (
            !Number.isNaN(
              lockDate.getTime(),
            ) &&
            lockDate >
              new Date()
          ) {
            events.push({
              id:
                "account-lock",

              title:
                "Account temporarily locked",

              description: `The account remains locked until ${formatSafeDateTime(
                lockedUntil,
              )}.`,

              timestamp:
                updatedAt,

              icon:
                LockKeyhole,

              tone:
                "rose",
            });
          }
        } catch {
          // Invalid lock date: do not invent an event.
        }
      }

      return events;
    }, [
      failedLoginCount,
      lockedUntil,
      updatedAt,
    ]);

  return (
    <div
      data-user-id={
        userId
      }
      className="space-y-5"
    >
      <UserPanelCard
        title="Account lifecycle"
        description="Events that can be derived from the account record."
      >
        <TimelineRows
          events={
            accountEvents
          }
        />
      </UserPanelCard>

      <UserPanelCard
        title="Security activity"
        description="Authentication warnings currently available from the account security state."
      >
        <TimelineRows
          events={
            securityEvents
          }
        />
      </UserPanelCard>

      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-blue-700 dark:text-blue-300" />

        <p className="text-xs leading-relaxed text-blue-900/80 dark:text-blue-300/80">
          This view only displays activity supported by the current user record. It does not fabricate IP addresses, login locations or audit events that were not returned by the backend.
        </p>
      </div>
    </div>
  );
}