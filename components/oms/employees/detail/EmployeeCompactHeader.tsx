'use client';

import * as React from 'react';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import { photoUrl } from '@/lib/employee-documents/photo';
import { getInitials } from '@/lib/datetime';
import type { EmployeeProfile } from '@/lib/api/employees';
import type { EmployeeOverviewResponse } from './types';

export interface EmployeeCompactHeaderProps {
  profile: EmployeeProfile;
  routeId?: string;
  canonicalEmployeeId?: string;
  overview?: EmployeeOverviewResponse | null;
  visible: boolean;
  canEdit?: boolean;
  canViewHistory?: boolean;
  onOpenVersions?: () => void;
  className?: string;
}

/**
 * Sticky compact header rendered when the user scrolls past the primary header.
 * Conforming to Spec Section 8.4 (DF10).
 */
export const EmployeeCompactHeader: React.FC<EmployeeCompactHeaderProps> = ({
  profile,
  routeId,
  canonicalEmployeeId,
  overview,
  visible,
  canEdit,
  canViewHistory,
  onOpenVersions,
  className,
}) => {
  if (!visible) return null;

  const root = profile?.employee || {};
  const fields = profile?.extras?.fields || {};
  const employeeId = String(canonicalEmployeeId || root.id || root.employeeId || '');
  const employeeCode = String(root.employeeId || fields.employeeId || '');
  const fullName =
    String(root.fullName || '') ||
    [root.firstName, root.middleName, root.lastName].filter(Boolean).join(' ') ||
    'Employee';

  const designation = String(fields.position || fields.designation || root.position || '');
  const department = String(fields.department || root.department || '');
  const photoVersion = root.photoVersion || (root as any).photoFileId || fields.photoVersion;
  const currentPhotoUrl = (root.photoUrl as string) || (fields.photoUrl as string) || null;

  const avatarSrc =
    currentPhotoUrl ||
    (employeeId ? photoUrl({ id: employeeId, photoVersion }, 64) : '');

  const rawStatus = String(root.status || 'ACTIVE').toUpperCase();
  const statusColor =
    rawStatus === 'ACTIVE'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
      : rawStatus === 'ON_LEAVE'
      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
      : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/50 dark:text-slate-300';

  return (
    <aside
      aria-label="Sticky employee summary"
      data-testid="employee-compact-header"
      className={cn(
        'fixed top-14 inset-x-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md px-4 sm:px-6 py-2.5 shadow-sm transition-[opacity,transform] duration-150 motion-reduce:transition-none',
        className
      )}
    >
      <div className="max-w-[1720px] mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="size-10 shrink-0">
            {avatarSrc && (
              <AvatarImage
                src={avatarSrc}
                alt={fullName}
                className="size-full object-cover"
              />
            )}
            <AvatarFallback className="text-xs font-bold font-mono">
              {getInitials(fullName)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-foreground truncate">{fullName}</span>
              {employeeCode && (
                <span className="text-xs font-mono text-muted-foreground hidden sm:inline">
                  {employeeCode}
                </span>
              )}
              <Badge variant="outline" className={cn('text-xs px-1.5 py-0', statusColor)}>
                {rawStatus === 'ACTIVE' ? 'Active' : rawStatus === 'ON_LEAVE' ? 'On leave' : 'Inactive'}
              </Badge>
            </div>
            {(designation || department) && (
              <p className="text-xs text-muted-foreground truncate hidden md:block">
                {[designation, department].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
        {canEdit && !overview?.archived && (
          <Button asChild size="sm">
            <Link href={`/app/employees/${encodeURIComponent(routeId || employeeId)}?edit=personal`} scroll={false}>Edit employee</Link>
          </Button>
        )}
        {canViewHistory && onOpenVersions && (
          <button
            type="button"
            onClick={onOpenVersions}
            className="text-xs font-semibold text-primary hover:underline underline-offset-2 shrink-0 min-h-[36px] px-2 flex items-center"
          >
            History & Versions
          </button>
        )}
        </div>
      </div>
    </aside>
  );
};

