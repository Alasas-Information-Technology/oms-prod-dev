"use client";

import { RequestBuilder } from "@/components/oms/requests/ui/RequestBuilder";
import { RequisitionDevRoleProvider } from "@/components/oms/requests/foundation/requisition-dev-role.context";

export default function CreateResourceRequestPage() {
  return (
    <RequisitionDevRoleProvider>
      <RequestBuilder />
    </RequisitionDevRoleProvider>
  );
}
