
"use client";

import { useState } from "react";
import { Activity } from "lucide-react";

// =====================================================
// TYPES
// =====================================================

export interface MonthlyWorkActivity {
  month: string;
  year: number;
  assigned: number;
  completed: number;
}

interface UserWorkActivityProps {
  data?: MonthlyWorkActivity[];
}

// =====================================================
// SAMPLE DATA
// =====================================================

// Demo data only — not connected to backend.

const DEMO_WORK_ACTIVITY: MonthlyWorkActivity[] = [
  { month: "May", year: 2026, assigned: 5, completed: 4 },
  { month: "Jun", year: 2026, assigned: 8, completed: 6 },
  { month: "Jul", year: 2026, assigned: 6, completed: 6 },
  { month: "Aug", year: 2026, assigned: 10, completed: 7 },
  { month: "Sep", year: 2026, assigned: 8, completed: 8 },
  { month: "Oct", year: 2026, assigned: 12, completed: 9 },
];

// =====================================================
// CHART CONSTANTS
// =====================================================

const CHART_WIDTH = 570;
const CHART_HEIGHT = 218;

const PLOT_LEFT = 67;
const PLOT_RIGHT = 522;
const PLOT_TOP = 32;
const PLOT_BOTTOM = 170;

const ASSIGNED_COLOR = "#497ac6";
const COMPLETED_COLOR = "#1ba993";

// =====================================================
// MAIN COMPONENT
// =====================================================

