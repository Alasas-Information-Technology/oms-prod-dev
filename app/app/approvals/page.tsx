import { Suspense } from "react";
import { ApprovalsWorkspace } from "@/components/oms/approvals/ApprovalsWorkspace";
import { Skeleton } from "@/components/ui/skeleton";

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[800px] w-full rounded-lg" />}>
      <ApprovalsWorkspace />
    </Suspense>
  );
}
