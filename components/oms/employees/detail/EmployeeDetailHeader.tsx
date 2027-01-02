'use client';

import * as React from 'react';
import styles from './employee-detail.module.css';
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
} from '@/lib/datetime';
import { cn } from '@/components/ui/utils';

import { VersionButtonMenu } from './VersionButtonMenu';


export interface EmployeeDetailHeaderProps {
  profile: EmployeeProfile;
  routeId?: string;
  canonicalEmployeeId?: string;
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
  routeId,
  canonicalEmployeeId,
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

  const id = String(canonicalEmployeeId || root.id || root.employeeId || '');
  const { data: documentRequirements = [] } = useRequirements(id || undefined);

  // Mandatory document requirement warnings for header chip
  const urgentDocReq = documentRequirements.find(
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

  const [factsOpen, setFactsOpen] = React.useState(false);
  const headerRef = React.useRef<HTMLElement>(null);
  const heroRef = React.useRef<HTMLDivElement>(null);

  const hasSecondaryChips = Boolean(
    (isOutsourced && vendorName) || contractChip || probationText || urgentDocReq
  );
  const hasFacts = Boolean(employmentType || location || formattedJoin);

  // Extract a subtle ambient glow hue from the portrait photo via offscreen canvas.
  React.useEffect(() => {
    const header = headerRef.current;
    if (!header || !photoUrl) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 16, 16);
        const { data } = ctx.getImageData(0, 0, 16, 16);
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (lum > 35 && lum < 220 && data[i + 3] > 200) {
            r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
          }
        }
        if (count > 0) {
          header.style.setProperty(
            '--hero-ambient',
            `rgb(${Math.round(r / count)} ${Math.round(g / count)} ${Math.round(b / count)})`,
          );
        }
      } catch {
        // CORS or canvas tainted — keep brand teal fallback
      }
    };
    img.src = photoUrl;
    return () => {
      cancelled = true;
    };
  }, [photoUrl]);

  // Kinetic 3D tilt + specular spotlight tracking via CSS custom properties (no re-renders).
  const handleHeroPointerMove = React.useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = heroRef.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 9;
    const ry = (px - 0.5) * 9;
    el.style.setProperty('--hero-rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--hero-ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--hero-mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--hero-my', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--hero-tx', `${((px - 0.5) * -8).toFixed(1)}px`);
    el.style.setProperty('--hero-ty', `${((py - 0.5) * -8).toFixed(1)}px`);
    el.style.setProperty('--hero-spot', '1');
  }, []);

  const handleHeroPointerLeave = React.useCallback(() => {
    const el = heroRef.current;
    if (!el) return;
    el.style.setProperty('--hero-rx', '0deg');
    el.style.setProperty('--hero-ry', '0deg');
    el.style.setProperty('--hero-tx', '0px');
    el.style.setProperty('--hero-ty', '0px');
    el.style.setProperty('--hero-spot', '0');
  }, []);

  return (
    <header
      ref={headerRef}
      data-testid="employee-detail-header"
      className={cn(styles.profileHeader, styles.profileHeaderOverdrive)}
    >
      {/* Editorial Kinetic Portrait Hero */}
      <div
        ref={heroRef}
        className={styles.profileHeroStage}
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
      >
        <div className={styles.profileHero}>
          <AvatarUploader
            employeeId={id}
            fullName={fullName}
            currentPhotoVersion={String(root.photoVersion || root.photoFileId || fields.photoVersion || "") || null}
            currentPhotoUrl={photoUrl}
            canEdit={canEdit && !isArchived && isCurrentVersion}
            mode="edit"
            size="100%"
            className={styles.profileHeroMedia}
          />

          {/* Ambient aurora drift (visible when no photo is set) */}
          <div className={styles.profileHeroAurora} aria-hidden="true" />

          {/* Scrim for guaranteed white-text contrast over any photo */}
          <div className={styles.profileHeroScrim} aria-hidden="true" />

          {/* Cursor-tracking specular light sheen */}
          <div className={styles.profileHeroGlint} aria-hidden="true" />

          {/* Top-right translucent status pill */}
          <div className={styles.profileHeroTop}>
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md shadow-xs"
            >
              <span className={cn('size-1.5 shrink-0 rounded-full', statusInfo.dotClass)} />
              {statusInfo.label}
            </Badge>
          </div>

          {/* Bottom-left identity lockup (with subtle forward parallax) */}
          <div className={styles.profileHeroCaption}>
            {routeId === 'me' ? (
              <h2 className={styles.profileHeroName}>{fullName}</h2>
            ) : (
              <h1 className={styles.profileHeroName}>{fullName}</h1>
            )}
            {(designation || department) && (
              <p className={styles.profileHeroRole}>
                {designation && <span>{designation}</span>}
                {designation && department && <span aria-hidden="true"> · </span>}
                {department && <span>{department}</span>}
              </p>
            )}
            {employeeCode && (
              <p className={styles.profileHeroCode}>{employeeCode}</p>
            )}
          </div>
        </div>
      </div>

      {/* Urgent / Contextual Chips (always visible when present) */}
      {hasSecondaryChips && (
        <div className={styles.profileMeta}>
          <div className={styles.profileChips}>
            {isOutsourced && vendorName && (
              <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-800 dark:border-sky-800/50 dark:bg-sky-950/40 dark:text-sky-300">
                Vendor: {vendorName}
              </span>
            )}

            {contractChip && (
              <span
                className={cn(
                  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums',
                  contractChip.isAmber
                    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-border bg-muted text-foreground',
                )}
              >
                {contractChip.label}
              </span>
            )}

            {probationText && (
              <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground tabular-nums">
                {probationText}
              </span>
            )}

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
      )}

      {/* Smooth Expandable Facts Drawer (keeps resting hero ultra-minimal) */}
      {hasFacts && (
        <div className={styles.profileDrawer}>
          <button
            type="button"
            className={styles.profileDrawerToggle}
            aria-expanded={factsOpen}
            aria-controls="employee-hero-facts-drawer"
            onClick={() => setFactsOpen((v) => !v)}
          >
            <span>Profile details</span>
            <ChevronDown
              className={cn(
                'size-3.5 text-muted-foreground transition-transform duration-200',
                factsOpen && 'rotate-180'
              )}
              aria-hidden="true"
            />
          </button>
          <div
            id="employee-hero-facts-drawer"
            className={styles.profileDrawerPanel}
            data-open={factsOpen ? 'true' : 'false'}
          >
            <div className={styles.profileDrawerInner}>
              <dl className={styles.profileFacts}>
                {employmentType && (
                  <div>
                    <dt>Employment type</dt>
                    <dd className="capitalize">{employmentType.toLowerCase().replace(/_/g, ' ')}</dd>
                  </div>
                )}
                {location && (
                  <div>
                    <dt>Location</dt>
                    <dd>{location}</dd>
                  </div>
                )}
                {formattedJoin && (
                  <div>
                    <dt>Joined</dt>
                    <dd>{formattedJoin}{tenure && <span>{tenure}</span>}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      {(hasVersions || (canEdit && !isArchived) || hasMoreItems) && (
        <div className={styles.profileActions}>
          <div className="flex w-full flex-wrap items-center gap-2">
            {/* Edit employee: primary action */}
            {canEdit && !isArchived && (
              <Button
                asChild
                size="sm"
                className={cn(styles.editButton, "min-h-10 flex-1 rounded-full font-semibold")}
              >
                <Link
                  href={`/app/employees/${encodeURIComponent(routeId || id)}?edit=personal`}
                  scroll={false}
                  aria-label="Edit employee"
                  title="Edit employee"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  <span>Edit employee</span>
                </Link>
              </Button>
            )}

            {/* Version menu (only if versioning exists) */}
            {hasVersions && (
              <div className="min-w-0">
                <VersionButtonMenu
                  employeeId={id}
                  currentVersionNo={currentVersionNo}
                  viewingVersionNo={versionData?.viewing}
                  isCurrentVersion={isCurrentVersion}
                  canViewHistory={canViewHistory}
                  onSelectVersion={onSelectVersion || ((_v) => { })}
                  onOpenAllVersions={onOpenVersions}
                  className="min-h-10 rounded-full"
                />
              </div>
            )}

            {/* More menu: archive, reinstate, history */}
            {hasMoreItems && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-10 shrink-0 rounded-full shadow-2xs"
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
      )}
    </header>
  );
}

