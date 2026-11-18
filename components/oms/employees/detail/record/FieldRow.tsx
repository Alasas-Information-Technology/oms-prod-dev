'use client';

import * as React from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/datetime';
import { employeeFixLink } from '@/lib/employees/detail/overview-fields';
import { cn } from '@/components/ui/utils';

export interface FieldRowProps {
  label: string;
  value: unknown;
  type?: 'text' | 'date' | 'email' | 'phone' | 'number' | 'boolean' | 'friendly';
  fieldKey?: string;
  employeeId?: string;
  canEdit?: boolean;
  isAsOf?: boolean;
  actionWord?: 'Add' | 'Upload' | 'Choose';
  className?: string;
}

export function formatFieldValue(
  value: unknown,
  type: FieldRowProps['type'] = 'text'
): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'object' && value && 'restricted' in value) {
    return 'Restricted';
  }

  if (type === 'boolean' || typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (type === 'date') {
    return formatDate(value as string | number | Date);
  }

  if (type === 'friendly' && typeof value === 'string') {
    return value
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  }

  return String(value);
}

export function FieldRow({
  label,
  value,
  type = 'text',
  fieldKey,
  employeeId,
  canEdit = false,
  isAsOf = false,
  actionWord = 'Add',
  className,
}: FieldRowProps) {
  const formatted = formatFieldValue(value, type);
  const isMissing = formatted === null;
  const isRestricted = formatted === 'Restricted';

  const showFixLink = isMissing && canEdit && !isAsOf && employeeId && fieldKey;
  const fixUrl = showFixLink ? employeeFixLink(employeeId, fieldKey) : '';

  return (
    <div
      className={cn(
        'flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4',
        'border-b border-border/40 text-start last:border-b-0',
        className
      )}
      data-testid={fieldKey ? `field-row-${fieldKey}` : undefined}
    >
      <span className="shrink-0 text-xs font-medium text-muted-foreground">
        {label}
      </span>

      <div className="text-start sm:text-end">
        {isRestricted ? (
          <span className="text-xs font-medium text-muted-foreground">
            Restricted
          </span>
        ) : isMissing ? (
          <span className="text-xs text-muted-foreground italic">
            Not provided
            {showFixLink && (
              <>
                <span className="mx-1 text-muted-foreground not-italic">·</span>
                <Link
                  scroll={false} href={fixUrl}
                  className="font-semibold text-primary not-italic hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                  aria-label={`${actionWord} ${label}`}
                >
                  {actionWord}
                </Link>
              </>
            )}
          </span>
        ) : (
          <span className="break-words text-sm font-medium tabular-nums text-foreground">
            {formatted}
          </span>
        )}
      </div>
    </div>
  );
}
