"use client";

import { useFormContext } from "react-hook-form";
import {
  KeyRound,
  Clock,
  Fingerprint,
  ShieldAlert,
  Lock,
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
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UpdateSecuritySettingsInput } from "@/lib/validations/security-settings.schema";

export function AuthenticationPoliciesCard() {
  const form = useFormContext<UpdateSecuritySettingsInput>();

  const attempts = form.watch("maxFailedLoginAttempts");
  const duration = form.watch("lockoutDuration");

  return (
    <div className="space-y-6">
      <Card className="rounded-xl border border-border bg-card shadow-none">
        <CardHeader className="pb-4 border-b border-border/50">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-8 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <KeyRound className="size-4" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold font-display">
                  Token lifecycles
                </CardTitle>
                <CardDescription className="text-xs">
                  Configure token expiry windows and client fingerprinting.
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="text-xs font-medium bg-muted text-foreground border-border">
              JWT HMAC-SHA256
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          <FormField
            control={form.control}
            name="accessTokenLifetime"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>Access token lifetime (minutes)</span>
                </FormLabel>
                <div className="flex flex-wrap items-center gap-2">
                  <FormControl>
                    <Input
                      type="number"
                      min={5}
                      max={60}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      className="text-sm h-9 rounded-md w-24 border-border tabular-nums"
                    />
                  </FormControl>
                  <div className="flex flex-wrap items-center gap-1">
                    {[15, 30, 45, 60].map((preset) => (
                      <Button
                        key={preset}
                        type="button"
                        variant={field.value === preset ? "default" : "outline"}
                        size="sm"
                        onClick={() => field.onChange(preset)}
                        className="h-8 px-2.5 text-xs rounded-md font-medium"
                      >
                        {preset}m
                      </Button>
                    ))}
                  </div>
                </div>
                <FormDescription className="text-xs">
                  How long an access token stays valid before rotation (5 – 60 minutes).
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="refreshTokenLifetime"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>Refresh token lifetime (days)</span>
                </FormLabel>
                <div className="flex flex-wrap items-center gap-2">
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={90}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      className="text-sm h-9 rounded-md w-24 border-border tabular-nums"
                    />
                  </FormControl>
                  <div className="flex flex-wrap items-center gap-1">
                    {[7, 14, 30, 90].map((preset) => (
                      <Button
                        key={preset}
                        type="button"
                        variant={field.value === preset ? "default" : "outline"}
                        size="sm"
                        onClick={() => field.onChange(preset)}
                        className="h-8 px-2.5 text-xs rounded-md font-medium"
                      >
                        {preset}d
                      </Button>
                    ))}
                  </div>
                </div>
                <FormDescription className="text-xs">
                  Maximum inactivity before the user must sign in again (1 – 90 days).
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="requireSessionFingerprinting"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
                <div className="space-y-0.5 min-w-0">
                  <FormLabel className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Fingerprint className="size-4 text-primary shrink-0" aria-hidden="true" />
                    <span>Enforce device &amp; client fingerprinting</span>
                  </FormLabel>
                  <FormDescription className="text-xs leading-relaxed">
                    Binds session tokens to the client user-agent and connection fingerprint to reject hijacked tokens.
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />
        </CardContent>
      </Card>

      <Card className="rounded-xl border border-border bg-card shadow-none">
        <CardHeader className="pb-4 border-b border-border/50">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-8 shrink-0 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Lock className="size-4" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold font-display">
                  Account lockout
                </CardTitle>
                <CardDescription className="text-xs">
                  Automatic lockout after consecutive failed sign-in attempts.
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="text-xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
              Active defense
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="maxFailedLoginAttempts"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-sm font-medium text-foreground">
                    Max failed attempts
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      className="text-sm h-9 rounded-md sm:max-w-[240px] border-border tabular-nums"
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Failure threshold before temporary lockout (1 – 20).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="lockoutDuration"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-sm font-medium text-foreground">
                    Lockout duration (minutes)
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={1440}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                      className="text-sm h-9 rounded-md sm:max-w-[240px] border-border tabular-nums"
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Wait period before sign-in unlocks (1 – 1440).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/10 text-foreground flex items-start gap-3">
            <ShieldAlert className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <span className="text-xs font-semibold block">Enforcement preview</span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                After <strong className="text-foreground tabular-nums">{attempts}</strong> consecutive failed login attempts, the account is locked for <strong className="text-foreground tabular-nums">{duration}</strong> minutes. Administrators can unlock accounts manually from User Administration.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
