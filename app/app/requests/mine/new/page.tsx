"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import SidebarInsetLoader from "@/components/ui/sidebarinsetloader";

function RedirectHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const draftId = searchParams.get("draft");
    if (draftId) {
      router.replace(`/app/requests/${encodeURIComponent(draftId)}/edit`);
    } else {
      router.replace("/app/requests/new");
    }
  }, [router, searchParams]);

  return (
    <SidebarInsetLoader
      label="Redirecting to requisition wizard"
      sublabel="Please wait..."
      placement="below-header"
      variant="grid"
    />
  );
}

export default function MyCreateRequisitionPage() {
  return (
    <Suspense
      fallback={
        <SidebarInsetLoader
          label="Redirecting to requisition wizard"
          sublabel="Please wait..."
          placement="below-header"
          variant="grid"
        />
      }
    >
      <RedirectHandler />
    </Suspense>
  );
}
