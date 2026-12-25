import type { FestivalSlotProps } from "@/lib/festival/types";

const BULB_COUNT = 32;

export function FestivalLights({ motion, bulbs, name }: { motion: FestivalSlotProps["motion"]; bulbs: readonly string[]; name: string }) {
  const isCalm = motion === "calm";
  return (
    <div
      data-festival-decoration={name}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-2.5 z-30 h-3.5 overflow-visible print:hidden"
    >
      <svg
        className="h-full w-full overflow-visible"
        viewBox={`0 0 ${BULB_COUNT * 48} 16`}
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        <path
          d={`M0 2 ${Array.from({ length: BULB_COUNT }, (_, i) => {
            const x1 = i * 48 + 24;
            const x2 = (i + 1) * 48;
            return `Q ${x1} 9 ${x2} 2`;
          }).join(" ")}`}
          stroke="var(--border)"
          strokeWidth="1.25"
        />
        {Array.from({ length: BULB_COUNT }, (_, i) => {
          const cx = i * 48 + 24;
          const fill = bulbs[i % bulbs.length];
          const delay = `${((i * 0.37) % 2.4).toFixed(2)}s`;
          return (
            <g key={i}>
              <rect x={cx - 1.5} y={4.5} width="3" height="2.5" rx="0.5" fill="var(--muted-foreground)" />
              <ellipse
                cx={cx}
                cy={10.5}
                rx="3.2"
                ry="4.2"
                fill={fill}
                stroke="var(--border)"
                strokeWidth="0.5"
                className={isCalm ? undefined : "fest-bulb-twinkle"}
                style={
                  isCalm
                    ? undefined
                    : ({
                        animationDelay: delay,
                        "--fest-bulb-color": fill,
                      } as React.CSSProperties)
                }

              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
