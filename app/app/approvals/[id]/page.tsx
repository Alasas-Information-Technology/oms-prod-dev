import { Suspense } from "react";
import { ApprovalsWorkspace } from "@/components/oms/approvals/ApprovalsWorkspace";
import { Skeleton } from "@/components/ui/skeleton";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ApprovalDetailPage({ params }: PageProps) {
  // Just render the workspace; it uses useParams to pull the ID client-side
  return (
    <Suspense fallback={<Skeleton className="h-[800px] w-full rounded-lg" />}>
      <ApprovalsWorkspace />
    </Suspense>
  );
}
