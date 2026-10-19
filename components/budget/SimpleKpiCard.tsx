
"use client";

import * as React from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

import { Card } from "@/components/ui/card";
import { MagicCard } from "@/components/ui/magic-card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { Sparkline } from "@/components/oms/dashboard/charts/Sparkline";
import { KpiBarBehindNumber } from "@/components/oms/dashboard/charts/KpiBarBehindNumber";
import { cn, formatCompactNumberParts } from "@/lib/utils";
import { getComplementaryColor } from "@/lib/utils/colors";

export type ZeroMeaning = "GOOD" | "NEEDS_ACTION" | "NO_DATA";

export type GenericKpiCardProps = {
  icon?:
    | string
    | React.ComponentType<{ className?: string }>
    | React.ReactNode;
  value: number | string | bigint;
  title: string;
  description?: string;
  color?: string;
  bg?: string;
  className?: string;
  isCurrency?: boolean;
  prefix?: string;
  suffix?: string;
  href?: string;
  isLoading?: boolean;
  showIcon?: boolean;
  sparkline?: number[];
  sparklineColor?: string;
  visualTreatment?: "bars" | "sparkline";
  delta?: {
    value: number;
    direction: "up" | "down";
    increaseIsGood: boolean;
    label?: string;
  };
  zeroMeaning?: ZeroMeaning;
  zeroLabel?: string;
  whiteText?: boolean;
  lightText?: boolean;
  compact?: boolean;

  // Optional KPI filter interaction.
  // Existing cards do not need to supply these.
  isActive?: boolean;
  onClick?: () => void;

  // Optional icon colors, matching RequestsKpiCard.
  iconColor?: string;
  iconBg?: string;
};

const COLORS = {
  blue: {
    hex: "#2b7fff",
    iconColor: "text-blue-500 dark:text-blue-400",
    iconBg: "bg-blue-500/20",
  },
  pink: {
    hex: "#fb64b6",
    iconColor: "text-pink-600 dark:text-pink-400",
    iconBg: "bg-pink-500/20",
  },
  amber: {
    hex: "#ffb900",
    iconColor: "text-amber-600 dark:text-amber-400",
    iconBg: "bg-amber-500/20",
  },
  emerald: {
    hex: "#00d492",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-500/20",
  },
  red: {
    hex: "#f43f5e",
    iconColor: "text-rose-600 dark:text-rose-400",
    iconBg: "bg-rose-500/20",
  },
  purple: {
    hex: "#a855f7",
    iconColor: "text-purple-600 dark:text-purple-400",
    iconBg: "bg-purple-500/20",
  },
  indigo: {
    hex: "#6366f1",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    iconBg: "bg-indigo-500/20",
  },
  teal: {
    hex: "#14b8a6",
    iconColor: "text-teal-600 dark:text-teal-400",
    iconBg: "bg-teal-500/20",
  },
};

type PaletteName = keyof typeof COLORS;

function resolvePalette(
  title: string,
  color?: string,
  bg?: string
) {
  const explicit = `${color ?? ""} ${bg ?? ""}`.toLowerCase();
  const text = title.toLowerCase();

  let palette: PaletteName = "teal";

  if (explicit.trim()) {
    if (/red|rose/.test(explicit)) palette = "red";
    else if (/pink|fuchsia/.test(explicit)) palette = "pink";
    else if (/orange|amber|yellow/.test(explicit)) palette = "amber";
    else if (/indigo/.test(explicit)) palette = "indigo";
    else if (/purple|violet/.test(explicit)) palette = "purple";
    else if (/green|emerald/.test(explicit)) palette = "emerald";
    else if (/teal|cyan/.test(explicit)) palette = "teal";
    else if (/blue|sky/.test(explicit)) palette = "blue";
  } else if (
    /pending|locked|commit|warning|expiry|expired/.test(text)
  ) {
    palette = "amber";
  } else if (
    /active|available|consumed|complete|verified/.test(text)
  ) {
    palette = "emerald";
  } else if (
    /failed|security|threat|incident|exception/.test(text)
  ) {
    palette = "red";
  } else if (
    /budget|allocation|approval|task/.test(text)
  ) {
    palette = "blue";
  } else if (
    /resource|candidate|department|interview/.test(text)
  ) {
    palette = "indigo";
  }

  const preset = COLORS[palette];

  // Custom hex colors continue working.
  const accent =
    color && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)
      ? color
      : preset.hex;

  return {
    accent,
    iconColor: preset.iconColor,
    iconBg: preset.iconBg,
  };
}

