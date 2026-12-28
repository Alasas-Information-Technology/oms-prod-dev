"use client";

import { useState } from "react";

import {
  ClipboardList,
  CalendarDays,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  RequestorActionRequired,
} from "./RequestorActionRequired";

import {
  RequestorLeave,
  RequestorApplyLeaveButton,
} from "./RequestorLeave";

import type {
  RequestorLeaveItem,
} from "@/lib/fixtures/requestor-dashboard.fixtures";

import styles from "./RequestorDashboard.module.css";

type ActivityView = "actions" | "leave";

interface RequestorActivityProps {
  returnedCount: number;
  draftCount: number;
  leaveRequests: RequestorLeaveItem[];
}

const VIEWS = [
  {
    value: "actions" as const,
    label: "Action Required",
    icon: ClipboardList,
  },
  {
    value: "leave" as const,
    label: "My Leave",
    icon: CalendarDays,
  },
];

export function RequestorActivity({
  returnedCount,
  draftCount,
  leaveRequests,
}: RequestorActivityProps) {
  const [activeView, setActiveView] =
    useState<ActivityView>("actions");

  return (
    <Card
      surface="default"
      padding="sm"
      className="h-full min-w-0 gap-3 rounded-lg bg-card border-border/70 shadow-none hover:shadow-none"
    >
      {/* TAB HEADER */}

      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border/70">

        <div
          role="group"
          aria-label="Dashboard activity view"
          className="flex min-w-0 items-center gap-4"
        >
          {VIEWS.map((view) => {
            const Icon = view.icon;

            const isActive =
              activeView === view.value;

            return (
              <Button
                key={view.value}
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={isActive}
                onClick={() =>
                  setActiveView(view.value)
                }
                className={`
                  relative -mb-px h-9 gap-1.5
                  rounded-none border-b-2 px-1
                  bg-transparent
                  text-xs font-medium
                  shadow-none
                  transition-colors duration-150
                  hover:bg-transparent
                  dark:hover:bg-transparent
                  ${
                    isActive
                      ? "border-secondary text-foreground dark:border-secondary-light"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }
                `}
              >
                <Icon
                  className="size-3.5 shrink-0"
                  strokeWidth={1.7}
                  aria-hidden="true"
                />

                {view.label}
              </Button>
            );
          })}
        </div>

        {activeView === "leave" && (
          <RequestorApplyLeaveButton />
        )}

      </div>

      {/* ACTIVE TAB CONTENT */}

      <div
        key={activeView}
        className={`${styles.enter} min-w-0`}
      >
        {activeView === "actions" ? (
          <RequestorActionRequired
            returnedCount={returnedCount}
            draftCount={draftCount}
            embedded
          />
        ) : (
          <RequestorLeave
            requests={leaveRequests}
            embedded
          />
        )}
      </div>

    </Card>
  );
}