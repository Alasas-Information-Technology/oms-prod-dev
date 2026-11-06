'use client';

import styles from './employee-detail.module.css';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PageBarBreadcrumbs } from '@/components/ui/layouts/page-bar-context';
import { cn } from '@/components/ui/utils';
import { usePermission } from '@/hooks/usePermission';
import { cancelScheduledChange, reinstateEmployee } from '@/lib/api/employees';
import { calculateProfileCompleteness } from '@/lib/employees/form/profile-adapter';
import { AlertCircle, RefreshCw, RotateCcw } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { EmployeeHistoryTab } from '../history/EmployeeHistoryTab';
import { ApprovalRouteCard } from './ApprovalRouteCard';
import { AttendanceCard } from './AttendanceCard';
import { EfficiencyCard } from './EfficiencyCard';
import { EmployeeDetailBanners } from './EmployeeDetailBanners';
import { EmployeeDetailHeader } from './EmployeeDetailHeader';
import { EmployeeCompactHeader } from './EmployeeCompactHeader';
import { EmployeeDetailRail } from './EmployeeDetailRail';
import { EmployeeDetailLoading } from './EmployeeDetailLoading';
import { GeneralDetailsCard } from './GeneralDetailsCard';
import { LeaveBalanceCard } from './LeaveBalanceCard';
import { OrganizationCard } from './OrganizationCard';
import { RecentActivityCard } from './RecentActivityCard';
import { RecordTabContent } from './record/RecordTabContent';
import { ToDoCard } from './ToDoCard';
import type { DetailTabKey, ScheduledChange } from './types';
import { useEmployeeOverview, useEmployeeProfile } from './use-employee-detail';

export interface EmployeeDetailShellProps {
  id: string;
  initialTab?: DetailTabKey;
}

