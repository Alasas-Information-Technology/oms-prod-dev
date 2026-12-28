"use client";

import * as React from "react";
import { notFound } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

/**
 * Every /app/platform route answers 404 (not 403) to anyone without
 * PLATFORM_DASHBOARD_VIEW, so its existence isn't exposed.
 */
export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="p-6 text-sm text-muted-foreground" aria-busy="true">
        Loading platform…
      </div>
    );
  }

  const perms = user?.permissions ?? [];
  const hasPlatformAccess = perms.includes("PLATFORM_DASHBOARD_VIEW");

  if (!hasPlatformAccess) {
    notFound();
  }

  return <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">{children}</div>;
}