function renderKpiIcon(
  icon: GenericKpiCardProps["icon"]
): React.ReactNode {
  if (!icon) return null;

  if (typeof icon === "string") {
    return (
      <Icon
        icon={icon}
        className="size-4.5 shrink-0"
      />
    );
  }

  if (React.isValidElement(icon)) return icon;

  if (
    typeof icon === "function" ||
    (typeof icon === "object" && icon !== null)
  ) {
    const IconComponent = icon as React.ComponentType<{
      className?: string;
    }>;

    return <IconComponent className="size-4.5" />;
  }

  return null;
}

// Preserves the existing number and currency parsing.
function parseKpiValue(
  value: number | string | bigint,
  isCurrency: boolean,
  prefix?: string
) {
  let effectivePrefix = prefix;
  let integer = "0";
  let fraction = "";
  let isZero = false;

  if (typeof value === "string") {
    let str = value.trim();

    const currencyMatch = str.match(
      /^([A-Za-z]{3}|\$|€|£)\s*/
    );

    if (currencyMatch) {
      if (!effectivePrefix) {
        effectivePrefix = currencyMatch[1];
      }
      str = str.slice(currencyMatch[0].length);
    } else if (!effectivePrefix && isCurrency) {
      effectivePrefix = "AED";
    }

    const dotIndex = str.lastIndexOf(".");

    if (
      dotIndex !== -1 &&
      dotIndex >= str.length - 4
    ) {
      integer = str.slice(0, dotIndex);
      fraction = str.slice(dotIndex);
    } else {
      const number = Number(str.replace(/,/g, ""));

      if (!Number.isNaN(number)) {
        const parts = formatCompactNumberParts(number);
        integer = parts.integer;
        fraction = parts.fraction;
        isZero = number === 0;
      } else {
        integer = str;
      }
    }

    const numericValue = Number(str.replace(/,/g, ""));
    if (!Number.isNaN(numericValue) && numericValue === 0) {
      isZero = true;
    }
  } else {
    const number = Number(value);

    if (!effectivePrefix && isCurrency) {
      effectivePrefix = "AED";
    }

    const parts = formatCompactNumberParts(value);
    integer = parts.integer;
    fraction = parts.fraction;

    isZero = !Number.isFinite(number) || number === 0;
  }

  return { effectivePrefix, integer, fraction, isZero };
}

function Shimmer({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      className={cn(
        "animate-shine rounded-md motion-reduce:animate-none",
        className
      )}
      style={{
        backgroundImage:
          "linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%)",
        backgroundSize: "200% 100%",
      }}
    />
  );
}

