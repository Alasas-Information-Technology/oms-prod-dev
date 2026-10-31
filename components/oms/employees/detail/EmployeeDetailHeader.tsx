'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Archive,
  ChevronDown,
  History,
  MoreHorizontal,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import type { EmployeeProfile } from '@/lib/api/employees';
import type { EmployeeOverviewResponse } from './types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  formatDate,
  formatTenure,
  getContractChipInfo,
  getProbationChipInfo,
  getInitials,
} from '@/lib/datetime';
import { cn } from '@/components/ui/utils';

export interface EmployeeDetailHeaderProps {
  profile: EmployeeProfile;
  overview?: EmployeeOverviewResponse | null;
  canEdit?: boolean;
  canArchive?: boolean;
  canRollback?: boolean;
  canViewHistory?: boolean;
  onOpenVersions?: () => void;
  onArchive?: () => void;
  onReinstate?: () => void;
  onNavigateTab?: (tabKey: string) => void;
}

export function EmployeeDetailHeader({
  profile,
  overview,
  canEdit = true,
  canArchive = false,
  canRollback = false,
  canViewHistory = true,
  onOpenVersions,
  onArchive,
  onReinstate,
  onNavigateTab,
}: EmployeeDetailHeaderProps) {
  const root = profile.employee || {};
  const fields = profile.extras?.fields || {};

  const id = String(root.id || root.employeeId || '');
  const employeeCode = String(root.employeeId || fields.employeeId || '');
  const fullName =
    String(root.fullName || '') ||
    [root.firstName, root.middleName, root.lastName].filter(Boolean).join(' ') ||
    'Employee';

  const designation = String(fields.position || fields.designation || root.position || '');
  const department = String(fields.department || root.department || '');
  const location = String(fields.location || root.location || '');
  const employmentType = String(root.employmentType || fields.employmentType || '');
  const joinDate = String(root.dateOfJoin || fields.dateOfJoin || '');
  const photoUrl = (root.photoUrl as string) || (fields.photoUrl as string) || null;

  // Outsourced facts
  const isOutsourced = fields.outsourced === true || root.outsourced === true;
  const vendorName = String(fields.vendor || fields.vendorName || fields.outsourceVendor || '');
  const contractEndDate = String(fields.contractEndDate || root.contractEndDate || '');
  const contractChip = isOutsourced ? getContractChipInfo(contractEndDate) : null;

  // Probation facts
  const probationEndDate = String(fields.probationEndDate || '');
  const probationText = getProbationChipInfo(probationEndDate);

  // Status with dot
  const rawStatus = String(root.status || 'ACTIVE').toUpperCase();
  const statusInfo =
    rawStatus === 'ACTIVE'
      ? { label: 'Active', dotClass: 'bg-emerald-500', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40' }
      : rawStatus === 'ON_LEAVE'
      ? { label: 'On leave', dotClass: 'bg-amber-500', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40' }
      : { label: 'Inactive', dotClass: 'bg-slate-400', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/50 dark:text-slate-300 dark:border-slate-800' };

  // Version number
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

  const isCurrentVersion = versionData ? versionData.isCurrent : true;

  // Tenure
  const formattedJoin = formatDate(joinDate);
  const tenure = formatTenure(joinDate);

  // More menu items availability
  const isArchived = Boolean(
    overview?.archived ||
    profile.archivedOn ||
    (profile.employee as Record<string, unknown>)?.archivedOn,
  );

  const hasMoreItems =
    (canArchive && !isArchived) ||
    (canRollback && isArchived) ||
    canViewHistory;

  return (
    <header className="relative w-full rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        {/* Left: Avatar + Identity + Chips */}
        <div className="flex min-w-0 items-start gap-4 sm:gap-5">
          {/* Avatar (64px) */}
          <div className="relative size-16 shrink-0 overflow-hidden rounded-full border border-border/80 bg-muted/60 shadow-xs flex items-center justify-center">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={fullName}
                className="size-full object-cover"
              />
            ) : (
              <span className="font-display text-xl font-bold tracking-tight text-foreground/80 select-none">
                {getInitials(fullName)}
              </span>
            )}
          </div>

          {/* Details */}
          <div className="min-w-0 flex-1">
            {/* Title */}
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl break-words leading-tight">
              {fullName}
            </h1>

            {/* Line 2: code · designation · department */}
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              {employeeCode && (
                <span className="font-mono font-medium tabular-nums text-foreground/80">
                  {employeeCode}
                </span>
              )}
              {employeeCode && designation && <span aria-hidden="true" className="text-muted-foreground/40">·</span>}
              {designation && <span className="font-medium text-foreground/85">{designation}</span>}
              {(employeeCode || designation) && department && (
                <span aria-hidden="true" className="text-muted-foreground/40">·</span>
              )}
              {department && <span>{department}</span>}
            </div>

            {/* Chips Row */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {/* Status with dot */}
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                  statusInfo.badgeClass,
                )}
              >
                <span className={cn('size-1.5 rounded-full shrink-0', statusInfo.dotClass)} />
                {statusInfo.label}
              </span>

              {/* Employment Type */}
              {employmentType && (
                <Badge variant="outline" className="font-normal text-xs text-foreground/80">
                  {employmentType.replace(/_/g, ' ')}
                </Badge>
              )}

              {/* Location */}
              {location && (
                <Badge variant="outline" className="font-normal text-xs text-foreground/80">
                  {location}
                </Badge>
              )}

              {/* Joined + Tenure */}
              {formattedJoin && (
                <Badge variant="secondary" className="font-normal text-xs text-muted-foreground tabular-nums">
                  Joined {formattedJoin}
                  {tenure ? ` · ${tenure}` : ''}
                </Badge>
              )}

              {/* Outsourced: Vendor */}
              {isOutsourced && vendorName && (
                <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-800 dark:border-sky-800/50 dark:bg-sky-950/40 dark:text-sky-300">
                  Vendor: {vendorName}
                </span>
              )}

              {/* Outsourced: Contract Ends */}
              {contractChip && (
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums',
                    contractChip.isAmber
                      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'border-border/80 bg-muted/50 text-foreground/80',
                  )}
                >
                  {contractChip.label}
                </span>
              )}

              {/* Probation */}
              {probationText && (
                <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-purple-800 tabular-nums dark:border-purple-800/40 dark:bg-purple-950/40 dark:text-purple-300">
                  {probationText}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex shrink-0 items-center gap-2.5 self-start pt-1 sm:self-auto">
          {/* Version Button (only if versioning exists) */}
          {hasVersions && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenVersions}
              className="h-9 gap-1.5 font-mono text-xs font-medium tabular-nums shadow-2xs"
            >
              <History className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Version {currentVersionNo}</span>
              {isCurrentVersion && (
                <span className="text-[10px] text-muted-foreground/80 font-sans">· Current</span>
              )}
              <ChevronDown className="size-3 text-muted-foreground ms-0.5" aria-hidden="true" />
            </Button>
          )}

          {/* Edit employee (absent when not permitted) */}
          {canEdit && !isArchived && (
            <Button asChild size="sm" className="h-9 gap-1.5 shadow-2xs">
              <Link href={`/app/employees/${encodeURIComponent(id)}/edit`}>
                <Pencil className="size-3.5" aria-hidden="true" />
                <span>Edit employee</span>
              </Link>
            </Button>
          )}

          {/* More Menu */}
          {hasMoreItems && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-9 shadow-2xs"
                  aria-label="More employee actions"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {canViewHistory && (
                  <DropdownMenuItem
                    onClick={() => {
                      if (onNavigateTab) onNavigateTab('history');
                      else if (onOpenVersions) onOpenVersions();
                    }}
                  >
                    <History className="size-4 me-2 text-muted-foreground" />
                    <span>View full history</span>
                  </DropdownMenuItem>
                )}

                {canRollback && isArchived && onReinstate && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onReinstate} className="text-emerald-600 dark:text-emerald-400">
                      <RotateCcw className="size-4 me-2" />
                      <span>Reinstate employee</span>
                    </DropdownMenuItem>
                  </>
                )}

                {canArchive && !isArchived && onArchive && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onArchive} className="text-destructive focus:text-destructive">
                      <Archive className="size-4 me-2" />
                      <span>Archive employee</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}

