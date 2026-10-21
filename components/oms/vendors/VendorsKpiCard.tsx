
"use client";

import { Card } from "@/components/ui/card";
import { MagicCard } from "@/components/ui/magic-card";
import { cn } from "@/lib/utils";
import { getComplementaryColor } from "@/lib/utils/colors";
import { type LucideIcon } from "lucide-react";
import React from "react";

export interface VendorsKpiCardProps {
  title: string;
  count: React.ReactNode;
  Icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  className?: string;
  isActive?: boolean;
  onClick?: () => void;
  color?: string;
}

export function VendorsKpiCard({
  title,
  count,
  Icon,
  iconColor,
  iconBg,
  className,
  isActive = false,
  onClick,
  color = "primary",
}: VendorsKpiCardProps) {
  const complementary = getComplementaryColor(color);

  return (
    <Card
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        className,
        "p-0 border-none! relative ",
        "hover:-translate-y-0.5 active:translate-y-0",
        `hover:shadow-2xl hover:!shadow-[#f05100]`
      )}
    >
      <MagicCard
        gradientColor={`${color}35`}
        gradientFrom={`${complementary}90`}
        gradientTo={`${color}90`}
        className="bg-card! group relative flex flex-row! justify-between text-left p-4.5 rounded-xl transition-all duration-200 cursor-pointer min-h-[80px] w-full"
      >
        <div className=" min-w-0 w-full">
          <span className="block text-[11px] mb-4 font-semibold uppercase tracking-wider whitespace-nowrap text-muted-foreground">
            {title}
          </span>

          <h2 className="block text-4xl font-medium tracking-tight text-foreground leading-none">
            <span className="text-4xl font-medium">
              {count}
            </span>
          </h2>
        </div>

        <div className="flex items-center justify-between w-full">
        </div>
      </MagicCard>

      <span
        className={cn(
          "size-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
          iconBg,
          iconColor,
          "absolute right-4 top-4"
        )}
      >
        <Icon aria-hidden="true" className="size-4.5" />
      </span>
    </Card>
  );
}
