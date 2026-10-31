'use client';

import * as React from 'react';
import { History, X, Clock, ExternalLink, ArrowRight, RefreshCw, AlertCircle } from 'lucide-react';
import { formatDateTime } from '@/lib/datetime';
import {
  getEmployeeSectionHistory,
  type EmployeeSectionTimelineEntry,
} from '@/lib/api/employees';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/utils';

export interface SectionHistoryPanelProps {
  employeeId: string;
  section: string;
  sectionLabel: string;
  onSelectVersion: (versionNo: number) => void;
  onOpenHistoryTab: () => void;
  onClose: () => void;
  className?: string;
}

interface SingleChange {
  field: string;
  from: string;
  to: string;
}

const IGNORED_SNAPSHOT_KEYS = new Set([
  'core_id',
  'personal_id',
  'contact_id',
  'address_id',
  'assignment_id',
  'id',
  'employee_id',
  'created_by',
  'created_date',
  'created_at',
  'created_version',
  'operation_type',
  'change_reason',
  'effective_from',
  'effective_to',
  'is_active',
  'is_deleted',
  'attr1',
  'attr2',
  'attr3',
  'attr4',
  'attr5',
]);

function extractChanges(
  current: EmployeeSectionTimelineEntry,
  previous?: EmployeeSectionTimelineEntry
): SingleChange[] {
  // If entry already carries parsed diff changes
  const rawAny = current as Record<string, unknown>;
  if (Array.isArray(rawAny.changes)) {
    return (rawAny.changes as Array<{ field?: string; old?: unknown; new?: unknown }>).map((c) => ({
      field: String(c.field || ''),
      from: c.old !== undefined && c.old !== null ? String(c.old) : '—',
      to: c.new !== undefined && c.new !== null ? String(c.new) : '—',
    }));
  }

  // Compare snapshots between current and older version
  if (!previous || typeof current.snapshot !== 'object' || typeof previous.snapshot !== 'object') {
    return [];
  }

  const currObj = (current.snapshot || {}) as Record<string, unknown>;
  const prevObj = (previous.snapshot || {}) as Record<string, unknown>;

  const changes: SingleChange[] = [];
  for (const [k, v] of Object.entries(currObj)) {
    if (IGNORED_SNAPSHOT_KEYS.has(k)) continue;
    const oldVal = prevObj[k];
    if (v !== oldVal && (v !== undefined || oldVal !== undefined)) {
      const fromStr = oldVal !== undefined && oldVal !== null && oldVal !== '' ? String(oldVal) : '—';
      const toStr = v !== undefined && v !== null && v !== '' ? String(v) : '—';
      if (fromStr !== toStr) {
        changes.push({
          field: k
            .replace(/_/g, ' ')
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, (s) => s.toUpperCase()),
          from: fromStr,
          to: toStr,
        });
      }
    }
  }

  return changes.slice(0, 4); // Show up to 4 changed fields
}

