"use client";

import { RequisitionDevRoleProvider, useRequisitionDevRole } from "@/components/oms/requests/foundation/requisition-dev-role.context";
import { RequestsList } from "@/components/oms/requests/ui/RequestsList";
import { useEffect, useState } from "react";

// Dev switcher removed per user request

import { generateDemoData } from "@/lib/requisition/demo/dataset";
import { useRequisitionDemoStore } from "@/lib/requisition/demo/store";
import { getActivePersonaId } from "@/src/lib/demo-data/persona-auth";

function PageContent({ initialFilter }: { initialFilter: "all" | "mine" }) {
  const { persona, role } = useRequisitionDevRole();
  const storeRequisitions = useRequisitionDemoStore((s) => s.requisitions);
  const requisitions = (storeRequisitions && storeRequisitions.length > 0)
    ? storeRequisitions
    : generateDemoData();

  const [activePersonaId, setActivePersonaId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const stored = getActivePersonaId();
      if (stored && stored !== "usr-ahmed-k") return stored;
    }
    return persona.id && persona.id !== "usr-ahmed-k" ? persona.id : "usr-omar";
  });

  useEffect(() => {
    // Safely sync after initial client hydration to prevent server/client mismatch
    let current = getActivePersonaId();
    if (current === "usr-ahmed-k") {
      try {
        localStorage.setItem("oms_demo_persona", "usr-omar");
        localStorage.setItem("oms_requisition_dev_role", "REQUESTOR");
      } catch {}
      current = "usr-omar";
    }
    setActivePersonaId(current || "usr-omar");

    if (!useRequisitionDemoStore.persist.hasHydrated()) {
      useRequisitionDemoStore.persist.rehydrate();
    }

    // Self-healing check: if store became empty in localStorage, reset to demo dataset
    const currentReqs = useRequisitionDemoStore.getState().requisitions;
    if (!currentReqs || currentReqs.length === 0) {
      useRequisitionDemoStore.getState().resetDemoData();
    }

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
    <div className="bg-background min-h-screen text-foreground font-sans antialiased flex flex-col relative">
      <main className="flex-1 w-full pb-4 md:pb-8 flex flex-col">
        <RequestsList
          requests={requisitions}
          personaRole={role}
          personaId={activePersonaId}
          initialFilter={initialFilter}
          isLoading={false}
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
