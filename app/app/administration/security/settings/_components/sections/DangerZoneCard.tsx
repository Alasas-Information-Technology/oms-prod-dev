"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  AlertOctagon,
  Download,
  LogOut,
  ShieldAlert,
  FileJson,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { SecurityDashboardDto } from "@/lib/types/security.types";
import api from "@/lib/api/axios";

interface Props {
  summary: SecurityDashboardDto | null;
}

export function DangerZoneCard({ summary }: Props) {
  const [isRevoking, setIsRevoking] = React.useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  const [confirmText, setConfirmText] = React.useState("");
  const activeCount = summary?.activeSessions;

  const handleForceLogoutAll = async () => {
    if (confirmText !== "TERMINATE-ALL") {
      toast.error('Please type "TERMINATE-ALL" to confirm emergency revocation.');
      return;
    }

    try {
      setIsRevoking(true);
      await api.post("/security/sessions/revoke-all");
      toast.success("All active sessions have been revoked.");
      setIsConfirmOpen(false);
      setConfirmText("");
    } catch (error: unknown) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === "string"
          ? (error as { response: { data: { message: string } } }).response.data.message
          : "Failed to revoke active sessions.";
      toast.error(message);
    } finally {
      setIsRevoking(false);
    }
  };

  const handleExportMetrics = () => {
    if (!summary) {
      toast.error("Security dashboard metrics are still loading.");
      return;
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      governanceScope: "DIEZ Enterprise Security Administration",
      metrics: summary,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = `diez-security-metrics-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);

    toast.success("Security metrics JSON exported.");
  };

  return (
    <>
      <Card className="rounded-xl border border-destructive/30 bg-destructive/5 shadow-none">
        <CardHeader className="pb-4 border-b border-destructive/20">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-8 shrink-0 rounded-lg bg-destructive/15 text-destructive flex items-center justify-center">
                <AlertOctagon className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold font-display text-destructive">
                  Emergency actions
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  High-impact actions that immediately end active user access.
                </CardDescription>
              </div>
            </div>
            <Badge
              variant="outline"
              className="text-xs font-medium bg-destructive/10 text-destructive border-destructive/30"
            >
              Destructive
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-6 space-y-4">
          <div className="p-4 rounded-lg border border-destructive/30 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <LogOut className="size-4 text-destructive" aria-hidden="true" />
                <span>Revoke all active sessions</span>
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-[65ch]">
                Invalidates all active user and service sessions immediately, including your own. Everyone will need to sign in again.
              </p>
            </div>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                setConfirmText("");
                setIsConfirmOpen(true);
              }}
              className="rounded-md text-xs h-9 font-semibold shrink-0 cursor-pointer"
            >
              <ShieldAlert className="size-3.5 mr-1.5" aria-hidden="true" />
              <span>Force logout all</span>
            </Button>
          </div>

          <div className="p-4 rounded-lg border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <FileJson className="size-4 text-primary" aria-hidden="true" />
                <span>Export metrics snapshot (JSON)</span>
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-[65ch]">
                Downloads current live security counters as a plain JSON file. Does not include policy configuration or cryptographic signatures.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportMetrics}
              disabled={!summary}
              className="rounded-md text-xs h-9 font-semibold shrink-0 cursor-pointer"
            >
              <Download className="size-3.5 mr-1.5 text-muted-foreground" aria-hidden="true" />
              <span>Export metrics JSON</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="sm:max-w-md rounded-xl p-6">
          <DialogHeader className="space-y-2">
            <div className="size-10 rounded-lg bg-destructive/15 text-destructive flex items-center justify-center">
              <AlertOctagon className="size-5" aria-hidden="true" />
            </div>
            <DialogTitle className="text-lg font-bold font-display text-destructive">
              Confirm mass session revocation
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
              This will immediately revoke{" "}
              <strong className="text-foreground tabular-nums">
                {typeof activeCount === "number" ? `${activeCount} active ${activeCount === 1 ? "session" : "sessions"}` : "all active sessions"}
              </strong>
              , including your own current session. All signed-in staff and vendors will be prompted to sign in again on their next request.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <label htmlFor="confirm-terminate-all" className="text-xs font-semibold text-foreground block">
              Type <span className="text-destructive font-bold">TERMINATE-ALL</span> to authorize:
            </label>
            <Input
              id="confirm-terminate-all"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="TERMINATE-ALL"
              autoComplete="off"
              className="text-sm h-10 rounded-md font-mono"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsConfirmOpen(false)}
              className="rounded-md text-xs h-9"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={confirmText !== "TERMINATE-ALL" || isRevoking}
              onClick={handleForceLogoutAll}
              className="rounded-md text-xs h-9 font-semibold"
            >
              {isRevoking ? "Revoking sessions…" : "Revoke all sessions"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
