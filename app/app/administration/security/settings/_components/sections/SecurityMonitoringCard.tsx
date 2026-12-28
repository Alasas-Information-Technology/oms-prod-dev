"use client";

import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Activity,
  Zap,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SecurityDashboardDto } from "@/lib/types/security.types";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

interface Props {
  summary: SecurityDashboardDto | null;
  isLoading: boolean;
}

export function SecurityMonitoringCard({ summary, isLoading }: Props) {
  if (isLoading || !summary) {
    return (
      <Card className="rounded-xl border border-border bg-card shadow-none overflow-hidden">
        <CardHeader className="pb-4">
          <Skeleton className="h-5 w-48 rounded-md" />
          <Skeleton className="h-4 w-72 rounded-md" />
        </CardHeader>
        <CardContent className="h-64 flex items-center justify-center">
          <span className="text-xs text-muted-foreground" role="status">
            Loading security posture…
          </span>
        </CardContent>
      </Card>
    );
  }

  const failedLoginImpact = Math.min((summary.failedLogins24Hours || 0) * 2, 40);
  const replayImpact = Math.min((summary.refreshTokenReplayEvents24Hours || 0) * 10, 50);
  const lockedAccountImpact = Math.min((summary.lockedUsers || 0) * 5, 30);

  const healthScore = Math.max(
    100 - failedLoginImpact - replayImpact - lockedAccountImpact,
    0
  );

  let healthColor = "#10b981";
  let healthText = "Healthy";
  let healthBadge = "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";

  if (healthScore < 70) {
    healthColor = "#ef4444";
    healthText = "At risk";
    healthBadge = "bg-destructive/10 text-destructive border-destructive/30";
  } else if (healthScore < 90) {
    healthColor = "#f59e0b";
    healthText = "Caution";
    healthBadge = "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30";
  }

  const gaugeData = [
    { name: "Score", value: healthScore, fill: healthColor },
    { name: "Remaining", value: 100 - healthScore, fill: "transparent" },
  ];

  return (
    <Card className="rounded-xl border border-border bg-card shadow-none overflow-hidden">
      <CardHeader className="pb-4 border-b border-border/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-8 shrink-0 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold font-display">
                Security posture
              </CardTitle>
              <CardDescription className="text-xs">
                Heuristic index deducted from 100 using recent incident counts.
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className={cn("text-xs font-medium", healthBadge)}>
            {healthText}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center rounded-lg border border-border bg-muted/20 p-5">
          <div className="flex flex-col items-center justify-center relative h-[170px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={gaugeData}
                  cx="50%"
                  cy="100%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius={62}
                  outerRadius={84}
                  dataKey="value"
                  stroke="none"
                >
                  <Cell key="cell-0" fill={healthColor} />
                  <Cell
                    key="cell-1"
                    fill="currentColor"
                    className="text-muted/30 dark:text-muted/50"
                  />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute flex flex-col items-center justify-center bottom-2">
              <span className="text-4xl font-bold tracking-tight tabular-nums" style={{ color: healthColor }}>
                {healthScore}%
              </span>
              <span className="text-xs font-medium text-muted-foreground mt-0.5">
                Posture score
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <span className="text-xs font-semibold text-foreground block">
                Score deductions
              </span>
              <p className="text-xs text-muted-foreground mt-0.5">
                −2 pts per failed login (cap 40), −10 pts per replay (cap 50), −5 pts per locked user (cap 30).
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-card border border-border text-xs">
                <span className="text-muted-foreground">Failed logins ({summary.failedLogins24Hours || 0})</span>
                <span className={cn("font-semibold tabular-nums", failedLoginImpact > 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400")}>
                  {failedLoginImpact > 0 ? `−${failedLoginImpact} pts` : "0 pts"}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-card border border-border text-xs">
                <span className="text-muted-foreground">Token replay events ({summary.refreshTokenReplayEvents24Hours || 0})</span>
                <span className={cn("font-semibold tabular-nums", replayImpact > 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400")}>
                  {replayImpact > 0 ? `−${replayImpact} pts` : "0 pts"}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-card border border-border text-xs">
                <span className="text-muted-foreground">Locked accounts ({summary.lockedUsers || 0})</span>
                <span className={cn("font-semibold tabular-nums", lockedAccountImpact > 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400")}>
                  {lockedAccountImpact > 0 ? `−${lockedAccountImpact} pts` : "0 pts"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-lg border border-border bg-card space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
              <span>Active sessions</span>
              <Users className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold text-foreground tabular-nums block">
              {summary.activeSessions || 0}
            </span>
          </div>

          <div className="p-3.5 rounded-lg border border-border bg-card space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
              <span>Locked users</span>
              <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold text-foreground tabular-nums block">
              {summary.lockedUsers || 0}
            </span>
          </div>

          <div className="p-3.5 rounded-lg border border-border bg-card space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
              <span>Failed logins</span>
              <ShieldAlert className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold text-foreground tabular-nums block">
              {summary.failedLogins24Hours || 0}
            </span>
          </div>

          <div className="p-3.5 rounded-lg border border-border bg-card space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
              <span>Security events</span>
              <Activity className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold text-foreground tabular-nums block">
              {summary.securityEvents24Hours || 0}
            </span>
          </div>

          <div className="p-3.5 rounded-lg border border-border bg-card space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
              <span>Replay events</span>
              <Zap className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold text-foreground tabular-nums block">
              {summary.refreshTokenReplayEvents24Hours || 0}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
