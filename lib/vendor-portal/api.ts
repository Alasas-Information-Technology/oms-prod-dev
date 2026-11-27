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

export const TONE_CHIP_CLASSES: Record<VendorTone, string> = {
  danger: "bg-[#F3D9D4] text-[#8A2A22] border-transparent",
  warning: "bg-[#F6E7C3] text-[#6B4400] border-transparent",
  info: "bg-[#DCE7EF] text-[#27506D] border-transparent",
  success: "bg-[#DCEBDD] text-[#1F5C31] border-transparent",
  neutral: "bg-[#E9E9E8] text-[#595D6B] border-transparent",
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
