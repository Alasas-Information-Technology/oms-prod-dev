'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/components/ui/utils';
import { EmployeeProfile } from '@/lib/api/employees';
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChevronDown,
  Circle,
  CircleDashed,
  CreditCard,
  FileText,
  History,
  House,
  Lock,
  UserRound,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { EmployeeDetailHeader } from './EmployeeDetailHeader';
import type { DetailTabKey, EmployeeOverviewResponse, ProfileCompletenessSummary } from './types';

export interface EmployeeDetailRailProps {
  activeTab: DetailTabKey;
  onTabChange: (tab: DetailTabKey) => void;
  completeness: ProfileCompletenessSummary;
  hasVersions?: boolean;
  versionNo?: number | null;
  canViewHistory?: boolean;
  className?: string;

  profile: EmployeeProfile;
  overview?: EmployeeOverviewResponse | null;
  canEdit?: boolean;
  canArchive?: boolean;
  canRollback?: boolean;
  onOpenVersions?: () => void;
  onSelectVersion?: (versionNo?: number) => void;
  onArchive?: () => void;
  onReinstate?: () => void;
  onNavigateTab?: (tabKey: string) => void;

}

interface NavItemDef {
  key: DetailTabKey;
  label: string;
  icon: LucideIcon;
  group: 'overview' | 'record' | 'audit';
}

const NAV_ITEMS: NavItemDef[] = [
  { key: 'overview', label: 'Overview', icon: House, group: 'overview' },
  { key: 'personal', label: 'Personal Information', icon: UserRound, group: 'record' },
  { key: 'career', label: 'Career & Records', icon: BriefcaseBusiness, group: 'record' },
  { key: 'family', label: 'Family & Sponsorship', icon: UsersRound, group: 'record' },
  { key: 'documents', label: 'Documents', icon: FileText, group: 'record' },
  { key: 'benefits', label: 'Benefits & Assets', icon: CreditCard, group: 'record' },
  { key: 'assignment', label: 'Job & Assignment', icon: Building2, group: 'record' },
  { key: 'activity', label: 'Activity', icon: Activity, group: 'audit' },
  { key: 'history', label: 'History', icon: History, group: 'audit' },
];




