"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import {
  getFilteredNavGroups,
  InternalNavGroup,
  NavUserContext,
} from "@/lib/navigation/internal-nav";
import { getManagerAttendanceApprovals } from "@/lib/api/attendance-approvals";
import { canViewOutsourcedTeam } from "@/lib/outsourced-team-preview";
import { departmentGroupsKey, listDepartmentGroups } from "@/lib/api/vendor-groups";

export function useInternalNavigation() {
  const { user } = useAuth();
  const assigned = useQuery({
    queryKey: ["attendance-corrections", "assigned", user?.userId],
    queryFn: getManagerAttendanceApprovals,
    enabled: !!user?.userId,
    staleTime: 30000,
    retry: false,
  });
  const pending = assigned.data?.filter(row => row.status === "pending").length ?? 0;
  const userContext: NavUserContext = React.useMemo(() => ({
    userId: user?.userId,
    roles: user?.roles ?? [],
    permissions: user?.permissions ?? [],
    scopes: user?.scopes,
    isSuperAdmin: user?.isSuperAdmin,
    isSystemAdmin: user?.roles?.some(role => ["SYSTEM_ADMIN", "ADMIN"].includes(role)),
    linkedEmployee: !!user?.employeeId,
    assignedCorrections: pending,
    canViewTeam: canViewOutsourcedTeam(user),
  }), [user, pending]);


  // Compute filtered nav groups based on RBAC rules (Part 2.1 & 2.2)
  const groupsAccess = useQuery({
    queryKey: [...departmentGroupsKey, userContext.userId],
    queryFn: listDepartmentGroups,
    enabled: !!user?.userId,
    staleTime: 30000,
    retry: false,
  });
  const navGroups: InternalNavGroup[] = React.useMemo(() => {
    return getFilteredNavGroups({ ...userContext, canViewDepartmentVendors: groupsAccess.isSuccess });
  }, [userContext, groupsAccess.isSuccess]);

  return { user, navGroups, pending, resolving: assigned.isPending || groupsAccess.isPending };
}
