"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { RotateCcw, User, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useRequisitionDemoStore,
  NEXT_PUBLIC_REQUISITION_DEMO,
} from "@/lib/requisition/demo/store";
import { positionsComplete } from "@/lib/requisition/mock-service";
import {
  getActivePersonaId,
  switchPersona,
} from "@/src/lib/demo-data/persona-auth";
import { RequisitionDetail, RequisitionLine } from "@/components/oms/requests/foundation/requisition.types";

export interface PersonaConfig {
  id: string;
  name: string;
  roleLabel: string;
  roleType: "REQUESTOR" | "APPROVER" | "HR" | "GLOBAL_HR" | "ADMIN";
  homeRoute: string;
  getWaiting: (lines: RequisitionLine[], reqs: RequisitionDetail[]) => string | number;
}

export const DEMO_PERSONAS: PersonaConfig[] = [
  {
    id: "usr-omar",
    name: "Omar Tariq",
    roleLabel: "Requester",
    roleType: "REQUESTOR",
    homeRoute: "/app/requests",
    getWaiting: (lines) => {
      const pending = lines.filter(
        (l) => l.status === "SENT_BACK" || l.status === "DEPT_APPROVED" || l.status === "DRAFT"
      ).length;
      return pending > 0 ? `${pending} action` : "Active";
    },
  },
  {
    id: "usr-ahmed-k",
    name: "Ahmed K.",
    roleLabel: "Requester",
    roleType: "REQUESTOR",
    homeRoute: "/app/requests",
    getWaiting: () => 0, // Deliberate empty state
  },
  {
    id: "usr-fatima",
    name: "Fatima Al Hashimi",
    roleLabel: "Line Manager",
    roleType: "APPROVER",
    homeRoute: "/app/approvals",
    getWaiting: (lines) =>
      lines.filter(
        (l) =>
          l.status === "PENDING_LM" ||
          l.waitingOn?.name === "Fatima Al Hashimi" ||
          l.waitingOn?.role === "Line Manager"
      ).length,
  },
  {
    id: "usr-sarah",
    name: "Sarah Connor",
    roleLabel: "Section Head",
    roleType: "APPROVER",
    homeRoute: "/app/approvals",
    getWaiting: (lines) =>
      lines.filter(
        (l) =>
          l.status === "PENDING_SECTION_HEAD" ||
          l.waitingOn?.name === "Sarah Connor" ||
          l.waitingOn?.role === "Section Head"
      ).length,
  },
  {
    id: "usr-khalid",
    name: "Khalid Al Suwaidi",
    roleLabel: "HOD",
    roleType: "APPROVER",
    homeRoute: "/app/approvals",
    getWaiting: (lines) =>
      lines.filter(
        (l) =>
          l.waitingOn?.name === "Khalid Al Suwaidi" ||
          (l.status === "PENDING_HOD" &&
            (l.waitingOn?.name === "Khalid Al Suwaidi" || !l.waitingOn?.name))
      ).length,
  },
  {
    id: "usr-aisha",
    name: "Aisha Al Nuaimi",
    roleLabel: "HR Reviewer",
    roleType: "HR",
    homeRoute: "/app/hr-review",
    getWaiting: (lines) =>
      lines.filter(
        (l) => l.status === "PENDING_HR" && positionsComplete(l.positions)
      ).length,
  },
  {
    id: "usr-hussain",
    name: "Hussain Al Marzooqi",
    roleLabel: "Finance",
    roleType: "APPROVER",
    homeRoute: "/app/approvals",
    getWaiting: (lines) =>
      lines.filter(
        (l) => l.status === "PENDING_FINANCE" || l.waitingOn?.role === "Finance"
      ).length,
  },
  {
    id: "usr-deepak",
    name: "Deepak Kalra",
    roleLabel: "Global HR Manager",
    roleType: "GLOBAL_HR",
    homeRoute: "/app/requests",
    getWaiting: () => "All orgs",
  },
  {
    id: "usr-admin",
    name: "Admin",
    roleLabel: "System Admin",
    roleType: "ADMIN",
    homeRoute: "/app/requests",
    getWaiting: () => "Full view",
  },
];