export function EmployeeDetailRail({
  profile,
  overview,
  canEdit = true,
  canArchive = false,
  canRollback = false,

  onOpenVersions,
  onSelectVersion,
  onArchive,
  onReinstate,
  onNavigateTab,

  activeTab,
  onTabChange,
  completeness,
  hasVersions = false,
  versionNo,
  canViewHistory = true,
  className,
}: EmployeeDetailRailProps) {
  const { completedCount, totalCount, percentage, remainingCount, tabs } = completeness;

  // Filter out History if no permission or versioning not supported
  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.key === 'history') {
      return canViewHistory && hasVersions;
    }
    return true;
  });

  const recordItems = visibleItems.filter((i) => i.group === 'record');
  const auditItems = visibleItems.filter((i) => i.group === 'audit');
  const overviewItem = visibleItems.find((i) => i.group === 'overview');

  return (
    <>
      {/* =========================================================================
          1. HORIZONTAL STRIP (1024px to 1279px and < 1024px per Spec 4.6)
          - 1024 to 1279: Rail as a horizontal strip with a completeness popover
          - Under 1024: Strip scrolls horizontally
         ========================================================================= */}
      <aside
        aria-label="Employee navigation strip"
        className={cn(
          'flex min-[1280px]:hidden w-full flex-col gap-2 rounded-xl border border-border/70 bg-card p-2 shadow-2xs sticky top-[64px] z-20',
          className,
        )}
        data-testid="employee-detail-rail-horizontal"
      >

        <EmployeeDetailHeader
          profile={profile}
          overview={overview}
          canEdit={canEdit}
          canArchive={canArchive}
          canRollback={canRollback}
          canViewHistory={canViewHistory}

          onOpenVersions={onOpenVersions}
          onSelectVersion={onSelectVersion}
          onReinstate={onReinstate}
          onNavigateTab={onNavigateTab}
        />

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {/* Completeness Popover Button */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 shrink-0 gap-2 border-border/80 bg-background px-3 text-xs font-medium shadow-2xs"
                data-testid="completeness-popover-trigger"
                aria-label={`Record completeness: ${percentage}% (${completedCount} of ${totalCount} sections complete)`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                  <span className="font-semibold text-foreground">Completeness</span>
                  <span className="font-mono font-bold tabular-nums text-foreground">{percentage}%</span>
                  <span className="text-muted-foreground tabular-nums">({completedCount}/{totalCount})</span>
                </div>
                <ChevronDown className="size-3 text-muted-foreground ms-0.5" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-80 p-4 text-xs"
              data-testid="completeness-popover-content"
            >
              <div className="flex items-center justify-between text-xs border-b border-border/60 pb-2">
                <span className="font-semibold uppercase tracking-wider text-muted-foreground text-[11px]">
                  Record completeness
                </span>
                <span className="font-mono font-bold tabular-nums text-foreground text-sm">
                  {percentage}%
                </span>
              </div>

              <div className="mt-3">
                <Progress value={percentage} aria-label="Record completeness" className="h-2 w-full bg-muted" />
              </div>

              <p className="mt-2.5 text-xs text-muted-foreground tabular-nums leading-relaxed">
                {completedCount} of {totalCount} sections complete
                {remainingCount > 0 ? ` · ${remainingCount} sections still outstanding` : ' · All sections complete'}
              </p>

              <div className="mt-3.5 space-y-2 border-t border-border/60 pt-3">
                <span className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground block">
                  Sections by tab
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {recordItems.map((item) => {
                    const tabData = tabs[item.key];
                    const completed = tabData?.completedSections ?? 0;
                    const total = tabData?.totalSections ?? 0;
                    return (
                      <div key={item.key} className="flex items-center justify-between gap-1 rounded bg-muted/30 p-1.5">
                        <span className="truncate text-foreground">{item.label}</span>
                        <span className="font-mono tabular-nums text-muted-foreground shrink-0">{completed}/{total}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* Navigation Items (horizontal scrolling list) */}
          <nav
            aria-label="Profile navigation tabs"
            className="flex items-center gap-1.5 shrink-0"
          >
            {visibleItems.map((item) => {
              const isSelected = activeTab === item.key;
              const tabData = item.group === 'record' ? tabs[item.key] : null;
              const status = tabData?.status;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onTabChange(item.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                  aria-current={isSelected ? 'page' : undefined}
                >
                  <item.icon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {status === 'complete' && !isSelected && (
                    <CheckCircle2 className="size-3 text-emerald-500 shrink-0" aria-label="Section complete" />
                  )}
                  {status === 'in_progress' && !isSelected && (
                    <CircleDashed className="size-3 text-amber-500 shrink-0" aria-label="Section in progress" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* =========================================================================
          2. VERTICAL RAIL (1280px and up per Spec 4.6)
          - 1280 to 1679: Rail + two columns
          - 1680 and up: Rail + three zones
         ========================================================================= */}
      <aside
        aria-label="Employee sections navigation"
        className={cn(
          'hidden min-[1280px]:flex min-[1280px]:w-[330px] min-[1280px]:shrink-0 flex-col gap-5 sticky top-[64px] z-20 self-start max-h-[calc(100vh-72px)] overflow-y-auto no-scrollbar',
          className,
        )}
        data-testid="employee-detail-rail-vertical"
      >

        <EmployeeDetailHeader
          profile={profile}
          overview={overview}
          canEdit={canEdit}
          canArchive={canArchive}
          canRollback={canRollback}
          canViewHistory={canViewHistory}

          onOpenVersions={onOpenVersions}
          onSelectVersion={onSelectVersion}
          onReinstate={onReinstate}
          onNavigateTab={onNavigateTab}
        />

        {/* Top Completeness Card */}
        <div className="rounded-xl border border-border/70 bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-muted-foreground text-[11px]">
              Record completeness
            </span>
            <span className="font-mono font-bold tabular-nums text-foreground">
              {percentage}%
            </span>
          </div>

          <div className="mt-2.5">
            <Progress value={percentage} aria-label="Record completeness" className="h-1.5 w-full bg-muted" />
          </div>

          <p className="mt-2 text-xs text-muted-foreground tabular-nums leading-relaxed">
            {completedCount} of {totalCount} sections complete
            {remainingCount > 0 ? ` · ${remainingCount} left` : ' · All complete'}
          </p>
        </div>

        {/* Nav groups */}
        <nav
          aria-label="Profile navigation"
          className="flex flex-col gap-1"
        >
          {/* Overview Item */}
          {overviewItem && (
            <button
              type="button"
              onClick={() => onTabChange(overviewItem.key)}
              className={cn(
                'group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start cursor-pointer',
                activeTab === overviewItem.key
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
              )}
              aria-current={activeTab === overviewItem.key ? 'page' : undefined}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <overviewItem.icon
                  className={cn(
                    'size-4 shrink-0 transition-colors',
                    activeTab === overviewItem.key ? 'text-primary' : 'text-muted-foreground',
                  )}
                  aria-hidden="true"
                />
                <span className="truncate">{overviewItem.label}</span>
              </div>
            </button>
          )}

          {/* Group: Record */}
          <div className="pt-3 pb-1">
            <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Record
            </span>
          </div>

          {recordItems.map((item) => {
            const tabData = tabs[item.key];
            const isSelected = activeTab === item.key;
            const completedSecs = tabData?.completedSections ?? 0;
            const totalSecs = tabData?.totalSections ?? 0;
            const status = tabData?.status ?? 'not_started';

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onTabChange(item.key)}
                className={cn(
                  'group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start cursor-pointer',
                  isSelected
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                )}
                aria-current={isSelected ? 'page' : undefined}
              >
                <div className="flex items-center gap-2.5 min-w-0 me-2">
                  <item.icon
                    className={cn(
                      'size-4 shrink-0 transition-colors',
                      isSelected ? 'text-primary' : 'text-muted-foreground',
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                {/* Status Indicator: n of m + Icon */}
                {totalSecs > 0 && (
                  <div className="flex shrink-0 items-center gap-1.5 text-xs font-mono tabular-nums">
                    <span
                      className={cn(
                        'text-[11px]',
                        status === 'complete' && 'text-emerald-700 dark:text-emerald-400 font-medium',
                        status === 'in_progress' && 'text-amber-700 dark:text-amber-400 font-medium',
                        status === 'not_started' && 'text-muted-foreground',
                        status === 'locked' && 'text-muted-foreground',
                      )}
                    >
                      {completedSecs} of {totalSecs}
                    </span>

                    {status === 'complete' && (
                      <CheckCircle2
                        className="size-3.5 text-emerald-500 shrink-0"
                        aria-label="Section complete"
                      />
                    )}
                    {status === 'in_progress' && (
                      <CircleDashed
                        className="size-3.5 text-amber-500 shrink-0 animate-pulse"
                        aria-label="Section in progress"
                      />
                    )}
                    {status === 'not_started' && (
                      <Circle
                        className="size-3.5 text-muted-foreground shrink-0"
                        aria-label="Section not started"
                      />
                    )}
                    {status === 'locked' && (
                      <Lock
                        className="size-3.5 text-muted-foreground shrink-0"
                        aria-label="Section locked"
                      />
                    )}
                  </div>
                )}
              </button>
            );
          })}

          {/* Group: Audit */}
          {auditItems.length > 0 && (
            <>
              <div className="pt-3 pb-1">
                <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Audit
                </span>
              </div>

              {auditItems.map((item) => {
                const isSelected = activeTab === item.key;
                const isHistory = item.key === 'history';

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onTabChange(item.key)}
                    className={cn(
                      'group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start cursor-pointer',
                      isSelected
                        ? 'bg-primary/10 text-primary font-semibold'
                        : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                    )}
                    aria-current={isSelected ? 'page' : undefined}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 me-2">
                      <item.icon
                        className={cn(
                          'size-4 shrink-0 transition-colors',
                          isSelected ? 'text-primary' : 'text-muted-foreground',
                        )}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {isHistory && versionNo !== null && versionNo !== undefined && (
                      <Badge variant="secondary" className="font-mono text-[10px] tabular-nums px-1.5 py-0">
                        v{versionNo}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </>
          )}
        </nav>
      </aside>
    </>
  );
}
