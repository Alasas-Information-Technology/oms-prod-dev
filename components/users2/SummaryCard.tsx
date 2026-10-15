"use client";

import * as React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/utils";

type SummaryTone =
  | "blue"
  | "indigo"
  | "teal"
  | "violet"
  | "red";

export interface SummaryCardProps {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  description?: React.ReactNode;
  tone?: SummaryTone;
  badge?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

const TONE_STYLES: Record<
  SummaryTone,
  {
    card: string;
    iconWrap: string;
    icon: string;
    accent: string;
    dot: string;
  }
> = {
  blue: {
    card:
      "border-[#C9D7F7] bg-[radial-gradient(circle_at_top_right,rgba(102,133,213,0.18),transparent_42%),linear-gradient(180deg,#FFFFFF_0%,#F7FAFF_100%)]",
    iconWrap:
      "border-[#B8CAF4] bg-[linear-gradient(180deg,#F9FBFF_0%,#E8F0FF_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_8px_18px_rgba(102,133,213,0.18),0_2px_6px_rgba(24,54,111,0.10)]",
    icon: "text-[#6685D5]",
    accent: "bg-[#6685D5]",
    dot: "bg-[#6685D5]",
  },

  indigo: {
    card:
      "border-[#CFCDF8] bg-[radial-gradient(circle_at_top_right,rgba(116,116,193,0.16),transparent_42%),linear-gradient(180deg,#FFFFFF_0%,#F8F8FF_100%)]",
    iconWrap:
      "border-[#C3C1F3] bg-[linear-gradient(180deg,#FCFCFF_0%,#F0EFFF_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_8px_18px_rgba(116,116,193,0.18),0_2px_6px_rgba(24,54,111,0.10)]",
    icon: "text-[#7474C1]",
    accent: "bg-[#7474C1]",
    dot: "bg-[#7474C1]",
  },

  teal: {
    card:
      "border-[#BDE9E1] bg-[radial-gradient(circle_at_top_right,rgba(52,195,174,0.18),transparent_42%),linear-gradient(180deg,#FFFFFF_0%,#F5FFFC_100%)]",
    iconWrap:
      "border-[#A9E0D6] bg-[linear-gradient(180deg,#FBFFFE_0%,#E8FFFA_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_8px_18px_rgba(52,195,174,0.18),0_2px_6px_rgba(24,54,111,0.10)]",
    icon: "text-[#34C3AE]",
    accent: "bg-[#34C3AE]",
    dot: "bg-[#34C3AE]",
  },

  violet: {
    card:
      "border-[#D8D4FA] bg-[radial-gradient(circle_at_top_right,rgba(151,135,230,0.16),transparent_42%),linear-gradient(180deg,#FFFFFF_0%,#FAF9FF_100%)]",
    iconWrap:
      "border-[#CAC4F5] bg-[linear-gradient(180deg,#FFFFFF_0%,#F3F1FF_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_8px_18px_rgba(116,116,193,0.16),0_2px_6px_rgba(24,54,111,0.10)]",
    icon: "text-[#7474C1]",
    accent: "bg-[#7474C1]",
    dot: "bg-[#7474C1]",
  },

  red: {
    card:
      "border-[#E7C7C7] bg-[radial-gradient(circle_at_top_right,rgba(215,124,124,0.18),transparent_42%),linear-gradient(180deg,#FFFFFF_0%,#FFF8F8_100%)]",
    iconWrap:
      "border-[#E0B4B4] bg-[linear-gradient(180deg,#FFFDFD_0%,#FFF0F0_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_8px_18px_rgba(215,124,124,0.18),0_2px_6px_rgba(24,54,111,0.10)]",
    icon: "text-[#D77C7C]",
    accent: "bg-[#D77C7C]",
    dot: "bg-[#D77C7C]",
  },
};

export function SummaryCard({
  icon: Icon,
  label,
  value,
  description,
  tone = "blue",
  badge,
  onClick,
  className,
}: SummaryCardProps) {
  const styles = TONE_STYLES[tone];
  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-200",
        "shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_20px_rgba(24,54,111,0.06)]",
        "before:pointer-events-none before:absolute before:inset-[1px] before:rounded-[15px] before:border before:border-white/70 before:content-['']",
        "after:absolute after:bottom-0 after:left-0 after:h-[4px] after:w-full after:content-['']",
        styles.card,
        styles.accent,
        onClick && "hover:-translate-y-[1px] hover:shadow-[0_4px_18px_rgba(24,54,111,0.12)]",
        className,
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute bottom-0 left-0 h-[4px] w-full opacity-95",
          styles.accent,
        )}
      />

      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6F7D99]">
            {label}
          </p>

          <div className="mt-3 text-[40px] font-bold leading-none tracking-tight text-[#102A5C]">
            {value}
          </div>

          {description ? (
            <div className="mt-3 flex items-center gap-2 text-sm text-[#62708C]">
              <span
                className={cn(
                  "inline-block size-2 rounded-full",
                  styles.dot,
                )}
              />
              <span>{description}</span>
            </div>
          ) : null}

          {badge ? <div className="mt-3">{badge}</div> : null}
        </div>

        <div
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-xl border",
            styles.iconWrap,
          )}
        >
          <Icon className={cn("size-6", styles.icon)} />
        </div>
      </div>
    </Wrapper>
  );
}