export function EmployeeDetailShell({
  id,
  initialTab = 'overview',
}: EmployeeDetailShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const asOfVersion = searchParams.get('asOfVersion');

  // Permissions
  const { can } = usePermission();
  const canEdit = can('EMPLOYEE_UPDATE') || can('EMPLOYEE_EDIT') || can('EMPLOYEES_MANAGE');
  const canArchive = can('EMPLOYEE_ARCHIVE') || can('EMPLOYEE_DELETE');
  const canRollback = can('EMPLOYEE_ROLLBACK');
  const canViewHistory = can('EMPLOYEE_HISTORY_VIEW') || can('EMPLOYEE_VERSION_VIEW');

  // Tab State
  const [activeTab, setActiveTab] = React.useState<DetailTabKey>(initialTab);
  const [initialOpenDocType, setInitialOpenDocType] = React.useState<string | null>(null);

  const handleOpenDocumentAdd = (typeCode: string) => {
    setInitialOpenDocType(typeCode);
    setActiveTab('documents');
  };

  // Parallel Data Hooks
  const {
    profile,
    loading: profileLoading,
    error: profileError,
    reload: reloadProfile,
  } = useEmployeeProfile(id, asOfVersion);

  const {
    overview,
    loading: overviewLoading,
    error: overviewError,
    reload: reloadOverview,
  } = useEmployeeOverview(id, asOfVersion);

  const workspaceRef = React.useRef<HTMLDivElement>(null);
  const alertsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const alerts = alertsRef.current;
    if (!alerts) return;
    const updateAlertHeight = () => {
      workspaceRef.current?.style.setProperty(
        '--employee-alert-height',
        `${alerts.getBoundingClientRect().height}px`,
      );
    };
    updateAlertHeight();
    const observer = new ResizeObserver(updateAlertHeight);
    observer.observe(alerts);
    return () => observer.disconnect();
  }, []);

  // Sentinel for sticky compact header
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const [isCompactVisible, setIsCompactVisible] = React.useState(false);

  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const scrollContainer = document.getElementById('main-content');

    const updateVisibility = () => {
      if (!sentinel) return;
      const rect = sentinel.getBoundingClientRect();
      const containerTop = scrollContainer
        ? scrollContainer.getBoundingClientRect().top
        : 56;
      setIsCompactVisible(rect.top <= containerTop);
    };

    const observer = new IntersectionObserver(
      updateVisibility,
      {
        root: scrollContainer || null,
        threshold: 0,
        rootMargin: scrollContainer ? '0px' : '-56px 0px 0px 0px',
      },
    );

    observer.observe(sentinel);
    window.addEventListener('resize', updateVisibility);
    updateVisibility();

    const scrollTarget = scrollContainer || window;
    scrollTarget.addEventListener('scroll', updateVisibility, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateVisibility);
      scrollTarget.removeEventListener('scroll', updateVisibility);
    };
  }, [profile]);

  // Handle version change: updates ?asOfVersion in URL
  const handleSelectVersion = React.useCallback(
    (versionNo?: number) => {
      const params = new URLSearchParams(searchParams.toString());
      if (versionNo !== undefined && versionNo !== null) {
        params.set('asOfVersion', String(versionNo));
      } else {
        params.delete('asOfVersion');
      }
      router.push(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  const handleReturnToCurrent = React.useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('asOfVersion');
    router.push(`${pathname}?${params.toString()}`);
  }, [pathname, router, searchParams]);

  // Completeness calculated using authoritative UX1 progress engine
  const completeness = React.useMemo(() => {
    if (!profile) {
      return {
        completedCount: 0,
        totalCount: 18,
        percentage: 0,
        remainingCount: 18,
        tabs: {} as any,
        missingItems: [],
      };
    }
    return calculateProfileCompleteness(profile);
  }, [profile]);

  // Breadcrumbs for app bar
  const employeeName =
    String(profile?.employee?.fullName || '') ||
    [profile?.employee?.firstName, profile?.employee?.middleName, profile?.employee?.lastName]
      .filter(Boolean)
      .join(' ') ||
    'Employee Details';

  const crumbs = [
    { label: 'Workforce Directory', href: '/app/employees' },
    { label: employeeName, current: true },
  ];

  // Versions presence
  const hasVersions =
    overview?.version !== null && overview?.version !== undefined
      ? true
      : profile?.version !== undefined ||
      (profile?.employee as Record<string, unknown>)?.currentVersionNo !== undefined;

  const currentVersionNo =
    overview?.version?.viewing ??
    overview?.version?.current ??
    (typeof profile?.version === 'number' ? profile.version : undefined) ??
    ((profile?.employee as Record<string, unknown>)?.currentVersionNo as number) ??
    1;

  // Reinstate handler (TASK 4)
  const handleConfirmReinstate = React.useCallback(
    async (reason?: string) => {
      await reinstateEmployee(id, {
        reason: reason || 'Reinstated by administrator',
        expectedVersion: currentVersionNo,
      });
      reloadProfile();
      reloadOverview();
    },
    [id, currentVersionNo, reloadProfile, reloadOverview]
  );

  // Cancel scheduled change handler (TASK 3)
  const handleCancelScheduledChange = React.useCallback(
    async (change: ScheduledChange) => {
      const section = change.sectionCode || change.sectionLabel.toLowerCase();
      await cancelScheduledChange(id, section, undefined, currentVersionNo);
      reloadOverview();
      reloadProfile();
    },
    [id, currentVersionNo, reloadOverview, reloadProfile]
  );

  React.useEffect(() => {
    document.getElementById('main-content')?.scrollTo({ top: 0 });
  }, [activeTab]);

  const isRecordTab = [
    'personal',
    'career',
    'family',
    'documents',
    'benefits',
    'assignment',
  ].includes(activeTab);

  return (
    <div ref={workspaceRef} className={cn(styles.workspace, "min-h-full space-y-5 px-4 py-5 sm:px-6")}>
      <div className="sticky z-30 h-0 !my-0" style={{ top: 'var(--employee-alert-height, 0px)' }}>
        {profile && (
          <EmployeeCompactHeader
            className="!absolute !top-0"
            profile={profile}
            overview={overview}
            visible={isCompactVisible}
            canEdit={canEdit && !asOfVersion}
            canViewHistory={canViewHistory && hasVersions}
            onOpenVersions={() => setActiveTab('history')}
          />
        )}

      </div>
      {/* App bar gets ONLY breadcrumb on this route (Active, version, and Edit moved out per TASK 2) */}
      <PageBarBreadcrumbs crumbs={crumbs} />

      <div ref={alertsRef} className={styles.alerts}>
      {/* Page alerts remain below the app bar while the employee content scrolls. */}
      {profileError ? (
        asOfVersion ? (
          <Alert variant="destructive" data-testid="version-not-found-alert">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <AlertTitle>Version {asOfVersion} not found</AlertTitle>
            <AlertDescription className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <span>The requested historical version does not exist or may have been pruned.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReturnToCurrent}
                className="gap-1.5 shrink-0 bg-background hover:bg-muted text-foreground font-semibold shadow-2xs"
                data-testid="return-to-current-btn"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Return to current version
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertTitle>Failed to load employee</AlertTitle>
            <AlertDescription className="mt-1 flex items-center justify-between">
              <span>{profileError}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={reloadProfile}
                className="gap-1.5"
              >
                <RefreshCw className="size-3.5" />
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )
      ) : profile ? (
        <>
          {/* Banners (as-of, archived, scheduled changes) */}
          <EmployeeDetailBanners



            version={overview?.version}
            archived={overview?.archived}
            scheduledChanges={overview?.scheduledChanges}
            canEdit={canEdit && !asOfVersion}
            canRollback={canRollback}
            onReturnToCurrent={handleReturnToCurrent}
            onConfirmReinstate={handleConfirmReinstate}
            onCancelScheduledChange={handleCancelScheduledChange}
          />
        </>
      ) : null}

      </div>

      {/* Body: Rail + Content Area */}
      {profileLoading ? (
        <EmployeeDetailLoading
          page
          title={asOfVersion ? `Loading employee version ${asOfVersion}` : 'Loading employee profile'}
          description={asOfVersion ? 'Retrieving the saved profile for this version.' : 'Retrieving personal details and employment information.'}
        />
      ) : (<div className={styles.layout}>
        <div className={styles.sidebar}>
          {profile && (<div className="relative">
            <EmployeeDetailHeader
              profile={profile}
              overview={overview}
              canEdit={canEdit && !asOfVersion}
              canArchive={canArchive && !asOfVersion}
              canRollback={canRollback}
              canViewHistory={canViewHistory}
              onOpenVersions={() => setActiveTab('history')}
              onSelectVersion={handleSelectVersion}
              onReinstate={handleConfirmReinstate}
              onNavigateTab={(tab) => setActiveTab(tab as DetailTabKey)}
            />

            {/* Sentinel for sticky header intersection detection */}
            <div ref={sentinelRef} className="absolute bottom-0 h-px w-full pointer-events-none" aria-hidden="true" />


          </div>)}
          {/* Section Rail */}
          {profile ? (
            <EmployeeDetailRail
              activeTab={activeTab}
              onTabChange={setActiveTab}
              completeness={completeness}
              hasVersions={hasVersions}
              versionNo={currentVersionNo}
              canViewHistory={canViewHistory}
              className={styles.navigation}

            />
          ) : null}

        </div>

        {/* Content Area */}
        <main
          aria-label="Employee detail tab content"
          className={cn(styles.content, "min-w-0 flex-1")}
        >
          {activeTab === 'history' && profile ? (
            <EmployeeHistoryTab
              employeeId={id}
              currentVersion={currentVersionNo}
              archivedOn={
                overview?.archived?.on ??
                (typeof profile.archivedOn === 'string' ? profile.archivedOn : null)
              }
              onReload={() => {
                reloadProfile();
                reloadOverview();
              }}
            />
          ) : activeTab === 'activity' && profile ? (
            <div className="space-y-5">
              <h2 className="text-xl font-semibold text-foreground">Activity</h2>
              {overviewLoading ? (
                <EmployeeDetailLoading title="Loading recent activity" description="Retrieving updates recorded for this employee." />
              ) : (
                <RecentActivityCard
                  envelope={overview?.activity}
                  limit={Infinity}
                  canViewHistory={canViewHistory}
                  onNavigateTab={canViewHistory ? setActiveTab : undefined}
                  onRetry={reloadOverview}
                />
              )}
            </div>
          ) : isRecordTab && profile ? (
            <div
              id="employee-detail-content-zone"
              data-testid="employee-detail-content"
            // className="min-w-0"
            >
              <RecordTabContent
                tabKey={activeTab}
                profile={profile}
                completeness={completeness}
                employeeId={id}
                canEdit={canEdit}
                asOfVersion={asOfVersion}
                hasVersions={hasVersions}
                onSelectVersion={handleSelectVersion}
                onOpenHistoryTab={() => setActiveTab('history')}
                initialOpenDocType={initialOpenDocType}
                onInitialOpenHandled={() => setInitialOpenDocType(null)}
              />
            </div>
          ) : (
            <div
              id="employee-detail-content-zone"
              data-testid="employee-detail-content"
              className="min-w-0"
            >
              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <div>
                  <h2 className="text-3xl font-semibold tracking-tight text-foreground">
                    {activeTab === 'overview'
                      ? 'Overview'
                      : activeTab.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {activeTab === 'overview'
                      ? 'People, priorities and the details that keep work moving.'
                      : `Details and records for ${activeTab}.`}
                  </p>
                </div>
              </div>

              {/* Overview Tab Content (Zones 1, 2, 3) */}
              {activeTab === 'overview' && profile ? (
                <div className="mt-6 space-y-6">
                  {overviewLoading && !overview ? (
                    <EmployeeDetailLoading title="Loading employee overview" description="Retrieving reporting relationships, leave balances and recent activity." />
                  ) : (
                    <div
                      className={cn(
                        "flex flex-col gap-6 items-start",
                        "min-[1280px]:grid min-[1280px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] min-[1280px]:[grid-template-areas:'hierarchy_todo'_'hierarchy_operations'_'general_operations']",
                        "min-[1680px]:grid-cols-[minmax(0,3.6fr)_minmax(0,5.4fr)_minmax(0,3fr)] min-[1680px]:[grid-template-areas:'todo_hierarchy_operations'_'general_hierarchy_operations']"
                      )}
                      data-testid="overview-zone-container"
                    >
                      {/* Hierarchy Block (Zone 2 at 1680+, Col 1 at 1280-1679) */}
                      <div className="flex flex-col gap-6 w-full [grid-area:hierarchy] order-1 min-[1280px]:order-none">
                        <OrganizationCard
                          envelope={overview?.organization}
                          employeeId={id}
                          canEdit={canEdit && !asOfVersion}
                          isAsOf={Boolean(asOfVersion)}
                          onRetry={reloadOverview}
                        />
                        <ApprovalRouteCard
                          envelope={overview?.approvalRoute}
                          employeeId={id}
                          canEdit={canEdit && !asOfVersion}
                          isAsOf={Boolean(asOfVersion)}
                          onRetry={reloadOverview}
                        />
                      </div>

                      {/* To Do Block (Zone 1 at 1680+, Col 2 at 1280-1679) */}
                      <div className="flex flex-col gap-6 w-full [grid-area:todo] order-2 min-[1280px]:order-none">
                        <ToDoCard
                          completeness={completeness}
                          employeeId={id}
                          canEdit={canEdit && !asOfVersion}
                          isAsOf={Boolean(asOfVersion)}
                          onNavigateTab={(tab) => setActiveTab(tab)}
                          onOpenDocumentAdd={handleOpenDocumentAdd}
                        />
                      </div>

                      {/* General Details Block (Zone 1 at 1680+, Col 1 at 1280-1679) */}
                      <div className="flex flex-col gap-6 w-full [grid-area:general] order-3 min-[1280px]:order-none">
                        <GeneralDetailsCard
                          profile={profile}
                          canEdit={canEdit && !asOfVersion}
                          isAsOf={Boolean(asOfVersion)}
                          onNavigateTab={(tab) => setActiveTab(tab)}
                        />
                      </div>

                      {/* Operations Block (Zone 3 at 1680+, Col 2 at 1280-1679) */}
                      <div className="flex flex-col gap-6 w-full [grid-area:operations] order-4 min-[1280px]:order-none">
                        <LeaveBalanceCard
                          envelope={overview?.leave}
                          employeeId={id}
                          isAsOf={Boolean(asOfVersion)}
                          onRetry={reloadOverview}
                        />
                        <AttendanceCard
                          envelope={overview?.attendance}
                          isAsOf={Boolean(asOfVersion)}
                          onRetry={reloadOverview}
                        />
                        <EfficiencyCard
                          envelope={overview?.efficiency}
                          isAsOf={Boolean(asOfVersion)}
                          onRetry={reloadOverview}
                        />
                        <RecentActivityCard
                          envelope={overview?.activity}
                          canViewHistory={canViewHistory}
                          onNavigateTab={(tab) => setActiveTab(tab)}
                          onRetry={reloadOverview}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-6">
                  <EmployeeDetailLoading title="Loading employee overview" description="Retrieving reporting relationships, leave balances and recent activity." />
                </div>
              )}
            </div>
          )}
        </main>
      </div>)}



    </div>
  );
}

