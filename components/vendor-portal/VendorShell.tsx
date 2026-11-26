"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  FileCheck2,
  FileText,
  HelpCircle,
  Home,
  Languages,
  LogOut,
  Receipt,
  Settings,
  Users,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { logoutVendor } from "@/lib/vendor-portal/api";

interface NavTab {
  key: "home" | "tenders" | "awarded" | "people" | "invoices";
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  match: (pathname: string) => boolean;
}

export function VendorShell({ children }: { children: React.ReactNode }) {
  const { me, lang, t, setLanguage } = useVendorPortal();
  const pathname = usePathname();
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const modules = me?.modules ?? {
    home: true,
    tenders: true,
    awarded: false,
    people: false,
    invoices: false,
  };

  const tabs: NavTab[] = [
    {
      key: "home",
      href: "/vendor",
      label: t("nav.home"),
      icon: Home,
      match: (p) => p === "/vendor" || p === "/vendor/needs-you",
    },
    {
      key: "tenders",
      href: "/vendor/tenders",
      label: t("nav.tenders"),
      icon: Briefcase,
      match: (p) => p.startsWith("/vendor/tenders"),
    },
    {
      key: "awarded",
      href: "/vendor/awarded",
      label: t("nav.awarded"),
      icon: FileCheck2,
      match: (p) => p.startsWith("/vendor/awarded"),
    },
    {
      key: "people",
      href: "/vendor/people",
      label: t("nav.people"),
      icon: Users,
      match: (p) => p.startsWith("/vendor/people"),
    },
    {
      key: "invoices",
      href: "/vendor/invoices",
      label: t("nav.invoices"),
      icon: Receipt,
      match: (p) => p.startsWith("/vendor/invoices"),
    },
  ];

  const liveTabs = tabs.filter((tab) => modules[tab.key]);

  const handleSignOut = async () => {
    setSheetOpen(false);
    try {
      await logoutVendor();
    } catch {
      // ignore
    }
    router.push("/login");
  };

  const accountLinks = [
    {
      href: "/vendor/account/company",
      label: t("account.company"),
      icon: Building2,
      visible: true,
    },
    {
      href: "/vendor/account/documents",
      label: t("account.documents"),
      icon: FileText,
      visible: true,
    },
    {
      href: "/vendor/account/users",
      label: t("account.users"),
      icon: Users,
      visible: true,
    },
    {
      href: "/vendor/notifications",
      label: t("account.notifications"),
      icon: Bell,
      visible: true,
    },
    {
      href: "/vendor/account/preferences",
      label: t("account.preferences"),
      icon: Settings,
      visible: true,
    },
    {
      href: "/vendor/help",
      label: t("account.help"),
      icon: HelpCircle,
      visible: true,
    },
  ].filter((item) => item.visible);

  const unread = me?.unreadNotifications ?? 0;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col w-full overflow-x-hidden">
      {/* App Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--surface)] border-b border-[var(--border)] flex items-center justify-between px-3 sm:px-5">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label={
            me?.vendor.name
              ? `${me.vendor.initials} — ${me.vendor.name} — ${t("account.company")}`
              : `V — ${t("account.company")}`
          }
          className="size-11 rounded-full bg-[var(--secondary)] text-white text-sm font-semibold flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--secondary)]"
        >
          <span aria-hidden="true">{me?.vendor.initials ?? "V"}</span>
        </button>

        <Link
          href="/vendor"
          className="flex items-center gap-2 min-w-0"
          aria-label={t("app.portal")}
        >
          <Image
            src="/logos/DIEZ_Logo_color.svg"
            alt="DIEZ"
            width={92}
            height={24}
            priority
            className="h-6 w-auto object-contain shrink-0"
          />
          <span className="text-sm font-semibold text-[var(--secondary)] truncate border-s border-[var(--border)] ps-2">
            {t("app.portal")}
          </span>
        </Link>

        <Link
          href="/vendor/notifications"
          aria-label={
            unread > 0
              ? `${unread > 99 ? "99+" : unread} ${t("account.notifications")}`
              : t("account.notifications")
          }
          className="relative size-11 rounded-full flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)] transition-colors shrink-0"
        >
          <Bell className="size-5" aria-hidden="true" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1.5 end-1.5 min-w-4 h-4 px-1 rounded-full bg-[var(--secondary)] text-white text-[11px] font-semibold flex items-center justify-center leading-none"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Link>
      </header>

      {/* Body: Desktop Left/Start Rail + Centered 720px Column */}
      <div className="flex flex-1 min-h-0 w-full">
        <aside
          aria-label={t("app.portal")}
          className="hidden lg:flex lg:flex-col lg:w-56 shrink-0 bg-[var(--surface)] border-e border-[var(--border)] py-4 px-3 gap-1"
        >
          {liveTabs.map((tab) => {
            const active = tab.match(pathname);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "min-h-[44px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--primary-tint)] text-[var(--secondary)] font-semibold"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)]",
                )}
              >
                <Icon className="size-4.5 shrink-0" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </aside>

        <main
          id="vendor-main-content"
          tabIndex={-1}
          className="flex-1 min-w-0 focus:outline-none pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-8"
        >
          <div className="max-w-[720px] w-full mx-auto px-4 py-5">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Bar (< 1024px) */}
      <nav
        aria-label={t("app.portal")}
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface)] border-t border-[var(--border)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-stretch justify-around px-2">
          {liveTabs.map((tab) => {
            const active = tab.match(pathname);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className="min-h-[56px] min-w-[64px] flex-1 flex flex-col items-center justify-center gap-1 py-1.5"
              >
                <span
                  className={cn(
                    "px-4 py-1 rounded-full flex items-center justify-center transition-colors",
                    active
                      ? "bg-[var(--primary-tint)] text-[var(--secondary)]"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <span
                  className={cn(
                    "text-xs font-medium",
                    active
                      ? "text-[var(--secondary)] font-semibold"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Account Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side={lang === "ar" ? "right" : "left"}
          className="w-[320px] sm:max-w-[360px] bg-[var(--surface)] p-0 flex flex-col"
        >
          <SheetHeader className="p-4 border-b border-[var(--border)] text-start">
            <SheetTitle className="text-base font-semibold text-[var(--text-primary)]">
              <bdi>{me?.vendor.name ?? t("app.portal")}</bdi>
            </SheetTitle>
            {me?.user.displayName && (
              <p className="text-xs text-[var(--text-secondary)]">
                <bdi>{me.user.displayName}</bdi>
              </p>
            )}
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1">
            {accountLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSheetOpen(false)}
                  className="min-h-[44px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                >
                  <Icon className="size-4.5 text-[var(--text-secondary)] shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="mt-3 pt-3 border-t border-[var(--border)] px-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] mb-2">
                <Languages className="size-4" />
                <span>{t("account.language")}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={lang === "en" ? "default" : "outline"}
                  onClick={() => {
                    void setLanguage("en");
                    setSheetOpen(false);
                  }}
                  className={cn(
                    "min-h-[44px] text-sm font-semibold",
                    lang === "en"
                      ? "bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)]"
                      : "border-[var(--field-border)] text-[var(--text-primary)]",
                  )}
                >
                  English
                </Button>
                <Button
                  type="button"
                  variant={lang === "ar" ? "default" : "outline"}
                  onClick={() => {
                    void setLanguage("ar");
                    setSheetOpen(false);
                  }}
                  className={cn(
                    "min-h-[44px] text-sm font-semibold",
                    lang === "ar"
                      ? "bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)]"
                      : "border-[var(--field-border)] text-[var(--text-primary)]",
                  )}
                >
                  العربية
                </Button>
              </div>
            </div>
          </div>

          <div className="p-3 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={handleSignOut}
              className="w-full min-h-[44px] justify-start gap-2 border-[var(--field-border)] text-[var(--text-primary)]"
            >
              <LogOut className="size-4" />
              <span>{t("account.signOut")}</span>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
