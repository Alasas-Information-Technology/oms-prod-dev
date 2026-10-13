"use client";

import { RequisitionDevRoleProvider, useRequisitionDevRole } from "@/components/oms/requests/foundation/requisition-dev-role.context";
import { RequestsList } from "@/components/oms/requests/ui/RequestsList";
import { useEffect, useState } from "react";

// Dev switcher removed per user request

import { useRequisitionDemoStore } from "@/lib/requisition/demo/store";
import { getActivePersonaId } from "@/src/lib/demo-data/persona-auth";

function PageContent({ initialFilter }: { initialFilter: "all" | "mine" }) {
  const { persona, role } = useRequisitionDevRole();
  const requisitions = useRequisitionDemoStore((s) => s.requisitions);
  const [activePersonaId, setActivePersonaId] = useState<string>(persona.id);

  useEffect(() => {
    // Safely sync after initial client hydration to prevent server/client mismatch
    const current = getActivePersonaId();
    if (current) {
      setActivePersonaId(current);
    }

    if (!useRequisitionDemoStore.persist.hasHydrated()) {
      useRequisitionDemoStore.persist.rehydrate();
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
    setActivePersonaId(getActivePersonaId() || persona.id);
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
