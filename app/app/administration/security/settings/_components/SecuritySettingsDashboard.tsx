"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  ShieldCheck,
  Timer,
  RefreshCw,
  KeyRound,
  Laptop,
  ShieldAlert,
  History,
  Activity,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";

import { useSecurityMonitoring } from "@/hooks/useSecurityMonitoring";
import { useSecuritySettings } from "@/hooks/useSecuritySettings";
import {
  updateSecuritySettingsSchema,
  UpdateSecuritySettingsInput,
} from "@/lib/validations/security-settings.schema";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SettingsHeading, SettingsSummary, settingsColumnsClass, settingsToolbarClass, settingsWorkspaceClass } from "@/components/oms/settings/SettingsWorkspace";
import { usePageBar } from "@/components/ui/layouts/page-bar-context";

import { AuthenticationPoliciesCard } from "./sections/AuthenticationPoliciesCard";
import { ConcurrentSessionPolicyCard } from "./sections/ConcurrentSessionPolicyCard";
import { ReplayDetectionCard } from "./sections/ReplayDetectionCard";
import { RateLimitingCard } from "./sections/RateLimitingCard";
import { RetentionPolicyCard } from "./sections/RetentionPolicyCard";
import { AuditTrailGrid } from "./sections/AuditTrailGrid";
import { DangerZoneCard } from "./sections/DangerZoneCard";
import { SecurityMonitoringCard } from "./sections/SecurityMonitoringCard";

const SECTION_VALUES = new Set(["authentication", "sessions", "protection", "audit", "monitoring"]);

