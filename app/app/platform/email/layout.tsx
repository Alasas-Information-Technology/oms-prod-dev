"use client";

import * as React from "react";
import Link from "next/link";
import { notFound, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const EMAIL_TABS = [
  { href: "/app/platform/email", label: "Overview" },
  { href: "/app/platform/email/templates", label: "Templates" },
  { href: "/app/platform/email/layouts", label: "Layouts" },
  { href: "/app/platform/email/assets", label: "Assets" },
  { href: "/app/platform/email/senders", label: "Senders" },
  { href: "/app/platform/email/broadcasts", label: "Broadcasts" },
  { href: "/app/platform/email/log", label: "Delivery log" },
  { href: "/app/platform/email/settings", label: "Settings" },
];

export default function PlatformEmailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  if (isLoading) {
    return (
      <div className="p-6 text-sm text-muted-foreground" aria-busy="true">
        Loading email studio…
      </div>
    );
  }

  const perms = user?.permissions ?? [];
  if (!perms.includes("PLATFORM_EMAIL_MANAGE")) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Email studio
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage senders, layouts, templates, assets, and delivery logs.
          </p>
        </div>
        <Link
          href="/app/emails"
          className="inline-flex min-h-11 items-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Open the HR view
        </Link>
      </div>

      <nav aria-label="Email studio sections" className="flex flex-wrap gap-2 border-b border-border pb-3">
        {EMAIL_TABS.map((tab) => {
          const active =
            tab.href === "/app/platform/email"
              ? pathname === tab.href
              : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/60 text-foreground hover:bg-muted"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {children}
    </div>
  );
}
