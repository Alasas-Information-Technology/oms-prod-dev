'use client';

import { tabLabels } from './detail-tabs';
import * as React from 'react';
import Link from 'next/link';
import { Card } from "@/components/ui/card";
import { BriefcaseBusiness, ContactRound, MapPin, UserRound, ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/utils';
import type { EmployeeProfile } from '@/lib/api/employees';
import type { DetailTabKey } from './types';
import {
  OVERVIEW_CARDS_CONFIG,
  EXCLUDED_OVERVIEW_FIELD_KEYS,
  employeeFixLink,
  formatFieldValue,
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
      className={cn('grid grid-cols-1 gap-3 md:grid-cols-2', className)}
      data-testid="general-details-cards"
    >
      {OVERVIEW_CARDS_CONFIG.map((cardConfig) => {
        const meta = ({
          employment: {
            Icon: BriefcaseBusiness,
            iconClass: 'bg-secondary/10 text-secondary dark:bg-secondary-light/15 dark:text-secondary-light',
            accentBorder: '',
          },
          personal: {
            Icon: UserRound,
            iconClass: 'bg-primary/15 text-primary-dark dark:bg-primary/20 dark:text-primary',
            accentBorder: '',
          },
          contact: {
            Icon: ContactRound,
            iconClass: 'bg-accent/15 text-accent-dark dark:bg-accent/20 dark:text-accent',
            accentBorder: '',
          },
          'work-location': {
            Icon: MapPin,
            iconClass: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
            accentBorder: '',
          },
        })[cardConfig.id] ?? {
          Icon: UserRound,
          iconClass: 'bg-primary/15 text-primary-dark dark:text-primary',
          accentBorder: '',
        };
        const Icon = meta.Icon;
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
          <Card surface="bordered" padding="none" role="region"
            key={cardConfig.id}
            aria-labelledby={`card-title-${cardConfig.id}`}
            className={cn(
              'min-w-0 gap-0 overflow-hidden rounded-2xl bg-card p-4 transition-colors hover:border-border',
              meta.accentBorder,
            )}
          >
            {/* Card Header */}
            <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
              <h3
                id={`card-title-${cardConfig.id}`}
                className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground"
              >
                <Icon aria-hidden="true" className={cn('size-8 shrink-0 rounded-xl p-1.5', meta.iconClass)} />
                {cardConfig.title}
              </h3>

              {onNavigateTab && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigateTab(cardConfig.targetTab)}
                  className="h-8 min-h-[32px] px-2 text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1 rounded-lg"
                  aria-label={cardConfig.title === tabLabels[cardConfig.targetTab]
                    ? `Open ${cardConfig.title} tab`
                    : `Open ${cardConfig.title} in ${tabLabels[cardConfig.targetTab]}`}
                >
                  <span>Open</span>
                  <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </Button>
              )}
            </div>

            {/* Field Rows */}
            <dl
              id={`card-fields-${cardConfig.id}`}
              className="mt-1.5 divide-y divide-border/35 text-xs flex-1"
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
                    className="flex items-baseline justify-between py-2 gap-3"
                  >
                    <dt className="text-muted-foreground font-medium shrink-0">
                      {field.label}
                    </dt>

                    <dd className="text-end font-normal text-foreground min-w-0 break-words">
                      {isMissing ? (
                        <span className="inline-flex items-center gap-1.5">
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
                                className="font-semibold text-primary-dark dark:text-primary hover:underline underline-offset-2 p-1 -m-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
                                aria-label={`Add ${field.label}`}
                              >
                                Add
                              </Link>
                            </>
                          )}
                        </span>
                      ) : (
                        <span className="font-semibold text-foreground tabular-nums">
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
              <div className="pt-2 border-t border-border/40 mt-1 flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-expanded={isExpanded}
                  aria-controls={`card-fields-${cardConfig.id}`}
                  onClick={() => toggleCard(cardConfig.id)}
                  className="h-9 min-h-[36px] px-2 text-xs font-semibold text-primary-dark dark:text-primary hover:bg-primary/8 inline-flex items-center gap-1.5 rounded-lg"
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

                <span className="rounded-md bg-muted/60 px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-muted-foreground">
                  {allowedFields.length} fields
                </span>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

