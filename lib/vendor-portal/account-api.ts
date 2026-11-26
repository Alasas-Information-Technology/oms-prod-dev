import { isAxiosError } from "axios";
import api from "@/lib/api/axios";
import { vendorHeaders } from "./api";
import type {
  VendorAccountError,
  VendorAccountUser,
  VendorAccountUsersResponse,
  VendorCompanyDocument,
  VendorCompanyDocumentsResponse,
  VendorCompanyResponse,
  VendorDocumentUpload,
  VendorLang,
  VendorUserCreate,
  VendorUserUpdate,
} from "./types";

const accountPath = "/vendor/account";

export const vendorAccountApi = {
  async company(lang: VendorLang) {
    const { data } = await api.get<VendorCompanyResponse>(`${accountPath}/company`, { headers: vendorHeaders(lang) });
    return data;
  },
  async documents(lang: VendorLang) {
    const { data } = await api.get<VendorCompanyDocumentsResponse>(`${accountPath}/documents`, { headers: vendorHeaders(lang) });
    return data;
  },
  async upload(requirementId: string, file: File, fields: VendorDocumentUpload, lang: VendorLang) {
    const form = new FormData();
    form.append("file", file);
    form.append("data", JSON.stringify(fields));
    const { data } = await api.post<VendorCompanyDocument>(
      `${accountPath}/documents/${encodeURIComponent(requirementId)}`, form, { headers: vendorHeaders(lang) },
    );
    return data;
  },
  async users(lang: VendorLang) {
    const { data } = await api.get<VendorAccountUsersResponse>(`${accountPath}/users`, { headers: vendorHeaders(lang) });
    return data;
  },
  async addUser(fields: VendorUserCreate, lang: VendorLang) {
    const { data } = await api.post<VendorAccountUser>(`${accountPath}/users`, fields, { headers: vendorHeaders(lang) });
    return data;
  },
  async updateUser(userId: string, fields: VendorUserUpdate, lang: VendorLang) {
    const { data } = await api.put<VendorAccountUser>(
      `${accountPath}/users/${encodeURIComponent(userId)}`, fields, { headers: vendorHeaders(lang) },
    );
    return data;
  },
};

export function vendorAccountError(error: unknown) {
  return isAxiosError<VendorAccountError>(error) ? error.response?.data : undefined;
}
