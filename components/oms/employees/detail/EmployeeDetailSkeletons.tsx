'use client';

import * as React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/components/ui/utils';

export function EmployeeDetailHeaderSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading employee identity"
      className="relative w-full rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between"
    >
      <div className="flex min-w-0 items-start gap-4 sm:gap-5 flex-1">
        {/* Avatar skeleton (64px) */}
        <Skeleton className="size-16 rounded-full shrink-0" />

        <div className="min-w-0 flex-1 space-y-2.5 pt-0.5">
          {/* Name */}
          <Skeleton className="h-7 w-56 sm:w-72 rounded-md" />

          {/* Subtitle */}
          <Skeleton className="h-4 w-72 sm:w-96 rounded-md" />

          {/* Chips */}
          <div className="mt-3 flex flex-wrap gap-2 pt-1">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-40 rounded-full" />
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex shrink-0 items-center gap-2.5 self-start pt-1 sm:self-auto">
        <Skeleton className="h-9 w-24 rounded-md" />
        <Skeleton className="h-9 w-28 rounded-md" />
      </div>
    </div>
  );
}

export function EmployeeDetailRailSkeleton({ className }: { className?: string } = {}) {
  return (
    <div
      role="status"
      aria-label="Loading section navigation"
      className={cn(
        'flex w-full flex-col gap-5 min-[1280px]:w-[248px] min-[1280px]:shrink-0 sticky top-[64px] z-20 self-start',
        className,
      )}
    >
      {/* Completeness Card Skeleton */}
      <div className="rounded-xl border border-border/70 bg-card p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-28 rounded-sm" />
          <Skeleton className="h-3 w-8 rounded-sm" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
        <Skeleton className="h-3 w-40 rounded-sm" />
      </div>

      {/* Nav items list */}
      <div className="flex flex-row gap-1.5 overflow-x-auto pb-2 min-[1280px]:flex-col min-[1280px]:overflow-visible min-[1280px]:pb-0">
        <Skeleton className="h-9 w-full rounded-lg" />
        <div className="hidden min-[1280px]:block pt-3 pb-1">
          <Skeleton className="h-3 w-16 ms-3 rounded-sm" />
        </div>
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
        <div className="hidden min-[1280px]:block pt-3 pb-1">
          <Skeleton className="h-3 w-14 ms-3 rounded-sm" />
        </div>
        <Skeleton className="h-9 w-full rounded-lg" />
        <Skeleton className="h-9 w-full rounded-lg" />
      </div>
    </div>
  );
}

export function EmployeeDetailContentSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading employee details"
      className="grid w-full gap-5 lg:grid-cols-2 min-w-0"
    >
      {/* Left Column */}
      <div className="space-y-5">
        <div className="rounded-2xl border border-border/70 bg-card p-5 h-[280px]">
          <Skeleton className="h-5 w-36 mb-4 rounded-md" />
          <Skeleton className="h-full w-full rounded-lg" />
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-5 h-[200px]">
          <Skeleton className="h-5 w-32 mb-4 rounded-md" />
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
      </div>

      {/* Right Column */}
      <div className="space-y-5">
        <div className="rounded-2xl border border-border/70 bg-card p-5 h-[220px]">
          <Skeleton className="h-5 w-28 mb-4 rounded-md" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-5 h-[200px]">
          <Skeleton className="h-5 w-32 mb-4 rounded-md" />
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

