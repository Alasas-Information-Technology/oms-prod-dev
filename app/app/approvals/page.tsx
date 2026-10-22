import { Suspense } from "react";
import { ApprovalInboxPage } from "@/components/approval/ApprovalInboxPage";
import { Skeleton } from "@/components/ui/skeleton";

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[800px] w-full rounded-lg" />}>
      <ApprovalInboxPage />
    </Suspense>
  );
}
