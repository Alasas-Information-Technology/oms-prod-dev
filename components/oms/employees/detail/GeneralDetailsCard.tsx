'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/utils';
import type { EmployeeProfile } from '@/lib/api/employees';
import type { DetailTabKey } from './types';
import {
  OVERVIEW_CARDS_CONFIG,
  EXCLUDED_OVERVIEW_FIELD_KEYS,
  employeeFixLink,
  formatFieldValue,
  type OverviewCardConfig,
} from '@/lib/employees/detail/overview-fields';

export interface GeneralDetailsCardProps {
  profile: EmployeeProfile;
  canEdit?: boolean;
  isAsOf?: boolean;
  onNavigateTab?: (tab: DetailTabKey) => void;
  className?: string;
}

export function GeneralDetailsCard({
  profile,
  canEdit = false,
  isAsOf = false,
  onNavigateTab,
  className,
}: GeneralDetailsCardProps) {
  const [expandedCards, setExpandedCards] = React.useState<Record<string, boolean>>({});

  const employeeId =
    String(profile?.employee?.employeeId || profile?.employee?.id || '').trim();

  const toggleCard = (cardId: string) => {
    setExpandedCards((prev) => ({
      ...prev,
      [cardId]: !prev[cardId],
    }));
  };

  return (
    <div
      className={cn('grid grid-cols-1 gap-4 md:grid-cols-2', className)}
      data-testid="general-details-cards"
    >
      {OVERVIEW_CARDS_CONFIG.map((cardConfig) => {
        // Filter out explicitly excluded keys (names, code, status, department, designation)
        const allowedFields = cardConfig.fields.filter(
          (field) => !EXCLUDED_OVERVIEW_FIELD_KEYS.has(field.key)
        );

        const isExpanded = Boolean(expandedCards[cardConfig.id]);
        const visibleFields = isExpanded
          ? allowedFields
          : allowedFields.slice(0, cardConfig.defaultVisibleCount);
        const hiddenCount = allowedFields.length - cardConfig.defaultVisibleCount;

        return (
          <section
            key={cardConfig.id}
            aria-labelledby={`card-title-${cardConfig.id}`}
            className="flex min-w-0 flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs transition-shadow hover:shadow-xs"
          >
            {/* Card Header */}
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <h3
                id={`card-title-${cardConfig.id}`}
                className="text-sm font-bold tracking-tight text-foreground"
              >
                {cardConfig.title}
              </h3>

              {onNavigateTab && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigateTab(cardConfig.targetTab)}
                  className="h-8 min-h-[32px] px-2 text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                  aria-label={`Open ${cardConfig.title} tab`}
                >
                  <span>Open</span>
                  <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </Button>
              )}
            </div>

            {/* Field Rows */}
            <dl
              id={`card-fields-${cardConfig.id}`}
              className="mt-3 divide-y divide-border/30 text-xs flex-1"
            >
              {visibleFields.map((field) => {
                const rawValue = field.getValue
                  ? field.getValue(profile)
                  : (profile?.extras?.fields as Record<string, unknown>)?.[field.key];
                const formatted = formatFieldValue(rawValue, field.type);
                const isMissing = formatted === null;

                return (
                  <div
                    key={field.key}
                    className="flex items-baseline justify-between py-2.5 gap-2"
                  >
                    <dt className="text-muted-foreground font-medium shrink-0">
                      {field.label}
                    </dt>

                    <dd className="text-end font-normal text-foreground min-w-0 break-words">
                      {isMissing ? (
                        <span className="inline-flex items-center gap-1">
                          <span className="italic text-muted-foreground">
                            Not provided
                          </span>
                          {canEdit && !isAsOf && employeeId && (
                            <>
                              <span
                                className="text-muted-foreground"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                              <Link
                                scroll={false} href={employeeFixLink(employeeId, field.key)}
                                className="font-semibold text-primary hover:underline underline-offset-2 p-1 -m-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
                                aria-label={`Add ${field.label}`}
                              >
                                Add
                              </Link>
                            </>
                          )}
                        </span>
                      ) : (
                        <span className="font-medium text-foreground">
                          {formatted}
                        </span>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>

            {/* Expand / Collapse In Place */}
            {hiddenCount > 0 && (
              <div className="pt-3 border-t border-border/40 mt-1 flex items-center justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-expanded={isExpanded}
                  aria-controls={`card-fields-${cardConfig.id}`}
                  onClick={() => toggleCard(cardConfig.id)}
                  className="h-9 min-h-[36px] px-2 text-xs font-semibold text-primary hover:text-primary/90 hover:bg-primary/5 inline-flex items-center gap-1.5"
                >
                  {isExpanded ? (
                    <>
                      <span>Show fewer fields</span>
                      <ChevronUp className="size-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>
                        Show <span className="tabular-nums font-semibold">{hiddenCount}</span> more fields
                      </span>
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    </>
                  )}
                </Button>

                <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                  {allowedFields.length} fields
                </span>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

