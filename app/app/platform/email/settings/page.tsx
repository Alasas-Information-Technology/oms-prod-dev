"use client";

import Link from "next/link";

export default function PlatformEmailSettingsPage() {
  return (
    <div className="rounded-lg border border-border bg-card p-6 space-y-3">
      <h2 className="text-base font-semibold text-foreground">Email settings</h2>
      <p className="text-sm text-muted-foreground">
        Configure the non-production test allowlist (<code>mail.test_allowlist</code>, default <code>.test</code>)
        and delivery log retention (<code>retention.mail_log_days</code>, default <code>180</code> days) in Platform Settings.
      </p>
      <Link
        href="/app/platform/settings"
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        Open platform settings
      </Link>
    </div>
  );
}
