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
  /** When true, renders a slightly more compact card height with tighter vertical rhythm */
  compact?: boolean;
};

// Preset palette mapping for 3D elevation, tactile extruded icon badges, and ambient lighting
function getKpiTheme(title: string, colorProp?: string, bgProp?: string) {
  void bgProp;
  const t = (title || "").toLowerCase();

  if (colorProp?.includes("red") || colorProp?.includes("rose")) {
    return {
      textColor: "text-rose-600",
      bgColor: "bg-rose-50/80",
      borderColor: "border-rose-200",
      sparklineHex: "#e11d48",
      glowHex: "#f43f5e",
      iconBg: "bg-gradient-to-b from-white via-rose-50/70 to-rose-100/80",
      iconBorder: "border-rose-200/90 border-b-[2.5px] border-b-rose-300",
      iconShadow: "shadow-[0_2px_6px_rgba(244,63,94,0.15),inset_0_1px_0_#ffffff]",
    };
  }
  if (colorProp?.includes("orange") || colorProp?.includes("amber")) {
    return {
      textColor: "text-amber-600",
      bgColor: "bg-amber-50/80",
      borderColor: "border-amber-200",
      sparklineHex: "#d97706",
      glowHex: "#f59e0b",
      iconBg: "bg-gradient-to-b from-white via-amber-50/70 to-amber-100/80",
      iconBorder: "border-amber-200/90 border-b-[2.5px] border-b-amber-300",
      iconShadow: "shadow-[0_2px_6px_rgba(245,158,11,0.15),inset_0_1px_0_#ffffff]",
    };
  }
  if (colorProp?.includes("blue") || colorProp?.includes("sky")) {
    return {
      textColor: "text-blue-600",
      bgColor: "bg-blue-50/80",
      borderColor: "border-blue-200",
      sparklineHex: "#2563eb",
      glowHex: "#3b82f6",
      iconBg: "bg-gradient-to-b from-white via-blue-50/70 to-blue-100/80",
      iconBorder: "border-blue-200/90 border-b-[2.5px] border-b-blue-300",
      iconShadow: "shadow-[0_2px_6px_rgba(59,130,246,0.15),inset_0_1px_0_#ffffff]",
    };
  }
  if (colorProp?.includes("green") || colorProp?.includes("emerald")) {
    return {
      textColor: "text-emerald-600",
      bgColor: "bg-emerald-50/80",
      borderColor: "border-emerald-200",
      sparklineHex: "#059669",
      glowHex: "#10b981",
      iconBg: "bg-gradient-to-b from-white via-emerald-50/70 to-emerald-100/80",
      iconBorder: "border-emerald-200/90 border-b-[2.5px] border-b-emerald-300",
      iconShadow: "shadow-[0_2px_6px_rgba(16,185,129,0.15),inset_0_1px_0_#ffffff]",
    };
  }
  if (colorProp?.includes("purple") || colorProp?.includes("violet")) {
    return {
      textColor: "text-purple-600",
      bgColor: "bg-purple-50/80",
      borderColor: "border-purple-200",
      sparklineHex: "#9333ea",
      glowHex: "#a855f7",
      iconBg: "bg-gradient-to-b from-white via-purple-50/70 to-purple-100/80",
      iconBorder: "border-purple-200/90 border-b-[2.5px] border-b-purple-300",
      iconShadow: "shadow-[0_2px_6px_rgba(168,85,247,0.15),inset_0_1px_0_#ffffff]",
    };
  }
  if (colorProp?.includes("indigo")) {
    return {
      textColor: "text-indigo-600",
      bgColor: "bg-indigo-50/80",
      borderColor: "border-indigo-200",
      sparklineHex: "#4f46e5",
      glowHex: "#6366f1",
      iconBg: "bg-gradient-to-b from-white via-indigo-50/70 to-indigo-100/80",
      iconBorder: "border-indigo-200/90 border-b-[2.5px] border-b-indigo-300",
      iconShadow: "shadow-[0_2px_6px_rgba(99,102,241,0.15),inset_0_1px_0_#ffffff]",
    };
  }
  if (colorProp?.includes("teal") || colorProp?.includes("cyan") || colorProp?.includes("brand-teal")) {
    return {
      textColor: "text-teal-600",
      bgColor: "bg-teal-50/80",
      borderColor: "border-teal-200",
      sparklineHex: "#0d9488",
      glowHex: "#14b8a6",
      iconBg: "bg-gradient-to-b from-white via-teal-50/70 to-teal-100/80",
      iconBorder: "border-teal-200/90 border-b-[2.5px] border-b-teal-300",
      iconShadow: "shadow-[0_2px_6px_rgba(20,184,166,0.15),inset_0_1px_0_#ffffff]",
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
      borderColor: "border-emerald-200",
      sparklineHex: "#059669",
      glowHex: "#10b981",
      iconBg: "bg-gradient-to-b from-white via-emerald-50/70 to-emerald-100/80",
      iconBorder: "border-emerald-200/90 border-b-[2.5px] border-b-emerald-300",
      iconShadow: "shadow-[0_2px_6px_rgba(16,185,129,0.15),inset_0_1px_0_#ffffff]",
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
      borderColor: "border-amber-200",
      sparklineHex: "#d97706",
      glowHex: "#f59e0b",
      iconBg: "bg-gradient-to-b from-white via-amber-50/70 to-amber-100/80",
      iconBorder: "border-amber-200/90 border-b-[2.5px] border-b-amber-300",
      iconShadow: "shadow-[0_2px_6px_rgba(245,158,11,0.15),inset_0_1px_0_#ffffff]",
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
      borderColor: "border-indigo-200",
      sparklineHex: "#4f46e5",
      glowHex: "#6366f1",
      iconBg: "bg-gradient-to-b from-white via-indigo-50/70 to-indigo-100/80",
      iconBorder: "border-indigo-200/90 border-b-[2.5px] border-b-indigo-300",
      iconShadow: "shadow-[0_2px_6px_rgba(99,102,241,0.15),inset_0_1px_0_#ffffff]",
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
      borderColor: "border-rose-200",
      sparklineHex: "#e11d48",
      glowHex: "#f43f5e",
      iconBg: "bg-gradient-to-b from-white via-rose-50/70 to-rose-100/80",
      iconBorder: "border-rose-200/90 border-b-[2.5px] border-b-rose-300",
      iconShadow: "shadow-[0_2px_6px_rgba(244,63,94,0.15),inset_0_1px_0_#ffffff]",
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
      borderColor: "border-blue-200",
      sparklineHex: "#2563eb",
      glowHex: "#3b82f6",
      iconBg: "bg-gradient-to-b from-white via-blue-50/70 to-blue-100/80",
      iconBorder: "border-blue-200/90 border-b-[2.5px] border-b-blue-300",
      iconShadow: "shadow-[0_2px_6px_rgba(59,130,246,0.15),inset_0_1px_0_#ffffff]",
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
      borderColor: "border-teal-200",
      sparklineHex: "#0d9488",
      glowHex: "#14b8a6",
      iconBg: "bg-gradient-to-b from-white via-teal-50/70 to-teal-100/80",
      iconBorder: "border-teal-200/90 border-b-[2.5px] border-b-teal-300",
      iconShadow: "shadow-[0_2px_6px_rgba(20,184,166,0.15),inset_0_1px_0_#ffffff]",
    };
  }

  // Default Primary Theme
  return {
    textColor: "text-teal-600",
    bgColor: "bg-teal-50/80",
    borderColor: "border-teal-200",
    sparklineHex: "#0d9488",
    glowHex: "#14b8a6",
    iconBg: "bg-gradient-to-b from-white via-teal-50/70 to-teal-100/80",
    iconBorder: "border-teal-200/90 border-b-[2.5px] border-b-teal-300",
    iconShadow: "shadow-[0_2px_6px_rgba(20,184,166,0.15),inset_0_1px_0_#ffffff]",
  };
}