export function UserWorkActivity({
  data = DEMO_WORK_ACTIVITY,
}: UserWorkActivityProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(
    null
  );

  const rows = data.length > 0 ? data : DEMO_WORK_ACTIVITY;

  // ---------------------------------------------------
  // TOTALS
  // ---------------------------------------------------

  const totalAssigned = rows.reduce(
    (sum, item) => sum + item.assigned,
    0
  );

  const totalCompleted = rows.reduce(
    (sum, item) => sum + item.completed,
    0
  );

  // ---------------------------------------------------
  // DYNAMIC CHART SCALE
  // ---------------------------------------------------

  const highestValue = Math.max(
    4,
    ...rows.map((item) =>
      Math.max(item.assigned, item.completed)
    )
  );

  const axisMax = Math.ceil(highestValue / 4) * 4;

  const getX = (index: number) => {
    if (rows.length === 1) {
      return (PLOT_LEFT + PLOT_RIGHT) / 2;
    }

    return (
      PLOT_LEFT +
      (index * (PLOT_RIGHT - PLOT_LEFT)) /
        (rows.length - 1)
    );
  };

  const getY = (value: number) => {
    return (
      PLOT_BOTTOM -
      (value / axisMax) * (PLOT_BOTTOM - PLOT_TOP)
    );
  };

  // ---------------------------------------------------
  // BUILD CHART LINES
  // ---------------------------------------------------

  const assignedPoints = rows
    .map((item, index) => {
      return `${getX(index)},${getY(item.assigned)}`;
    })
    .join(" ");

  const completedPoints = rows
    .map((item, index) => {
      return `${getX(index)},${getY(item.completed)}`;
    })
    .join(" ");

  // ---------------------------------------------------
  // HOVER DATA
  // ---------------------------------------------------

  const activeItem =
    activeIndex !== null ? rows[activeIndex] : null;

  const completionRate =
    activeItem && activeItem.assigned > 0
      ? Math.round(
          (activeItem.completed / activeItem.assigned) * 100
        )
      : 0;

  const tooltipPosition =
    activeIndex !== null
      ? Math.max(
          22,
          Math.min(
            78,
            (getX(activeIndex) / CHART_WIDTH) * 100
          )
        )
      : 50;

  return (
    <section
      aria-label="My Work Activity"
      className="flex h-full min-h-[350px] min-w-0 flex-col rounded-[16px] border border-[#e2e4e8] dark:border-border bg-white px-5 py-4"
    >
      {/* ============================================= */}
      {/* HEADER */}
      {/* ============================================= */}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-medium tracking-tight text-[#20283d] dark:text-foreground">
            My Work Activity
          </h2>

          <p className="mt-1 text-[11px] text-slate-400">
            Assigned vs. completed tasks
          </p>
        </div>

        <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#e1e3e8] dark:border-border bg-white text-[#26344e] dark:text-foreground">
          <Activity
            className="size-5"
            strokeWidth={1.7}
          />
        </div>
      </div>

      {/* ============================================= */}
      {/* CHART LEGEND */}
      {/* ============================================= */}

      <div className="mt-3 flex flex-wrap items-center gap-5">
        <div className="flex items-center gap-2">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: ASSIGNED_COLOR }}
          />

          <span className="text-[11px] text-slate-500">
            Assigned
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: COMPLETED_COLOR }}
          />

          <span className="text-[11px] text-slate-500">
            Completed
          </span>
        </div>
      </div>

      {/* ============================================= */}
      {/* INTERACTIVE CHART */}
      {/* ============================================= */}

      <div className="relative flex min-h-[190px] flex-1 items-center justify-center py-2">

        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          className="block h-auto max-h-[245px] w-full"
          role="img"
          aria-label="Monthly work activity line chart"
          onPointerLeave={() => setActiveIndex(null)}
        >

          {/* HORIZONTAL GRID LINES AND Y AXIS */}

          {[4, 3, 2, 1, 0].map((step) => {
            const value = (axisMax * step) / 4;
            const y = getY(value);

            return (
              <g key={step}>
                <line
                  x1="40"
                  y1={y}
                  x2="550"
                  y2={y}
                  stroke="#e9edf3" className="dark:stroke-border"
                  strokeWidth="1"
                  strokeDasharray="4 5"
                />

                <text
                  x="28"
                  y={y + 4}
                  textAnchor="end"
                  fill="#a0aab9" className="dark:fill-muted-foreground"
                  fontSize="11"
                >
                  {value}
                </text>
              </g>
            );
          })}

          {/* ACTIVE MONTH VERTICAL LINE */}

          {activeIndex !== null && (
            <line
              x1={getX(activeIndex)}
              y1={PLOT_TOP}
              x2={getX(activeIndex)}
              y2={PLOT_BOTTOM}
              stroke="#94a3b8"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          )}

          {/* ASSIGNED TASKS LINE */}

          <polyline
            points={assignedPoints}
            fill="none"
            stroke={ASSIGNED_COLOR}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* COMPLETED TASKS LINE */}

          <polyline
            points={completedPoints}
            fill="none"
            stroke={COMPLETED_COLOR}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* CHART POINTS */}

          {rows.map((item, index) => {
            const isActive = activeIndex === index;
            const x = getX(index);

            return (
              <g key={`${item.year}-${item.month}-${index}`}>

                {/* ASSIGNED POINT */}

                <circle
                  cx={x}
                  cy={getY(item.assigned)}
                  r={isActive ? 6 : 4}
                  fill="white"
                  stroke={ASSIGNED_COLOR}
                  strokeWidth="3"
                  pointerEvents="none"
                />

                {/* COMPLETED POINT */}

                <circle
                  cx={x}
                  cy={getY(item.completed)}
                  r={isActive ? 6 : 4}
                  fill="white"
                  stroke={COMPLETED_COLOR}
                  strokeWidth="3"
                  pointerEvents="none"
                />

                {/* MONTH LABEL */}

                <text
                  x={x}
                  y="199"
                  textAnchor="middle"
                  fill="#8290a3" className="dark:fill-muted-foreground"
                  fontSize="11"
                  pointerEvents="none"
                >
                  {item.month}
                </text>

                {/* INVISIBLE HOVER / CLICK AREA */}

                <rect
                  x={
                    index === 0
                      ? 40
                      : (getX(index - 1) + x) / 2
                  }
                  y={PLOT_TOP}
                  width={
                    index === 0
                      ? (x + getX(Math.min(1, rows.length - 1))) / 2 - 40
                      : index === rows.length - 1
                        ? 550 - (getX(index - 1) + x) / 2
                        : (getX(index + 1) - getX(index - 1)) / 2
                  }
                  height={PLOT_BOTTOM - PLOT_TOP}
                  fill="transparent"
                  className="cursor-pointer outline-none"
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.month} ${item.year}: ${item.assigned} tasks assigned, ${item.completed} completed`}
                  onPointerEnter={() => setActiveIndex(index)}
                  onPointerMove={() => setActiveIndex(index)}
                  onClick={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();
                      setActiveIndex(index);
                    }
                  }}
                />
              </g>
            );
          })}
        </svg>

        {/* =========================================== */}
        {/* MONTHLY HOVER TOOLTIP */}
        {/* =========================================== */}

        {activeItem && (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-[155px] -translate-x-1/2 rounded-[10px] bg-[#202d48] px-3 py-2.5 text-white shadow-xl"
            style={{
              left: `${tooltipPosition}%`,
            }}
            role="status"
            aria-live="polite"
          >
            <p className="mb-2 text-[11px] font-semibold">
              {activeItem.month} {activeItem.year}
            </p>

            <div className="flex items-center justify-between gap-5 text-[11px]">
              <span className="text-slate-300">
                Tasks assigned
              </span>

              <span className="font-semibold">
                {activeItem.assigned}
              </span>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-5 text-[11px]">
              <span className="text-slate-300">
                Tasks completed
              </span>

              <span className="font-semibold">
                {activeItem.completed}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-5 border-t border-white/20 pt-2 text-[11px]">
              <span className="text-emerald-200">
                Completion rate
              </span>

              <span className="font-semibold text-emerald-200">
                {completionRate}%
              </span>
            </div>
          </div>
        )}

      </div>

      {/* ============================================= */}
      {/* SIX-MONTH OVERALL TOTALS */}
      {/* ============================================= */}

      <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">

        <div>
          <p className="text-[11px] text-slate-500">
            Tasks assigned
          </p>

          <p className="mt-1 text-[25px] font-medium leading-none text-[#17254a] dark:text-foreground">
            {totalAssigned}
          </p>
        </div>

        <div>
          <p className="text-[11px] text-slate-500">
            Tasks completed
          </p>

          <p className="mt-1 text-[25px] font-medium leading-none text-[#17254a] dark:text-foreground">
            {totalCompleted}
          </p>
        </div>

      </div>

      {/* ============================================= */}
      {/* FOOTER */}
      {/* ============================================= */}

      <p className="mt-3 text-[10px] text-slate-400">
        Illustrative six-month activity, excluding leave
      </p>

    </section>
  );
}
