"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { formatAbbreviated } from "@/lib/money";
import { Progress } from "@/components/ui/progress";

export type HeroTone = "accent" | "danger";

export interface HeroInsightCardProps {
  /** Large figure — rendered as a formatted monetary value when isCurrency is true */
  value: string | number;
  /** Whether the value is a monetary amount in minor units (fils) */
  isCurrency?: boolean;
  /** Plain-language sentence explaining what the value means */
  sentence: string;
  /** Optional progress track at the bottom (0–1) */
  trackProgress?: number;
  /** Tone: 'accent' for normal, 'danger' for failure states */
  tone?: HeroTone;
  /** Additional class names */
  className?: string;
}

/**
 * U1 / I1 — Hero Insight Card
 *
 * The ONLY component in the dashboard allowed a non-white,
 * non-hairline-bordered, filled-background surface.
 *
 * Rules:
 * - Filled background using the DIEZ-grounded indigo accent token.
 * - Light/white text.
 * - One large number or short phrase.
 * - One plain-language sentence stating what it means.
 * - An optional thin progress track at the base.
 * - Exactly ONE per dashboard. If a second use is needed, stop and ask first.
 */
import { Card } from "@/components/ui/card";

export function HeroInsightCard({
  value,
  isCurrency = false,
  sentence,
  trackProgress,
  tone = "accent",
  className,
}: HeroInsightCardProps) {
  const displayValue = isCurrency
    ? formatAbbreviated(Number(value), { showCurrency: true })
    : String(value);

  const isAccent = tone === "accent";

  return (
    <Card
      className={cn(
        "relative flex flex-col justify-between p-6 min-h-[152px] select-none",
        isAccent ? "bg-surface border-primary/20 text-foreground" : "bg-surface border-destructive/20 text-foreground",
        className
      )}
    >
      {/* Top: Large value */}
      <div className="flex flex-col gap-1">
        <span className="text-[28px] font-bold tracking-tight leading-none font-display text-primary">
          {displayValue}
        </span>
      </div>

      {/* Bottom: Sentence */}
      <p className="text-[15px] leading-snug font-medium mt-2 text-text-secondary">
        {sentence}
      </p>

      {/* Optional progress track at the base */}
      {trackProgress !== undefined && trackProgress >= 0 && (
        <Progress
          value={Math.min(100, Math.max(0, trackProgress * 100))}
          className="mt-3 h-[6px]"
        />
      )}
    </Card>
  );
}
