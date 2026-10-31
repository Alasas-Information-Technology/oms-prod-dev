'use client';

import * as React from 'react';
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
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
import type { DetailTabKey, ProfileCompletenessSummary } from './types';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';

export interface EmployeeDetailRailProps {
  activeTab: DetailTabKey;
  onTabChange: (tab: DetailTabKey) => void;
  completeness: ProfileCompletenessSummary;
  hasVersions?: boolean;
  versionNo?: number | null;
  canViewHistory?: boolean;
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
  activeTab,
  onTabChange,
  completeness,
  hasVersions = false,
  versionNo,
  canViewHistory = true,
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
    <aside
      aria-label="Employee sections navigation"
      className="flex w-full flex-col gap-5 lg:w-[248px] lg:shrink-0"
    >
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
          <Progress value={percentage} className="h-1.5 w-full bg-muted" />
        </div>

        <p className="mt-2 text-xs text-muted-foreground tabular-nums leading-relaxed">
          {completedCount} of {totalCount} sections complete
          {remainingCount > 0 ? ` · ${remainingCount} left` : ' · All complete'}
        </p>
      </div>

      {/* Nav groups (Vertical on Desktop, Horizontal scrolling on mobile) */}
      <nav
        aria-label="Profile navigation"
        className="flex flex-row gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0"
      >
        {/* Overview Item */}
        {overviewItem && (
          <button
            type="button"
            onClick={() => onTabChange(overviewItem.key)}
            className={cn(
              'group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start whitespace-nowrap lg:whitespace-normal',
              activeTab === overviewItem.key
                ? 'bg-primary/10 text-primary font-semibold'
                : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <overviewItem.icon
                className={cn(
                  'size-4 shrink-0 transition-colors',
                  activeTab === overviewItem.key ? 'text-primary' : 'text-muted-foreground/70',
                )}
                aria-hidden="true"
              />
              <span className="truncate">{overviewItem.label}</span>
            </div>
          </button>
        )}

        {/* Group: Record */}
        <div className="hidden lg:block pt-3 pb-1">
          <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/75">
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
                'group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start whitespace-nowrap lg:whitespace-normal',
                isSelected
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0 me-2">
                <item.icon
                  className={cn(
                    'size-4 shrink-0 transition-colors',
                    isSelected ? 'text-primary' : 'text-muted-foreground/70',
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
                      status === 'complete' && 'text-emerald-600 dark:text-emerald-400',
                      status === 'in_progress' && 'text-amber-600 dark:text-amber-400 font-medium',
                      status === 'not_started' && 'text-muted-foreground/60',
                      status === 'locked' && 'text-muted-foreground/60',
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
                      className="size-3.5 text-muted-foreground/40 shrink-0"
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
            <div className="hidden lg:block pt-3 pb-1">
              <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/75">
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
                    'group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start whitespace-nowrap lg:whitespace-normal',
                    isSelected
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0 me-2">
                    <item.icon
                      className={cn(
                        'size-4 shrink-0 transition-colors',
                        isSelected ? 'text-primary' : 'text-muted-foreground/70',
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
  );
}

