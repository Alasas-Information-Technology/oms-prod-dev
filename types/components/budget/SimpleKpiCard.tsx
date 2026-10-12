"use client";

import { KpiBarBehindNumber } from "@/components/oms/dashboard/charts/KpiBarBehindNumber";
import { Sparkline } from "@/components/oms/dashboard/charts/Sparkline";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/components/ui/utils";
import { formatCompactNumberParts } from "@/lib/utils";
import { Icon } from "@iconify/react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import * as React from "react";

export type ZeroMeaning = "GOOD" | "NEEDS_ACTION" | "NO_DATA";

export type GenericKpiCardProps = {
  icon?: string | React.ComponentType<{ className?: string }> | React.ReactNode;
  value: number | string | bigint;
  title: string;
  description?: string;
  color?: string;
  bg?: string;
  className?: string;
  /** Whether the value represents a monetary currency amount (default: false) */
  isCurrency?: boolean;
  /** Optional custom prefix (e.g. "AED", "$", "+") */
  prefix?: string;
  /** Optional custom suffix (e.g. "%", "users") */
  suffix?: string;
  /** Optional link navigation target */
  href?: string;
  /** Optional external loading state */
  isLoading?: boolean;
  /** Whether to show the icon (default: true) */
  showIcon?: boolean;

  /** Optional sparkline / period trend data array */
  sparkline?: number[];
  /** Custom sparkline color override */
  sparklineColor?: string;
  /** Visual treatment: "bars" (bar-behind-number per U2, default) or "sparkline" (line) */
  visualTreatment?: "bars" | "sparkline";

  /** Comparison and Delta */
  delta?: {
    value: number;
    direction: "up" | "down";
    increaseIsGood: boolean;
    label?: string;
  };

  /** Zero states */
  zeroMeaning?: ZeroMeaning;
  zeroLabel?: string;

  /** When true, renders text and icons in white (ideal for dark, gradient, or image backgrounds) */
  whiteText?: boolean;
  /** Alias for whiteText */
  lightText?: boolean;
};

