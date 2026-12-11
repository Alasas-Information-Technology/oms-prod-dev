"use client";

import {
  FunnelChart,
} from "@/components/charts/funnel-chart";

interface FunnelStatus {
  label: string;
  value: number;
  color: string;
}

interface RequestorRequisitionFunnelProps {
  statuses: FunnelStatus[];
}

export function RequestorRequisitionFunnel({
  statuses,
}: RequestorRequisitionFunnelProps) {
  const total = statuses.reduce(
    (sum, status) => sum + status.value,
    0,
  );

  // Sort statuses from highest to lowest.

  const sortedStatuses = [...statuses].sort(
    (a, b) => b.value - a.value,
  );

  // Total always remains first.

  const funnelData = [
    {
      label: "Total Requisitions",
      value: total,
      color: "#282c52",
    },
    ...sortedStatuses,
  ].map((item) => ({
    ...item,
    displayValue: item.value.toLocaleString("en-AE"),
  }));

  return (
    <div className="w-full min-w-0 overflow-x-auto">
      <div className="w-full min-w-[550px]">

        {/* COMPACT FUNNEL CHART */}

        {total > 0 ? (
          <FunnelChart
            data={funnelData}
            orientation="horizontal"
            layers={3}
            edges="curved"
            gap={4}
            staggerDelay={0.08}
            showPercentage={false}
            showValues={false}
            showLabels={false}
            className="w-full"
            style={{
              width: "100%",
              height: 150,
              minHeight: 0,
              maxHeight: 150,
              aspectRatio: "auto",
            }}
          />
        ) : (
          <div className="flex h-[150px] items-center justify-center text-xs text-muted-foreground">
            No requisitions available.
          </div>
        )}

        {/* STATUS LABELS AND COUNTS */}

        <div
          className="grid gap-1 pb-2"
          style={{
            gridTemplateColumns: `repeat(${funnelData.length}, minmax(0, 1fr))`,
          }}
        >
          {funnelData.map((item) => (
            <div
              key={item.label}
              className="flex min-w-0 flex-col items-center justify-center gap-1.5"
            >
              <span className="text-xl font-semibold leading-none tracking-tight text-foreground tabular-nums">
                {item.displayValue}
              </span>

              <div className="flex items-center justify-center gap-1.5">
                <span
                  className="size-2 shrink-0 rounded-sm"
                  style={{
                    backgroundColor: item.color,
                  }}
                />

                <span className="text-center text-[11px] font-medium text-muted-foreground">
                  {item.label}
                </span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}