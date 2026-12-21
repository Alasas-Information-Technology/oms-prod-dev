'use client';

import { Table, TableHeader, TableBody, TableRow, TableCell, TableHead } from "@/components/ui/table";
import { SkillRating } from "../../form-kit/SkillRating";
import Link from 'next/link';
import { formatDate } from '@/lib/datetime';
import { employeeFixLink } from '@/lib/employees/detail/overview-fields';
import { formatFieldValue } from './FieldRow';
import { cn } from '@/components/ui/utils';

export interface CollectionColumn {
  key: string;
  label: string;
  kind?: 'text' | 'date' | 'number' | 'boolean' | 'friendly';
}

export interface CollectionTableProps {
  columns: CollectionColumn[];
  items: Array<Record<string, unknown>>;
  fromDateKey?: string;
  toDateKey?: string;
  emptyMessage?: string;
  canEdit?: boolean;
  isAsOf?: boolean;
  employeeId?: string;
  sectionKey?: string;
  className?: string;
}

export function CollectionTable({
  columns,
  items,
  fromDateKey,
  toDateKey,
  emptyMessage = 'No records recorded.',
  canEdit = false,
  isAsOf = false,
  employeeId,
  sectionKey,
  className,
}: CollectionTableProps) {
  // If collection is empty
  if (!items || items.length === 0) {
    const showAddLink = canEdit && !isAsOf && employeeId && sectionKey;
    const addUrl = showAddLink ? employeeFixLink(employeeId, sectionKey) : '';

    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-xl border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground',
          className
        )}
      >
        <p>
          {emptyMessage}
          {showAddLink && (
            <>
              <span className="mx-1.5 text-muted-foreground">·</span>
              <Link
                scroll={false} href={addUrl}
                className="font-semibold text-primary hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                aria-label={`Add ${sectionKey}`}
              >
                Add entry
              </Link>
            </>
          )}
        </p>
      </div>
    );
  }

  // Deduplicate columns so fromDateKey and toDateKey are not repeated if already in columns
  const baseColumns = columns.filter(
    (c) => c.key !== fromDateKey && c.key !== toDateKey && c.label !== 'From' && c.label !== 'To'
  );

  const hasFrom = Boolean(fromDateKey);
  const hasTo = Boolean(toDateKey);

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-xl border border-border/60 bg-card',
        className
      )}
    >
      <Table scrollLabel="Record entries" className="w-full text-start text-xs border-collapse">
        <TableHeader>
          <TableRow className="border-b border-border/70 bg-muted/30">
            {baseColumns.map((col) => (
              <TableHead
                key={col.key}
                scope="col"
                className="px-3.5 py-2.5 font-semibold text-muted-foreground text-start"
              >
                {col.label}
              </TableHead>
            ))}
            {hasFrom && (
              <TableHead
                scope="col"
                className="px-3.5 py-2.5 font-semibold text-muted-foreground text-start"
              >
                From
              </TableHead>
            )}
            {hasTo && (
              <TableHead
                scope="col"
                className="px-3.5 py-2.5 font-semibold text-muted-foreground text-start"
              >
                To
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-border/40">
          {items.map((row, idx) => {
            const fromRaw = fromDateKey ? row[fromDateKey] : undefined;
            const toRaw = toDateKey ? row[toDateKey] : undefined;

            // An open row is one where To is empty/null/undefined or explicitly "Present" / "Current"
            const isOpenRow =
              hasTo &&
              (toRaw === null ||
                toRaw === undefined ||
                toRaw === '' ||
                toRaw === 'Current' ||
                toRaw === 'Present' ||
                row.isCurrent === true);

            return (
              <TableRow
                key={(row.id as string) || (row.key as string) || `row-${idx}`}
                className="hover:bg-muted/20 transition-colors"
                data-testid="collection-row"
              >
                {baseColumns.map((col) => {
                  const cellVal = row[col.key];
                  const formatted = formatFieldValue(cellVal, col.kind);
                  return (
                    <TableCell
                      key={col.key}
                      className="px-3.5 py-2.5 text-foreground font-medium text-start tabular-nums"
                    >
                      {col.key === "rating" ? <SkillRating value={cellVal} /> : formatted ?? (
                        <span className="text-muted-foreground italic">—</span>
                      )}
                    </TableCell>
                  );
                })}

                {hasFrom && (
                  <TableCell className="whitespace-normal px-3.5 py-2.5 text-foreground font-medium text-start tabular-nums">
                    {fromRaw ? (
                      formatDate(fromRaw as string | number | Date)
                    ) : (
                      <span className="text-muted-foreground italic">—</span>
                    )}
                  </TableCell>
                )}

                {hasTo && (
                  <TableCell className="whitespace-normal px-3.5 py-2.5 text-foreground font-medium text-start tabular-nums">
                    {isOpenRow ? (
                      <span
                        className="inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                        data-testid="current-chip"
                      >
                        Current
                      </span>
                    ) : toRaw ? (
                      formatDate(toRaw as string | number | Date)
                    ) : (
                      <span className="text-muted-foreground italic">—</span>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

