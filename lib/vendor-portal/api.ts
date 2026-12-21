import api from "@/lib/api/axios";
import type {
  VendorCompanyDocumentItem,
  VendorCompanyDocumentsResponse,
  VendorCompanyResponse,
  VendorHelpResponse,
  VendorHomeResponse,
  VendorLang,
  VendorMeResponse,
  VendorNeedsYouResponse,
  VendorNotificationsResponse,
  VendorTarget,
  VendorTone,
  VendorUserItem,
  VendorUsersResponse,
} from "./types";

let activeLang: VendorLang = "en";

export function setVendorRequestLang(lang: VendorLang) {
  activeLang = lang;
}

export function getVendorRequestLang(): VendorLang {
  return activeLang;
}

export function vendorHeaders(lang: VendorLang = activeLang) {
  return { "Accept-Language": lang };
}

export function targetToRoute(target: VendorTarget): string {
  switch (target.type) {
    case "TENDER":
      return target.id ? `/vendor/tenders/${target.id}` : "/vendor/tenders";
    case "TENDER_CVS":
      return target.id ? `/vendor/tenders/${target.id}/cv` : "/vendor/tenders";
    case "CV":
      return "/vendor/tenders/cvs";
    case "COMPANY_DOCUMENT":
      return target.id
        ? `/vendor/account/documents/${target.id}`
        : "/vendor/account/documents";
    case "NOTIFICATIONS":
    default:
      return "/vendor/notifications";
  }
}

export const VENDOR_STATUS_TEXT: Record<VendorTone, string> = {
  danger: "text-red-800 dark:text-red-300",
  warning: "text-amber-900 dark:text-amber-300",
  info: "text-sky-800 dark:text-sky-300",
  success: "text-emerald-800 dark:text-emerald-300",
  neutral: "text-muted-foreground",
};

export async function getVendorMe(lang?: VendorLang): Promise<VendorMeResponse> {
  const { data } = await api.get<VendorMeResponse>("/vendor/portal/me", {
    headers: vendorHeaders(lang),
  });
  return data;
}

export async function updateVendorPreferences(
  body: { language?: VendorLang; emailNotifications?: boolean },
  lang?: VendorLang,
): Promise<VendorMeResponse> {
  const { data } = await api.put<VendorMeResponse>(
    "/vendor/portal/me/preferences",
    body,
    { headers: vendorHeaders(lang ?? body.language) },
  );
  return data;
}

export async function getVendorHome(lang?: VendorLang): Promise<VendorHomeResponse> {
  const { data } = await api.get<VendorHomeResponse>("/vendor/portal/home", {
    headers: vendorHeaders(lang),
  });
  return data;
}

export async function getVendorNeedsYou(lang?: VendorLang): Promise<VendorNeedsYouResponse> {
  const { data } = await api.get<VendorNeedsYouResponse>("/vendor/portal/needs-you", {
    headers: vendorHeaders(lang),
  });
  return data;
}

export async function getVendorNotifications(
  page: number = 1,
  lang?: VendorLang,
): Promise<VendorNotificationsResponse> {
  const { data } = await api.get<VendorNotificationsResponse>(
    `/vendor/portal/notifications?page=${page}`,
    { headers: vendorHeaders(lang) },
  );
  return data;
}

export async function markVendorNotificationRead(
  notificationId: string,
  lang?: VendorLang,
): Promise<void> {
  await api.post(
    `/vendor/portal/notifications/${notificationId}/read`,
    {},
    { headers: vendorHeaders(lang) },
  );
}

export async function markAllVendorNotificationsRead(lang?: VendorLang): Promise<void> {
  await api.post(
    "/vendor/portal/notifications/read-all",
    {},
    { headers: vendorHeaders(lang) },
  );
}

export async function getVendorHelp(lang?: VendorLang): Promise<VendorHelpResponse> {
  const { data } = await api.get<VendorHelpResponse>("/vendor/portal/help", {
    headers: vendorHeaders(lang),
  });
  return data;
}

export async function getVendorCompany(lang?: VendorLang): Promise<VendorCompanyResponse> {
  const { data } = await api.get<VendorCompanyResponse>("/vendor/account/company", {
    headers: vendorHeaders(lang),
  });
  return data;
}

export async function getVendorCompanyDocuments(
  lang?: VendorLang,
): Promise<VendorCompanyDocumentsResponse> {
  const { data } = await api.get<VendorCompanyDocumentsResponse>(
    "/vendor/account/documents",
    { headers: vendorHeaders(lang) },
  );
  return data;
}

export async function uploadVendorCompanyDocument(
  requirementId: string,
  formData: FormData,
  lang?: VendorLang,
): Promise<VendorCompanyDocumentItem> {
  const { data } = await api.post<VendorCompanyDocumentItem>(
    `/vendor/account/documents/${requirementId}`,
    formData,
    {
      headers: {
        ...vendorHeaders(lang),
        "Content-Type": "multipart/form-data",
      },
    },
  );
  return data;
}

export async function getVendorUsers(lang?: VendorLang): Promise<VendorUsersResponse> {
  const { data } = await api.get<VendorUsersResponse>("/vendor/account/users", {
    headers: vendorHeaders(lang),
  });
  return data;
}

export async function createVendorUser(
  payload: { displayName: string; email: string; isVendorAdmin: boolean },
  lang?: VendorLang,
): Promise<VendorUserItem> {
  const { data } = await api.post<VendorUserItem>("/vendor/account/users", payload, {
    headers: vendorHeaders(lang),
  });
  return data;
}

export async function updateVendorUser(
  userId: string,
  payload: { isVendorAdmin?: boolean; isActive?: boolean },
  lang?: VendorLang,
): Promise<VendorUserItem> {
  const { data } = await api.put<VendorUserItem>(
    `/vendor/account/users/${userId}`,
    payload,
    { headers: vendorHeaders(lang) },
  );
  return data;
}

export async function logoutVendor(): Promise<void> {
  await api.post("/auth/logout");
}

export function companyUpload(file:File,item:import("./types").VendorCompanyDocument,documentNumber:string,issueDate:string,expiryDate:string){
      const formData = new FormData();
      formData.append("file", file);
      const payload: Record<string, string> = {};
      if (item.rules.documentNumber !== "NONE" && documentNumber.trim()) {
        payload.documentNumber = documentNumber.trim();
      }
      if (item.rules.issueDate !== "NONE" && issueDate) {
        payload.issueDate = issueDate;
      }
      if (item.rules.expiryRule !== "NONE" && expiryDate) {
        payload.expiryDate = expiryDate;
      }
      formData.append("data", JSON.stringify(payload));

  return formData;
}
