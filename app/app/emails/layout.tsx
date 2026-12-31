"use client";

import * as React from "react";
import Link from "next/link";
import { notFound, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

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
      <div className="p-6 text-sm text-muted-foreground" aria-busy="true">
        Loading emails…
      </div>
    );
  }

  const perms = user?.permissions ?? [];
  if (!perms.includes("EMAIL_MANAGE")) {
    notFound();
  }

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

      <nav
        aria-label="Email sections"
        className="flex gap-2 overflow-x-auto border-b border-border pb-3"
      >
        {HR_EMAIL_TABS.map((tab) => {
          const active =
            tab.href === "/app/emails"
              ? pathname === tab.href
              : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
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
