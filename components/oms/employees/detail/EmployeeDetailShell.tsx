'use client';

import { EmployeeForm } from '../EmployeeForm';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

import { PortalAccessPanel } from '../portal/PortalAccessPanel';

import styles from './employee-detail.module.css';

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';

import { Button } from '@/components/ui/button';

import { PageBarBreadcrumbs } from '@/components/ui/layouts/page-bar-context';

import { cn } from '@/components/ui/utils';

import { usePermission } from '@/hooks/usePermission';

import {
  cancelScheduledChange,
  reinstateEmployee,
} from '@/lib/api/employees';

import { calculateProfileCompleteness } from '@/lib/employees/form/profile-adapter';

import { formatDate } from '@/lib/datetime';

import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarDays,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';

import {
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation';

import Link from 'next/link';

import * as React from 'react';

import { toast } from 'sonner';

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
import { CollectionTable } from './record/CollectionTable';
import { ToDoCard } from './ToDoCard';

import type {
  DetailTabKey,
  ScheduledChange,
} from './types';

import {
  useEmployeeOverview,
  useEmployeeProfile,
} from './use-employee-detail';

export interface EmployeeDetailShellProps {
  id: string;
  initialTab?: DetailTabKey;
  selfProfile?: boolean;
}

export function EmployeeDetailShell({
  id: requestedId,
  initialTab = 'overview',
  selfProfile = false,
}: EmployeeDetailShellProps) {
  const id = selfProfile ? 'me' : requestedId;

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const asOfVersion = selfProfile
    ? null
    : searchParams.get('asOfVersion');

  const editSection = selfProfile
    ? null
    : searchParams.get('edit');

  const editField = selfProfile
    ? null
    : searchParams.get('field');

  const editOrigin =
    React.useRef<HTMLElement | null>(null);

  const [savingEdit, setSavingEdit] =
    React.useState(false);

  // Permissions

  const { can } = usePermission();

  const canEdit =
    !selfProfile &&
    (
      can('EMPLOYEE_UPDATE') ||
      can('EMPLOYEE_EDIT') ||
      can('EMPLOYEES_MANAGE')
    );

  const canArchive =
    !selfProfile &&
    (
      can('EMPLOYEE_ARCHIVE') ||
      can('EMPLOYEE_DELETE')
    );

  const canRollback =
    !selfProfile &&
    can('EMPLOYEE_ROLLBACK');

  const canViewHistory =
    !selfProfile &&
    (
      can('EMPLOYEE_HISTORY_VIEW') ||
      can('EMPLOYEE_VERSION_VIEW')
    );

  // Tab state

  const activityHeadingRef =
    React.useRef<HTMLHeadingElement>(null);

  const focusActivityHeading =
    React.useRef(false);

  const [activeTab, setActiveTab] =
    React.useState<DetailTabKey>(
      selfProfile ? 'overview' : initialTab,
    );

  const [initialOpenDocType, setInitialOpenDocType] =
    React.useState<string | null>(null);

  const handleOpenDocumentAdd = (typeCode: string) => {
    if (selfProfile) return;

    setInitialOpenDocType(typeCode);
    setActiveTab('documents');
  };

  // Profile and overview data

  const {
    profile: loadedProfile,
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

  const profile = React.useMemo(() => {
    if (!loadedProfile || !selfProfile) {
      return loadedProfile;
    }

    const employee = {
      ...loadedProfile.employee,
    };

    delete employee.currentVersionNo;

    return {
      ...loadedProfile,
      employee,
      version: undefined,
    };
  }, [loadedProfile, selfProfile]);

  const canonicalId = String(
    profile?.employee.id ||
    overview?.employeeId ||
    (
      selfProfile
        ? profile?.employee.employeeId
        : id
    ) ||
    id,
  );

  const canEditCurrent =
    canEdit &&
    !profileLoading &&
    !asOfVersion &&
    !overview?.archived &&
    !profile?.archivedOn &&
    !profile?.employee?.archivedOn;

  const closeEditor = React.useCallback(() => {
    if (selfProfile) return;

    const params = new URLSearchParams(
      searchParams.toString(),
    );

    params.delete('edit');
    params.delete('field');

    const query = params.toString();

    router.replace(
      query ? `${pathname}?${query}` : pathname,
      { scroll: false },
    );
  }, [
    pathname,
    router,
    searchParams,
    selfProfile,
  ]);

  const handleSaved = (scheduled: boolean) => {
    if (selfProfile) return;

    toast.success(
      scheduled
        ? 'Employee changes scheduled.'
        : 'Employee changes saved.',
    );

    closeEditor();
    reloadProfile();
    reloadOverview();
  };

  const contentRef =
    React.useRef<HTMLElement>(null);

  const workspaceRef =
    React.useRef<HTMLDivElement>(null);

  const alertsRef =
    React.useRef<HTMLDivElement>(null);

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

    const observer =
      new ResizeObserver(updateAlertHeight);

    observer.observe(alerts);

    return () => observer.disconnect();
  }, [profile, profileError]);

  // Sticky compact header

  const sentinelRef =
    React.useRef<HTMLDivElement | null>(null);

  const [isCompactVisible, setIsCompactVisible] =
    React.useState(false);

  React.useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel) return;

    const scrollContainer =
      document.getElementById('main-content');

    const updateVisibility = () => {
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
        rootMargin: scrollContainer
          ? '0px 0px 0px 0px'
          : '-56px 0px 0px 0px',
      },
    );

    observer.observe(sentinel);

    window.addEventListener(
      'resize',
      updateVisibility,
    );

    updateVisibility();

    const scrollTarget =
      scrollContainer || window;

    scrollTarget.addEventListener(
      'scroll',
      updateVisibility,
      { passive: true },
    );

    return () => {
      observer.disconnect();

      window.removeEventListener(
        'resize',
        updateVisibility,
      );

      scrollTarget.removeEventListener(
        'scroll',
        updateVisibility,
      );
    };
  }, [profile]);

  // Version navigation

  const handleSelectVersion = React.useCallback(
    (versionNo?: number) => {
      if (selfProfile) return;

      const params = new URLSearchParams(
        searchParams.toString(),
      );

      if (
        versionNo !== undefined &&
        versionNo !== null
      ) {
        params.set(
          'asOfVersion',
          String(versionNo),
        );
      } else {
        params.delete('asOfVersion');
      }

      router.push(
        `${pathname}?${params.toString()}`,
      );
    },
    [
      pathname,
      router,
      searchParams,
      selfProfile,
    ],
  );

  const handleReturnToCurrent =
    React.useCallback(() => {
      if (selfProfile) return;

      const params = new URLSearchParams(
        searchParams.toString(),
      );

      params.delete('asOfVersion');

      router.push(
        `${pathname}?${params.toString()}`,
      );
    }, [
      pathname,
      router,
      searchParams,
      selfProfile,
    ]);

  // Profile completeness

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

  const joined = formatDate(
    String(
      profile?.employee.dateOfJoin ||
      profile?.extras?.fields?.dateOfJoin ||
      '',
    ),
  );

  const latestActivity =
    !selfProfile &&
    overview?.activity?.status === 'OK'
      ? overview.activity.data?.reduce(
          (latest, event) =>
            event.at > latest.at
              ? event
              : latest,
          overview.activity.data[0],
        )
      : undefined;

  // Breadcrumbs

  const employeeName =
    String(
      profile?.employee?.fullName || '',
    ) ||
    [
      profile?.employee?.firstName,
      profile?.employee?.middleName,
      profile?.employee?.lastName,
    ]
      .filter(Boolean)
      .join(' ') ||
    'Employee Details';

  const crumbs = selfProfile
    ? [
        {
          label: 'Profile',
          current: true,
        },
      ]
    : [
        {
          label: 'Workforce Directory',
          href: '/app/employees',
        },
        {
          label: employeeName,
          current: true,
        },
      ];

  const hasVersions =
    !selfProfile &&
    (
      overview?.version !== null &&
      overview?.version !== undefined
        ? true
        : profile?.version !== undefined ||
          (
            profile?.employee as
              Record<string, unknown>
          )?.currentVersionNo !== undefined
    );

  const currentVersionNo =
    overview?.version?.viewing ??
    overview?.version?.current ??
    (
      typeof profile?.version === 'number'
        ? profile.version
        : undefined
    ) ??
    (
      (
        profile?.employee as
          Record<string, unknown>
      )?.currentVersionNo as number
    ) ??
    1;

  // Reinstate employee

  const handleConfirmReinstate =
    React.useCallback(
      async (reason?: string) => {
        if (selfProfile) return;

        await reinstateEmployee(id, {
          reason:
            reason ||
            'Reinstated by administrator',
          expectedVersion: currentVersionNo,
        });

        reloadProfile();
        reloadOverview();
      },
      [
        id,
        currentVersionNo,
        reloadProfile,
        reloadOverview,
        selfProfile,
      ],
    );

  // Cancel scheduled change

  const handleCancelScheduledChange =
    React.useCallback(
      async (change: ScheduledChange) => {
        if (selfProfile) return;

        const section =
          change.sectionCode ||
          change.sectionLabel.toLowerCase();

        await cancelScheduledChange(
          id,
          section,
          undefined,
          currentVersionNo,
        );

        reloadOverview();
        reloadProfile();
      },
      [
        id,
        currentVersionNo,
        reloadOverview,
        reloadProfile,
        selfProfile,
      ],
    );

  React.useEffect(() => {
    document
      .getElementById('main-content')
      ?.scrollTo({ top: 0 });

    if (
      activeTab === 'activity' &&
      focusActivityHeading.current
    ) {
      activityHeadingRef.current?.focus({
        preventScroll: true,
      });

      focusActivityHeading.current = false;
    }

    if (
      window.matchMedia?.(
        '(prefers-reduced-motion: reduce)',
      ).matches
    ) {
      return;
    }

    const transition =
      contentRef.current?.animate?.(
        [
          {
            opacity: 0.82,
            transform: 'translateY(4px)',
          },
          {
            opacity: 1,
            transform: 'none',
          },
        ],
        {
          duration: 180,
          easing: 'ease-out',
        },
      );

    return () => transition?.cancel();
  }, [activeTab]);

  const overviewUnavailable =
    overviewError &&
    !overview && (
      <Alert className="grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-xl">
        <AlertCircle aria-hidden="true" />

        <AlertTitle>
          Employee activity data couldn’t load
        </AlertTitle>

        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span>
            Try again to refresh the overview and activity.
          </span>

          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={reloadOverview}
          >
            <RefreshCw aria-hidden="true" />
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );

  const isRecordTab = [
    'personal',
    'career',
    'family',
    'documents',
    'benefits',
    'assignment',
  ].includes(activeTab);

  return (
    <div
      ref={workspaceRef}
      className={cn(
        styles.workspace,
        'min-h-full space-y-5 px-4 py-5 sm:px-6',
      )}
    >
      <div
        className="sticky z-30 h-0 !my-0"
        style={{
          top: 'var(--employee-alert-height, 0px)',
        }}
      >
        {profile && (
          <EmployeeCompactHeader
            className="!absolute !top-0"
            profile={profile}
            routeId={id}
            canonicalEmployeeId={canonicalId}
            overview={overview}
            visible={isCompactVisible}
            canEdit={Boolean(canEditCurrent)}
            canViewHistory={
              canViewHistory && hasVersions
            }
            onOpenVersions={() =>
              setActiveTab('history')
            }
          />
        )}
      </div>

      <PageBarBreadcrumbs crumbs={crumbs} />

      <div
        ref={alertsRef}
        className={styles.alerts}
      >
        {profileError ? (
          asOfVersion ? (
            <Alert
              variant="destructive"
              data-testid="version-not-found-alert"
            >
              <AlertCircle
                className="size-4 shrink-0"
                aria-hidden="true"
              />

              <AlertTitle>
                Version {asOfVersion} not found
              </AlertTitle>

              <AlertDescription className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span>
                  The requested historical version
                  does not exist or may have been pruned.
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReturnToCurrent}
                  className="gap-1.5 shrink-0 bg-background hover:bg-muted text-foreground font-semibold shadow-2xs"
                  data-testid="return-to-current-btn"
                >
                  <RotateCcw
                    className="size-3.5"
                    aria-hidden="true"
                  />

                  Return to current version
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert variant="destructive">
              <AlertCircle
                className="size-4"
                aria-hidden="true"
              />

              <AlertTitle>
                {selfProfile
                  ? 'Failed to load your profile'
                  : 'Failed to load employee'}
              </AlertTitle>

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
        ) : profile && !selfProfile ? (
          <EmployeeDetailBanners
            version={overview?.version}
            archived={overview?.archived}
            scheduledChanges={
              overview?.scheduledChanges
            }
            canEdit={Boolean(canEditCurrent)}
            canRollback={canRollback}
            onReturnToCurrent={
              handleReturnToCurrent
            }
            onConfirmReinstate={
              handleConfirmReinstate
            }
            onCancelScheduledChange={
              handleCancelScheduledChange
            }
          />
        ) : null}
      </div>

      {profileLoading ? (
        <EmployeeDetailLoading
          page
          title={
            selfProfile
              ? 'Loading your profile'
              : asOfVersion
                ? `Loading employee version ${asOfVersion}`
                : 'Loading employee profile'
          }
          description={
            asOfVersion
              ? 'Retrieving the saved profile for this version.'
              : 'Retrieving personal details and employment information.'
          }
        />
      ) : (
        profile &&
        !profileError && (
          <div className={styles.layout}>
            <div className={styles.profileAside}>
              <div
                className={styles.identity}
                data-enter
              >
                <EmployeeDetailHeader
                  profile={profile}
                  routeId={id}
                  canonicalEmployeeId={canonicalId}
                  overview={overview}
                  canEdit={
                    Boolean(canEditCurrent)
                  }
                  canArchive={
                    canArchive && !asOfVersion
                  }
                  canRollback={canRollback}
                  canViewHistory={canViewHistory}
                  onOpenVersions={() => {
                    if (!selfProfile) {
                      setActiveTab('history');
                    }
                  }}
                  onSelectVersion={
                    handleSelectVersion
                  }
                  onReinstate={
                    handleConfirmReinstate
                  }
                  onNavigateTab={(tab) =>
                    setActiveTab(
                      tab as DetailTabKey,
                    )
                  }
                />

                <div
                  ref={sentinelRef}
                  className="absolute bottom-0 h-px w-full pointer-events-none"
                  aria-hidden="true"
                />
              </div>

              <div className={styles.sidebar}>
                <EmployeeDetailRail
                  activeTab={activeTab}
                  onTabChange={(tab) => {
                    if (
                      selfProfile &&
                      tab === 'history'
                    ) {
                      return;
                    }

                    setActiveTab(tab);
                  }}
                  completeness={completeness}
                  hasVersions={hasVersions}
                  versionNo={
                    selfProfile
                      ? null
                      : currentVersionNo
                  }
                  canViewHistory={canViewHistory}
                  className={styles.navigation}
                />
              </div>
            </div>

            <section
              ref={contentRef}
              aria-label="Employee detail tab content"
              className={cn(
                styles.content,
                'min-w-0 flex-1',
              )}
            >
              {activeTab === 'history' &&
              !selfProfile ? (
                <EmployeeHistoryTab
                  employeeId={id}
                  currentVersion={currentVersionNo}
                  archivedOn={
                    overview?.archived?.on ??
                    (
                      typeof profile.archivedOn ===
                      'string'
                        ? profile.archivedOn
                        : null
                    )
                  }
                  onReload={() => {
                    reloadProfile();
                    reloadOverview();
                  }}
                />
              ) : activeTab === 'activity' ? (
                <div className="space-y-5">
                  <h2
                    ref={activityHeadingRef}
                    tabIndex={-1}
                    className="text-xl font-semibold text-foreground"
                  >
                    Activity
                  </h2>

                  {selfProfile ? (
                    <div className="rounded-2xl border border-border bg-card p-5">
                      <p className="text-sm text-muted-foreground">
                        Administrative audit history is
                        not available in your personal profile.
                      </p>

                      {joined && (
                        <div className="mt-4 flex items-center gap-3 border-t pt-4">
                          <CalendarDays className="size-5 text-muted-foreground" />

                          <div>
                            <p className="text-sm font-medium">
                              Joined the organization
                            </p>

                            <p className="text-xs text-muted-foreground">
                              {joined}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : overviewLoading ? (
                    <EmployeeDetailLoading
                      title="Loading recent activity"
                      description="Retrieving updates recorded for this employee."
                    />
                  ) : (
                    overviewUnavailable || (
                      <RecentActivityCard
                        envelope={
                          overview?.activity
                        }
                        limit={Infinity}
                        canViewHistory={
                          canViewHistory
                        }
                        onNavigateTab={
                          canViewHistory
                            ? setActiveTab
                            : undefined
                        }
                        onRetry={reloadOverview}
                      />
                    )
                  )}
                </div>
              ) : selfProfile &&
                activeTab === 'documents' ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
                    <h2 className="text-xl font-bold tracking-tight text-foreground">
                      Documents
                    </h2>

                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <Link href="/app/my-docs">
                        My Docs
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                  </div>

                  <section className="rounded-2xl border border-border/70 bg-card p-5">
                    <h3 className="mb-4 text-sm font-semibold">
                      Personal documents
                    </h3>

                    <CollectionTable
                      columns={[
                        {
                          key: 'documentType',
                          label: 'Document Type',
                          kind: 'friendly',
                        },
                        {
                          key: 'documentNumber',
                          label: 'Document Number',
                        },
                        {
                          key: 'expiryDate',
                          label: 'Expiry Date',
                          kind: 'date',
                        },
                        {
                          key: 'expiryState',
                          label: 'Status',
                          kind: 'friendly',
                        },
                      ]}
                      items={profile.documents || []}
                      canEdit={false}
                      emptyMessage="No documents recorded."
                    />
                  </section>
                </div>
              ) : isRecordTab ? (
                <div
                  id="employee-detail-content-zone"
                  data-testid="employee-detail-content"
                >
                  <RecordTabContent
                    tabKey={activeTab}
                    profile={profile}
                    completeness={completeness}
                    employeeId={id}
                    canonicalEmployeeId={canonicalId}
                    canEdit={
                      Boolean(canEditCurrent)
                    }
                    asOfVersion={asOfVersion}
                    hasVersions={hasVersions}
                    onSelectVersion={
                      handleSelectVersion
                    }
                    onOpenHistoryTab={() => {
                      if (!selfProfile) {
                        setActiveTab('history');
                      }
                    }}
                    initialOpenDocType={
                      initialOpenDocType
                    }
                    onInitialOpenHandled={() =>
                      setInitialOpenDocType(null)
                    }
                  />
                </div>
              ) : (
                <div
                  id="employee-detail-content-zone"
                  data-testid="employee-detail-content"
                  className="min-w-0"
                >
                  <h2 className="sr-only">
                    Overview
                  </h2>

                  <div className="space-y-5">
                    {overviewUnavailable}

                    {overviewLoading &&
                    !overview ? (
                      <EmployeeDetailLoading
                        title="Loading employee overview"
                        description="Retrieving reporting relationships, leave balances and recent activity."
                      />
                    ) : (
                      <div
                        className={
                          styles.overviewGrid
                        }
                        data-testid="overview-zone-container"
                      >
                        <div
                          className={
                            styles.overviewStack
                          }
                        >
                          <LeaveBalanceCard
                            envelope={overview?.leave}
                            employeeId={canonicalId}
                            isAsOf={
                              Boolean(asOfVersion)
                            }
                            onRetry={reloadOverview}
                          />

                          <ToDoCard
                            completeness={
                              completeness
                            }
                            employeeId={id}
                            canEdit={
                              Boolean(canEditCurrent)
                            }
                            isAsOf={
                              Boolean(asOfVersion)
                            }
                            onNavigateTab={
                              setActiveTab
                            }
                            onOpenDocumentAdd={
                              handleOpenDocumentAdd
                            }
                          />

                          <EfficiencyCard
                            envelope={
                              overview?.efficiency
                            }
                            isAsOf={
                              Boolean(asOfVersion)
                            }
                            onRetry={reloadOverview}
                          />
                        </div>

                        <div
                          className={
                            styles.overviewStack
                          }
                        >
                          <AttendanceCard
                            envelope={
                              overview?.attendance
                            }
                            isAsOf={
                              Boolean(asOfVersion)
                            }
                            onRetry={reloadOverview}
                          />

                          <OrganizationCard
                            envelope={
                              overview?.organization
                            }
                            employeeId={
                              selfProfile
                                ? canonicalId
                                : id
                            }
                            canEdit={
                              Boolean(canEditCurrent)
                            }
                            isAsOf={
                              Boolean(asOfVersion)
                            }
                            onRetry={reloadOverview}
                          />

                          <ApprovalRouteCard
                            envelope={
                              overview?.approvalRoute
                            }
                            employeeId={id}
                            canEdit={
                              Boolean(canEditCurrent)
                            }
                            isAsOf={
                              Boolean(asOfVersion)
                            }
                            onRetry={reloadOverview}
                          />

                          {!selfProfile && (
                            <RecentActivityCard
                              envelope={
                                overview?.activity
                              }
                              canViewHistory={
                                canViewHistory
                              }
                              onNavigateTab={
                                setActiveTab
                              }
                              onRetry={
                                reloadOverview
                              }
                            />
                          )}
                        </div>
                      </div>
                    )}

                    {!selfProfile &&
                      !asOfVersion &&
                      can('EMPLOYEE_USER_LINK') && (
                        <PortalAccessPanel
                          employeeId={canonicalId}
                          compact
                          onChanged={() => {
                            if (
                              canonicalId.toLowerCase() !==
                              id.toLowerCase()
                            ) {
                              router.replace(
                                `/app/employees/${encodeURIComponent(canonicalId)}`,
                              );
                            } else {
                              reloadProfile();
                              reloadOverview();
                            }
                          }}
                        />
                      )}

                    <div
                      className={
                        styles.recordDetails
                      }
                    >
                      <h3
                        className={
                          styles.overviewLabel
                        }
                      >
                        Employee details
                      </h3>

                      <GeneralDetailsCard
                        profile={profile}
                        canEdit={
                          Boolean(canEditCurrent)
                        }
                        isAsOf={
                          Boolean(asOfVersion)
                        }
                        onNavigateTab={(tab) =>
                          setActiveTab(tab)
                        }
                      />
                    </div>

                    {(joined ||
                      latestActivity) && (
                      <section
                        aria-labelledby="employee-journey-title"
                        className={styles.journey}
                      >
                        <div
                          className={
                            styles.journeyHeading
                          }
                        >
                          <h3 id="employee-journey-title">
                            Employment journey
                          </h3>

                          {latestActivity && (
                            <Button
                              variant="outline"
                              className={
                                styles.journeyAction
                              }
                              onClick={() => {
                                focusActivityHeading.current =
                                  true;

                                setActiveTab(
                                  'activity',
                                );
                              }}
                            >
                              View activity

                              <ArrowRight
                                aria-hidden="true"
                                className="size-4 rtl:rotate-180"
                              />
                            </Button>
                          )}
                        </div>

                        <ol
                          className={
                            styles.milestones
                          }
                        >
                          {joined && (
                            <li>
                              <CalendarDays aria-hidden="true" />

                              <div>
                                <p>
                                  Joined the organization
                                </p>

                                <span>{joined}</span>
                              </div>
                            </li>
                          )}

                          {latestActivity && (
                            <li>
                              <Activity aria-hidden="true" />

                              <div>
                                <p>
                                  {latestActivity.summary}
                                </p>

                                <span>
                                  Latest recorded activity
                                  {' · '}
                                  <time
                                    dateTime={
                                      latestActivity.at
                                    }
                                  >
                                    {formatDate(
                                      latestActivity.at,
                                    )}
                                  </time>
                                </span>
                              </div>
                            </li>
                          )}
                        </ol>
                      </section>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        )
      )}

      {!selfProfile && (
        <Sheet
          open={Boolean(
            profile &&
            !profileError &&
            canEditCurrent &&
            editSection,
          )}
          onOpenChange={(open) => {
            if (!open && !savingEdit) {
              closeEditor();
            }
          }}
        >
          <SheetContent
            className="w-full gap-0 sm:max-w-[min(56rem,92vw)] motion-reduce:animate-none motion-reduce:transition-none"
            onInteractOutside={(event) =>
              event.preventDefault()
            }
            onOpenAutoFocus={() => {
              editOrigin.current =
                document.activeElement instanceof
                HTMLElement
                  ? document.activeElement
                  : null;
            }}
            onCloseAutoFocus={(event) => {
              const origin = editOrigin.current;

              if (origin?.isConnected) {
                event.preventDefault();

                origin.focus({
                  preventScroll: true,
                });
              }
            }}
          >
            <SheetHeader className="border-b border-border bg-card px-5 py-5 pe-16 sm:px-6 sm:pe-16">
              <SheetTitle className="font-display text-xl">
                Edit employee
              </SheetTitle>

              <SheetDescription>
                {employeeName}
              </SheetDescription>
            </SheetHeader>

            {editSection && (
              <EmployeeForm
                key={`${id}:${editSection}:${editField ?? ''}`}
                employeeId={id}
                canonicalEmployeeId={canonicalId}
                mode="edit"
                editSection={editSection}
                editField={editField}
                onCancel={closeEditor}
                onSaved={handleSaved}
                onSavingChange={setSavingEdit}
              />
            )}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}