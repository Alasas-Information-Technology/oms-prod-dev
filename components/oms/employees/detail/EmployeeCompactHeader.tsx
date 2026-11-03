'use client';

import * as React from 'react';
import Link from 'next/link';
import { History, Pencil } from 'lucide-react';
import type { EmployeeProfile } from '@/lib/api/employees';
import type { EmployeeOverviewResponse } from './types';
import { Button } from '@/components/ui/button';
import { getInitials } from '@/lib/datetime';
import { cn } from '@/components/ui/utils';
import { VersionButtonMenu } from './VersionButtonMenu';

export interface EmployeeCompactHeaderProps {
  profile: EmployeeProfile;
  overview?: EmployeeOverviewResponse | null;
  visible: boolean;
  canEdit?: boolean;
  canViewHistory?: boolean;
  onOpenVersions?: () => void;
  onSelectVersion?: (versionNo?: number) => void;
}

export function EmployeeCompactHeader({
  profile,
  overview,
  visible,
  canEdit = true,
  canViewHistory = true,
  onOpenVersions,
  onSelectVersion,
}: EmployeeCompactHeaderProps) {
  const root = profile.employee || {};
  const fields = profile.extras?.fields || {};

  const id = String(root.id || root.employeeId || '');
  const employeeCode = String(root.employeeId || fields.employeeId || '');
  const fullName =
    String(root.fullName || '') ||
    [root.firstName, root.middleName, root.lastName].filter(Boolean).join(' ') ||
    'Employee';

  const designation = String(fields.position || fields.designation || root.position || '');
  const photoUrl = (root.photoUrl as string) || (fields.photoUrl as string) || null;

  // Status
  const rawStatus = String(root.status || 'ACTIVE').toUpperCase();
  const statusInfo =
    rawStatus === 'ACTIVE'
      ? { label: 'Active', dotClass: 'bg-emerald-500', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40' }
      : rawStatus === 'ON_LEAVE'
        ? { label: 'On leave', dotClass: 'bg-amber-500', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40' }
        : { label: 'Inactive', dotClass: 'bg-slate-400', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/50 dark:text-slate-300 dark:border-slate-800' };

  // Versions
  const versionData = overview?.version;
  const hasVersions =
    versionData !== null && versionData !== undefined
      ? true
      : profile.version !== undefined ||
      (profile.employee as Record<string, unknown>)?.currentVersionNo !== undefined;

  const currentVersionNo =
    versionData?.viewing ??
    versionData?.current ??
    (typeof profile.version === 'number' ? profile.version : undefined) ??
    ((profile.employee as Record<string, unknown>)?.currentVersionNo as number) ??
    1;

  const isArchived = Boolean(
    overview?.archived ||
    profile.archivedOn ||
    (profile.employee as Record<string, unknown>)?.archivedOn,
  );

  return (
    <div
      className="sticky top-0 z-30 h-0 w-full overflow-visible pointer-events-none"
      data-testid="employee-compact-header-container"
    >
      {visible && (
        <aside
          aria-label="Quick employee header"
          data-testid="employee-compact-header"
          className="w-full flex items-center justify-between border-b border-border/80 bg-background/95 px-4 sm:px-6 py-2.5 backdrop-blur-md shadow-xs pointer-events-auto transition-all duration-200 ease-out animate-in fade-in slide-in-from-top-1"
        >
          {/* Left: Avatar (40px) + Name + Code + Designation + Status */}
          <div className="flex min-w-0 items-center gap-3">
            {/* Photo / Initials (40px) */}
            <div className="relative size-10 shrink-0 overflow-hidden rounded-full border border-border/70 bg-muted flex items-center justify-center">
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt={fullName} className="size-full object-cover" />
              ) : (
                <span className="font-display text-sm font-bold tracking-tight text-foreground/80 select-none">
                  {getInitials(fullName)}
                </span>
              )}
            </div>

            {/* Name and Meta */}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold text-foreground">
                  {fullName}
                </span>
                <span
                  className={cn(
                    'hidden xs:inline-flex items-center gap-1 rounded-full border px-2 py-0 text-[11px] font-medium leading-normal',
                    statusInfo.badgeClass,
                  )}
                >
                  <span className={cn('size-1 rounded-full shrink-0', statusInfo.dotClass)} />
                  {statusInfo.label}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {employeeCode && (
                  <span className="font-mono tabular-nums text-foreground/75">
                    {employeeCode}
                  </span>
                )}
                {employeeCode && designation && <span aria-hidden="true" className="text-muted-foreground">·</span>}
                {designation && <span className="truncate max-w-[200px]">{designation}</span>}
              </div>
            </div>
          </div>

          {/* Right: Version + Edit */}
          <div className="flex shrink-0 items-center gap-2">
            {hasVersions && (
              <VersionButtonMenu
                employeeId={id}
                currentVersionNo={currentVersionNo}
                viewingVersionNo={versionData?.viewing}
                isCurrentVersion={versionData ? versionData.isCurrent : true}
                canViewHistory={canViewHistory}
                onSelectVersion={onSelectVersion || ((_v) => { })}
                onOpenAllVersions={onOpenVersions}
                compact={true}
              />
            )}

            {canEdit && !isArchived && (
              <Button asChild size="sm" className="h-8 gap-1.5 px-3">
                <Link href={`/app/employees/${encodeURIComponent(id)}/edit`}>
                  <Pencil className="size-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Edit</span>
                </Link>
              </Button>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}

