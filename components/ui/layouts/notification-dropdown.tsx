"use client";

import { useState, useEffect } from "react";
import { Icon } from "@iconify/react";
import { shellIcons } from "./internal-shell-icons";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Bell,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Info,
  Check,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useNotifications } from "@/lib/notifications";
import { cn } from "@/lib/utils";

function formatRelativeTime(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return dateStr;
  }
}

function getNotificationIcon(topic?: string) {
  if (!topic) return <Info className="h-4 w-4 text-blue-500" />;
  if (topic.includes("completed") || topic.includes("approved")) {
    return <CheckCircle className="h-4 w-4 text-emerald-500" />;
  }
  if (topic.includes("escalated") || topic.includes("reminder") || topic.includes("sent_back")) {
    return <AlertTriangle className="h-4 w-4 text-amber-500" />;
  }
  if (topic.includes("rejected") || topic.includes("expired")) {
    return <AlertCircle className="h-4 w-4 text-rose-500" />;
  }
  return <Bell className="h-4 w-4 text-primary" />;
}

export default function NotificationDropdown({ onNavigate }: { onNavigate?: () => void } = {}) {
  const [open, setOpen] = useState(false);
  const {
    unreadCount,
    notifications,
    isLoading,
    fetchList,
    markRead,
    markAllRead,
  } = useNotifications();

  useEffect(() => {
    if (open) {
      fetchList();
    }
  }, [open, fetchList]);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative min-w-[44px] min-h-[44px] w-11 h-11 p-0 text-muted-foreground hover:text-card-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
        >
          <Icon icon={shellIcons.bell} className="size-5!" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-secondary-foreground dark:text-primary-foreground text-[10px] font-bold flex items-center justify-center ring-2 ring-card leading-none"
              data-testid="unread-badge"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-96 max-w-[calc(100vw-1rem)] sm:w-[420px] p-0 rounded-lg overflow-hidden shadow-2xl border border-border bg-popover text-popover-foreground z-50"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/80 bg-muted/40">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm">Notifications</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 text-xs font-semibold rounded-full bg-secondary/20 text-secondary-foreground">
                {unreadCount} new
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllRead()}
              className="min-h-[44px] px-2 flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors cursor-pointer rounded"
            >
              <Check className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        {/* List of notifications */}
        <div className="max-h-[380px] overflow-y-auto divide-y divide-border/60">
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-xs">Loading notifications...</span>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3 text-muted-foreground">
                <Bell className="h-6 w-6 opacity-60" />
              </div>
              <p className="text-sm font-semibold text-foreground">You&apos;re all caught up!</p>
              <p className="text-xs text-muted-foreground mt-1">
                No new notifications waiting for you.
              </p>
            </div>
          ) : (
            notifications.map((n) => {
              const icon = getNotificationIcon(n.topic);
              const relativeTime = formatRelativeTime(n.createdAt);

              const content = (
                <div
                  className={cn(
                    "flex items-start gap-3 p-3.5 transition-colors group relative",
                    !n.isRead
                      ? "bg-primary/5 hover:bg-primary/10"
                      : "hover:bg-muted/40",
                  )}
                >
                  <div className="mt-0.5 shrink-0 rounded-full p-1.5 bg-muted">
                    {icon}
                  </div>

                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center gap-1.5">
                      <p
                        className={cn(
                          "text-xs leading-snug truncate",
                          !n.isRead ? "font-semibold text-foreground" : "font-medium text-foreground/80",
                        )}
                      >
                        {n.title}
                      </p>
                      {!n.isRead && (
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0" />
                      )}
                    </div>

                    {n.body && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {n.body}
                      </p>
                    )}

                    <div className="flex items-center gap-2 mt-1.5 text-[11px] text-muted-foreground/70">
                      <span>{relativeTime}</span>
                      {n.link && (
                        <span className="inline-flex items-center gap-0.5 text-primary group-hover:underline">
                          View details <ExternalLink className="h-2.5 w-2.5 ml-0.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Mark as read action */}
                  {!n.isRead && (
                    <button
                      type="button"
                      title="Mark as read"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        markRead(n.notificationId);
                      }}
                      className="min-w-[44px] min-h-[44px] absolute top-1 right-1 flex items-center justify-center text-muted-foreground hover:text-foreground rounded p-1 cursor-pointer transition-colors"
                      aria-label="Mark notification as read"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );

              if (n.link) {
                return (
                  <Link
                    key={n.notificationId}
                    href={n.link}
                    onNavigate={onNavigate}
                    onClick={() => {
                      if (!n.isRead) {
                        markRead(n.notificationId);
                      }
                      setOpen(false);
                    }}
                    className="block focus:outline-none focus-visible:bg-muted/50"
                  >
                    {content}
                  </Link>
                );
              }

              return (
                <div key={n.notificationId} tabIndex={0}>
                  {content}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-2.5 border-t border-border/80 bg-muted/20 text-center">
          <Link
            href="/app/approvals"
            onNavigate={onNavigate}
            onClick={() => setOpen(false)}
            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors inline-flex items-center gap-1 min-h-[44px] px-3 py-2"
          >
            Go to Approvals Inbox →
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
