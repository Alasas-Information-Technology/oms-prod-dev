/**
 * In-App Notification API Client
 *
 * Spec: docs/APPROVAL-ENGINE-DESIGN.md (§9.1)
 */

import axios from "@/lib/api/axios";
import {
  InAppNotification,
  NotificationCountResponse,
  NotificationListResponse,
} from "./types";

export async function getNotifications(params?: {
  unread?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<NotificationListResponse> {
  const query = new URLSearchParams();
  if (params?.unread) query.set("unread", "true");
  if (params?.page) query.set("page", String(params.page));
  if (params?.pageSize) query.set("pageSize", String(params.pageSize));

  const qs = query.toString();
  const response = await axios.get(`/notifications${qs ? `?${qs}` : ""}`);
  return response.data?.data ?? response.data;
}

export async function getNotificationCount(): Promise<NotificationCountResponse> {
  const response = await axios.get("/notifications/count");
  return response.data?.data ?? response.data;
}

export async function markAsRead(id: string): Promise<InAppNotification> {
  const response = await axios.post(`/notifications/${encodeURIComponent(id)}/read`);
  return response.data?.data ?? response.data;
}

export async function markAllAsRead(): Promise<{ updatedCount: number }> {
  const response = await axios.post("/notifications/read-all");
  return response.data?.data ?? response.data;
}
