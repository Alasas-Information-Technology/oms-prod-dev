"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getActivePersonaId,
  switchPersona,
} from "@/src/lib/demo-data/persona-auth";
import { CAST } from "@/src/lib/demo-data/cast";
import { RequisitionRole } from "./requisitions.types";
import {
  ShieldAlert,
  User,
  UserCheck,
  Briefcase,
  Sparkles,
} from "lucide-react";

interface RolePersonaMapping {
  role: RequisitionRole;
  personaId: string;
  name: string;
  title: string;
  department: string;
}

export const ROLE_PERSONA_MAP: Record<RequisitionRole, RolePersonaMapping> = {
  Requestor: {
    role: "Requestor",
    personaId: "usr-mariam",
    name: "Mariam Al Mansoori",
    title: "Senior Information Security Officer",
    department: "Digital Security",
  },
  HOD: {
    role: "HOD",
    personaId: "usr-khalid",
    name: "Khalid Al Mansoori",
    title: "Head of Digital Security",
    department: "Digital Security",
  },
  HR: {
    role: "HR",
    personaId: "usr-aisha",
    name: "Aisha Al Nuaimi",
    title: "HR Reviewer & Talent Lead",
    department: "Human Resources",
  },
};

interface RequisitionRoleContextType {
  role: RequisitionRole;
  setRole: (role: RequisitionRole) => Promise<void>;
  currentPersona: RolePersonaMapping;
  isRequestor: boolean;
  isHod: boolean;
  isHr: boolean;
  actorName: string;
}

const RequisitionRoleContext = React.createContext<
  RequisitionRoleContextType | undefined
>(undefined);

function resolveRoleFromPersonaId(personaId: string): RequisitionRole {
  if (personaId === "usr-khalid" || personaId === "usr-youssef-b" || personaId === "usr-mona") {
    return "HOD";
  }
  if (personaId === "usr-aisha") {
    return "HR";
  }
  return "Requestor";
}

export function RequisitionRoleProvider({
  children,
  defaultRole,
}: {
  children: React.ReactNode;
  defaultRole?: RequisitionRole;
}) {
  const [role, setRoleState] = React.useState<RequisitionRole>(
    defaultRole || "Requestor"
  );
  const [isMounted, setIsMounted] = React.useState(false);

  // Sync with localStorage persona on mount
  React.useEffect(() => {
    setIsMounted(true);
    const activeId = getActivePersonaId();
    const resolved = resolveRoleFromPersonaId(activeId);
    setRoleState(resolved);

    // Listen for storage changes from other tabs or components
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "oms_demo_persona" && e.newValue) {
        setRoleState(resolveRoleFromPersonaId(e.newValue));
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const handleSetRole = React.useCallback(
    async (newRole: RequisitionRole) => {
      setRoleState(newRole);
      const mapping = ROLE_PERSONA_MAP[newRole];
      try {
        await switchPersona(mapping.personaId);
      } catch (err) {
        // Fallback: direct localStorage set
        if (typeof window !== "undefined") {
          window.localStorage.setItem("oms_demo_persona", mapping.personaId);
        }
      }
    },
    []
  );

  const currentPersona = ROLE_PERSONA_MAP[role];

  const value = React.useMemo<RequisitionRoleContextType>(
    () => ({
      role,
      setRole: handleSetRole,
      currentPersona,
      isRequestor: role === "Requestor",
      isHod: role === "HOD",
      isHr: role === "HR",
      actorName: currentPersona.name,
    }),
    [role, handleSetRole, currentPersona]
  );

  return (
    <RequisitionRoleContext.Provider value={value}>
      {children}
      {/* Dev role switcher widget */}
      {isMounted && <RequisitionRoleSwitcher />}
    </RequisitionRoleContext.Provider>
  );
}

export function useRequisitionRole(): RequisitionRoleContextType {
  const context = React.useContext(RequisitionRoleContext);
  if (!context) {
    // Graceful fallback if used outside provider
    return {
      role: "Requestor",
      setRole: async () => {},
      currentPersona: ROLE_PERSONA_MAP.Requestor,
      isRequestor: true,
      isHod: false,
      isHr: false,
      actorName: "Mariam Al Mansoori",
    };
  }
  return context;
}

/**
 * Floating Dev Role Switcher Widget
 * Only visible in development or test demo environments
 */
export function RequisitionRoleSwitcher() {
  const { role, setRole, currentPersona } = useRequisitionRole();
  const [collapsed, setCollapsed] = React.useState(false);

  // In production, keep hidden unless specifically in demo mode
  if (
    process.env.NODE_ENV === "production" &&
    typeof window !== "undefined" &&
    !window.location.search.includes("demo=true")
  ) {
    return null;
  }

  return (
    <aside
      aria-label="Requisition Dev Role Switcher"
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 text-xs font-sans select-none"
    >
      <div className="rounded-xl border border-border/80 bg-background/95 backdrop-blur-md shadow-lg p-2.5 flex flex-col gap-2 transition-all duration-200">
        <div className="flex items-center justify-between gap-3 border-b border-border/40 pb-1.5">
          <div className="flex items-center gap-1.5 text-foreground font-semibold">
            <Sparkles className="size-3.5 text-primary" />
            <span>Role Simulator</span>
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-[11px] text-muted-foreground hover:text-foreground underline cursor-pointer"
          >
            {collapsed ? "Expand" : "Minimize"}
          </button>
        </div>

        {!collapsed && (
          <>
            <div className="flex items-center gap-1.5 bg-muted/50 p-1 rounded-lg">
              <Button
                type="button"
                size="sm"
                variant={role === "Requestor" ? "default" : "ghost"}
                className="h-7 text-xs px-2.5 rounded-md gap-1"
                onClick={() => setRole("Requestor")}
              >
                <User className="size-3" />
                Requestor
              </Button>
              <Button
                type="button"
                size="sm"
                variant={role === "HOD" ? "default" : "ghost"}
                className="h-7 text-xs px-2.5 rounded-md gap-1"
                onClick={() => setRole("HOD")}
              >
                <UserCheck className="size-3" />
                HOD
              </Button>
              <Button
                type="button"
                size="sm"
                variant={role === "HR" ? "default" : "ghost"}
                className="h-7 text-xs px-2.5 rounded-md gap-1"
                onClick={() => setRole("HR")}
              >
                <Briefcase className="size-3" />
                HR
              </Button>
            </div>

            <div className="flex items-center justify-between gap-2 px-1 pt-0.5 text-[11px] text-muted-foreground">
              <span className="truncate font-medium text-foreground">
                {currentPersona.name}
              </span>
              <Badge variant="outline" className="text-[10px] h-4.5 px-1.5 shrink-0">
                {currentPersona.department}
              </Badge>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
