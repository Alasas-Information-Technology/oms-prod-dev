export type VendorLang = "en" | "ar";

export type VendorTone = "danger" | "warning" | "info" | "success" | "neutral";

export interface VendorTarget {
  type: "TENDER" | "CV" | "COMPANY_DOCUMENT" | "NOTIFICATIONS";
  id: string | null;
}

export interface VendorMeResponse {
  user: {
    userId: string;
    displayName: string;
    initials: string;
    isVendorAdmin: boolean;
    language: VendorLang | null;
    emailNotifications: boolean;
  };
  vendor: {
    vendorId: string;
    name: string;
    initials: string;
  };
  modules: {
    home: boolean;
    tenders: boolean;
    awarded: boolean;
    people: boolean;
    invoices: boolean;
  };
  permissions: string[];
  unreadNotifications: number;
}

export interface NeedsYouItem {
  id: string;
  kind: "TENDER_ANSWER" | "TENDER_DEADLINE" | "COMPANY_DOCUMENT";
  title: string;
  detail: string;
  timeText: string;
  tone: VendorTone;
  action: {
    label: string;
    target: VendorTarget;
  };
}

export interface OpenTenderCard {
  invitationId: string;
  requestNo: string;
  designation: string;
  deadlineText: string;
  timeText: string;
  tone: VendorTone;
  cvActive: number;
  cvLimit: number;
}

export interface VendorHomeResponse {
  greeting: string;
  needsYou: {
    items: NeedsYouItem[];
    total: number;
  };
  openTenders: OpenTenderCard[];
  latestPayment: null | Record<string, unknown>;
}

export interface VendorNeedsYouResponse {
  items: NeedsYouItem[];
  total: number;
}

export interface VendorNotificationItem {
  notificationId: string;
  title: string;
  body: string | null;
  createdAt: string;
  createdText: string;
  isRead: boolean;
  target: VendorTarget;
}

export interface VendorNotificationsResponse {
  items: VendorNotificationItem[];
  unread: number;
  total: number;
}

export interface VendorHelpResponse {
  email: string | null;
  phone: string | null;
  hoursText: string | null;
}
