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
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import { useRequirements } from '@/lib/employee-documents/hooks';
import { AvatarUploader } from '@/components/oms/employees/photo';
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

import { VersionButtonMenu } from './VersionButtonMenu';


export interface EmployeeDetailHeaderProps {
  profile: EmployeeProfile;
  overview?: EmployeeOverviewResponse | null;
  canEdit?: boolean;
  canArchive?: boolean;
  canRollback?: boolean;
  canViewHistory?: boolean;
  onOpenVersions?: () => void;
  onSelectVersion?: (versionNo?: number) => void;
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
  onSelectVersion,
  onArchive,
  onReinstate,
  onNavigateTab,
}: EmployeeDetailHeaderProps) {
  const root = profile.employee || {};
  const fields = profile.extras?.fields || {};

  const id = String(root.id || root.employeeId || '');
  const { data: documentRequirements = [] } = useRequirements(id || undefined);

  // Mandatory document requirement warnings for header chip
  const reqList: any[] = Array.isArray(documentRequirements)
    ? documentRequirements
    : Array.isArray((documentRequirements as any)?.requirements)
      ? (documentRequirements as any).requirements
      : [];

  const urgentDocReq = reqList.find(
    (r) =>
      r.requirementLevel === 'MANDATORY' &&
      (r.state === 'EXPIRED' || r.state === 'EXPIRING')
  );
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
    <>
      <header
        data-testid="employee-detail-header"
        className="relative w-full rounded-2xl border border-border/70 bg-card p-4 shadow-xs overflow-hidden"
      >



        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-14 bg-primary/15 border-b border-primary/10" />
        <div aria-hidden="true" className="absolute -top-10 -end-6 size-32 rounded-full border-[16px] border-primary/10" />
        <div className="flex flex-col gap-3 relative">

          <AvatarUploader
            employeeId={id}
            fullName={fullName}
            currentPhotoVersion={root.photoVersion || (root as any).photoFileId || fields.photoVersion}
            currentPhotoUrl={photoUrl}
            canEdit={canEdit && !isArchived && isCurrentVersion}
            mode="edit"
            size={64}
            className="shrink-0 ring-4 ring-card rounded-full self-start"
          />

          {/* Left: Avatar + Identity + Chips */}

          {/* Details */}
          <div className="min-w-0 flex-1">

            <div className="flex flex-wrap items-center justify-between gap-2">
              {employeeCode && (
                <span className="font-semibold tabular-nums text-xs text-foreground/70">
                  {employeeCode}
                </span>
              )}

              {/* Status with dot */}
              <Badge variant="outline" className={cn(
                'inline-flex items-center gap-1.5 rounded-full border text-xs font-medium',
                statusInfo.badgeClass,
              )}>
                <span className={cn('size-1.5 rounded-full shrink-0', statusInfo.dotClass)} />
                {statusInfo.label}
              </Badge>
            </div>


            {/* Title */}
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl break-words leading-tight">
              {fullName}
            </h1>

            {/* Line 2: code · designation · department */}
            <div className="mt-1.5 flex flex-col gap-0.5 text-sm leading-snug text-muted-foreground">
              {designation && <span className="font-medium text-foreground/85 text-sm">{designation}</span>}
              {department && <span className='font-medium text-foreground/85 text-sm'>{department}</span>}
            </div>


            {/* Chips Row */}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">

              {/* Employment Type */}
              {employmentType && (
                <span className="font-normal text-xs text-foreground/80">
                  {employmentType.replace(/_/g, ' ')}
                </span>
              )}

              {/* Location */}
              {location && (
                <Badge variant="outline" className="font-normal text-xs text-foreground/80">
                  {location}
                </Badge>
              )}

              {/* Joined + Tenure */}



              {formattedJoin && (
                <span className="w-full text-xs leading-relaxed text-muted-foreground tabular-nums">
                  Joined {formattedJoin}
                  {tenure ? ` · ${tenure}` : ''}
                </span>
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

              {/* Mandatory Document Expiry Header Chip (Spec 8.1 / DF9 TASK 5) */}
              {urgentDocReq && (
                <button
                  type="button"
                  onClick={() => onNavigateTab?.('documents')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-colors hover:opacity-90',
                    urgentDocReq.state === 'EXPIRED'
                      ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                      : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                  )}
                >
                  {urgentDocReq.state === 'EXPIRED' ? (
                    <AlertCircle className="size-3 text-rose-600 dark:text-rose-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="size-3 text-amber-600 dark:text-amber-400 shrink-0" />
                  )}
                  <span>
                    {urgentDocReq.displayName}{' '}
                    {urgentDocReq.state === 'EXPIRED'
                      ? 'expired'
                      : `expires in ${urgentDocReq.daysRemaining ?? ''}d`}
                  </span>
                </button>
              )}
            </div>
          </div>




        </div>
        <div className="mt-3 border-t border-border/60 pt-3">
          {/* Right: Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 sm:self-auto">
            {/* Version Button (only if versioning exists) */}
            {hasVersions && (
              <div className="min-w-0 flex-1 [&>button]:h-9 [&>button]:w-full [&>button]:justify-between">
                <VersionButtonMenu
                  compact
                  employeeId={id}
                  currentVersionNo={currentVersionNo}
                  viewingVersionNo={versionData?.viewing}
                  isCurrentVersion={isCurrentVersion}
                  canViewHistory={canViewHistory}
                  onSelectVersion={onSelectVersion || ((_v) => { })}
                  onOpenAllVersions={onOpenVersions}
                />
              </div>
            )}

            {/* Edit employee (absent when not permitted) */}
            {canEdit && !isArchived && (
              <Button asChild size="icon" className="size-9 shrink-0 shadow-2xs">
                <Link href={`/app/employees/${encodeURIComponent(id)}/edit`} aria-label="Edit employee" title="Edit employee">
                  <Pencil className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">Edit employee</span>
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
    </>
  );
}

