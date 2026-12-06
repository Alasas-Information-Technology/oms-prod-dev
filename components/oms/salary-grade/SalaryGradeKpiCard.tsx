"use client";

import * as React from "react";

import type {
  LucideIcon,
} from "lucide-react";

import {
  MagicCard,
} from "@/components/ui/magic-card";

import {
  cn,
} from "@/lib/utils";

type KpiTone =
  | "total"
  | "active"
  | "inactive"
  | "add";

interface SalaryGradeKpiCardProps {
  title: string;

  value:
    React.ReactNode;

  description: string;

  icon:
    LucideIcon;

  tone:
    KpiTone;

  selected?:
    boolean;

  disabled?:
    boolean;

  onClick:
    () => void;
}

interface ToneConfig {
  accent: string;

  glowStrong: string;

  glowMedium: string;

  glowSoft: string;

  iconBackground: string;

  iconBorder: string;

  iconDepth: string;
}

const TONES:
  Record<
    KpiTone,
    ToneConfig
  > = {
    /* =====================================================
       TOTAL GRADES
       ===================================================== */

    total: {
      accent:
        "#6685D5",

      glowStrong:
        "rgba(102, 133, 213, 0.22)",

      glowMedium:
        "rgba(102, 133, 213, 0.10)",

      glowSoft:
        "rgba(102, 133, 213, 0.035)",

      iconBackground:
        "#F5F8FF",

      iconBorder:
        "#B9C9F1",

      iconDepth:
        "#C9D5F4",
    },

    /* =====================================================
       ACTIVE GRADES
       ===================================================== */

    active: {
      accent:
        "#2FA66A",

      glowStrong:
        "rgba(47, 166, 106, 0.20)",

      glowMedium:
        "rgba(47, 166, 106, 0.09)",

      glowSoft:
        "rgba(47, 166, 106, 0.03)",

      iconBackground:
        "#F4FCF7",

      iconBorder:
        "#B8E2CA",

      iconDepth:
        "#C6E7D3",
    },

    /* =====================================================
       INACTIVE GRADES
       ===================================================== */

    inactive: {
      accent:
        "#D77C7C",

      glowStrong:
        "rgba(215, 124, 124, 0.21)",

      glowMedium:
        "rgba(215, 124, 124, 0.09)",

      glowSoft:
        "rgba(215, 124, 124, 0.03)",

      iconBackground:
        "#FFF7F7",

      iconBorder:
        "#EFC7C7",

      iconDepth:
        "#F0D4D4",
    },

    /* =====================================================
       ADD NEW GRADE
       ===================================================== */

    add: {
      accent:
        "#18366F",

      glowStrong:
        "rgba(24, 54, 111, 0.19)",

      glowMedium:
        "rgba(24, 54, 111, 0.08)",

      glowSoft:
        "rgba(24, 54, 111, 0.025)",

      iconBackground:
        "#F4F6FA",

      iconBorder:
        "#BCC7DC",

      iconDepth:
        "#CBD3E2",
    },
  };

export function SalaryGradeKpiCard({
  title,
  value,
  description,
  icon: Icon,
  tone,
  selected = false,
  disabled = false,
  onClick,
}: SalaryGradeKpiCardProps) {
  const colours =
    TONES[tone];

  function activate() {
    if (
      disabled
    ) {
      return;
    }

    onClick();
  }

  return (
    <MagicCard
      gradientColor={`${colours.accent}35`}
      gradientFrom={`${colours.accent}90`}
      gradientTo="#262C5090"
      role="button"
      tabIndex={
        disabled
          ? -1
          : 0
      }
      aria-disabled={
        disabled
      }
      aria-pressed={
        tone === "add"
          ? undefined
          : selected
      }
      onClick={
        activate
      }
      onKeyDown={(
        event,
      ) => {
        if (
          disabled
        ) {
          return;
        }

        if (
          event.key ===
            "Enter" ||
          event.key ===
            " "
        ) {
          event.preventDefault();

          activate();
        }
      }}
      className={cn(
        "group relative min-h-[120px] overflow-hidden rounded-lg border bg-card p-4.5",
        "cursor-pointer select-none",
        "transition-all duration-200 ease-out",
        "hover:-translate-y-0.5 active:translate-y-0 hover:shadow-md",
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary",
        disabled &&
          "pointer-events-none cursor-not-allowed opacity-50",
      )}
      style={{
        /*
          Very light neutral border.
          Selected state only strengthens it slightly.
        */
        borderColor:
          selected
            ? `${colours.accent}55`
            : "#E2E7EE",

        /*
          IMPORTANT 3D EFFECT:

          1. small LIGHT GREY physical ledge
          2. very subtle shadow below it

          NOT a thick coloured base.
        */
        boxShadow: `
          0 5px 0 #DDE5EF,
          0 10px 20px -14px rgba(20, 40, 75, 0.28)
        `,
      }}
    >
      {/* =====================================================
          COLOUR GLOW

          This is the main visual effect.

          Colour begins around the icon in the upper-right
          and softly fades into the white card.
          ===================================================== */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          -right-[45px]
          -top-[55px]
          h-[220px]
          w-[250px]
        "
        style={{
          background: `
            radial-gradient(
              circle at 60% 38%,
              ${colours.glowStrong} 0%,
              ${colours.glowMedium} 32%,
              ${colours.glowSoft} 55%,
              rgba(255,255,255,0) 76%
            )
          `,
        }}
      />

      {/* =====================================================
          SECOND SOFT FADE

          Extends the glow slightly downward/leftward.
          ===================================================== */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          right-0
          top-0
          h-full
          w-[58%]
        "
        style={{
          background: `
            linear-gradient(
              270deg,
              ${colours.glowSoft} 0%,
              rgba(255,255,255,0) 85%
            )
          `,
        }}
      />

      {/* =====================================================
      {/* =====================================================
          CARD CONTENT
          ===================================================== */}

      <div className="relative z-10 flex min-h-[110px] flex-col">

        {/* ===================================================
            TOP ROW
            =================================================== */}

        <div className="flex items-start justify-between gap-4">

          {/* TITLE */}

          <span className="
            pt-2
            text-xs
            font-bold
            uppercase
            tracking-[0.06em]
            text-[#536581]
          ">
            {title}
          </span>

          {/* =================================================
              STANDARDIZED ICON TILE
              ================================================= */}

          <div
            className="
              flex
              size-8
              shrink-0
              items-center
              justify-center
              rounded-md
              border
              shadow-2xs
              transition-transform
              duration-200
              group-hover:scale-105
            "
            style={{
              backgroundColor: colours.iconBackground,
              borderColor: colours.iconBorder,
            }}
          >
            <Icon
              className="size-4"
              strokeWidth={2}
              style={{
                color: colours.accent,
              }}
            />
          </div>

        </div>

        {/* ===================================================
            VALUE
            =================================================== */}

        <div className="mt-3">
          <div
            className="
              text-3xl
              sm:text-4xl
              font-medium
              leading-none
              tracking-tight
              text-foreground
              tabular-nums
            "
          >
            {value}
          </div>
        </div>

        {/* ===================================================
            DESCRIPTION
            =================================================== */}

        <div className="mt-auto flex items-center gap-2 pt-4">

          <span
            className="size-1.5 shrink-0 rounded-full"
            style={{
              backgroundColor:
                colours.accent,
            }}
          />

          <span className="
            truncate
            text-xs
            font-medium
            text-muted-foreground
          ">
            {description}
          </span>

        </div>

      </div>
    </MagicCard>
  );
}