export function resolveDestinationRoute(
  target: PersonaConfig,
  currentPath: string
): string {
  // If on a detail page /app/requests/[id] (not "new"), all personas can view it
  if (
    /^\/app\/requests\/[^/]+$/.test(currentPath) &&
    currentPath !== "/app/requests/new"
  ) {
    return currentPath;
  }

  // Approvers
  if (target.roleType === "APPROVER") {
    if (currentPath.startsWith("/app/approvals")) {
      return currentPath;
    }
    return target.homeRoute;
  }

  // HR Reviewer
  if (target.roleType === "HR") {
    if (currentPath.startsWith("/app/hr-review")) {
      return currentPath;
    }
    return target.homeRoute;
  }

  // Requester
  if (target.roleType === "REQUESTOR") {
    if (currentPath.startsWith("/app/requests")) {
      return currentPath;
    }
    return target.homeRoute;
  }

  // Admin / Global HR
  return currentPath;
}

export function RequisitionPersonaBar() {
  const router = useRouter();
  const pathname = usePathname() || "";
  const [activeId, setActiveId] = React.useState<string>("usr-omar");
  const [isResetConfirmOpen, setIsResetConfirmOpen] = React.useState(false);
  const [isMounted, setIsMounted] = React.useState(false);

  // Subscribe reactively to store
  const requisitions = useRequisitionDemoStore((state) => state.requisitions);
  const resetDemoData = useRequisitionDemoStore((state) => state.resetDemoData);

  // Sync active persona on mount & storage change
  React.useEffect(() => {
    setIsMounted(true);
    const initial = getActivePersonaId();
    if (initial) setActiveId(initial);

    const onStorage = (e: StorageEvent) => {
      if (e.key === "oms_demo_persona" && e.newValue) {
        setActiveId(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const allLines = React.useMemo(() => {
    return requisitions.flatMap((r) => r.lines || []);
  }, [requisitions]);

  const handleSelectPersona = async (p: PersonaConfig) => {
    setActiveId(p.id);
    if (typeof window !== "undefined") {
      localStorage.setItem("oms_demo_persona", p.id);
    }
    try {
      await switchPersona(p.id);
    } catch {
      // Fallback
    }

    const nextRoute = resolveDestinationRoute(p, pathname);
    if (nextRoute !== pathname) {
      router.push(nextRoute);
    }
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setIsResetConfirmOpen(false);

    // Return to active persona's list screen
    const activePersona = DEMO_PERSONAS.find((p) => p.id === activeId) || DEMO_PERSONAS[0];
    router.push(activePersona.homeRoute);
  };

  // Only render if in demo mode and mounted
  if (!isMounted) return null;

  return (
    <>
      <div
        data-testid="persona-bar"
        className="w-full shrink-0 border-b border-border bg-muted/40 backdrop-blur-sm px-3 sm:px-4 py-2 flex items-center justify-between gap-3 text-xs select-none"
      >
        {/* Left: Persona Switcher Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 min-w-0 flex-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-1 shrink-0 hidden sm:inline">
            Persona:
          </span>
          {DEMO_PERSONAS.map((p) => {
            const isSelected = activeId === p.id;
            const waitingVal = p.getWaiting(allLines, requisitions);
            const waitingText =
              typeof waitingVal === "number" ? `${waitingVal} waiting` : String(waitingVal);

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPersona(p)}
                data-testid={`persona-button-${p.id}`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all border ${
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-background/80 hover:bg-muted text-foreground border-border/70 hover:border-border"
                }`}
                title={`Switch to ${p.name} (${p.roleLabel})`}
              >
                <span>{p.name}</span>
                <span className="opacity-60">·</span>
                <span className="opacity-90">{p.roleLabel}</span>
                <span className="opacity-60">·</span>
                <span
                  className={`font-semibold ${
                    isSelected
                      ? "text-primary-foreground underline decoration-primary-foreground/40 underline-offset-2"
                      : typeof waitingVal === "number" && waitingVal > 0
                      ? "text-primary font-bold"
                      : "text-muted-foreground"
                  }`}
                >
                  {waitingText}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Reset Demo Data Button */}
        {NEXT_PUBLIC_REQUISITION_DEMO && (
          <div className="shrink-0 flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsResetConfirmOpen(true)}
              data-testid="reset-demo-data-btn"
              className="h-7 text-xs px-2.5 gap-1.5 text-muted-foreground hover:text-foreground border-border/80 hover:border-border"
              title="Restore demo dataset to initial state"
            >
              <RotateCcw className="size-3" />
              <span>Reset demo data</span>
            </Button>
          </div>
        )}
      </div>

      {/* Single Confirmation Dialog for Reset */}
      <AlertDialog open={isResetConfirmOpen} onOpenChange={setIsResetConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Demo Data?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore the original demo dataset exactly. Any changes,
              approvals, send-backs, and newly created drafts will be reset to their
              initial demo state.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmReset}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Reset demo data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
