
"use client";

import { KpiBarBehindNumber } from "@/components/oms/dashboard/charts/KpiBarBehindNumber";
import { Sparkline } from "@/components/oms/dashboard/charts/Sparkline";
import { MagicCard } from "@/components/ui/magic-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/components/ui/utils";
import { formatCompactNumberParts } from "@/lib/utils";
import { getComplementaryColor } from "@/lib/utils/colors";
import { DirhamSymbol } from "dirham/react";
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

  const safeHex = (color && color.startsWith("#"))
    ? color
    : (theme.glowHex && theme.glowHex.startsWith("#"))
      ? theme.glowHex
      : "#262C50";
  const complementary = safeHex.startsWith("#") && (safeHex.length === 4 || safeHex.length === 7)
    ? getComplementaryColor(safeHex)
    : "#4AB7B6";

  const safeHex = (color && color.startsWith("#"))
    ? color
    : (theme.glowHex && theme.glowHex.startsWith("#"))
      ? theme.glowHex
      : "#262C50";
  const complementary = safeHex.startsWith("#") && (safeHex.length === 4 || safeHex.length === 7)
    ? getComplementaryColor(safeHex)
    : "#4AB7B6";

  const cardBody = (
    <MagicCard
      aria-busy={isLoading}
      gradientColor={`${safeHex}35`}
      gradientFrom={`${complementary}90`}
      gradientTo={`${safeHex}90`}
      className={cn(
        "group relative rounded-lg border border-border/80 bg-card flex flex-col justify-between overflow-hidden select-text transition-all duration-200 ease-out",
        compact
          ? "p-3.5 min-h-[96px]"
          : "p-4.5 " + (hasSparkline ? "min-h-[140px]" : "min-h-[102px]"),
        "hover:-translate-y-0.5 active:translate-y-0 hover:shadow-md",
        isWhite && "text-white",
        className?.includes("bg-[url") && "bg-cover bg-center",
        href && "cursor-pointer",
        className
      )}
    >
      {isLoading ? (
        <div className="flex flex-col justify-between h-full w-full">
          <div className="flex items-start justify-between">
            <Shimmer className={cn("h-3.5 w-24 mt-1", isWhite && "bg-white/20")} />
            {showIcon && <Shimmer className={cn("size-8 rounded-md", isWhite && "bg-white/20")} />}
          </div>
          <Shimmer className={cn("h-8 w-28 my-auto", isWhite && "bg-white/20")} />
          <Shimmer className={cn("h-3 w-32 mb-1", isWhite && "bg-white/20")} />
          {hasSparkline && <Shimmer className={cn("h-6 w-full mt-1.5", isWhite && "bg-white/20")} />}
        </div>
      ) : (
        <div className="flex flex-col justify-between h-full w-full relative z-10">
          {/* Top Row: Title and Standardized Tinted Icon Badge */}
          <div className="flex items-start justify-between gap-2">
            <span
              className={cn(
                "text-[11px] font-semibold tracking-wider uppercase truncate leading-snug",
                isWhite ? "text-white/90" : "text-muted-foreground"
              )}
            >
              {title}
            </span>

            {/* Standardized Requisition-Style Tinted Icon Tile */}
            {showIcon && icon && (
              <div
                className={cn(
                  "relative flex items-center justify-center shrink-0 transition-transform duration-200 ease-out size-8 rounded-md shadow-2xs border border-border/60",
                  theme.iconBg,
                  "group-hover:scale-105"
                )}
              >
                <div className={cn("size-4 flex items-center justify-center", theme.textColor)}>
                  {renderKpiIcon(icon)}
                </div>
              </div>
            )}
          </div>

          {/* Middle Row: Main Numeral matching Requisition 3xl/4xl Standard */}
          <div className={cn("flex items-baseline gap-1.5 flex-1", compact ? "mt-1 mb-0" : "mt-2 mb-1")}>
            {effectivePrefix && (
              <span
                className={cn(
                  "inline-flex items-center justify-center text-[10px] sm:text-[11px] font-medium tracking-wide px-1.5 py-0.5 rounded-sm self-center leading-none",
                  "bg-muted/70 border border-border/80 text-muted-foreground shadow-2xs",
                  isWhite && "bg-white/20 border-white/30 text-white shadow-none"
                )}
              >
                {effectivePrefix.toUpperCase() === "AED" ? (
                  <DirhamSymbol size={13} weight="semibold" className="inline-block" />
                ) : (
                  effectivePrefix
                )}
              </span>

              {/* Exact Requests KPI number styling */}
            <h2
              className={cn(
                compact ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl",
                "font-medium tracking-tight",
                isWhite ? "text-white" : "text-foreground"
              )}
            >
              {integer}
            </span>
            {fraction && (
              <span
                className={cn(
                  compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl",
                  "font-normal tracking-tight text-muted-foreground/70",
                  isWhite && "text-white/70"
                )}
              >
                {fraction}
              </span>
            )}
            {suffix && (
              <span
                className={cn(
                  "text-xl sm:text-2xl font-normal tracking-tight pl-1 text-muted-foreground/70",
                  isWhite && "text-white/70"
                )}
              >
                {suffix}
              </span>
            )}
          </span>
        </div>

          {/* Bottom Row: Delta, Zero State, or Description */}
      <div className="flex items-center justify-between mt-auto pt-1">
        {isZero && zeroMeaning ? (
          <div
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border border-b-2 leading-none shadow-[0_1px_2px_rgba(0,0,0,0.04),inset_0_1px_0_#ffffff]",
              zeroMeaning === "GOOD"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 border-b-emerald-300"
                : zeroMeaning === "NEEDS_ACTION"
                  ? "bg-amber-50 text-amber-700 border-amber-200 border-b-amber-300"
                  : "bg-slate-50 text-slate-600 border-slate-200 border-b-slate-300"
            )}
          >
            {zeroMeaning === "GOOD" && <CheckCircle2 className="size-3.5 shrink-0" />}
            {zeroMeaning === "NEEDS_ACTION" && <AlertCircle className="size-3.5 shrink-0" />}
            <span className="truncate">
              {zeroLabel || (zeroMeaning === "NO_DATA" ? "Nothing recorded yet" : "No items")}
            </span>
          </div>
        ) : delta ? (
          <div className="flex items-center gap-1.5 text-xs font-medium leading-none">
            <span
              className={cn(
                "truncate text-xs font-medium",
                isWhite ? "text-white/80" : "text-slate-500"
              )}
            >
              {delta.label || "vs last month"}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-0.5 tabular-nums font-bold px-1.5 py-0.5 rounded-md border border-b-2 text-[11px] shadow-[0_1px_2px_rgba(0,0,0,0.04),inset_0_1px_0_#ffffff]",
                (delta.direction === "up" && delta.increaseIsGood) ||
                  (delta.direction === "down" && !delta.increaseIsGood)
                  ? isWhite
                    ? "bg-white/20 border-white/30 text-emerald-200"
                    : "bg-emerald-50 border-emerald-200 border-b-emerald-300 text-emerald-700"
                  : isWhite
                    ? "bg-white/20 border-white/30 text-rose-200"
                    : "bg-rose-50 border-rose-200 border-b-rose-300 text-rose-700"
              )}
            >
              <span>{delta.direction === "up" ? "↗" : "↘"}</span>
              <span>{Math.abs(delta.value)}%</span>
            </span>
          </div>
        ) : description ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <p
                className={cn(
                  "text-xs font-medium truncate cursor-help leading-none flex items-center gap-1.5",
                  isWhite ? "text-white/80" : "text-slate-500"
                )}
              >
                <span
                  className="size-1.5 rounded-full shrink-0 shadow-xs"
                  style={{ background: theme.glowHex }}
                />
                {description}
              </p>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">{description}</p>
            </TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-xs opacity-0 leading-none">-</span>
        )}
      </div>

      {/* Visual Trend: Bar-behind-number or Sparkline */}
      {sparkline && sparkline.length > 0 && (
        <div
          className={cn(
            "mt-2 pt-2 -mx-2 -mb-2 border-t overflow-visible",
            isWhite ? "border-white/15" : "border-slate-100"
          )}
        >
          {visualTreatment === "sparkline" ? (
            <Sparkline
              data={sparkline}
              height={28}
              color={activeSparklineColor}
            />
          ) : (
            <KpiBarBehindNumber
              data={sparkline}
              height={32}
              color={activeSparklineColor}
              accessibilitySummary={`Trend bars for ${title}`}
            />
          )}
        </div>
      )}
    </div>
  )
}
    </MagicCard >
  );

// Preserve existing link navigation.
if (href) {
  return (
    <Link href={href} className="block h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-lg">
      {cardBody}
    </Link>
  );
}

return cardBody;
}
