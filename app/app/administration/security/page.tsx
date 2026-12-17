import { getAuthSession } from "@/app/actions/auth";
import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { userHasPermission, userHasRole } from "@/lib/navigation/internal-nav";
import { SecuritySettingsDashboard } from "./settings/_components/SecuritySettingsDashboard";
import Activity from "./activity/Activity";
import Identity from "./Identity";

export default async function SecurityPage() {
  const user = await getAuthSession();
  if (!user || user === "REFRESH_REQUIRED") return <p role="alert">Sign in to view security.</p>;
  const activity = user.isSuperAdmin || userHasRole(user.roles, ["SYSTEM_ADMIN", "ADMIN"]) || userHasPermission(user.permissions, "SECURITY.VIEW");
  const settings = user.permissions.includes("SECURITY.ADMIN") || user.permissions.includes("*");
  const identity = userHasPermission(user.permissions, "IDENTITY_INTEGRITY_VIEW");
  return <ModuleTabs label="Security" tabs={[
    { id: "activity", label: "Activity", allowed: activity, content: activity && <Activity /> },
    { id: "settings", label: "Settings", allowed: settings, content: settings && <SecuritySettingsDashboard /> },
    { id: "identity", label: "Identity health", allowed: identity, content: identity && <Identity /> },
  ]} />;
}
