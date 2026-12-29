"use client";

import { useFormContext } from "react-hook-form";
import Link from "next/link";
import {
  Users,
  RotateCcw,
  Ban,
  Activity,
  ArrowUpRight,
  Laptop,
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
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { UpdateSecuritySettingsInput } from "@/lib/validations/security-settings.schema";
import { SecurityDashboardDto } from "@/lib/types/security.types";
import { cn } from "@/lib/utils";

interface Props {
  summary: SecurityDashboardDto | null;
}

export function ConcurrentSessionPolicyCard({ summary }: Props) {
  const form = useFormContext<UpdateSecuritySettingsInput>();
  const allowMultiple = form.watch("allowMultipleSessions");

  return (
    <Card className="rounded-xl border border-border bg-card shadow-none">
      <CardHeader className="pb-4 border-b border-border/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-8 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Laptop className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold font-display">
                Concurrent session policy
              </CardTitle>
              <CardDescription className="text-xs">
                Control active sign-in slots per user and overflow behavior.
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="text-xs font-medium bg-muted text-foreground border-border">
            Session policy
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        <div className="p-4 rounded-lg border border-border bg-muted/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Activity className="size-4" aria-hidden="true" />
            </div>
            <div>
              <span className="text-sm font-medium text-foreground block">
                Live active sessions
              </span>
              <span className="text-xs text-muted-foreground">
                Currently signed in across DIEZ OMS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-foreground tabular-nums">
              {summary?.activeSessions ?? "0"}
            </span>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="px-2.5 text-xs text-primary gap-1"
            >
              <Link href="/app/administration/security?tab=activity&view=sessions">
                <span>View all</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <FormField
          control={form.control}
          name="allowMultipleSessions"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
              <div className="space-y-0.5 min-w-0">
                <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Users className="size-4 text-primary shrink-0" aria-hidden="true" />
                  <span>Allow simultaneous multi-device sign-in</span>
                </FormLabel>
                <FormDescription className="text-xs leading-relaxed">
                  Lets users stay signed in on multiple devices at the same time. When off, each user is limited to 1 active session.
                </FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="maxConcurrentSessions"
          render={({ field }) => (
            <FormItem className={cn("space-y-2 transition-opacity", !allowMultiple && "opacity-60")}>
              <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <Users className="size-3.5 text-muted-foreground" aria-hidden="true" />
                <span>Maximum sessions per user</span>
              </FormLabel>
              <div className="flex flex-wrap items-center gap-2">
                <FormControl>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    disabled={!allowMultiple}
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 1)}
                    className="text-sm h-9 rounded-md w-24 border-border tabular-nums"
                  />
                </FormControl>
                <div className="flex flex-wrap items-center gap-1">
                  {[1, 2, 3, 5, 10].map((preset) => (
                    <Button
                      key={preset}
                      type="button"
                      disabled={!allowMultiple}
                      variant={field.value === preset ? "default" : "outline"}
                      size="sm"
                      onClick={() => field.onChange(preset)}
                      className="h-8 px-2.5 text-xs rounded-md font-medium"
                    >
                      {preset}
                    </Button>
                  ))}
                </div>
              </div>
              <FormDescription className="text-xs">
                {allowMultiple
                  ? "Maximum concurrent refresh tokens allowed per employee (1 – 20)."
                  : "Locked to 1 session while multi-device sign-in is disabled."}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="autoRevokeOldestSession"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel className="text-sm font-medium text-foreground">
                When session limit is reached
              </FormLabel>
              <FormControl>
                <RadioGroup
                  value={field.value ? "revoke" : "deny"}
                  onValueChange={(value) => field.onChange(value === "revoke")}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <label
                    htmlFor="overflow-revoke"
                    className={cn(
                      "flex flex-col gap-2 p-4 rounded-lg border cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40 has-[:focus-visible]:ring-offset-2",
                      field.value === true
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                      </div>
                      <RadioGroupItem id="overflow-revoke" value="revoke" />
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-foreground block">
                        Revoke oldest session
                      </span>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        Allow the new sign-in by signing out the least recently active session.
                      </p>
                    </div>
                  </label>

                  <label
                    htmlFor="overflow-deny"
                    className={cn(
                      "flex flex-col gap-2 p-4 rounded-lg border cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40 has-[:focus-visible]:ring-offset-2",
                      field.value === false
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="size-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                        <Ban className="size-3.5" aria-hidden="true" />
                      </div>
                      <RadioGroupItem id="overflow-deny" value="deny" />
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-foreground block">
                        Deny new sign-in
                      </span>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        Block the new sign-in until the user signs out from an existing device.
                      </p>
                    </div>
                  </label>
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}
