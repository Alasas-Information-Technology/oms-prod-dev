export type VendorLang = "en" | "ar";

export type VendorTone = "danger" | "warning" | "info" | "success" | "neutral";

export interface VendorTarget {
  type: "TENDER" | "TENDER_CVS" | "CV" | "COMPANY_DOCUMENT" | "NOTIFICATIONS";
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
  kind: "TENDER_ANSWER" | "CV_DRAFTS" | "TENDER_DEADLINE" | "COMPANY_DOCUMENT";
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
  roleText?: string | null;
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

export type VendorCompanyDocumentItem = VendorCompanyDocument;
export type VendorUserItem = VendorAccountUser;
export type VendorUsersResponse = VendorAccountUsersResponse;

export interface VendorCompanyResponse {
  company: {
    accreditationText: string;
    name: string;
    tradeLicenceNo: string | null;
    tradeLicenceExpiry: string | null;
    tradeLicenceExpiryText: string | null;
    trn: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    contacts: { name: string; role: string | null; phone: string | null; email: string | null }[];
  };
  changeText: string;
}

export type VendorDocumentFileType = "PDF" | "JPEG" | "PNG";

export interface VendorCompanyDocument {
  requirementId: string;
  code: string;
  name: string;
  description: string | null;
  mandatory: boolean;
  noLongerRequired: boolean;
  state: "MISSING" | "WAITING_FOR_HR" | "ACCEPTED" | "REJECTED" | "EXPIRING" | "EXPIRED";
  stateText: string;
  tone: VendorTone;
  expiryDate: string | null;
  expiryText: string | null;
  note: string | null;
  latest: {
    documentId: string;
    version: number;
    fileName: string;
    uploadedAt: string;
    uploadedText: string;
    uploadedByName: string | null;
    reviewState: "PENDING_REVIEW" | "ACCEPTED" | "REJECTED";
    rejectReason: string | null;
  } | null;
  canUpload: boolean;
  rules: {
    expiryRule: "REQUIRED" | "OPTIONAL" | "NONE";
    issueDate: "OPTIONAL" | "NONE";
    documentNumber: "OPTIONAL" | "NONE";
    fileTypes: VendorDocumentFileType[];
    maxSizeMb: number;
    hrCheck: boolean;
  };
}

export interface VendorCompanyDocumentsResponse {
  summaryText: string;
  items: VendorCompanyDocument[];
}

export interface VendorDocumentUpload {
  documentNumber?: string;
  issueDate?: string;
  expiryDate?: string;
}

export interface VendorAccountUser {
  userId: string;
  displayName: string;
  isVendorAdmin: boolean;
  status: "ACTIVE" | "INVITED" | "INACTIVE";
  statusText: string;
  lastSignInText: string | null;
  isYou: boolean;
}

export interface VendorAccountUsersResponse {
  items: VendorAccountUser[];
  canManage: boolean;
}

export interface VendorUserCreate {
  displayName: string;
  email: string;
  isVendorAdmin: boolean;
}

export interface VendorUserUpdate {
  isVendorAdmin?: boolean;
  isActive?: boolean;
}

export interface VendorAccountError {
  code?: string;
  message?: string;
  details?: {
    reason?: "TYPE" | "SIZE" | "CONTENT" | "ENCRYPTED";
    errors?: { field: string; code: string; message: string }[];
  };
}

export interface VendorRecord {
  vendorId: string;
  name: string;
  code: string;
  active: boolean;
  accreditationText: string;
  accreditationReason: string;
  licenceExpiryText: string;
  documentsText: string;
  usersText: string;
  departmentsText: string;
  warningText?: string;
  canManage: boolean;
  rowVersion: string;
  licenceSource: "MANUAL" | "DOCUMENT";
  contactEmail: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
  trn?: string;
  oracleSupplierNumber?: string;
  diezContactUserId?: string;
  diezContact?: { displayName: string };
  tradeLicenseNo?: string;
  tradeLicenseExpiry?: string;
}

export interface VendorChange {
  displayName: string | null;
  atText: string;
  fieldText: string;
  oldValue: string | null;
  newValue: string | null;
  reason: string;
}

export interface ManagedUser {
 userId:string;
 displayName:string;
 isAdmin:boolean;
 status:"INVITED"|"MUST_CHANGE_PASSWORD"|"ACTIVE"|"LOCKED"|"INACTIVE";
 statusText:string;
 lastSignInText:string;
}
export interface ManagedDocument extends VendorCompanyDocument {
 versions:{documentId:string;versionText:string;fileName:string}[];
}
export interface PasswordRule {
 text:string;
 pattern:string;
}
