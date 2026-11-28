"use client";

import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface UserKpiCardProps {
  title: string;
  count: React.ReactNode;
  caption: string;
  Icon: LucideIcon;
  iconColor: string;
  isActive: boolean;
  onClick: () => void;
}

export function UserKpiCard({ title, count, caption, Icon, iconColor, isActive, onClick }: UserKpiCardProps) {
  return (
    <Button type="button" variant="ghost" aria-pressed={isActive} onClick={onClick}
      className="h-auto min-h-28 w-full min-w-0 flex-col items-stretch justify-start gap-1.5 whitespace-normal rounded-xl border border-border bg-card p-3 text-left hover:bg-muted/50 aria-pressed:border-primary/60 aria-pressed:bg-primary/5 sm:p-4">
      <span className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <Icon aria-hidden="true" className={iconColor} />
      </span>
      <span className="text-2xl font-semibold leading-tight tabular-nums text-foreground">{count}</span>
      <span className="text-xs font-normal text-muted-foreground">{caption}</span>
    </Button>
  );
}