export function SimpleKpiCard({
  icon,
  value,
  title,
  description,
  color,
  bg,
  className,
  isCurrency = false,
  prefix,
  suffix,
  href,
  isLoading = false,
  showIcon = true,
  sparkline,
  sparklineColor,
  visualTreatment = "sparkline",
  delta,
  zeroMeaning,
  zeroLabel,
  whiteText = false,
  lightText = false,
  compact = false,
  isActive = false,
  onClick,
  iconColor,
  iconBg,
}: GenericKpiCardProps) {
  const isWhite = Boolean(
    whiteText ||
    lightText ||
    className?.includes("text-white")
  );

  const palette = resolvePalette(title, color, bg);
  const complementary = getComplementaryColor(
    palette.accent
  );

  const { effectivePrefix, integer, fraction, isZero } =
    React.useMemo(
      () => parseKpiValue(value, isCurrency, prefix),
      [value, isCurrency, prefix]
    );

  const hasSparkline = Boolean(
    sparkline && sparkline.length > 0
  );

  const sparkColor =
    sparklineColor ||
    (isWhite ? "#ffffff" : palette.accent);

  const hasDetails = Boolean(
    description ||
    delta ||
    (isZero && zeroMeaning)
  );

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLDivElement>
  ) {
    if (!onClick || href) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick();
    }
  }

  const cardBody = (
    <Card
      aria-busy={isLoading}
      aria-pressed={onClick && !href ? isActive : undefined}
      role={onClick && !href ? "button" : undefined}
      tabIndex={onClick && !href ? 0 : undefined}
      onClick={!href ? onClick : undefined}
      onKeyDown={handleKeyDown}
      className={cn(
        className,
        "p-0 border-none! relative",
        "hover:-translate-y-0.5 active:translate-y-0",
        "hover:shadow-2xl hover:!shadow-[#f05100]",
        (href || onClick) && "cursor-pointer"
      )}
    >
      <MagicCard
        gradientColor={`${palette.accent}35`}
        gradientFrom={`${complementary}90`}
        gradientTo={`${palette.accent}90`}
        className={cn(
          "bg-card! group relative flex flex-row! justify-between text-left p-4.5 rounded-xl transition-all duration-200 cursor-pointer min-h-[80px] w-full",
          compact && "p-3.5",
          (hasDetails || hasSparkline) && "h-full"
        )}
      >
        {isLoading ? (
          <div className="min-w-0 w-full space-y-4">
            <Shimmer className="h-3 w-24" />
            <Shimmer className="h-9 w-28" />
            {hasDetails && (
              <Shimmer className="h-3 w-32" />
            )}
            {hasSparkline && (
              <Shimmer className="h-7 w-full" />
            )}
          </div>
        ) : (
          <>
            <div className="min-w-0 w-full">
              {/* Exact Requests KPI title styling */}
              <span
                className={cn(
                  "block text-[11px] mb-4 font-semibold uppercase tracking-wider whitespace-nowrap text-muted-foreground",
                  isWhite && "text-white/90"
                )}
              >
                {title}
              </span>

              {/* Exact Requests KPI number styling */}
              <h2
                className={cn(
                  "block text-4xl font-medium tracking-tight text-foreground leading-none",
                  isWhite && "text-white"
                )}
              >
                <span className="text-4xl font-medium">
                  {effectivePrefix && (
                    <span className="mr-2 text-[0.55em] align-middle">
                      {effectivePrefix}
                    </span>
                  )}

                  {integer}
                  {fraction}
                  {suffix && (
                    <span className="ml-1 text-[0.55em]">
                      {suffix}
                    </span>
                  )}
                </span>
              </h2>

              {/* Existing optional behavior remains intact */}
              {isZero && zeroMeaning ? (
                <div
                  className={cn(
                    "mt-3 inline-flex items-center gap-1.5 text-xs font-semibold",
                    zeroMeaning === "GOOD"
                      ? "text-emerald-600"
                      : zeroMeaning === "NEEDS_ACTION"
                        ? "text-amber-600"
                        : "text-muted-foreground"
                  )}
                >
                  {zeroMeaning === "GOOD" && (
                    <CheckCircle2 className="size-3.5" />
                  )}
                  {zeroMeaning === "NEEDS_ACTION" && (
                    <AlertCircle className="size-3.5" />
                  )}

                  {zeroLabel ||
                    (zeroMeaning === "NO_DATA"
                      ? "Nothing recorded yet"
                      : "No items")}
                </div>
              ) : delta ? (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-muted-foreground">
                    {delta.label || "vs last month"}
                  </span>

                  <span
                    className={cn(
                      "font-semibold",
                      (delta.direction === "up" &&
                        delta.increaseIsGood) ||
                        (delta.direction === "down" &&
                          !delta.increaseIsGood)
                        ? "text-emerald-600"
                        : "text-rose-600"
                    )}
                  >
                    {delta.direction === "up" ? "↗" : "↘"}
                    {" "}
                    {Math.abs(delta.value)}%
                  </span>
                </div>
              ) : description ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <p
                      className={cn(
                        "mt-3 truncate text-xs text-muted-foreground cursor-help",
                        isWhite && "text-white/80"
                      )}
                    >
                      {description}
                    </p>
                  </TooltipTrigger>

                  <TooltipContent>
                    <p className="text-xs">{description}</p>
                  </TooltipContent>
                </Tooltip>
              ) : null}

              {hasSparkline && sparkline && (
                <div className="mt-3 border-t border-border/40 pt-2">
                  {visualTreatment === "sparkline" ? (
                    <Sparkline
                      data={sparkline}
                      height={28}
                      color={sparkColor}
                    />
                  ) : (
                    <KpiBarBehindNumber
                      data={sparkline}
                      height={32}
                      color={sparkColor}
                      accessibilitySummary={`Trend bars for ${title}`}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Same layout element as RequestsKpiCard */}
            <div className="flex items-center justify-between w-full" />
          </>
        )}
      </MagicCard>

      {/* Exact Requests KPI icon positioning/styling */}
      {showIcon && icon && (
        <span
          className={cn(
            "size-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
            iconBg || palette.iconBg,
            iconColor || palette.iconColor,
            "absolute right-4 top-4"
          )}
        >
          {renderKpiIcon(icon)}
        </span>
      )}
    </Card>
  );

  // Preserve existing link navigation.
  if (href) {
    return (
      <Link
        href={href}
        className="block h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
      >
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}