function renderKpiIcon(icon: GenericKpiCardProps["icon"]) {
  if (!icon) return null;
  if (typeof icon === "string") {
    return <Icon icon={icon} className="size-4 shrink-0 transition-transform duration-200" />;
  }
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === "function" || (typeof icon === "object" && icon !== null)) {
    const IconComponent = icon as React.ComponentType<{ className?: string }>;
    return <IconComponent className="size-4 shrink-0 transition-transform duration-200" />;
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
  compact = false,
}: GenericKpiCardProps) {
  const isWhite = Boolean(
    whiteText ||
    lightText ||
    className?.includes("text-white")
  );

  const theme = React.useMemo(() => getKpiTheme(title, color, bg), [title, color, bg]);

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
        "group relative rounded-2xl flex flex-col justify-between overflow-hidden select-text",
        compact ? "p-3 sm:p-3.5 min-h-[105px] sm:min-h-[110px]" : "p-4 sm:p-5 " + (hasSparkline ? "min-h-[152px]" : "min-h-[126px]"),
        // 3D Luminous White Convex Surface:
        "bg-gradient-to-b from-white via-[#FCFCFE] to-[#F5F7FA]",
        // 3D Physical Extrusion & Bottom Lip:
        "border border-slate-200/90 border-b-[4px] border-b-slate-300",
        // 3D Multi-Layered Elevation Shadows (Crisp contact + Ambient depth + Top bevel highlight):
        "shadow-[0_4px_10px_-2px_rgba(0,0,0,0.06),0_12px_24px_-4px_rgba(0,0,0,0.08),inset_0_1.5px_0_0_#ffffff,inset_0_-2px_0_0_rgba(0,0,0,0.03)]",
        // 3D Interactive Tactile Physics:
        "transition-all duration-200 ease-out",
        "hover:-translate-y-1.5 hover:border-b-[5px] hover:border-b-slate-400/80 hover:shadow-[0_16px_32px_-6px_rgba(0,0,0,0.12),0_8px_16px_-4px_rgba(0,0,0,0.06),inset_0_1.5px_0_0_#ffffff]",
        "active:translate-y-0.5 active:border-b-[2px] active:shadow-[0_2px_4px_rgba(0,0,0,0.04)]",
        isWhite && "text-white",
        className?.includes("bg-[url") && "bg-cover bg-center",
        href && "cursor-pointer",
        className
      )}
    >
      {/* 3D Top Edge Specular Catchlight */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white to-transparent opacity-100 rounded-t-2xl"
        aria-hidden="true"
      />

      {/* 3D Corner Ambient Colored Bloom */}
      <div
        className="pointer-events-none absolute -top-8 -right-8 size-32 rounded-full blur-2xl opacity-35 transition-opacity duration-300 group-hover:opacity-55"
        style={{ background: theme.glowHex }}
        aria-hidden="true"
      />

      {/* 3D Grounding Accent Bottom Shelf */}
      <div
        className="pointer-events-none absolute inset-x-3 bottom-0 h-[2.5px] opacity-75 group-hover:opacity-100 transition-opacity duration-300 rounded-full"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${theme.glowHex} 50%, transparent 100%)`,
        }}
        aria-hidden="true"
      />

      {isLoading ? (
        <div className="flex flex-col justify-between h-full w-full">
          <div className="flex items-start justify-between">
            <Shimmer className={cn("h-3.5 w-24 mt-1", isWhite && "bg-white/20")} />
            {showIcon && <Shimmer className={cn("size-10 rounded-xl", isWhite && "bg-white/20")} />}
          </div>
          <Shimmer className={cn("h-8 w-28 my-auto", isWhite && "bg-white/20")} />
          <Shimmer className={cn("h-3 w-32 mb-1", isWhite && "bg-white/20")} />
          {hasSparkline && <Shimmer className={cn("h-6 w-full mt-1.5", isWhite && "bg-white/20")} />}
        </div>
      ) : (
        <div className="flex flex-col justify-between h-full w-full relative z-10">
          {/* Top Row: Title and 3D Extruded Floating Icon Coin */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                compact ? "text-[11px]" : "text-xs",
                "font-bold tracking-wider uppercase truncate leading-snug",
                isWhite ? "text-white/90" : "text-slate-500"
              )}
            >
              {title}
            </span>

            {/* 3D Floating Icon Tile (Tactile Coin / Button) */}
            {showIcon && icon && (
              <div
                className={cn(
                  "relative flex items-center justify-center shrink-0 transition-all duration-200 ease-out",
                  compact ? "size-8 sm:size-8.5 rounded-lg" : "size-10 rounded-xl",
                  "border",
                  theme.iconBorder,
                  theme.iconBg,
                  theme.iconShadow,
                  "group-hover:scale-105 group-hover:-translate-y-0.5",
                  "active:scale-95 active:translate-y-0"
                )}
              >
                {/* Specular gloss highlight on top of icon tile */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-white/95 rounded-t-xl" />
                <div className={cn(compact ? "size-3.5" : "size-4", "flex items-center justify-center drop-shadow-xs", theme.textColor)}>
                  {renderKpiIcon(icon)}
                </div>
              </div>
            )}
          </div>

          {/* Middle Row: Main Numeral with Refined Weight Contrast */}
          <div className={cn("flex items-baseline gap-1.5 flex-1", compact ? "mt-1 mb-0" : "mt-1.5 mb-0.5")}>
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
                  compact ? "text-xl sm:text-[22px]" : "text-2xl sm:text-[26px]",
                  "font-semibold tracking-tight",
                  isWhite ? "text-white" : "text-slate-800"
                )}
              >
                {integer}
              </span>
              {fraction && (
                <span
                  className={cn(
                    compact ? "text-xl sm:text-[22px]" : "text-2xl sm:text-[26px]",
                    "font-normal tracking-tight text-slate-400",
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
