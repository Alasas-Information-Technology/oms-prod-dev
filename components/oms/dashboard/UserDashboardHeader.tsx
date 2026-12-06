
"use client";

import Image from "next/image";
import {
  CalendarCheck2,
  ClipboardCheck,
} from "lucide-react";

// =====================================================
// TYPES
// =====================================================

interface DashboardMetric {
  label: string;
  value: string | number;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
}

interface UserDashboardHeaderProps {
  title?: string;
  subtitle?: string;
  imageSrc?: string;
  userName?: string;
  firstMetric?: DashboardMetric;
  secondMetric?: DashboardMetric;
}

// =====================================================
// DEMO DATA
// =====================================================

const DEMO_METRICS = [
  {
    label: "Pending Actions",
    value: 3,
    description: "Awaiting your action",
    icon: ClipboardCheck,
  },
  {
    label: "Upcoming Leave",
    value: 2,
    description: "Approved future leave requests",
    icon: CalendarCheck2,
  },
];

// =====================================================
// USER DASHBOARD HEADER
// =====================================================

export function UserDashboardHeader({
  subtitle = "Your personal DIEZ OMS workspace",
  imageSrc = "/images/user-dashboard-hero.png",
  userName = "Admin",
}: UserDashboardHeaderProps) {
  return (
    <section className="relative w-full overflow-hidden rounded-[18px] border border-[#e2e5eb] dark:border-border bg-white">

      <div className="grid min-h-[240px] grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(240px,34%)]">

        {/* LEFT CONTENT */}

        <div className="flex min-w-0 flex-col justify-between gap-8 px-7 py-7 sm:px-9">

          {/* WELCOME HEADING */}

          <div>
            <h1 className="text-[25px] font-bold tracking-tight text-[#17254a] dark:text-foreground sm:text-[27px]">
              Welcome, {userName} 👋
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              {subtitle}
            </p>
          </div>

          {/* DASHBOARD SUMMARY */}

          <div className="flex flex-wrap items-stretch gap-6 sm:gap-9">
            {DEMO_METRICS.map((metric, index) => {
              const Icon = metric.icon;

              return (
                <div
                  key={metric.label}
                  className="flex items-stretch gap-6 sm:gap-9"
                >
                  {index > 0 && (
                    <div className="hidden w-px bg-slate-200 sm:block" />
                  )}

                  <div className="min-w-[155px]">
                    <div className="flex items-center gap-2">
                      <Icon className="size-4 text-slate-500" />

                      <p className="text-sm font-medium text-slate-500">
                        {metric.label}
                      </p>
                    </div>

                    <p className="mt-2 text-[32px] font-medium leading-none text-[#17254a] dark:text-foreground">
                      {metric.value}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      {metric.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* EXISTING ILLUSTRATION */}

        <div className="relative min-h-[180px] overflow-hidden md:min-h-[240px]">
          <Image
            src={imageSrc}
            alt="Employee working on a laptop"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 34vw"
            className="object-contain object-bottom"
          />
        </div>
      </div>
    </section>
  );
}
