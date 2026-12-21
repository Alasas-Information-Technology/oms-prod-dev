"use client";

import { useAuth } from "@/context/AuthContext";
import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { securityActivity, userHasPermission } from "@/lib/navigation/internal-nav";
import { SecuritySettingsDashboard } from "./settings/_components/SecuritySettingsDashboard";
import Activity from "./activity/Activity";
import Identity from "./Identity";

export default function SecurityPage() {
  const { user } = useAuth();
  if (!user) return null;
  const activity = securityActivity.some(code => userHasPermission(user.permissions, code));
  const settings = userHasPermission(user.permissions, "SECURITY.ADMIN");
  const identity = userHasPermission(user.permissions, "IDENTITY_INTEGRITY_VIEW");
  return <ModuleTabs label="Security" tabs={[
    { id: "activity", label: "Activity", allowed: activity, content: activity && <Activity /> },
    { id: "settings", label: "Settings", allowed: settings, content: settings && <SecuritySettingsDashboard /> },
    { id: "identity", label: "Identity health", allowed: identity, content: identity && <Identity /> },
  ]} />;
}