// Preset palette mapping for luminous, very light color 3D cards with pastel accents
function getKpiTheme(title: string, colorProp?: string, bgProp?: string) {
  const t = (title || "").toLowerCase();

  if (colorProp?.includes("red") || colorProp?.includes("rose")) {
    return {
      textColor: "text-rose-600",
      bgColor: "bg-rose-50/80",
      borderColor: "border-rose-200/60",
      sparklineHex: "#e11d48",
      glowHex: "#fda4af",
      iconBg: "bg-gradient-to-b from-rose-50 via-rose-50/80 to-rose-100/50",
      iconBorder: "border-rose-200/70",
    };
  }
  if (colorProp?.includes("orange") || colorProp?.includes("amber")) {
    return {
      textColor: "text-amber-600",
      bgColor: "bg-amber-50/80",
      borderColor: "border-amber-200/60",
      sparklineHex: "#d97706",
      glowHex: "#fde68a",
      iconBg: "bg-gradient-to-b from-amber-50 via-amber-50/80 to-amber-100/50",
      iconBorder: "border-amber-200/70",
    };
  }
  if (colorProp?.includes("blue") || colorProp?.includes("sky")) {
    return {
      textColor: "text-blue-600",
      bgColor: "bg-blue-50/80",
      borderColor: "border-blue-200/60",
      sparklineHex: "#2563eb",
      glowHex: "#bfdbfe",
      iconBg: "bg-gradient-to-b from-blue-50 via-blue-50/80 to-blue-100/50",
      iconBorder: "border-blue-200/70",
    };
  }
  if (colorProp?.includes("green") || colorProp?.includes("emerald")) {
    return {
      textColor: "text-emerald-600",
      bgColor: "bg-emerald-50/80",
      borderColor: "border-emerald-200/60",
      sparklineHex: "#059669",
      glowHex: "#a7f3d0",
      iconBg: "bg-gradient-to-b from-emerald-50 via-emerald-50/80 to-emerald-100/50",
      iconBorder: "border-emerald-200/70",
    };
  }
  if (colorProp?.includes("purple") || colorProp?.includes("violet")) {
    return {
      textColor: "text-purple-600",
      bgColor: "bg-purple-50/80",
      borderColor: "border-purple-200/60",
      sparklineHex: "#9333ea",
      glowHex: "#e9d5ff",
      iconBg: "bg-gradient-to-b from-purple-50 via-purple-50/80 to-purple-100/50",
      iconBorder: "border-purple-200/70",
    };
  }
  if (colorProp?.includes("indigo")) {
    return {
      textColor: "text-indigo-600",
      bgColor: "bg-indigo-50/80",
      borderColor: "border-indigo-200/60",
      sparklineHex: "#4f46e5",
      glowHex: "#c7d2fe",
      iconBg: "bg-gradient-to-b from-indigo-50 via-indigo-50/80 to-indigo-100/50",
      iconBorder: "border-indigo-200/70",
    };
  }
  if (colorProp?.includes("teal") || colorProp?.includes("cyan") || colorProp?.includes("brand-teal")) {
    return {
      textColor: "text-teal-600",
      bgColor: "bg-teal-50/80",
      borderColor: "border-teal-200/60",
      sparklineHex: "#0d9488",
      glowHex: "#99f6e4",
      iconBg: "bg-gradient-to-b from-teal-50 via-teal-50/80 to-teal-100/50",
      iconBorder: "border-teal-200/70",
    };
  }

  // Automatic smart thematic mapping based on KPI title
  if (
    t.includes("consumed") ||
    t.includes("actual") ||
    t.includes("complete") ||
    t.includes("verified") ||
    t.includes("available") ||
    t.includes("onboarding") ||
    t.includes("active")
  ) {
    return {
      textColor: "text-emerald-600",
      bgColor: "bg-emerald-50/80",
      borderColor: "border-emerald-200/60",
      sparklineHex: "#059669",
      glowHex: "#a7f3d0",
      iconBg: "bg-gradient-to-b from-emerald-50 via-emerald-50/80 to-emerald-100/50",
      iconBorder: "border-emerald-200/70",
    };
  }

  if (
    t.includes("lock") ||
    t.includes("commit") ||
    t.includes("pending") ||
    t.includes("warn") ||
    t.includes("expir") ||
    t.includes("watch")
  ) {
    return {
      textColor: "text-amber-600",
      bgColor: "bg-amber-50/80",
      borderColor: "border-amber-200/60",
      sparklineHex: "#d97706",
      glowHex: "#fde68a",
      iconBg: "bg-gradient-to-b from-amber-50 via-amber-50/80 to-amber-100/50",
      iconBorder: "border-amber-200/70",
    };
  }

  if (
    t.includes("volume") ||
    t.includes("candidate") ||
    t.includes("interview") ||
    t.includes("talent") ||
    t.includes("department")
  ) {
    return {
      textColor: "text-indigo-600",
      bgColor: "bg-indigo-50/80",
      borderColor: "border-indigo-200/60",
      sparklineHex: "#4f46e5",
      glowHex: "#c7d2fe",
      iconBg: "bg-gradient-to-b from-indigo-50 via-indigo-50/80 to-indigo-100/50",
      iconBorder: "border-indigo-200/70",
    };
  }

  if (
    t.includes("security") ||
    t.includes("failed") ||
    t.includes("threat") ||
    t.includes("incident") ||
    t.includes("exception")
  ) {
    return {
      textColor: "text-rose-600",
      bgColor: "bg-rose-50/80",
      borderColor: "border-rose-200/60",
      sparklineHex: "#e11d48",
      glowHex: "#fda4af",
      iconBg: "bg-gradient-to-b from-rose-50 via-rose-50/80 to-rose-100/50",
      iconBorder: "border-rose-200/70",
    };
  }

  if (
    t.includes("allocate") ||
    t.includes("action") ||
    t.includes("approval") ||
    t.includes("task") ||
    t.includes("session")
  ) {
    return {
      textColor: "text-blue-600",
      bgColor: "bg-blue-50/80",
      borderColor: "border-blue-200/60",
      sparklineHex: "#2563eb",
      glowHex: "#bfdbfe",
      iconBg: "bg-gradient-to-b from-blue-50 via-blue-50/80 to-blue-100/50",
      iconBorder: "border-blue-200/70",
    };
  }

  if (
    t.includes("vendor") ||
    t.includes("submission") ||
    t.includes("contract") ||
    t.includes("supplement")
  ) {
    return {
      textColor: "text-teal-600",
      bgColor: "bg-teal-50/80",
      borderColor: "border-teal-200/60",
      sparklineHex: "#0d9488",
      glowHex: "#99f6e4",
      iconBg: "bg-gradient-to-b from-teal-50 via-teal-50/80 to-teal-100/50",
      iconBorder: "border-teal-200/70",
    };
  }

  if (t.includes("transaction")) {
    return {
      textColor: "text-teal-600",
      bgColor: "bg-teal-50/80",
      borderColor: "border-teal-200/60",
      sparklineHex: "#0d9488",
      glowHex: "#99f6e4",
      iconBg: "bg-gradient-to-b from-teal-50 via-teal-50/80 to-teal-100/50",
      iconBorder: "border-teal-200/70",
    };
  }

  // Default Primary Theme (Very light Teal)
  return {
    textColor: "text-teal-600",
    bgColor: "bg-teal-50/80",
    borderColor: "border-teal-200/60",
    sparklineHex: "#0d9488",
    glowHex: "#99f6e4",
    iconBg: "bg-gradient-to-b from-teal-50 via-teal-50/80 to-teal-100/50",
    iconBorder: "border-teal-200/70",
  };
}

