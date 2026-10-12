import React from "react";
import { cn } from "@/lib/utils";

export interface EssentialItem {
  label: string;
  value: React.ReactNode;
}

export interface EssentialsStripProps {
  items: EssentialItem[];
  className?: string;
}

export function EssentialsStrip({ items, className }: EssentialsStripProps) {
  // Up to five label/value pairs per spec
  const displayItems = items.slice(0, 5);

  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-5 gap-4 py-4 border-b border-border bg-background", className)}>
      {displayItems.map((item, index) => (
        <div key={item.label || index} className="flex flex-col gap-1">
          <div className="text-caption text-text-secondary">{item.label}</div>
          <div className="text-label font-medium text-text-primary flex items-center gap-1.5 min-h-[20px]">
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}
