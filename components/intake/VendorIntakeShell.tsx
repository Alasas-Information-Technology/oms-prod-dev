"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HelpCircle, LogOut, WifiOff } from "lucide-react";
import {
  formatIntakeDateDubai,
  formatRelativeDaysDubai,
  getAppDisplayName,
} from "@/lib/intake/labels";

interface VendorIntakeShellProps {
  token: string;
  roundName?: string | null;
  vendorName?: string | null;
  closesAt?: string | null;
  showSignOut?: boolean;
  children: React.ReactNode;
}

export function VendorIntakeShell({
  token,
  roundName,
  vendorName,
  closesAt,
  showSignOut = true,
  children,
}: VendorIntakeShellProps) {
  const router = useRouter();
  const [helpOpen, setHelpOpen] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const signOut = async () => {
    await fetch("/api/intake/vendor/sign-out", { method: "POST" }).catch(() => {});
    router.push(`/intake/${encodeURIComponent(token)}`);
  };

  const rel = closesAt ? formatRelativeDaysDubai(closesAt) : "";
  const appName = getAppDisplayName();

  return (
    <div className="min-h-screen bg-muted/20 dark:bg-background text-foreground">
      <header className="border-b border-border bg-secondary text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="space-y-0.5">
            <Link
              href={`/intake/${encodeURIComponent(token)}/employees`}
              className="flex items-center gap-2 text-base font-semibold tracking-tight text-white"
            >
              <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-secondary">
                D
              </span>
              <span>Staff details for {appName}</span>
            </Link>
            {(roundName || vendorName || closesAt) && (
              <p className="text-xs text-white/95">
                {roundName ? <>batch <bdi>{roundName}</bdi></> : null}
                {vendorName ? <> · for <bdi>{vendorName}</bdi></> : null}
                {closesAt ? (
                  <>
                    {" "}· Closes {formatIntakeDateDubai(closesAt)}
                    {rel ? ` (${rel})` : ""}
                  </>
                ) : null}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              onClick={() => setHelpOpen((v) => !v)}
            >
              <HelpCircle className="size-4" aria-hidden="true" />
              Help
            </button>
            {showSignOut && (
              <button
                type="button"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={() => void signOut()}
              >
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      {offline && (
        <div role="alert" className="border-b border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-center text-sm text-amber-900 dark:text-amber-200">
          <WifiOff className="me-1.5 inline size-4" aria-hidden="true" />
          You&rsquo;re offline. Changes will save when you&rsquo;re back.
        </div>
      )}

      {helpOpen && (
        <div className="border-b border-border bg-muted/40 px-4 py-3 text-sm">
          <div className="mx-auto max-w-5xl">
            Need help with this intake link? Contact DIEZ HR Operations at{" "}
            <span className="font-medium">hr-support@diez.ae</span> and quote your company name.
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
