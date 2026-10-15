"use client";

import * as React from "react";

import type {
  LucideIcon,
} from "lucide-react";

import {
  Card,
} from "@/components/ui/card";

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
    <Card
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
        "group relative min-h-[150px] overflow-hidden rounded-lg border bg-white p-5",
        "cursor-pointer select-none",
        "transition-all duration-200 ease-out",

        /*
          Very small lift.
          Your sir's cards do not jump aggressively.
        */
        "hover:-translate-y-[1px]",

        /*
          Press effect.
        */
        "active:translate-y-[2px]",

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
          THIN ACCENT LINE AT BOTTOM

          This matches the orange line in your reference.
          ===================================================== */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          bottom-0
          left-0
          h-[2px]
          w-full
        "
        style={{
          backgroundColor:
            colours.accent,
        }}
      />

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
              RAISED ICON TILE
              ================================================= */}

          <div
            className="
              flex
              size-10
              shrink-0
              items-center
              justify-center
              rounded-sm
              border

              transition-transform
              duration-200

              group-hover:-translate-y-[1px]

              group-active:translate-y-[1px]
            "
            style={{
              backgroundColor:
                colours.iconBackground,

              borderColor:
                colours.iconBorder,

              /*
                Small raised physical icon.

                The tile itself carries most of the color,
                just like your screenshot.
              */
              boxShadow: `
                0 3px 0 ${colours.iconDepth},
                0 7px 14px -9px ${colours.accent}
              `,
            }}
          >
            <Icon
              className="size-[18px]"
              strokeWidth={
                2.1
              }
              style={{
                color:
                  colours.accent,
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
              text-[28px]
              font-extrabold
              leading-none
              tracking-tight
              text-[#102348]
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
            text-[#596A84]
          ">
            {description}
          </span>

        </div>

      </div>
    </Card>
  );
}