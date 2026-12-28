"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ModuleTabs } from "@/components/ui/ModuleTabs";
import {
  departmentGroupsKey,
  listDepartmentGroups,
} from "@/lib/api/vendor-groups";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import Directory from "./Directory";
import ReviewList from "./ReviewList";
import DepartmentGroups from "./DepartmentGroups";

export default function VendorsPage() {
  const { user, isLoading } = useAuth();
  const requested = useSearchParams().get("tab");
  const can = (permission: string) =>
    userHasPermission(user?.permissions ?? [], permission);
  const view = can("VENDOR_VIEW");
  const review = can("VENDOR_DOCUMENT_REVIEW");
  const groups = useQuery({
    queryKey: [...departmentGroupsKey, user?.userId],
    queryFn: listDepartmentGroups,
    enabled: Boolean(user),
    retry: false,
    staleTime: 30000,
  });
  if (
    isLoading ||
    (user && groups.isPending && (requested === "groups" || (!view && !review)))
  )
    return (
      <p role="status" className="p-4">
        Checking access…
      </p>
    );
  return (
    <ModuleTabs
      label="Vendors"
      tabs={[
        {
          id: "vendors",
          label: "Vendors",
          allowed: view,
          content: <Directory manage={can("VENDOR_MANAGE")} />,
        },
        {
          id: "documents",
          label: "Documents to review",
          allowed: review,
          content: <ReviewList />,
        },
        {
          id: "groups",
          label: "Department groups",
          allowed: groups.isSuccess,
          content: <DepartmentGroups />,
        },
      ]}
    />
  );
}
