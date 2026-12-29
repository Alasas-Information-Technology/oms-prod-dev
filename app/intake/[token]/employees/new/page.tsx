"use client";

import { useParams } from "next/navigation";
import { VendorEmployeeForm } from "@/components/intake/VendorEmployeeForm";

export default function VendorNewEmployeePage() {
  const { token } = useParams<{ token: string }>();
  return <VendorEmployeeForm token={token} />;
}
