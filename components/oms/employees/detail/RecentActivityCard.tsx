'use client';

import * as React from 'react';
import {
  Activity,
  AlertCircle,
  Calendar,
  ChevronRight,
  History,
  RefreshCw,
  User,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import type { SectionEnvelope, ActivityEvent, DetailTabKey } from './types';
import { formatDateTime } from '@/lib/datetime';

export interface RecentActivityCardProps {
  envelope?: SectionEnvelope<ActivityEvent[]> | null;
  canViewHistory?: boolean;
  onNavigateTab?: (tab: DetailTabKey) => void;
  onRetry?: () => void;
  className?: string;
  limit?: number;
}

export function RecentActivityCard({
  envelope,
  canViewHistory = false,
  onNavigateTab,
  onRetry,
  className,
  limit = 4,
}: RecentActivityCardProps) {
  // TASK 6: FORBIDDEN section renders nothing (card absent)
  if (!envelope || envelope.status === 'FORBIDDEN') {
    return null;
  }

  // TASK 6: ERROR section renders error card with requestId and retry
  if (envelope.status === 'ERROR') {
    return (
      <section
        aria-labelledby="recent-activity-title"
        className={cn(
          'flex flex-col rounded-2xl border border-destructive/40 bg-destructive/5 p-5 shadow-2xs',
          className
        )}
        data-testid="recent-activity-error"
      >
        <div className="flex items-center justify-between border-b border-destructive/20 pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 text-destructive shrink-0" aria-hidden="true" />
            <h3
              id="recent-activity-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Recent activity
            </h3>
          </div>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="h-8 min-h-[32px] px-2.5 text-xs font-semibold gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          )}
        </div>
        <div className="mt-3 text-xs text-muted-foreground space-y-1">
          <p>Unable to load activity log at this time.</p>
          {envelope.requestId && (
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              Reference: {envelope.requestId}
            </p>
          )}
        </div>
      </section>
    );
  }

  // OK State (or NOT_CONNECTED fallback)
  const events = envelope.data || [];
  const visibleEvents = events.slice(0, limit);

  const handleViewFullHistory = () => {
    if (!onNavigateTab) return;
    if (canViewHistory) {
      onNavigateTab('history');
    } else {
      onNavigateTab('activity');
    }
  };

  return (
    <section
      aria-labelledby="recent-activity-title"
      className={cn(
        'flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs',
        className
      )}
      data-testid="recent-activity-card"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="size-4 text-primary shrink-0" aria-hidden="true" />
          <h3
            id="recent-activity-title"
            className="text-sm font-bold tracking-tight text-foreground"
          >
            Recent activity
          </h3>
        </div>

        {onNavigateTab && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleViewFullHistory}
            className="h-8 min-h-[32px] px-2 text-xs font-semibold text-primary hover:text-primary/90 hover:bg-primary/5 inline-flex items-center gap-1"
            aria-label="View full history"
          >
            <span>View full history</span>
            <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </Button>
        )}
      </div>

      {/* Events List */}
      {visibleEvents.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground italic">
          No changes recorded yet
        </div>
      ) : (
        <ul
          aria-label="Recent activity events"
          className="mt-3 divide-y divide-border/30 text-xs"
        >
          {visibleEvents.map((event) => {
            const hasVersion =
              event.versionNo !== null &&
              event.versionNo !== undefined &&
              event.versionNo > 0;

            return (
              <li key={event.id} className="py-2.5 space-y-1">
                {/* Event Summary Sentence */}
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-foreground leading-snug">
                    {event.summary}
                  </p>

                  {/* Version chip: ONLY present when versionNo exists */}
                  {hasVersion && (
                    <Badge
                      variant="outline"
                      className="font-mono text-[10px] px-1.5 py-0 shrink-0 font-semibold text-muted-foreground"
                    >
                      v{event.versionNo}
                    </Badge>
                  )}
                </div>

                {/* Actor & Date in Asia/Dubai Timezone */}
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-muted-foreground">
                    {event.actorName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={event.at} className="tabular-nums">
                    {formatDateTime(event.at)}
                  </time>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

