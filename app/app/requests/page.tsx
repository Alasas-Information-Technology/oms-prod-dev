import { Suspense } from "react";
import { RequestsPageWrapper } from "@/components/oms/requests/ui/RequestsPageWrapper";
import { Skeleton } from "@/components/ui/skeleton";

export default function ResourceRequestsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[800px] w-full rounded-lg" />}>
      <RequestsPageWrapper initialFilter="all" />
    </Suspense>
  );
}
