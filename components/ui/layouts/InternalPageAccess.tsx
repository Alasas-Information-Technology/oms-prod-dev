"use client";

import { usePathname } from "next/navigation";
import { useInternalNavigation } from "@/hooks/useInternalNavigation";
import { settingsGroups, userHasPermission } from "@/lib/navigation/internal-nav";

// Only gate converted destinations. Record visibility remains with the resource API.
const menuPages = new Set([
  "/app/approvals", "/app/requests", "/app/selection", "/app/sourcing",
  "/app/employees", "/app/vendors", "/app/settings", "/app/administration/users",
  "/app/administration/organization", "/app/administration/security",
  "/app/administration/festival-themes",
]);

export function InternalPageAccess({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { user, navGroups, resolving } = useInternalNavigation();
  if (!user) return null;
  const can = (permission: string) => userHasPermission(user.permissions, permission);
  let allowed = true;
  if (menuPages.has(path)) {
    allowed = navGroups.some(group => group.items.some(item => item.url === path));
    if (!allowed && resolving && (path === "/app/vendors" || path === "/app/approvals")) return null;
  } else if (path === "/app/requests/new") allowed = can("REQUISITION_CREATE");
  else if (path === "/app/employees/new") allowed = can("EMPLOYEE_CREATE");
  else if (path.startsWith("/app/administration/organization/")) allowed = can("ORG.VIEW");
  else if (path.startsWith("/app/administration/users/")) allowed = can("USER.VIEW");
  else if (path.startsWith("/app/vendors/documents/")) allowed = can("VENDOR_DOCUMENT_REVIEW");
  else if (path === "/app/vendors/new") allowed = can("VENDOR_MANAGE");
  else if (path.startsWith("/app/vendors/")) allowed = can("VENDOR_VIEW");
  else if (path.startsWith("/app/settings/")) {
    const section = path.split("/")[3];
    if (["approvals", "requisitions", "sourcing", "document-types"].includes(section)) {
      allowed = settingsGroups(user).some(group =>
        group.cards.some(card => card.path.split("?")[0] === section && card.show));
    }
  }
  return allowed ? children : <h1 className="p-4 text-xl font-semibold">You don’t have access to this page.</h1>;
}
