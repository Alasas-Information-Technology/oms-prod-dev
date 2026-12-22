"use client";

import { useParams } from "next/navigation";
import { VendorEmployeeForm } from "@/components/intake/VendorEmployeeForm";

export default function VendorEditEmployeePage() {
  const { token, submissionId } = useParams<{ token: string; submissionId: string }>();
  return <VendorEmployeeForm token={token} submissionId={submissionId} />;
}
