import { Suspense } from "react";
import { HrReviewWorkspace } from "@/components/oms/hr-review/HrReviewWorkspace";
import { Skeleton } from "@/components/ui/skeleton";

export default function HrReviewPage() {
  return (
    <div className="min-w-0 p-0 sm:p-0 bg-background h-screen overflow-hidden">
      <Suspense fallback={<Skeleton className="h-[800px] w-full rounded-lg" />}>
        <HrReviewWorkspace />
      </Suspense>
    </div>
  );
}