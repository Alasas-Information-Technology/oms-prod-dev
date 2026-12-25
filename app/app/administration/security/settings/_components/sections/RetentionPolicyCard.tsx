"use client";

import { useFormContext } from "react-hook-form";
import {
  FileText,
  Calendar,
  Database,
  Clock,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UpdateSecuritySettingsInput } from "@/lib/validations/security-settings.schema";

const PRESETS = [
  { label: "90d", days: 90 },
  { label: "180d", days: 180 },
  { label: "1y", days: 365 },
  { label: "3y", days: 1095 },
  { label: "5y", days: 1825 },
];

function formatDurationHint(days: number) {
  if (!Number.isFinite(days) || days <= 0) return "—";
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"}`;
  if (days < 365) return `~${Math.round(days / 30)} mos`;
  return `~${(days / 365).toFixed(1)} yrs`;
}

export function RetentionPolicyCard() {
  const form = useFormContext<UpdateSecuritySettingsInput>();

  return (
    <Card className="rounded-xl border border-border bg-card shadow-none">
      <CardHeader className="pb-4 border-b border-border/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-8 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Database className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold font-display">
                Audit log retention
              </CardTitle>
              <CardDescription className="text-xs">
                Retention windows for compliance and forensic investigations (1 – 3650 days).
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="text-xs font-medium bg-muted text-foreground border-border">
            UAE Data Compliance
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="securityEventsRetention"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <FileText className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>Security events (days)</span>
                  </FormLabel>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatDurationHint(field.value)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={3650}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      className="text-sm h-9 rounded-md w-24 border-border tabular-nums"
                    />
                  </FormControl>
                  <div className="flex flex-wrap items-center gap-1">
                    {PRESETS.map((p) => (
                      <Button
                        key={p.label}
                        type="button"
                        variant={field.value === p.days ? "default" : "outline"}
                        size="sm"
                        onClick={() => field.onChange(p.days)}
                        className="h-8 px-2.5 text-xs rounded-md font-medium"
                      >
                        {p.label}
                      </Button>
                    ))}
                  </div>
                </div>
                <FormDescription className="text-xs">
                  Token replays, lockouts, and security incidents.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="loginHistoryRetention"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>Login history (days)</span>
                  </FormLabel>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatDurationHint(field.value)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={3650}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      className="text-sm h-9 rounded-md w-24 border-border tabular-nums"
                    />
                  </FormControl>
                  <div className="flex flex-wrap items-center gap-1">
                    {PRESETS.map((p) => (
                      <Button
                        key={p.label}
                        type="button"
                        variant={field.value === p.days ? "default" : "outline"}
                        size="sm"
                        onClick={() => field.onChange(p.days)}
                        className="h-8 px-2.5 text-xs rounded-md font-medium"
                      >
                        {p.label}
                      </Button>
                    ))}
                  </div>
                </div>
                <FormDescription className="text-xs">
                  Historical records of successful user sign-ins.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="logoutHistoryRetention"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>Logout history (days)</span>
                  </FormLabel>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatDurationHint(field.value)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={3650}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      className="text-sm h-9 rounded-md w-24 border-border tabular-nums"
                    />
                  </FormControl>
                  <div className="flex flex-wrap items-center gap-1">
                    {PRESETS.map((p) => (
                      <Button
                        key={p.label}
                        type="button"
                        variant={field.value === p.days ? "default" : "outline"}
                        size="sm"
                        onClick={() => field.onChange(p.days)}
                        className="h-8 px-2.5 text-xs rounded-md font-medium"
                      >
                        {p.label}
                      </Button>
                    ))}
                  </div>
                </div>
                <FormDescription className="text-xs">
                  Archived session closure and revocation events.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="failedLoginRetention"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>Failed logins (days)</span>
                  </FormLabel>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatDurationHint(field.value)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={3650}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      className="text-sm h-9 rounded-md w-24 border-border tabular-nums"
                    />
                  </FormControl>
                  <div className="flex flex-wrap items-center gap-1">
                    {PRESETS.map((p) => (
                      <Button
                        key={p.label}
                        type="button"
                        variant={field.value === p.days ? "default" : "outline"}
                        size="sm"
                        onClick={() => field.onChange(p.days)}
                        className="h-8 px-2.5 text-xs rounded-md font-medium"
                      >
                        {p.label}
                      </Button>
                    ))}
                  </div>
                </div>
                <FormDescription className="text-xs">
                  Failed attempt records used for anomaly analysis.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </CardContent>
    </Card>
  );
}
