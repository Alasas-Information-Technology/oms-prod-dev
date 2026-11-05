'use client';

import * as React from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/components/ui/utils';

export interface TodayTagProps {
  className?: string;
}

export function TodayTag({ className }: { className?: string }) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            data-testid="today-tag"
            className={cn(
              'inline-flex items-center rounded-md border border-border/80 bg-muted/60 px-2 py-0.5',
              'text-[11px] font-medium text-muted-foreground cursor-help select-none shadow-2xs',
              className
            )}
          >
            Today
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          <p>Not stored in the employee's history</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

