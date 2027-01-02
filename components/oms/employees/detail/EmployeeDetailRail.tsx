'use client';

import { useRef } from 'react';
import { tabLabels } from './detail-tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/components/ui/utils';
import { Activity, BriefcaseBusiness, Building2, CheckCircle2, ChevronDown, CircleDashed, CreditCard, FileText, History, House, Lock, UserRound, UsersRound, type LucideIcon } from 'lucide-react';
import type { DetailTabKey, ProfileCompletenessSummary } from './types';

export interface EmployeeDetailRailProps {
  activeTab: DetailTabKey;
  onTabChange: (tab: DetailTabKey) => void;
  completeness: ProfileCompletenessSummary;
  hasVersions?: boolean;
  versionNo?: number | null;
  canViewHistory?: boolean;
  hideDocuments?: boolean;
  className?: string;


}

interface NavItemDef {
  key: DetailTabKey;
  label: string;
  icon: LucideIcon;
  group: 'overview' | 'record' | 'audit';
}

const NAV_ITEMS: NavItemDef[] = [
  { key: 'overview', label: tabLabels.overview, icon: House, group: 'overview' },
  { key: 'personal', label: tabLabels.personal, icon: UserRound, group: 'record' },
  { key: 'career', label: tabLabels.career, icon: BriefcaseBusiness, group: 'record' },
  { key: 'family', label: tabLabels.family, icon: UsersRound, group: 'record' },
  { key: 'documents', label: tabLabels.documents, icon: FileText, group: 'record' },
  { key: 'benefits', label: tabLabels.benefits, icon: CreditCard, group: 'record' },
  { key: 'assignment', label: tabLabels.assignment, icon: Building2, group: 'record' },
  { key: 'activity', label: tabLabels.activity, icon: Activity, group: 'audit' },
  { key: 'history', label: tabLabels.history, icon: History, group: 'audit' },
];




export function EmployeeDetailRail({
  activeTab,
  onTabChange,
  completeness,
  hasVersions = false,
  versionNo,
  canViewHistory = true,
  hideDocuments = false,
  className,
}: EmployeeDetailRailProps) {
  const pendingTab = useRef<DetailTabKey | null>(null);
  const { completedCount, totalCount, percentage, remainingCount, tabs } = completeness;

  // Filter out History if no permission or versioning not supported
  const visibleItems = NAV_ITEMS.filter((item) => {
    if (hideDocuments && item.key === 'documents') return false;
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


        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:flex-nowrap sm:overflow-x-auto">
          {/* Completeness Popover Button */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 shrink-0 gap-2 border-border/80 bg-background px-3 text-xs font-medium shadow-2xs"
                data-testid="completeness-popover-trigger"
              >
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                  <span className="font-semibold text-foreground">Sections</span>
                  <span className="hidden font-mono font-bold tabular-nums text-foreground sm:inline">{percentage}%</span>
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
                <span className="font-semibold text-muted-foreground text-sm">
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

          <div className="min-w-0 flex-1 sm:hidden">
            <Select value={activeTab} onValueChange={value => { pendingTab.current = value as DetailTabKey; }}>
              <SelectTrigger size="lg" aria-label="Profile section" className="min-w-0 px-2 text-sm [&>span]:truncate">
                <SelectValue />
              </SelectTrigger>
              <SelectContent onCloseAutoFocus={event => {
                // Restore trigger focus on dismissal, but let navigation focus the new heading.
                const target = pendingTab.current;
                pendingTab.current = null;
                if (!target || target === activeTab) return;
                event.preventDefault();
                onTabChange(target);
              }}>
                {visibleItems.map(item => (
                  <SelectItem key={item.key} value={item.key}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Navigation Items (horizontal scrolling list) */}
          <nav
            aria-label="Profile navigation tabs"
            className="hidden shrink-0 items-center gap-1.5 sm:flex"
          >
            {visibleItems.map((item) => {
              const isSelected = activeTab === item.key;
              const tabData = item.group === 'record' ? tabs[item.key] : null;
              const status = tabData?.status;

              return (
                <Button variant="ghost"
                  key={item.key}
                  type="button"
                  onClick={() => onTabChange(item.key)}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-primary/10 text-foreground font-semibold ring-1 ring-inset ring-primary/30'
                      : 'bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground'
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
                </Button>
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
          'hidden min-[1280px]:flex min-[1280px]:w-[328px] min-[1280px]:shrink-0 flex-col gap-5 sticky top-[64px] z-20 self-start max-h-[calc(100vh-72px)] overflow-y-auto no-scrollbar',
          className,
        )}
        data-testid="employee-detail-rail-vertical"
      >


        {/* Top Completeness Card */}
        <div className="rounded-xl border border-border/70 bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted-foreground text-sm">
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
          className="flex flex-col gap-1 rounded-xl border border-border/60 bg-card p-2"
        >
          {/* Overview Item */}
          {overviewItem && (
            <Button variant="ghost"
              type="button"
              onClick={() => onTabChange(overviewItem.key)}
              className={cn(
                'group flex h-auto w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start cursor-pointer',
                activeTab === overviewItem.key
                  ? 'bg-primary/10 text-secondary dark:text-primary font-semibold'
                  : 'bg-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground',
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
            </Button>
          )}

          {/* Group: Record */}
          <div className="pt-3 pb-1">
            <span className="px-3 text-xs font-semibold text-muted-foreground">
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
              <Button variant="ghost"
                key={item.key}
                type="button"
                onClick={() => onTabChange(item.key)}
                className={cn(
                  'group flex h-auto w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start cursor-pointer',
                  isSelected
                    ? 'bg-primary/10 text-secondary dark:text-primary font-semibold'
                    : 'bg-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground',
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
                  <span className="text-start whitespace-nowrap leading-5">{item.label}</span>
                </div>

                {totalSecs > 0 && (
                  <span
                    className={cn(
                      'shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-mono tabular-nums',
                      status === 'complete'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'bg-muted text-muted-foreground',
                    )}
                    aria-label={`${completedSecs} of ${totalSecs} sections complete${status === 'locked' ? ', restricted' : ''}`}
                  >
                    {status === 'locked' ? <Lock className="size-3.5" aria-hidden="true" /> : `${completedSecs}/${totalSecs}`}
                  </span>
                )}
              </Button>
            );
          })}

          {/* Group: Audit */}
          {auditItems.length > 0 && (
            <>
              <div className="pt-3 pb-1">
                <span className="px-3 text-xs font-semibold text-muted-foreground">
                  Audit
                </span>
              </div>

              {auditItems.map((item) => {
                const isSelected = activeTab === item.key;
                const isHistory = item.key === 'history';

                return (
                  <Button variant="ghost"
                    key={item.key}
                    type="button"
                    onClick={() => onTabChange(item.key)}
                    className={cn(
                      'group flex h-auto w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-start cursor-pointer',
                      isSelected
                        ? 'bg-primary/10 text-secondary dark:text-primary font-semibold'
                        : 'bg-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground',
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
                      <span className="text-start whitespace-nowrap leading-5">{item.label}</span>
                    </div>

                    {isHistory && versionNo !== null && versionNo !== undefined && (
                      <Badge variant="outline" className="bg-muted text-muted-foreground font-mono text-[11px] tabular-nums px-1.5 py-0">
                        v{versionNo}
                      </Badge>
                    )}
                  </Button>
                );
              })}
            </>
          )}
        </nav>
      </aside>
    </>
  );
}
