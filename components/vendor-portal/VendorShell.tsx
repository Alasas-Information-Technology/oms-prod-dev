"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, Building2, ChevronDown, CircleHelp, ClipboardList, FileCheck2, Files,
  LayoutDashboard, LogOut, Menu, Receipt, Settings2, Users, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { logoutVendor } from "@/lib/vendor-portal/api";

interface VendorLink {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
}

type VendorNavGroup = { label: string; links: VendorLink[] };

function VendorWordmark() {
  const { t } = useVendorPortal();

  return (
    <Link href="/vendor" className="inline-flex min-w-0 items-center gap-2.5" aria-label={t("app.portal")}>
      <Image src="/logos/DIEZ_Logo_color.svg" alt="DIEZ" width={92} height={24} className="h-5 w-auto shrink-0" />
      <span className="truncate text-sm font-semibold">{t("app.portal")}</span>
    </Link>
  );
}

function VendorCopyright() {
  const { t } = useVendorPortal();
  const year = new Date().getFullYear();

  return (
    <footer className="shrink-0 px-6 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] text-xs leading-relaxed text-white/70">
      {t("app.copyright", { year: String(year) })}
    </footer>
  );
}

function VendorNavigation({ groups, onNavigate }: {
  groups: VendorNavGroup[];
  onNavigate?: () => void;
}) {
  const { t } = useVendorPortal();

  return (
    <nav aria-label={t("nav.primary")} className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5">
      {groups.filter(group => group.links.length > 0).map(({ label, links }) => (
        <div key={label}>
          <h2 className="mb-1.5 flex items-center gap-3 px-3 text-xs font-medium text-white/70 after:h-px after:flex-1 after:bg-white/15 after:content-['']">{label}</h2>
          <ul className="space-y-0.5">
            {links.map(link => (
              <li key={link.href}>
                <Link href={link.href} onClick={onNavigate} aria-current={link.active ? "page" : undefined}
                  className={cn(
                    "flex min-h-9 items-center gap-2.5 rounded-md px-3 py-1.5 text-sm motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    link.active ? "bg-primary/15 font-semibold text-white" : "text-white/85 hover:bg-white/10 hover:text-white",
                  )}>
                  <link.icon aria-hidden="true" strokeWidth={1.75} className={cn("size-4 shrink-0", link.active ? "text-primary" : "text-white/65")} />
                  <span className="min-w-0 flex-1">{link.label}</span>
                  {link.active && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" />}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function VendorAccountPopover() {
  const { me, lang, t, setLanguage } = useVendorPortal();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await logoutVendor();
    } catch {
      // Keep the sign-in screen reachable if the session has already expired.
    } finally {
      setOpen(false);
      router.push("/login");
      setSigningOut(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="sm" aria-label={t("account.menu")}
          title={t("account.menu")}
          className="h-9 min-w-9 max-w-48 gap-1.5 px-2 text-foreground sm:max-w-64">
          <bdi className="truncate"><span className="sm:hidden">{me?.vendor.initials || t("account.menu")}</span><span className="hidden sm:inline">{me?.user.displayName || t("account.menu")}</span></bdi>
          <ChevronDown aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} aria-label={t("account.menu")}
        className="max-h-(--radix-popover-content-available-height) w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border-border bg-popover p-3 backdrop-blur-none motion-reduce:animate-none">
        {me && (
          <div className="border-b border-border px-2 pb-3">
            <bdi className="block break-words text-sm font-semibold">{me.user.displayName}</bdi>
            <bdi className="mt-0.5 block break-words text-xs text-muted-foreground">{me.vendor.name}</bdi>
          </div>
        )}
        <Button asChild variant="ghost" size="sm" className="mt-2 w-full justify-start">
          <Link onClick={() => setOpen(false)} href="/vendor/account/preferences"><Settings2 aria-hidden="true" />{t("account.preferences")}</Link>
        </Button>
        <fieldset className="mt-2 px-2">
          <legend className="mb-1 text-xs text-muted-foreground">{t("account.language")}</legend>
          <div className="flex flex-wrap gap-1">
            {(["en", "ar"] as const).map(language => (
              <Button key={language} type="button" variant={lang === language ? "secondary" : "ghost"} size="sm"
                lang={language} aria-pressed={lang === language} onClick={() => { void setLanguage(language); setOpen(false); }}>
                {language === "en" ? "English" : "العربية"}
              </Button>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 border-t border-border pt-2">
          <Button type="button" variant="ghost" size="sm" disabled={signingOut} className="w-full justify-start" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" className="rtl:rotate-180" />{t("account.signOut")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function VendorTopBar({ section, groups }: { section?: string; groups: VendorNavGroup[] }) {
  const { me, lang, t } = useVendorPortal();
  const [navigationOpen, setNavigationOpen] = React.useState(false);
  const unread = me?.unreadNotifications ?? 0;

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-3 lg:ms-(--vendor-rail-width) lg:px-7">
      <Sheet open={navigationOpen} onOpenChange={setNavigationOpen}>
        <SheetTrigger asChild>
          <Button type="button" variant="ghost" size="sm" aria-label={t("nav.open")} className="size-9 px-0 lg:hidden">
            <Menu aria-hidden="true" />
          </Button>
        </SheetTrigger>
        <SheetContent side={lang === "ar" ? "right" : "left"}
          className="vendor-nav-surface w-72 max-w-[calc(100vw-2rem)] gap-0 border-none bg-[var(--vendor-rail)] text-white [&>button]:bg-transparent! [&>button]:text-white rtl:[&>button]:right-auto rtl:[&>button]:left-4">
          <SheetHeader className="shrink-0 border-b border-white/15 pe-14 text-start">
            <SheetTitle className="text-white">{t("app.portal")}</SheetTitle>
            <SheetDescription className="sr-only">{t("nav.primary")}</SheetDescription>
          </SheetHeader>
          <VendorNavigation groups={groups} onNavigate={() => setNavigationOpen(false)} />
          <VendorCopyright />
        </SheetContent>
      </Sheet>
      <div className="min-w-0 lg:hidden"><VendorWordmark /></div>
      <div className="hidden truncate text-sm font-semibold lg:block">{section ?? t("app.portal")}</div>
      <div className="ms-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <Link href="/vendor/notifications" aria-label={`${t("account.notifications")}${unread > 0 ? ` (${unread})` : ""}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
          <Bell aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">{t("account.notifications")}</span>
          {unread > 0 && <span aria-hidden="true" className="text-xs font-semibold tabular-nums text-secondary">{unread > 99 ? "99+" : unread}</span>}
        </Link>
        <VendorAccountPopover />
      </div>
    </header>
  );
}

export function VendorShell({ children }: { children: React.ReactNode }) {
  const { me, t } = useVendorPortal();
  const pathname = usePathname();
  const tabs = [
    { key: "home", href: "/vendor", label: t("nav.home"), icon: LayoutDashboard },
    { key: "tenders", href: "/vendor/tenders", label: t("nav.tenders"), icon: ClipboardList },
    { key: "awarded", href: "/vendor/awarded", label: t("nav.awarded"), icon: FileCheck2 },
    { key: "people", href: "/vendor/people", label: t("nav.people"), icon: Users },
    { key: "invoices", href: "/vendor/invoices", label: t("nav.invoices"), icon: Receipt },
  ] as const;
  const primary = tabs.filter(tab => me?.modules ? me.modules[tab.key] : tab.key === "home" || tab.key === "tenders")
    .map(tab => ({
      ...tab,
      active: tab.key === "home" ? pathname === tab.href || pathname === "/vendor/needs-you" : pathname === tab.href || pathname.startsWith(tab.href + "/"),
    }));
  const company = [
    { href: "/vendor/account/company", label: t("account.company"), icon: Building2 },
    { href: "/vendor/account/documents", label: t("account.documents"), icon: Files },
    { href: "/vendor/account/users", label: t("account.users"), icon: Users },
    { href: "/vendor/help", label: t("account.help"), icon: CircleHelp },
  ].map(link => ({ ...link, active: pathname === link.href || pathname.startsWith(link.href + "/") }));
  const groups = [
    { label: t("nav.work"), links: primary },
    { label: t("nav.company"), links: company },
  ];
  const section = [...primary, ...company].find(link => link.active)?.label
    ?? (pathname === "/vendor/notifications" ? t("account.notifications")
      : pathname === "/vendor/account/preferences" ? t("account.preferences") : undefined);

  return (
    <div data-vendor-portal className="flex min-h-dvh w-full flex-col bg-background text-foreground [--vendor-content-width:112rem] [--vendor-rail-width:14rem] xl:[--vendor-rail-width:15rem]">
      <VendorTopBar section={section} groups={groups} />
      <aside className="vendor-nav-surface fixed inset-y-0 start-0 z-40 hidden w-(--vendor-rail-width) flex-col bg-[var(--vendor-rail)] text-white lg:flex">
        <div className="flex h-14 shrink-0 items-center bg-card px-3 text-foreground"><VendorWordmark /></div>
        <VendorNavigation groups={groups} />
        <VendorCopyright />
      </aside>

      <main id="vendor-main-content" tabIndex={-1} className="min-w-0 flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] focus:outline-none lg:ms-(--vendor-rail-width) lg:pb-0">
        <div className="mx-auto w-full max-w-[720px] px-4 py-5 lg:max-w-(--vendor-content-width) lg:px-7 lg:py-7 xl:px-8 lg:[&_h1]:text-3xl lg:[&_h1]:tracking-tight">
          {children}
        </div>
      </main>

      <nav aria-label={t("app.portal")} className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card px-2 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {primary.map(tab => (
          <Link key={tab.key} href={tab.href} aria-current={tab.active ? "page" : undefined}
            className={cn("flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 border-t-2 px-1 text-center text-xs font-medium",
              tab.active ? "border-secondary font-semibold text-secondary" : "border-transparent text-muted-foreground")}>
            <tab.icon aria-hidden="true" className="size-4" />
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
