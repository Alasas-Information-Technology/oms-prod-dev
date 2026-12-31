"use client";

import * as React from "react";
import Link from "next/link";
import { notFound, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const HR_EMAIL_TABS = [
  { href: "/app/emails", label: "All emails" },
  { href: "/app/emails/brand", label: "Brand styles" },
  { href: "/app/emails/announcements", label: "Announcements" },
  { href: "/app/emails/log", label: "Sent log" },
];

export default function HrEmailsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();

  if (isLoading) {
    return (
      <div className="space-y-4 p-2" aria-busy="true" aria-label="Loading emails">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-80" />
        <Skeleton className="h-10 w-full max-w-xl" />
      </div>
    );
  }

  const perms = user?.permissions ?? [];
  if (!perms.includes("EMAIL_MANAGE")) {
    notFound();
  }

  const activeTab =
    HR_EMAIL_TABS.find((tab) =>
      tab.href === "/app/emails"
        ? pathname === tab.href
        : pathname.startsWith(tab.href),
    )?.href ?? "/app/emails";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Emails
        </h1>
        <p className="text-sm text-muted-foreground">
          Edit email wording, manage brand styles, and send announcements.
        </p>
      </div>

      <Tabs value={activeTab} className="gap-0">
        <TabsList
          variant="line"
          aria-label="Email sections"
          className="group/tabs-list"
        >
          {HR_EMAIL_TABS.map((tab) => {
            const active = activeTab === tab.href;
            return (
              <TabsTrigger key={tab.href} value={tab.href} asChild className="min-h-11 shrink-0">
                <Link href={tab.href} aria-current={active ? "page" : undefined}>
                  {tab.label}
                </Link>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      {children}
    </div>
  );
}
