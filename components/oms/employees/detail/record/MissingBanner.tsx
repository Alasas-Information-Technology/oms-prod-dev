'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowUpRight } from 'lucide-react';
import { employeeFixLink } from '@/lib/employees/detail/overview-fields';
import type { MissingGapItem } from '@/components/oms/employees/detail/types';
import { cn } from '@/components/ui/utils';

export interface MissingBannerProps {
  missingItems: MissingGapItem[];
  employeeId: string;
  canEdit?: boolean;
  isAsOf?: boolean;
  className?: string;
}

export function MissingBanner({
  missingItems,
  employeeId,
  canEdit = false,
  isAsOf = false,
  className,
}: MissingBannerProps) {
  if (!missingItems || missingItems.length === 0) {
    return null;
  }

  const count = missingItems.length;

  return (
    <aside
      aria-label="Missing details banner"
      className={cn(
        'rounded-2xl border border-amber-300/80 bg-amber-50/70 p-4 sm:p-5',
        'dark:border-amber-900/50 dark:bg-amber-950/20 shadow-2xs',
        className
      )}
      data-testid="missing-tab-banner"
    >
      <div className="flex items-start gap-3 text-start">
        <AlertCircle
          className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400"
          aria-hidden="true"
        />

        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
            {count} {count === 1 ? 'required detail' : 'required details'} missing in this section
          </h4>

          <p className="mt-1 text-xs text-amber-900/80 dark:text-amber-300/80">
            Provide the outstanding information below to complete this employee record.
          </p>

          <ul className="mt-3 flex flex-wrap gap-2">
            {missingItems.map((item) => {
              const showLink = canEdit && !isAsOf && employeeId;
              const fixUrl = showLink ? employeeFixLink(employeeId, { fieldKey: item.fieldKey, sectionKey: item.sectionKey }) : '';
              const actionWord = item.actionWord || 'Add';
              const label = item.label === 'Records' ? item.sectionTitle : item.label;

              return (
                <li
                  key={`${item.sectionKey}-${item.fieldKey}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/60 bg-white/90 px-2.5 py-1 text-xs font-medium text-amber-950 dark:border-amber-800/60 dark:bg-amber-900/30 dark:text-amber-200 shadow-2xs"
                >
                  <span>{label}</span>

                  {showLink ? (
                    <Link
                      scroll={false} href={fixUrl}
                      className="inline-flex items-center gap-0.5 font-bold text-amber-900 dark:text-amber-100 underline decoration-amber-500/50 underline-offset-2 hover:decoration-amber-800 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-500"
                      aria-label={`${actionWord} ${label}`}
                    >
                      <span>{actionWord}</span>
                      <ArrowUpRight className="size-3 rtl:-scale-x-100" aria-hidden="true" />
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </aside>
  );
}

