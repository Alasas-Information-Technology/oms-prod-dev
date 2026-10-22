/**
 * In-App Notification Hook
 *
 * Spec: docs/APPROVAL-ENGINE-DESIGN.md (§9.1, §13)
 * Polls unread count every 30 seconds and on window focus.
 * Supports loading notifications, marking as read, and marking all read.
 */

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  InAppNotification,
} from "./types";
import {
  getNotificationCount,
  getNotifications,
  markAsRead,
  markAllAsRead,
} from "./api";

export function useNotifications() {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isListLoading, setIsListLoading] = useState<boolean>(false);
  const mountedRef = useRef(true);

  const fetchCount = useCallback(async () => {
    try {
      const res = await getNotificationCount();
      if (mountedRef.current && typeof res?.unreadCount === "number") {
        setUnreadCount(res.unreadCount);
      }
    } catch {
      // Graceful silence on network hiccups
    }
  }, []);

  const fetchList = useCallback(async () => {
    setIsListLoading(true);
    try {
      const res = await getNotifications({ page: 1, pageSize: 20 });
      if (mountedRef.current && res?.items) {
        setNotifications(res.items);
      }
    } catch {
      // Graceful silence
    } finally {
      if (mountedRef.current) {
        setIsListLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchCount();

    // 1. Poll every 30 seconds
    const interval = setInterval(() => {
      fetchCount();
    }, 30000);

    // 2. Refresh on window focus
    const handleFocus = () => {
      fetchCount();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      mountedRef.current = false;
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchCount]);

  const handleMarkRead = useCallback(async (id: string) => {
    try {
      await markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (e) {
      console.error("Failed to mark notification as read", e);
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    try {
      await markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error("Failed to mark all notifications as read", e);
    }
  }, []);

  return {
    unreadCount,
    notifications,
    isLoading: isListLoading,
    fetchList,
    refetchCount: fetchCount,
    markRead: handleMarkRead,
    markAllRead: handleMarkAllRead,
  };
}
