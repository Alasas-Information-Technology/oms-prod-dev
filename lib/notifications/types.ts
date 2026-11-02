/**
 * In-App Notification Types
 *
 * Spec: docs/APPROVAL-ENGINE-DESIGN.md (§9.1)
 */

export interface InAppNotification {
  notificationId: string;
  userId: string;
  topic: string;
  title: string;
  body?: string | null;
  link?: string | null;
  subjectTypeCode?: string | null;
  subjectId?: string | null;
  isRead: boolean;
  createdAt: string;
  readAt?: string | null;
}

export interface NotificationCountResponse {
  unreadCount: number;
}

export interface NotificationListResponse {
  items: InAppNotification[];
  page: number;
  pageSize: number;
  total: number;
}
