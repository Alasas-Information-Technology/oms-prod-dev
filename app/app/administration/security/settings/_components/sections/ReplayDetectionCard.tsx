"use client";

import { useFormContext } from "react-hook-form";
import {
  ShieldAlert,
  Zap,
  RotateCcw,
  FileText,
  UserX,
  AlertTriangle,
  Shield,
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
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { UpdateSecuritySettingsInput } from "@/lib/validations/security-settings.schema";
import { cn } from "@/lib/utils";

export function ReplayDetectionCard() {
  const form = useFormContext<UpdateSecuritySettingsInput>();
  const isDetectionEnabled = form.watch("enableReplayDetection");

  return (
    <Card className="rounded-xl border border-border bg-card shadow-none">
      <CardHeader className="pb-4 border-b border-border/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-8 shrink-0 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center">
              <ShieldAlert className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold font-display">
                Refresh token replay detection
              </CardTitle>
              <CardDescription className="text-xs">
                Detect and respond when an already-rotated refresh token is reused.
              </CardDescription>
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "text-xs font-medium",
              isDetectionEnabled
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                : "bg-muted text-muted-foreground border-border"
            )}
          >
            {isDetectionEnabled ? "Enabled" : "Disabled"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        <FormField
          control={form.control}
          name="enableReplayDetection"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
              <div className="space-y-0.5 min-w-0">
                <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Zap className="size-4 text-amber-500 shrink-0" aria-hidden="true" />
                  <span>Enable replay detection</span>
                </FormLabel>
                <FormDescription className="text-xs leading-relaxed">
                  Flags attempts to redeem already-rotated refresh tokens, which can indicate a stolen token.
                </FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        {isDetectionEnabled ? (
          <div className="space-y-3 rounded-lg border border-destructive/25 bg-destructive/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-destructive">
              <Shield className="size-4 shrink-0" aria-hidden="true" />
              <span>Automated responses</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <FormField
                control={form.control}
                name="replayActionRevoke"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-lg border border-border bg-card p-3">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="mt-0.5"
                      />
                    </FormControl>
                    <div className="space-y-0.5">
                      <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        <RotateCcw className="size-3.5 text-destructive" aria-hidden="true" />
                        <span>Revoke compromised session</span>
                      </FormLabel>
                      <FormDescription className="text-xs leading-relaxed text-muted-foreground">
                        Invalidates the token lineage and rejects further requests from this session.
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="replayActionLog"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-lg border border-border bg-card p-3">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="mt-0.5"
                      />
                    </FormControl>
                    <div className="space-y-0.5">
                      <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        <FileText className="size-3.5 text-primary" aria-hidden="true" />
                        <span>Log security event</span>
                      </FormLabel>
                      <FormDescription className="text-xs leading-relaxed text-muted-foreground">
                        Records a <code className="font-mono text-xs">REFRESH_TOKEN_REPLAY</code> entry in the activity feed.
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="replayActionLogout"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-lg border border-border bg-card p-3">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="mt-0.5"
                      />
                    </FormControl>
                    <div className="space-y-0.5">
                      <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        <UserX className="size-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        <span>Sign out user from all devices</span>
                      </FormLabel>
                      <FormDescription className="text-xs leading-relaxed text-muted-foreground">
                        Ends every active session for the affected user and requires a fresh sign-in.
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-lg border border-border bg-muted/30 text-xs text-muted-foreground flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-500 shrink-0" aria-hidden="true" />
            <span>Replay detection is disabled. Reused tokens will not be automatically blocked.</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
