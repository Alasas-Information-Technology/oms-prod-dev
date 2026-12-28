"use client";

import { useAuth } from "@/context/AuthContext";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { useEffect, useState, useCallback, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";
import { securityApi, type SecurityChartsPayload } from "@/lib/api/security";
import { DataTable, RowAction } from "@/components/shared/DataTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { GlassBackground } from "@/components/ui/GlassBackground";
import { AlertCircle, RefreshCcw } from "lucide-react";
import { Icon } from "@iconify/react";
import { useConfirm } from "@/hooks/use-confirm";
import { sessionsApi } from "@/lib/api/sessions";
import {
  DashboardSummary,
  RawDashboardResponse,
  RawActiveSession,
  failedLoginsColumns,
  eventsColumns,
  sessionsColumns
} from "./columns";
import {
  SocPanel,
  FailedLoginsChart,
  EventsByTypeChart,
  SessionsByDeviceChart,
  LoginTrendChart,
  ReplayEventsChart,
  LockedAccountsChart,
  SessionsCreatedChart,
  SessionsByRoleChart
} from "./SecurityCharts";

const VIEW_VALUES = new Set(["failedLogins", "events", "sessions"]);

export default function SecurityDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const can = (code: string) => userHasPermission(user?.permissions ?? [], code);
  const dashboard = can("SECURITY.DASHBOARD.VIEW");
  const showEvents = can("SECURITY.EVENTS.VIEW");
  const showFailed = can("SECURITY.FAILED_LOGINS.VIEW");
  const showSessions = can("SECURITY.SESSIONS.VIEW");

  const defaultView = showFailed ? "failedLogins" : showEvents ? "events" : "sessions";
  const paramView = searchParams.get("view");
  const isAllowedView = (view: string) =>
    (view === "failedLogins" && showFailed) ||
    (view === "events" && showEvents) ||
    (view === "sessions" && showSessions);
  const activeView = paramView && VIEW_VALUES.has(paramView) && isAllowedView(paramView) ? paramView : defaultView;

  const setActiveView = useCallback((next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const [data, setData] = useState<RawDashboardResponse | null>(null);
  const [chartsData, setChartsData] = useState<SecurityChartsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [streamConnected, setStreamConnected] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const confirm = useConfirm();
  const eventSourceRef = useRef<EventSource | null>(null);

  const readActivity = useCallback(async () => {
    if (dashboard) return securityApi.getDashboard();
    const [events, failedLogins] = await Promise.all([
      showEvents ? securityApi.getEvents() : [],
      showFailed ? securityApi.getFailedLogins() : [],
    ]);
    return {
      events: events.map(row => ({
        SecurityEventID: String(row.securityEventId), EventType: row.eventType,
        EventDescription: row.eventDescription ?? "", IPAddress: row.ipAddress ?? "",
        CreatedAt: String(row.createdAt),
      })),
      failedLogins: failedLogins.map(row => ({
        FailedLoginAttemptID: String(row.failedLoginAttemptId), Username: row.username,
        IPAddress: row.ipAddress ?? "", FailureReason: row.failureReason ?? "",
        AttemptedAt: String(row.attemptedAt),
      })),
    };
  }, [dashboard, showEvents, showFailed]);

  const loadData = useCallback(async (showLoadingSpinner: boolean = true) => {
    if (showLoadingSpinner) {
      setLoading(true);
    }
    try {
      const [dashRes, chartsRes] = await Promise.all([
        readActivity(),
        dashboard ? securityApi.getCharts() : Promise.resolve(null),
      ]);
      setData(dashRes as unknown as RawDashboardResponse);
      if (chartsRes) {
        setChartsData((prev) => ({ ...prev, ...chartsRes }));
      }
      setLoadError(null);
      setLastSyncTime(new Date());
    } catch (error: unknown) {
      console.error("Failed to load security dashboard data", error);
      const status =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { status?: number } }).response?.status
          : undefined;
      const backendMsg =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === "string"
          ? (error as { response: { data: { message: string } } }).response.data.message
          : undefined;
      const detail = [status ? `HTTP ${status}` : null, backendMsg].filter(Boolean).join(": ");
      setLoadError(
        detail
          ? `Unable to load security activity (${detail}).`
          : "Unable to load security activity. Check your connection and retry."
      );
    } finally {
      if (showLoadingSpinner) {
        setLoading(false);
      }
    }
  }, [dashboard, readActivity]);

  const handleTerminateSession = async (row: RawActiveSession) => {
    const loginSessionId = row.LoginSessionID;
    const targetUserId = row.UserID || row.userId;
    setData((prev: RawDashboardResponse | null) => {
      if (!prev) return prev;
      return {
        ...prev,
        summary: prev.summary
          ? {
            ...prev.summary,
            activeSessions: Math.max(0, (prev.summary.activeSessions || 0) - 1),
          }
          : prev.summary,
        activeSessions: prev.activeSessions?.filter((s: RawActiveSession) => s.LoginSessionID !== loginSessionId)
      };
    });
    try {
      if (targetUserId) {
        await securityApi.revokeUserSession(targetUserId, loginSessionId);
      } else {
        await sessionsApi.revokeSession(loginSessionId);
      }
      toast.success("Session revoked.");
    } catch (error) {
      console.error("Failed to revoke session", error);
      toast.error("Failed to revoke session. Restoring current session list.");
      await loadData(false);
    }
  };

  const silentFetch = useCallback(async () => {
    try {
      const [dashRes, chartsRes] = await Promise.all([
        readActivity(),
        dashboard ? securityApi.getCharts() : Promise.resolve(null),
      ]);
      setData(dashRes as unknown as RawDashboardResponse);
      if (chartsRes) {
        setChartsData((prev) => ({ ...prev, ...chartsRes }));
      }
      setLoadError(null);
      setLastSyncTime(new Date());
    } catch (error) {
      console.debug("Silent security sync error:", error);
    }
  }, [dashboard, readActivity]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadData(true), 0);

    if (typeof window === "undefined") return;

    const connectStream = () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const eventSource = new EventSource("/api/security/stream");
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        setStreamConnected(true);
        setLastSyncTime(new Date());
      };

      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.error) {
            setStreamConnected(false);
            return;
          }
          if (payload.dashboard) {
            setData(payload.dashboard);
            setLoadError(null);
          }
          setChartsData((prev) => ({
            ...prev,
            ...(payload.failedLogins ? { failedLogins: payload.failedLogins } : {}),
            ...(payload.securityEventsByType ? { securityEventsByType: payload.securityEventsByType } : {}),
            ...(payload.sessionsByDevice ? { sessionsByDevice: payload.sessionsByDevice } : {}),
            ...(payload.sessionsByRole ? { sessionsByRole: payload.sessionsByRole } : {}),
            ...(payload.loginTrend ? { loginTrend: payload.loginTrend } : {}),
            ...(payload.replayEvents ? { replayEvents: payload.replayEvents } : {}),
            ...(payload.lockedAccounts ? { lockedAccounts: payload.lockedAccounts } : {}),
            ...(payload.sessionsCreatedPerDay ? { sessionsCreatedPerDay: payload.sessionsCreatedPerDay } : {}),
          }));
          setStreamConnected(true);
          setLastSyncTime(new Date());
          setLoading(false);
        } catch (err) {
          console.error("Error parsing security stream message:", err);
        }
      };

      eventSource.onerror = () => {
        setStreamConnected(false);
        silentFetch();
      };
    };

    if (dashboard) connectStream();

    const pollInterval = setInterval(() => {
      silentFetch();
    }, 10000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        silentFetch();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      window.clearTimeout(initialLoad);
      clearInterval(pollInterval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [dashboard, loadData, silentFetch]);

  const summary = data?.summary || ({} as DashboardSummary);
  const events = data?.events || [];
  const failedLogins = data?.failedLogins || [];
  const sessions = data?.activeSessions || [];

  const sessionRowActions: RowAction<RawActiveSession>[] = [
    {
      label: "Terminate",
      icon: <Icon icon="mdi:trash-can-outline" width={14} height={14} />,
      variant: "destructive",
      onClick: (row, anchor) => {
        confirm(
          {
            title: "Terminate session",
            description: `Sign out session ${row.LoginSessionID}? This cannot be undone.`,
            confirmLabel: "Terminate",
            cancelLabel: "Cancel",
            variant: "destructive",
          },
          () => handleTerminateSession(row)
        )(anchor);
      },
    },
  ];

  return (
    <div className="flex-1 w-full max-w-[1600px] mx-auto p-4 md:p-6 space-y-6 pb-20">
      <GlassBackground />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_390px] gap-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Security activity
          </h1>

          <div className="flex flex-wrap items-center justify-between gap-3 p-3 px-4 rounded-xl border border-border bg-card">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-muted text-xs" role="status" aria-live="polite">
                <span className="flex h-2 w-2 relative">
                  {streamConnected && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${streamConnected ? "bg-emerald-500" : "bg-amber-500"}`} />
                </span>
                <span className="text-xs font-medium text-foreground">
                  {streamConnected ? "Live stream connected" : "Auto-sync active"}
                </span>
              </div>
              <span className="text-xs text-muted-foreground hidden sm:inline tabular-nums">
                {lastSyncTime ? `Last updated: ${format(lastSyncTime, "HH:mm:ss")}` : "Connecting…"}
              </span>
            </div>

            <Button
              type="button"
              onClick={() => loadData(true)}
              disabled={loading}
              variant="outline"
              size="sm"
              className="gap-1.5 h-8 text-xs rounded-md cursor-pointer"
            >
              <RefreshCcw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </Button>
          </div>

          {loadError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">
              <span className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                {loadError}
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => loadData(true)} className="h-8 text-xs">
                Retry
              </Button>
            </div>
          )}

          {dashboard && <>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
              <SimpleKpiCard
                title="Active Sessions"
                value={summary.activeSessions || 0}
                icon="mdi:shield-account"
                description="Currently active"
                color="text-blue-600"
                className="text-white! kpi-success-tile"
              />
              <SimpleKpiCard
                title="Failed Logins"
                value={summary.failedLogins24Hours || 0}
                icon="mdi:alert-circle-outline"
                description="Last 24 hours"
                color="text-red-600"
                bg="bg-red-100 dark:bg-red-500/20"
              />
              <SimpleKpiCard
                title="Locked Accounts"
                value={summary.lockedUsers || 0}
                icon="mdi:lock-outline"
                description="Requires admin unlock"
                color="text-orange-600"
                bg="bg-orange-100 dark:bg-orange-500/20"
              />
              <SimpleKpiCard
                title="Security Events"
                value={summary.securityEvents24Hours || 0}
                icon="mdi:shield-alert-outline"
                description="Last 24 hours"
                color="text-purple-600"
                bg="bg-purple-100 dark:bg-purple-500/20"
              />
              <SimpleKpiCard
                title="Successful Logins"
                value={summary.successfulLogins24Hours || 0}
                icon="mdi:check-circle-outline"
                description="Last 24 hours"
                color="text-emerald-600"
                bg="bg-emerald-100 dark:bg-emerald-500/20"
              />
              <SimpleKpiCard
                title="Rate Limit Events"
                value={summary.rateLimitEvents24Hours || 0}
                icon="mdi:speedometer-slow"
                description="Last 24 hours"
                color="text-amber-600"
                bg="bg-amber-100 dark:bg-amber-500/20"
              />
              <SimpleKpiCard
                title="Active Users"
                value={summary.activeUsersToday || 0}
                icon="mdi:account-group-outline"
                description="Today"
                color="text-indigo-600"
                bg="bg-indigo-100 dark:bg-indigo-500/20"
              />
              <SimpleKpiCard
                title="Revoked Sessions"
                value={summary.revokedSessions24Hours || 0}
                icon="mdi:account-cancel-outline"
                description="Last 24 hours"
                color="text-rose-600"
                bg="bg-rose-100 dark:bg-rose-500/20"
              />
              <SimpleKpiCard
                title="RTR Events"
                value={summary.refreshTokenReplayEvents24Hours || 0}
                icon="mdi:shield-alert"
                description="Token replay detects (24h)"
                color="text-red-700"
                bg="bg-red-200 dark:bg-red-500/20"
              />
            </div>

            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              <div>
                <FailedLoginsChart chartsData={chartsData} fallbackEvents={showFailed ? failedLogins : []} />
              </div>
              <div>
                <LoginTrendChart chartsData={chartsData} />
              </div>
              <div>
                <EventsByTypeChart chartsData={chartsData} />
              </div>
              <div>
                <SessionsByDeviceChart chartsData={chartsData} />
              </div>
              <div>
                <ReplayEventsChart chartsData={chartsData} />
              </div>
              <div>
                <LockedAccountsChart chartsData={chartsData} />
              </div>
              <div>
                <SessionsCreatedChart chartsData={chartsData} />
              </div>
              <div>
                <SessionsByRoleChart chartsData={chartsData} />
              </div>
            </div>
          </>}

          {(showFailed || showEvents || showSessions) && (
            <div className="flex flex-col min-h-[500px]">
              <Tabs value={activeView} onValueChange={setActiveView} className="w-full flex flex-col flex-1">
                <TabsList className="mb-4 self-start flex-wrap">
                  {showFailed && (
                    <TabsTrigger value="failedLogins">
                      Failed Login Attempts ({failedLogins.length})
                    </TabsTrigger>
                  )}
                  {showEvents && (
                    <TabsTrigger value="events">
                      Recent Security Events ({events.length})
                    </TabsTrigger>
                  )}
                  {showSessions && (
                    <TabsTrigger value="sessions">
                      Active Sessions ({sessions.length})
                    </TabsTrigger>
                  )}
                </TabsList>

                {showFailed && (
                  <TabsContent value="failedLogins" className="flex-1 mt-0">
                    <div className="overflow-auto">
                      <DataTable
                        columns={failedLoginsColumns}
                        data={failedLogins}
                        keyField="FailedLoginAttemptID"
                        loading={loading}
                        emptyMessage="No failed logins recorded"
                        compact={true}
                        enableSearch={true}
                        pageSize={20}
                        pageSizeOptions={[20, 50, 80]}
                      />
                    </div>
                  </TabsContent>
                )}

                {showEvents && (
                  <TabsContent value="events" className="flex-1 mt-0">
                    <div className="overflow-auto">
                      <DataTable
                        columns={eventsColumns}
                        data={events}
                        keyField="SecurityEventID"
                        loading={loading}
                        emptyMessage="No security events recorded"
                        compact={true}
                        enableSearch={true}
                        pageSize={20}
                        pageSizeOptions={[20, 50, 80]}
                      />
                    </div>
                  </TabsContent>
                )}

                {showSessions && (
                  <TabsContent value="sessions" className="flex-1 mt-0">
                    <div className="overflow-auto">
                      <DataTable
                        columns={sessionsColumns}
                        data={sessions}
                        keyField="LoginSessionID"
                        loading={loading}
                        groupBy={["Username"]}
                        emptyMessage="No active sessions found"
                        compact={true}
                        enableSearch={true}
                        rowActions={can("SECURITY.SESSIONS.REVOKE") ? sessionRowActions : []}
                        pageSize={20}
                        pageSizeOptions={[20, 50, 80]}
                      />
                    </div>
                  </TabsContent>
                )}
              </Tabs>
            </div>
          )}
        </div>

        <div className="w-full xl:sticky xl:top-6 h-[650px] xl:h-[calc(100vh-5.5rem)] shrink-0">
          {dashboard && (
            <SocPanel
              recentEvents={showEvents ? events : []}
              threatSummary={summary}
              streamConnected={streamConnected}
              lastUpdated={lastSyncTime}
            />
          )}
        </div>
      </div>
    </div>
  );
}