function renderKpiIcon(icon: GenericKpiCardProps["icon"]) {
  if (!icon) return null;
  if (typeof icon === "string") {
    return <Icon icon={icon} className="size-4 shrink-0 transition-transform duration-300" />;
  }
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === "function" || (typeof icon === "object" && icon !== null)) {
    const IconComponent = icon as React.ComponentType<{ className?: string }>;
    return <IconComponent className="size-4 shrink-0 transition-transform duration-300" />;
  }
  return null;
}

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

    // Check if string starts with currency prefix, e.g. "AED 2,813,400.00"
    const currencyMatch = str.match(/^([A-Za-z]{3}|\$|€|£)\s*/);
    if (currencyMatch) {
      if (!effectivePrefix) effectivePrefix = currencyMatch[1];
      str = str.slice(currencyMatch[0].length);
    } else if (!effectivePrefix && isCurrency) {
      effectivePrefix = "AED";
    }

    const dotIndex = str.lastIndexOf(".");
    if (dotIndex !== -1 && dotIndex >= str.length - 4) {
      integer = str.slice(0, dotIndex);
      fraction = str.slice(dotIndex);
    } else {
      const num = Number(str.replace(/,/g, ""));
      if (!isNaN(num)) {
        const parts = formatCompactNumberParts(num);
        integer = parts.integer;
        fraction = parts.fraction;
        if (num === 0) isZero = true;
      } else {
        integer = str;
      }
    }

    const cleanNum = Number(str.replace(/,/g, ""));
    if (!isNaN(cleanNum) && cleanNum === 0) isZero = true;
  } else {
    const num = Number(value);
    if (!effectivePrefix && isCurrency) effectivePrefix = "AED";
    const parts = formatCompactNumberParts(value);
    integer = parts.integer;
    fraction = parts.fraction;
    if (isNaN(num) || num === 0) isZero = true;
  }

  return {
    effectivePrefix,
    integer,
    fraction,
    isZero,
  };
}

