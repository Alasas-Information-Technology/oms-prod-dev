"use client";

import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { DocumentTypesWorkspace } from "@/components/oms/settings/document-types";
import { usePermission } from "@/hooks/usePermission";
import Requirements from "./Requirements";

export default function DocumentTypesSettingsPage() {
  const { user, canAny, can } = usePermission();
  if (!user) return null;
  const employee = canAny(["EMPLOYEE_DOCUMENT_TYPE_MANAGE", "EMPLOYEE_FILES_ADMIN"]);
  const vendor = can("VENDOR_DOCUMENT_REQUIREMENTS_MANAGE");
  return <ModuleTabs label="Document types" tabs={[
    { id: "employee", label: "Employee", allowed: employee, content: <DocumentTypesWorkspace /> },
    { id: "company", label: "Company", allowed: vendor, content: <Requirements scope="COMPANY" /> },
    { id: "person", label: "Person", allowed: vendor, content: <Requirements scope="PERSON" /> },
  ]} />;
}
