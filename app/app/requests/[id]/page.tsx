"use client";

import { use, Suspense, useEffect, useState } from "react";
import { notFound, useRouter } from "next/navigation";
import { useApprovalDetail } from "@/hooks/useApprovalDetail";
import { ApprovalDetailSkeleton } from "@/components/oms/approvals/ApprovalDetailSkeleton";
import { RequestDetailDecisionView } from "@/components/oms/requests/RequestDetailDecisionView";
import { CreateRequisitionWorkspace } from "@/components/oms/requests/CreateRequisitionWorkspace";
import { getRequisition } from "@/components/oms/requests/requisitions.mock";
import { Requisition } from "@/components/oms/requests/requisitions.types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function RequestDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();

  // Load from existing approval task fixture if present
  const { data: detail, isLoading, error, refetch } = useApprovalDetail(id);

  // Check mock requisition store as fallback for newly created/submitted requisitions
  const [mockReq, setMockReq] = useState<Requisition | null>(null);
  const [mockChecked, setMockChecked] = useState(false);

  useEffect(() => {
    if (error) {
      getRequisition(id)
        .then((req) => {
          setMockReq(req);
        })
        .finally(() => {
          setMockChecked(true);
        });
    }
  }, [error, id]);

  // If error from approval task detail and mock requisition was found, render requisition workspace
  if (error && mockChecked && mockReq) {
    return <CreateRequisitionWorkspace initialRequisitionId={id} />;
  }

  // Fallback to 404 natively if not in approval task fixtures AND not in mock requisition store
  if (error && mockChecked && !mockReq) {
    notFound();
  }

  if (isLoading || (!detail && !error)) {
    return (
      <div className="p-6 max-w-[1680px] mx-auto">
        <ApprovalDetailSkeleton />
      </div>
    );
  }

  const handleDecisionSuccess = () => {
    refetch();
    router.push("/app/requests?tab=needs-my-action");
  };

  if (!detail) {
    notFound();
  }

  return (
    <Suspense fallback={<ApprovalDetailSkeleton />}>
      <RequestDetailDecisionView
        detail={detail}
        onRefresh={handleDecisionSuccess}
      />
    </Suspense>
  );
}
