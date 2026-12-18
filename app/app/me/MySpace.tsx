"use client";

import { useAuth } from "@/context/AuthContext";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { usePathname, useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

export default function MySpace({ children }: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const path = usePathname();
  const { user, isLoading } = useAuth();
  if (isLoading || !user) return null;
  const audience = user.audience;
  const profile = !!user.employeeId && userHasPermission(user.permissions, "SELF_PROFILE_VIEW");
  const tabs = [
    { href: "/app/me", label: "Profile", visible: profile },
    { href: "/app/me/leave", label: "Leave", visible: !!audience },
    { href: "/app/me/attendance", label: "Attendance", visible: !!audience },
    { href: "/app/me/work-reports", label: "Work reports", visible: audience === "OUTSOURCED" },
    { href: "/app/me/security", label: "Security", visible: true },
  ].filter(tab => tab.visible);
  const current = tabs.find(tab => tab.href === path);
  return (
    <div className="min-w-0 space-y-3 px-4 py-5 sm:px-6">
      <PageBarBreadcrumbs crumbs={[{ label: "My space", isCurrent: true }]} />
      <h1 className="text-2xl font-semibold">My space</h1>
      <Tabs activationMode="manual" value={path} onValueChange={href => router.push(href)}>
        <TabsList aria-label="My space">
          {tabs.map(tab => <TabsTrigger key={tab.href} value={tab.href} className="min-h-11 shrink-0">{tab.label}</TabsTrigger>)}
        </TabsList>
        {tabs.map(tab => (
          <TabsContent key={tab.href} value={tab.href} className="min-w-0">
            {tab.href === path && children}
          </TabsContent>
        ))}
        {!current &&
          <p role="alert">This section is unavailable for your account.</p>}
      </Tabs>
    </div>
  );
}
