"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getVendorNotifications,
  markAllVendorNotificationsRead,
  markVendorNotificationRead,
  targetToRoute,
} from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorNotificationItem } from "@/lib/vendor-portal/types";
import { cn } from "@/lib/utils";

export default function VendorNotificationsPage() {
  const { lang, t, setUnreadCount } = useVendorPortal();
  const router = useRouter();
  const [items, setItems] = React.useState<VendorNotificationItem[]>([]);
  const [unread, setUnread] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const load = React.useCallback(async (fromEffect = false) => {
    if (!fromEffect) {
      setLoading(true);
      setError(false);
    }
    try {
      const res = await getVendorNotifications(1, lang);
      setItems(res.items);
      setUnread(res.unread);
      setUnreadCount(res.unread);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [lang, setUnreadCount]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load(true));
  }, [load]);

  const handleOpen = async (item: VendorNotificationItem) => {
    if (!item.isRead) {
      try {
        await markVendorNotificationRead(item.notificationId, lang);
        setItems((prev) =>
          prev.map((n) =>
            n.notificationId === item.notificationId ? { ...n, isRead: true } : n,
          ),
        );
        const nextUnread = Math.max(0, unread - 1);
        setUnread(nextUnread);
        setUnreadCount(nextUnread);
      } catch {
        // continue navigation
      }
    }
    const route = targetToRoute(item.target);
    if (route !== "/vendor/notifications") {
      router.push(route);
    }
  };

  const handleMarkAll = async () => {
    await markAllVendorNotificationsRead(lang);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    setUnreadCount(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            href="/vendor"
            aria-label={t("nav.home")}
            className="size-11 rounded-full flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
          >
            <ArrowLeft className="size-5 rtl:rotate-180" />
          </Link>
          <h1 className="text-[22px] font-bold text-[var(--text-primary)]">
            {t("account.notifications")}
          </h1>
        </div>
        {unread > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={handleMarkAll}
            className="min-h-[44px] border-[var(--field-border)] text-[var(--secondary)] font-semibold"
          >
            {t("notif.markAll")}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-[12px]" />
          <Skeleton className="h-20 w-full rounded-[12px]" />
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-base text-[var(--text-primary)]">
            Could not load notifications. Please try again.
          </p>
          <Button
            type="button"
            onClick={() => void load()}
            className="min-h-[44px] bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <p className="text-base text-[var(--text-secondary)]">{t("home.empty")}</p>
          <Button
            asChild
            className="min-h-[48px] bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            <Link href="/vendor">{t("nav.home")}</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <button
              key={item.notificationId}
              type="button"
              onClick={() => void handleOpen(item)}
              className={cn(
                "w-full text-start rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 flex items-start justify-between gap-3 hover:border-[var(--field-border)] transition-colors cursor-pointer",
              )}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  {!item.isRead && (
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-[var(--primary)] shrink-0"
                    />
                  )}
                  <span className="text-base font-semibold text-[var(--text-primary)]">
                    <bdi>{item.title}</bdi>
                  </span>
                </div>
                {item.body && (
                  <p className="text-sm text-[var(--text-secondary)]">
                    <bdi>{item.body}</bdi>
                  </p>
                )}
                <p className="text-xs text-[var(--text-muted)]">{item.createdText}</p>
              </div>
              {!item.isRead && (
                <Badge className="shrink-0 rounded-full bg-[#DCE7EF] text-[#27506D] border-transparent text-xs font-medium">
                  {t("notif.new")}
                </Badge>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