export function SecuritySettingsDashboard() {
  const client = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { setCustomCrumbs } = usePageBar();
  const { settings, isLoading: isSettingsLoading, isSaving, error, updateSettings, refetch } = useSecuritySettings();
  const { summary, isLoading: isSummaryLoading } = useSecurityMonitoring();

  const paramSection = searchParams.get("section");
  const activeTab = paramSection && SECTION_VALUES.has(paramSection) ? paramSection : "authentication";

  const setActiveTab = React.useCallback((next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("section", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  React.useEffect(() => {
    setCustomCrumbs([
      { label: "Administration", href: "/app/administration" },
      { label: "Security", href: "/app/administration/security" },
      { label: "Settings", isCurrent: true },
    ]);
    return () => setCustomCrumbs(null);
  }, [setCustomCrumbs]);

  const form = useForm({
    resolver: zodResolver(updateSecuritySettingsSchema),
    defaultValues: {
      maxConcurrentSessions: 3,
      allowMultipleSessions: false,
      autoRevokeOldestSession: false,
      accessTokenLifetime: 15,
      refreshTokenLifetime: 30,
      requireSessionFingerprinting: false,
      maxFailedLoginAttempts: 5,
      lockoutDuration: 30,
      enableReplayDetection: true,
      replayActionRevoke: true,
      replayActionLog: true,
      replayActionLogout: true,
      securityEventsRetention: 365,
      loginHistoryRetention: 365,
      logoutHistoryRetention: 365,
      failedLoginRetention: 180,
    },
  });

  React.useEffect(() => {
    if (settings) {
      form.reset({
        maxConcurrentSessions: settings.maxConcurrentSessions,
        allowMultipleSessions: settings.allowMultipleSessions,
        autoRevokeOldestSession: settings.autoRevokeOldestSession,
        accessTokenLifetime: settings.accessTokenLifetime,
        refreshTokenLifetime: settings.refreshTokenLifetime,
        requireSessionFingerprinting: settings.requireSessionFingerprinting,
        maxFailedLoginAttempts: settings.maxFailedLoginAttempts,
        lockoutDuration: settings.lockoutDuration,
        enableReplayDetection: settings.enableReplayDetection,
        replayActionRevoke: settings.replayActionRevoke,
        replayActionLog: settings.replayActionLog,
        replayActionLogout: settings.replayActionLogout,
        securityEventsRetention: settings.securityEventsRetention,
        loginHistoryRetention: settings.loginHistoryRetention,
        logoutHistoryRetention: settings.logoutHistoryRetention,
        failedLoginRetention: settings.failedLoginRetention ?? 180,
      });
    }
  }, [settings, form]);

  const onSubmit: Parameters<typeof form.handleSubmit>[0] = async values => {
    try {
      await updateSettings(values as UpdateSecuritySettingsInput);
      toast.success("Security settings saved.");
      form.reset(values);
      void client.invalidateQueries({ queryKey: ["security-policy-audit"] });
    } catch {
      toast.error("Failed to save security settings. Check your inputs and try again.");
    }
  };

  const hasUnsavedChanges = form.formState.isDirty;
  const dirtyFieldsCount = Object.keys(form.formState.dirtyFields).length;

  const policyTabs = [
    { value: "authentication", label: "Authentication", icon: KeyRound },
    { value: "sessions", label: "Sessions", icon: Laptop },
    { value: "protection", label: "Threat protection", icon: ShieldAlert },
    { value: "audit", label: "Audit & retention", icon: History },
    { value: "monitoring", label: "Monitoring & emergency actions", icon: Activity },
  ];

  const showSaveToolbar = activeTab !== "monitoring";

  return (
    <div className={settingsWorkspaceClass}>
      <SettingsHeading title="Security settings" description="Manage sign-in, session limits, threat protection, and audit retention." />
      {isSettingsLoading ? (
        <div className={settingsColumnsClass} role="status">
          <span className="sr-only">Loading security settings</span>
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className={settingsColumnsClass}>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="min-w-0 gap-4">
                <TabsList aria-label="Security settings sections" className="flex-wrap gap-x-4 gap-y-0 sm:gap-x-6">
                  {policyTabs.map(({ value, label, icon: Icon }) => (
                    <TabsTrigger value={value} key={value} className="min-h-10 gap-2 px-1">
                      <Icon aria-hidden="true" className="size-4" />{label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {showSaveToolbar && (
                  <div className={settingsToolbarClass}>
                    <span role="status" className="mr-auto min-w-0 px-1 text-xs text-muted-foreground max-sm:basis-full">
                      {isSaving ? "Saving policies…" : hasUnsavedChanges ? `${dirtyFieldsCount} unsaved ${dirtyFieldsCount === 1 ? "change" : "changes"}` : settings ? "No unsaved changes" : "Policy status unavailable"}
                    </span>
                    {!settings && <Button type="button" variant="ghost" size="sm" onClick={() => void refetch()}><RefreshCw aria-hidden="true" />Retry</Button>}
                    <Button type="button" variant="ghost" size="sm" onClick={() => form.reset()} disabled={!hasUnsavedChanges || isSaving}>
                      <RotateCcw aria-hidden="true" />Discard
                    </Button>
                    <Button type="submit" size="sm" className="bg-foreground text-background hover:bg-foreground/90" disabled={!settings || isSaving || !hasUnsavedChanges}>
                      <CheckCircle2 aria-hidden="true" />Save policies
                    </Button>
                  </div>
                )}
                {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">{error}</p>}
                <TabsContent value="authentication" className="min-w-0 space-y-4">
                  {settings && <AuthenticationPoliciesCard />}
                </TabsContent>

                <TabsContent value="sessions" className="min-w-0 space-y-4">
                  {settings && <ConcurrentSessionPolicyCard summary={summary} />}
                </TabsContent>

                <TabsContent value="protection" className="min-w-0 space-y-4">
                  {settings && <><ReplayDetectionCard /><RateLimitingCard /></>}
                </TabsContent>

                <TabsContent value="audit" className="min-w-0 space-y-4">
                  {settings && <RetentionPolicyCard />}
                  <AuditTrailGrid />
                </TabsContent>

                <TabsContent value="monitoring" className="min-w-0 space-y-4">
                  <SecurityMonitoringCard summary={summary} isLoading={isSummaryLoading} />
                  <DangerZoneCard summary={summary} />
                </TabsContent>
              </Tabs>
              <SettingsSummary title="Saved policy overview" rows={[
                { label: "Access token lifetime", value: settings ? `${settings.accessTokenLifetime} min` : "—", icon: <Timer /> },
                { label: "Concurrent sessions", value: settings ? settings.allowMultipleSessions ? settings.maxConcurrentSessions : 1 : "—", icon: <Laptop /> },
                { label: "Replay detection", value: settings ? settings.enableReplayDetection ? "On" : "Off" : "—", icon: <ShieldCheck /> },
                { label: "Security event retention", value: settings ? `${settings.securityEventsRetention} days` : "—", icon: <History /> },
              ]} />
            </div>
          </form>
        </Form>
      )}
    </div>
  );
}
