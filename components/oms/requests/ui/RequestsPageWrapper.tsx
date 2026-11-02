"use client";

import { RequisitionDevRoleProvider, useRequisitionDevRole } from "@/components/oms/requests/foundation/requisition-dev-role.context";
import { RequestsList } from "@/components/oms/requests/ui/RequestsList";
import { useEffect, useState } from "react";
import { getActivePersonaId } from "@/src/lib/demo-data/persona-auth";

function PageContent({ initialFilter }: { initialFilter: "all" | "mine" }) {
  const { persona, role } = useRequisitionDevRole();

  const [activePersonaId, setActivePersonaId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const stored = getActivePersonaId();
      if (stored && stored !== "usr-ahmed-k") return stored;
    }
    return persona.id && persona.id !== "usr-ahmed-k" ? persona.id : "usr-omar";
  });

  useEffect(() => {
    // One-time cleanup of persisted legacy mock stores per Task 2
    try {
      localStorage.removeItem("requisition-store-v2");
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("diez_requisition_drafts_v1_")) {
          localStorage.removeItem(key);
        }
      }
    } catch { }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "oms_demo_persona" && e.newValue) {
        setActivePersonaId(e.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Sync with persona context as well
  useEffect(() => {
    const current = getActivePersonaId();
    setActivePersonaId(current || persona.id);
  }, [persona.id]);

  return (
    <div className="bg-card dark:bg-background min-h-screen text-foreground font-sans antialiased flex flex-col relative">
      <main className="flex-1 w-full pb-4 md:pb-8 flex flex-col">
        <RequestsList
          personaRole={role}
          personaId={activePersonaId}
          initialFilter={initialFilter}
        />
      </main>
    </div>
  );
}

export function RequestsPageWrapper({ initialFilter }: { initialFilter: "all" | "mine" }) {
  return (
    <RequisitionDevRoleProvider>
      <PageContent initialFilter={initialFilter} />
    </RequisitionDevRoleProvider>
  );
}
