"use client";

import * as React from "react";
import Link from "next/link";
import { notFound, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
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
      <div className="w-full min-w-0 space-y-4 p-4 sm:p-6 lg:p-8" aria-busy="true" aria-label="Loading emails">
        <Skeleton className="h-4 w-32" />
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

  const onAnnouncements = pathname.startsWith("/app/emails/announcements");

  return (
    <div className="w-full min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/app/emails" className="hover:text-foreground hover:underline">
            Emails
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-foreground">
            {HR_EMAIL_TABS.find((t) => t.href === activeTab)?.label ?? "All emails"}
          </span>
        </nav>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Emails
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Edit email wording, manage brand styles, and send announcements.
            </p>
          </div>
          {!onAnnouncements && (
            <Button asChild size="md">
              <Link href="/app/emails/announcements">Send announcement</Link>
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} className="gap-0">
        <TabsList
          variant="line"
          aria-label="Email sections"
          className="group/tabs-list border-b-2 border-border"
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