function Shimmer({ className }: { className?: string }) {
  return (
    <div
      className={cn("rounded-md animate-shine motion-reduce:animate-none", className)}
      style={{
        backgroundImage:
          "linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)",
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
}: GenericKpiCardProps) {
  // Support explicit prop or automatic detection via className
  const isWhite = Boolean(
    whiteText ||
    lightText ||
    className?.includes("text-white")
  );

  // Compute theme colors matching very light 3D palette
  const theme = React.useMemo(() => getKpiTheme(title, color, bg), [title, color, bg]);

  // Robust numeral formatting separating prefix, integer and fraction
  const { effectivePrefix, integer, fraction, isZero } = React.useMemo(
    () => parseKpiValue(value, isCurrency, prefix),
    [value, isCurrency, prefix]
  );

  const hasSparkline = Boolean(sparkline && sparkline.length > 0);
  const activeSparklineColor = sparklineColor || (isWhite ? "#ffffff" : theme.sparklineHex);

  const cardBody = (
    <Card
      aria-busy={isLoading}
      className={cn(
        "group relative rounded-2xl p-4 sm:p-5 flex flex-col justify-between overflow-hidden select-text",
        // Luminous Very Light Color Surface:
        "bg-white",
        "bg-gradient-to-b from-white via-[#FCFCFD] to-[#F8FAFC]",
        // 3D Layered Elevation Shadows (Light & Soft, Zero Darkness):
        "shadow-[0_2px_4px_rgba(0,0,0,0.02),0_8px_16px_-4px_rgba(0,0,0,0.04),0_16px_28px_-6px_rgba(0,0,0,0.03),inset_0_1px_0_0_#ffffff]",
        // 3D Delicate Light Border with Soft Bevel:
        "border border-slate-200/70 border-b-slate-200/90",
        // Interactive 3D Physics (Smooth Lift + Expanded Soft Shadow on Hover):
        "transition-all duration-300 ease-out",
        "hover:-translate-y-1 hover:shadow-[0_4px_8px_rgba(0,0,0,0.03),0_14px_28px_-4px_rgba(0,0,0,0.07),0_24px_40px_-8px_rgba(0,0,0,0.05),inset_0_1px_0_0_#ffffff]",
        "hover:border-slate-300",
        isWhite && "text-white",
        className?.includes("bg-[url") && "bg-cover bg-center",
        href && "cursor-pointer",
        hasSparkline ? "min-h-[152px]" : "min-h-[126px]",
        className
      )}
    >
      {/* 3D Top Edge Specular Catchlight (Polished Glass Edge) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white to-transparent opacity-100 rounded-t-2xl"
        aria-hidden="true"
      />

      {/* 3D Corner Ambient Fresnel Bloom (Very Soft Pastel) */}
      <div
        className="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full blur-2xl opacity-25 transition-opacity duration-300 group-hover:opacity-45"
        style={{ background: theme.glowHex }}
        aria-hidden="true"
      />

      {/* 3D Grounding Bottom Lip / Accent Bar */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] opacity-60 group-hover:opacity-90 transition-opacity duration-300 rounded-b-2xl"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${theme.glowHex} 50%, transparent 100%)`,
        }}
        aria-hidden="true"
      />

      {isLoading ? (
        <div className="flex flex-col justify-between h-full w-full">
          <div className="flex items-start justify-between">
            <Shimmer className={cn("h-3.5 w-24 mt-1", isWhite && "bg-white/20")} />
            {showIcon && <Shimmer className={cn("size-9 rounded-xl", isWhite && "bg-white/20")} />}
          </div>
          <Shimmer className={cn("h-8 w-28 my-auto", isWhite && "bg-white/20")} />
          <Shimmer className={cn("h-3 w-32 mb-1", isWhite && "bg-white/20")} />
          {hasSparkline && <Shimmer className={cn("h-6 w-full mt-1.5", isWhite && "bg-white/20")} />}
        </div>
      ) : (
        <div className="flex flex-col justify-between h-full w-full relative z-10">
          {/* Top Row: Title and 3D Beveled Floating Icon Tile */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "text-xs font-semibold tracking-wider uppercase truncate leading-snug",
                isWhite ? "text-white/90" : "text-slate-500"
              )}
            >
              {title}
            </span>

            {/* 3D Floating Icon Tile (Light Embossed Ceramic/Glass Coin) */}
            {showIcon && icon && (
              <div
                className={cn(
                  "relative size-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ease-out",
                  "border shadow-[0_2px_6px_rgba(0,0,0,0.04),inset_0_1px_0_0_#ffffff]",
                  "group-hover:scale-110 group-hover:-translate-y-0.5 group-hover:shadow-[0_4px_10px_rgba(0,0,0,0.06),inset_0_1px_0_0_#ffffff]",
                  theme.iconBg,
                  theme.iconBorder
                )}
              >
                {/* Specular gloss highlight on top of icon tile */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-white/90 rounded-t-xl" />
                <div className={cn("size-4 flex items-center justify-center", theme.textColor)}>
                  {renderKpiIcon(icon)}
                </div>
              </div>
            )}
          </div>

          {/* Middle Row: Main Numeral with Refined Weight Contrast */}
          <div className="flex items-baseline gap-1.5 flex-1 mt-1.5 mb-0.5">
            {effectivePrefix && (
              <span
                className={cn(
                  "inline-flex items-center text-[10px] sm:text-[11px] font-medium tracking-wide px-1.5 py-0.5 rounded-md self-center leading-none",
                  "bg-slate-100/80 border border-slate-200/70 text-slate-500 shadow-[inset_0_1px_0_#ffffff]",
                  isWhite && "bg-white/20 border-white/30 text-white shadow-none"
                )}
              >
                {effectivePrefix}
              </span>
            )}
            <span className="tabular-nums leading-none flex items-baseline">
              <span
                className={cn(
                  "text-2xl sm:text-[26px] font-semibold tracking-tight",
                  isWhite ? "text-white" : "text-slate-800"
                )}
              >
                {integer}
              </span>
              {fraction && (
                <span
                  className={cn(
                    "text-2xl sm:text-[26px] font-normal tracking-tight text-slate-400",
                    isWhite && "text-white/70"
                  )}
                >
                  {fraction}
                </span>
              )}
              {suffix && (
                <span
                  className={cn(
                    "text-2xl sm:text-[26px] font-normal tracking-tight pl-1 text-slate-400",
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
                  "inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full border leading-none shadow-[inset_0_1px_0_0_#ffffff]",
                  zeroMeaning === "GOOD"
                    ? "bg-emerald-50/90 text-emerald-700 border-emerald-200/70"
                    : zeroMeaning === "NEEDS_ACTION"
                    ? "bg-amber-50/90 text-amber-700 border-amber-200/70"
                    : "bg-slate-50 text-slate-500 border-slate-200/60"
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
                    "truncate text-xs",
                    isWhite ? "text-white/80" : "text-slate-500"
                  )}
                >
                  {delta.label || "vs last month"}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 tabular-nums font-bold px-1.5 py-0.5 rounded-md border text-[11px] shadow-[inset_0_1px_0_0_#ffffff]",
                    (delta.direction === "up" && delta.increaseIsGood) ||
                      (delta.direction === "down" && !delta.increaseIsGood)
                      ? isWhite
                        ? "bg-white/20 border-white/30 text-emerald-200"
                        : "bg-emerald-50/90 border-emerald-200/70 text-emerald-700"
                      : isWhite
                        ? "bg-white/20 border-white/30 text-rose-200"
                        : "bg-rose-50/90 border-rose-200/70 text-rose-700"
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
                      className="size-1.5 rounded-full shrink-0"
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
      )}
    </Card>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl">
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}