export function SectionHistoryPanel({
  employeeId,
  section,
  sectionLabel,
  onSelectVersion,
  onOpenHistoryTab,
  onClose,
  className,
}: SectionHistoryPanelProps) {
  const [timeline, setTimeline] = React.useState<EmployeeSectionTimelineEntry[] | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [endpointNotFound, setEndpointNotFound] = React.useState(false);

  const fetchHistory = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    setEndpointNotFound(false);

    try {
      const res = await getEmployeeSectionHistory(employeeId, section);
      setTimeline(res.timeline || []);
    } catch (err: unknown) {
      const errorObj = err as Record<string, unknown> | undefined;
      const status = errorObj?.status || (err instanceof Error && 'status' in err ? (err as any).status : undefined);
      if (status === 404 || (err instanceof Error && err.message.includes('404'))) {
        setEndpointNotFound(true);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load section history.');
      }
    } finally {
      setLoading(false);
    }
  }, [employeeId, section]);

  React.useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // If the endpoint does not exist on the server, absent entirely per TASK 5
  if (endpointNotFound) {
    return null;
  }

  return (
    <div
      className={cn(
        'flex flex-col rounded-2xl border border-border/70 bg-card shadow-sm',
        'p-5 overflow-hidden text-start',
        className
      )}
      data-testid="section-history-panel"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <History className="size-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold tracking-tight text-foreground">
            History: {sectionLabel}
          </h3>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close history panel"
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      {/* Panel Body */}
      <div className="mt-4 flex-1 min-w-0">
        {loading ? (
          <div className="space-y-4 py-4" data-testid="section-history-loading">
            {[1, 2, 3].map((n) => (
              <div key={n} className="space-y-2 animate-pulse">
                <div className="h-4 w-24 rounded bg-muted/60" />
                <div className="h-3 w-40 rounded bg-muted/40" />
                <div className="h-10 w-full rounded bg-muted/30" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-center">
            <AlertCircle className="mx-auto size-5 text-rose-600 dark:text-rose-400" />
            <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchHistory}
              className="mt-3 gap-1.5 text-xs"
            >
              <RefreshCw className="size-3" />
              Try again
            </Button>
          </div>
        ) : !timeline || timeline.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/70 p-6 text-center"
            data-testid="section-history-empty"
          >
            <Clock className="size-6 text-muted-foreground/40" aria-hidden="true" />
            <p className="mt-2 text-xs text-muted-foreground">
              No changes recorded for this section yet.
            </p>
          </div>
        ) : (
          <ol
            aria-label={`Revision history for ${sectionLabel}`}
            className="space-y-4 overflow-y-auto max-h-[calc(100vh-320px)] pe-1"
            data-testid="section-history-list"
          >
            {timeline.map((entry, idx) => {
              const prev = timeline[idx + 1];
              const changes = extractChanges(entry, prev);
              const actorName = entry.actor?.fullName || entry.actor?.userId || 'System';
              const formattedDate = formatDateTime(entry.recordedAt || entry.effectiveFrom);
              const summarySentence =
                entry.reason ||
                (changes.length > 0
                  ? `Updated ${changes.map((c) => c.field).join(', ')}`
                  : entry.changeType === 'CREATE'
                    ? 'Initial record created'
                    : 'Details updated');

              return (
                <li
                  key={`${entry.version}-${entry.recordedAt || idx}`}
                  className="rounded-xl border border-border/60 bg-muted/20 p-3.5 space-y-2.5 transition-colors hover:bg-muted/30"
                  data-testid="section-history-item"
                >
                  {/* Top: Version chip & Date */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-xs font-bold text-primary tabular-nums"
                      data-testid="version-chip"
                    >
                      v{entry.version}
                    </span>

                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {formattedDate}
                    </span>
                  </div>

                  {/* Actor & Sentence */}
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      {actorName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                      {summarySentence}
                    </p>
                  </div>

                  {/* Before -> After chips for single values */}
                  {changes.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {changes.map((c) => (
                        <div
                          key={c.field}
                          className="flex flex-wrap items-center gap-1.5 text-[11px]"
                        >
                          <span className="text-muted-foreground font-medium">{c.field}:</span>
                          <span className="line-through rounded bg-muted px-1.5 py-0.5 text-muted-foreground/70 tabular-nums">
                            {c.from}
                          </span>
                          <ArrowRight className="size-3 text-muted-foreground/60 rtl:-scale-x-100" />
                          <span className="rounded bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {c.to}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* View as of vN Button */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectVersion(entry.version)}
                      className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-primary hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                    >
                      View as of v{entry.version}
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Panel Footer */}
      <div className="mt-4 border-t border-border/60 pt-3 space-y-2">
        <p className="text-[11px] text-muted-foreground/70 italic">
          Other sections are not listed in this history view.
        </p>

        <button
          type="button"
          onClick={onOpenHistoryTab}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
        >
          <span>View full employee history</span>
          <ExternalLink className="size-3 rtl:-scale-x-100" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

