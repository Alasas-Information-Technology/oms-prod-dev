"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { departmentGroupsKey, listDepartmentGroups } from "@/lib/api/vendor-groups";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import Directory from "./Directory";
import ReviewList from "./ReviewList";
import DepartmentGroups from "./DepartmentGroups";

export default function VendorsPage() {
  const { user, isLoading } = useAuth();
  const groups = useQuery({
    queryKey: [...departmentGroupsKey, user?.userId],
    queryFn: listDepartmentGroups,
    enabled: Boolean(user),
    retry: false,
    staleTime: 30000,
  });
  if (isLoading || (user && groups.isPending)) return <p role="status" className="p-4">Checking access…</p>;
  return <ModuleTabs label="Vendors" tabs={[
    { id: "vendors", label: "Vendors", allowed: userHasPermission(user?.permissions ?? [], "VENDOR_VIEW"), content: <Directory manage={userHasPermission(user?.permissions ?? [], "VENDOR_MANAGE")} /> },
    { id: "documents", label: "Documents to review", allowed: userHasPermission(user?.permissions ?? [], "VENDOR_DOCUMENT_REVIEW"), content: <ReviewList /> },
    { id: "groups", label: "Department groups", allowed: groups.isSuccess, content: <DepartmentGroups /> },
  ]} />;
}
