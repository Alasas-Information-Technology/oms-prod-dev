'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, Building2, Info, Loader2, Maximize2, RefreshCw, Search, UserPlus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import type { SectionEnvelope, OrgPosition, Person } from './types';
import { FullOrgChartDialog } from './FullOrgChartDialog';
import { employeeFixLink } from '@/lib/employees/detail/overview-fields';
import { getEmployees } from '@/lib/api/employees';
import { TodayTag } from './TodayTag';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { photoUrl } from '@/lib/employee-documents/photo';

export interface OrganizationCardProps {
  envelope?: SectionEnvelope<OrgPosition> | null;
  employeeId: string;
  canEdit?: boolean;
  isAsOf?: boolean;
  onRetry?: () => void;
  className?: string;
}

export function OrganizationCard({
  envelope,
  employeeId,
  canEdit = false,
  isAsOf = false,
  onRetry,
  className,
}: OrganizationCardProps) {
  // Dialog state
  const fullChartButtonRef = React.useRef<HTMLButtonElement>(null);
  const [chartOpen, setChartOpen] = React.useState(false);
  const [targetChartEmployeeId, setTargetChartEmployeeId] = React.useState(employeeId);
  const [targetChartEmployeeName, setTargetChartEmployeeName] = React.useState<string | undefined>();

  // Search Combobox state (TASK 2)
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchLoading, setSearchLoading] = React.useState(false);
  const [searchResults, setSearchResults] = React.useState<
    Array<{ id: string; fullName: string; designation?: string; department?: string }>
  >([]);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const searchContainerRef = React.useRef<HTMLDivElement>(null);

  // Debounced search: 250ms, minimum 2 characters
  React.useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    const handler = setTimeout(async () => {
      try {
        const res = await getEmployees({
          search: trimmed,
          pageSize: 8,
        });
        const items = (res.items || []).map((e: any) => ({
          id: String(e.id || e.employeeId),
          fullName: String(e.fullName || `${e.firstName || ''} ${e.lastName || ''}`.trim() || 'Employee'),
          designation: e.jobTitle || e.designation || undefined,
          department: e.department || undefined,
        }));
        setSearchResults(items);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 250);

    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Close search dropdown on click outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSearchResult = (personId: string, name: string) => {
    setSearchOpen(false);
    setSearchQuery('');
    setTargetChartEmployeeId(personId);
    setTargetChartEmployeeName(name);
    setChartOpen(true);
  };

  const handleOpenSelfChart = () => {
    setTargetChartEmployeeId(employeeId);
    setTargetChartEmployeeName(envelope?.data?.self?.displayName);
    setChartOpen(true);
  };

  // TASK 6: FORBIDDEN section renders nothing (card absent)
  if (!envelope || envelope.status === 'FORBIDDEN') {
    return null;
  }

  // TASK 6: ERROR section renders error card with requestId and card-level retry
  if (envelope.status === 'ERROR') {
    return (
      <section
        aria-labelledby="org-card-title"
        className={cn(
          'flex flex-col rounded-2xl border border-destructive/40 bg-destructive/5 p-5 shadow-2xs',
          className
        )}
        data-testid="organization-card-error"
      >
        <div className="flex items-center justify-between border-b border-destructive/20 pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 text-destructive shrink-0" aria-hidden="true" />
            <h3
              id="org-card-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Organization
            </h3>
          </div>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="min-h-11 px-3 text-xs font-semibold gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          )}
        </div>
        <div className="mt-3 text-xs text-muted-foreground space-y-1">
          <p>Unable to load organization hierarchy at this time.</p>
          {envelope.requestId && (
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              Reference: {envelope.requestId}
            </p>
          )}
        </div>
      </section>
    );
  }

  // TASK 1: NOT_CONNECTED section renders human reason sentence
  if (envelope.status === 'NOT_CONNECTED') {
    return (
      <section
        aria-labelledby="org-card-title"
        className={cn(
          'flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs',
          className
        )}
        data-testid="organization-card-not-connected"
      >
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <h3
            id="org-card-title"
            className="text-sm font-bold tracking-tight text-foreground"
          >
            Organization
          </h3>
          <Badge variant="outline" className="text-[11px] font-normal text-muted-foreground">
            Not connected
          </Badge>
        </div>
        <div className="mt-4 flex items-start gap-2.5 text-sm text-muted-foreground">
          <Info className="size-4 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            {envelope.reason ||
              'Organization hierarchy service is not currently connected.'}
          </p>
        </div>
      </section>
    );
  }

  const data = envelope.data;
  if (!data) return null;

  const { path = [], manager, self, peers = { total: 0, items: [] }, directReports = { total: 0, items: [] } } = data;

  // Render a person row inside the tree
  const renderPersonNode = (
    person: Person,
    isSelf = false,
    badgeText?: string
  ) => {
    return (
      <div
        className={cn(
          'group relative flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-xs transition-colors',
          isSelf
            ? 'bg-primary/10'
            : 'hover:bg-muted/50'
        )}
        aria-current={isSelf ? 'true' : undefined}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar className="size-7 shrink-0">
            <AvatarImage
              src={photoUrl(
                {
                  id: person.employeeId,
                  photoVersion: (person as any).photoVersion,
                },
                64
              )}
              alt={person.displayName}
              className="size-full object-cover"
            />
            <AvatarFallback
              className={cn(
                'text-[11px] font-bold font-mono',
                isSelf
                  ? 'bg-primary/15 text-foreground'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {person.initials || 'EM'}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            {person.canOpen ? (
              <Link
                href={`/app/employees/${encodeURIComponent(person.employeeId)}`}
                className="font-bold text-foreground hover:text-primary hover:underline underline-offset-2 block truncate"
              >
                {person.displayName}
              </Link>
            ) : (
              <span className="font-bold text-foreground block truncate">
                {person.displayName}
              </span>
            )}
            <span className="text-[11px] text-muted-foreground block truncate">
              {person.designation}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {badgeText && (
            <Badge
              variant={isSelf ? 'default' : 'secondary'}
              className="px-1.5 py-0 text-[11px] font-semibold tracking-wide"
            >
              {badgeText}
            </Badge>
          )}
          {person.isOutsourced && (
            <Badge
              variant="outline"
              className="px-1.5 py-0 text-[11px] text-muted-foreground"
            >
              {person.vendorName || 'Outsourced'}
            </Badge>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      aria-labelledby="org-card-title"
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card p-5',
        className
      )}
      data-testid="organization-card"
    >
      {/* Header */}
      <div className="border-b border-border/50 pb-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary dark:bg-secondary-light/15 dark:text-secondary-light">
              <Building2 className="size-4" aria-hidden="true" />
            </span>
            <h3
              id="org-card-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Organization
            </h3>
            {isAsOf && <TodayTag />}
          </div>

          <Button
            ref={fullChartButtonRef}
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOpenSelfChart}
            className="h-8 min-h-[32px] px-2.5 text-xs font-semibold gap-1.5 inline-flex items-center rounded-lg"
            aria-label="Full chart"
          >
            <Maximize2 className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Full chart</span>
          </Button>
        </div>

        {/* TASK 2: Find a Person Combobox */}
        <div ref={searchContainerRef} className="relative">
          <label htmlFor="org-directory-search" className="sr-only">
            Find a person in directory
          </label>
          <div className="relative">
            <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" aria-hidden="true" />
            <input
              id="org-directory-search"
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={searchOpen && searchResults.length > 0}
              aria-label="Find a person in organization"
              placeholder="Find a person in directory…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              className="h-9 w-full rounded-xl border border-border/80 bg-muted/35 ps-8 pe-3 text-xs text-foreground placeholder:text-muted-foreground outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/25 transition-colors"
            />
            {searchLoading && (
              <Loader2 className="absolute end-2.5 top-1/2 -translate-y-1/2 size-3.5 animate-spin text-muted-foreground" />
            )}
          </div>

          {/* Search Dropdown Results */}
          {searchOpen && searchQuery.trim().length >= 2 && (
            <div
              role="listbox"
              className="absolute start-0 end-0 top-full mt-1 z-30 max-h-56 overflow-auto rounded-xl border border-border bg-popover p-1 shadow-lg text-xs"
            >
              {searchResults.length === 0 && !searchLoading ? (
                <div className="py-2.5 px-3 text-center text-muted-foreground">
                  No matching employees found.
                </div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected="false"
                    onClick={() => handleSelectSearchResult(item.id, item.fullName)}
                    className="flex w-full items-start justify-between rounded-lg px-2.5 py-1.5 text-start hover:bg-muted/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{item.fullName}</p>
                      {item.designation && (
                        <p className="text-[11px] text-muted-foreground truncate">{item.designation}</p>
                      )}
                    </div>
                    {item.department && (
                      <span className="text-[11px] text-muted-foreground shrink-0 ms-2">
                        {item.department}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* PRIORITY 1: Organization Unit Hierarchy */}
      {path.length > 0 && (
        <div className="mt-4 rounded-xl border border-secondary/20 bg-secondary/5 dark:border-secondary-light/20 dark:bg-secondary-light/8 p-3.5">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-secondary dark:text-secondary-light mb-2.5">
            Organization structure
          </p>
          <nav aria-label="Organization unit path">
            <ol className="space-y-1.5 text-xs">
              {path.map((item, idx) => {
                const isCurrentUnit = idx === path.length - 1;
                return (
                  <li
                    key={item.id || idx}
                    className="relative flex items-center gap-2"
                    style={{ paddingInlineStart: `${idx * 16}px` }}
                  >
                    {idx > 0 && (
                      <span
                        className="h-3.5 w-3 -mt-2 shrink-0 rounded-bl-md border-b border-s border-secondary/35 dark:border-secondary-light/40"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        isCurrentUnit
                          ? 'bg-primary ring-4 ring-primary/20'
                          : 'bg-secondary/45 dark:bg-secondary-light/55'
                      )}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        'min-w-0 truncate',
                        isCurrentUnit
                          ? 'font-bold text-foreground'
                          : 'font-medium text-muted-foreground'
                      )}
                    >
                      {item.name}
                    </span>
                    {isCurrentUnit && (
                      <Badge
                        variant="outline"
                        className="ms-auto shrink-0 border-primary/35 bg-primary/12 px-1.5 py-0 text-[11px] font-semibold text-primary-dark dark:text-primary"
                      >
                        Current unit
                      </Badge>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      )}

      {/* PRIORITY 2: Reporting Line Hierarchy */}
      <div className="mt-4">
        <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground mb-2">
          Reporting line
        </p>

        <ol
          aria-label="Reporting hierarchy"
          className="space-y-1 text-xs"
        >
          {/* LEVEL 1: Manager Node */}
          {manager ? (
            <li className="relative">
              <span className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                Reporting Manager
              </span>
              {renderPersonNode(manager)}

              {/* Vertical connector stem to self */}
              <div
                className="ms-5 h-4 w-px bg-secondary/30 dark:bg-secondary-light/35 my-0.5"
                aria-hidden="true"
              />
            </li>
          ) : (
            <li className="mb-2">
              <div className="flex items-center justify-between rounded-xl border border-dashed border-amber-500/40 bg-amber-500/8 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                <span className="font-medium">No reporting manager</span>
                {canEdit && !isAsOf && (
                  <Link
                    scroll={false} href={employeeFixLink(employeeId, 'reportingManager')}
                    className="inline-flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300 underline underline-offset-2 hover:text-amber-950 p-1 -m-1"
                  >
                    <UserPlus className="size-3" aria-hidden="true" />
                    Assign
                  </Link>
                )}
              </div>
            </li>
          )}

          {/* LEVEL 2: This Employee (Highlighted) */}
          <li className="relative">
            {renderPersonNode(self, true, 'This employee')}

            {/* Peers block if peers exist */}
            {peers && (peers.total > 0 || peers.items.length > 0) && (
              <div className="ms-4 ps-3 border-s border-primary/35 mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-semibold text-muted-foreground">
                    Peers ({peers.total})
                  </span>
                  {peers.total > 2 && (
                    <button
                      type="button"
                      onClick={handleOpenSelfChart}
                      className="font-semibold text-primary-dark dark:text-primary hover:underline"
                    >
                      +{peers.total - 2} more peers
                    </button>
                  )}
                </div>

                {/* Show up to 2 peers inline */}
                <div className="space-y-1">
                  {peers.items.slice(0, 2).map((peer) => (
                    <div key={peer.employeeId}>
                      {renderPersonNode(peer)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vertical connector stem to direct reports */}
            <div
              className="ms-5 h-4 w-px bg-secondary/30 dark:bg-secondary-light/35 my-0.5"
              aria-hidden="true"
            />
          </li>

          {/* LEVEL 3: Direct Reports */}
          <li className="relative">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground mb-1">
              <span>Direct Reports ({directReports.total})</span>
              {directReports.total > 4 && (
                <button
                  type="button"
                  onClick={handleOpenSelfChart}
                  className="font-semibold text-primary-dark dark:text-primary hover:underline text-[11px]"
                >
                  +{directReports.total - 4} more
                </button>
              )}
            </div>

            {directReports.total === 0 || directReports.items.length === 0 ? (
              <p
                className="rounded-lg border border-dashed border-border/70 px-3 py-2 text-xs text-muted-foreground"
                data-testid="no-direct-reports"
              >
                No direct reports
              </p>
            ) : (
              <div className="space-y-1">
                {directReports.items.slice(0, 4).map((report) => (
                  <div key={report.employeeId}>
                    {renderPersonNode(report)}
                  </div>
                ))}
              </div>
            )}
          </li>
        </ol>
      </div>

      {/* Full Org Chart Dialog (TASK 3) */}
      <FullOrgChartDialog
        open={chartOpen}
        onOpenChange={setChartOpen}
        employeeId={targetChartEmployeeId}
        employeeName={targetChartEmployeeName || self.displayName}
        orgPath={targetChartEmployeeId === employeeId ? path : undefined}
        triggerRef={fullChartButtonRef}
      />
    </section>
  );
}

