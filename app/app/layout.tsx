import { InternalPageAccess } from "@/components/ui/layouts/InternalPageAccess";
import { InternalSidebar } from "@/components/ui/layouts/InternalSidebar";
import { InternalHeader } from "@/components/ui/layouts/InternalHeader";
import { PageBarProvider } from "@/components/ui/layouts/page-bar-context";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSurfaceInset } from "@/components/ui/layouts/AppSurfaceInset";
import { SIDEBAR_COOKIE_NAME } from "@/lib/navigation/sidebar-preference";
import { LayoutGroup } from "motion/react";
import type { Metadata } from "next";
import { cookies } from "next/headers";

export const metadata: Metadata = {
  title: {
    template: "%s | RASIKH - DIEZ OMS",
    default: "Dashboard | RASIKH - DIEZ OMS",
  },
  description: "Enterprise Outsource Management Portal for Dubai Integrated Economic Zones Authority.",
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const sidebarPreference = (await cookies()).get(SIDEBAR_COOKIE_NAME)?.value;

  return (
    <SidebarProvider
      defaultOpen={sidebarPreference !== "false"}
      style={
        {
          "--sidebar-width": "256px",
          "--sidebar-width-icon": "80px",
        } as React.CSSProperties
      }
    >
      <PageBarProvider>
        <LayoutGroup id="main-layout">
          {/* Shell container: h-screen, scroll-locked */}
          <div className="h-screen flex flex-col overflow-hidden w-full print:h-auto print:overflow-visible">

            {/* Sidebar + Content Column */}
            <div className="flex flex-1 min-h-0 overflow-hidden w-full print:overflow-visible">
              <InternalSidebar />

              <AppSurfaceInset>
                {/* Global app bar with integrated breadcrumbs and search */}
                <InternalHeader />

                {/* Content: THE ONLY scroll container (Part 7 & 8) */}
                <div
                  id="main-content"
                  tabIndex={-1}
                  className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden focus:outline-none print:overflow-visible bg-background"
                >
                  <InternalPageAccess>{children}</InternalPageAccess>
                </div>
              </AppSurfaceInset>
            </div>
          </div>
        </LayoutGroup>
      </PageBarProvider>
    </SidebarProvider>
  );
}
