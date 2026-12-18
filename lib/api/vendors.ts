import api from "@/lib/api/axios";
import { isAxiosError } from "axios";
import type { VendorRecord, VendorChange } from "@/lib/vendor-portal/types";

export const vendorPath = (id: string) => "/vendors/" + encodeURIComponent(id);
export const directory = async (params: Record<string, string>) =>
  (
    await api.get<{ items: VendorRecord[]; totalPages: number }>("/vendors", {
      params,
    })
  ).data;
export const nextCode = async () =>
  (await api.get<{ code: string }>("/vendors/next-code")).data.code;
export const record = async (id: string) =>
  (await api.get<VendorRecord>(vendorPath(id))).data;
export const historyRows = async (id: string) =>
  (await api.get<{ items: VendorChange[] }>(vendorPath(id) + "/history")).data
    .items;
export const openWork = async (id: string) =>
  (await api.get<{ summaryText: string }>(vendorPath(id) + "/open-work")).data
    .summaryText;
export const saveVendor = async (data: object, id?: string) =>
  id
    ? (await api.put<VendorRecord>(vendorPath(id), data)).data
    : (await api.post<VendorRecord>("/vendors", data)).data;
export const changeState = (vendor: VendorRecord, reason: string) =>
  api.post(
    vendorPath(vendor.vendorId) +
      (vendor.active ? "/deactivate" : "/reactivate"),
    { reason },
  );

export function failure(error: unknown): string {
  const data = isAxiosError(error) && error.response?.data;
  const detail = data?.error ?? data;
  const messages: Record<string, string> = {
    VENDOR_CHANGED:
      "Someone else saved changes. Your edits are still here. Check the latest record before trying again.",
    CODE_IN_USE: "This vendor code is already in use. Choose another code.",
    EMAIL_IN_USE: "This email is already in use.",
    LAST_ADMIN:
      "Add another administrator before removing the last active administrator.",
    PASSWORD_POLICY: "The password does not meet the security policy.",
  };
  return (
    messages[detail?.code] ||
    (detail?.code === "VENDOR_INVALID" &&
      detail.details?.errors
        ?.map((e: { message: string }) => e.message)
        .join(" ")) ||
    "Could not save changes. Try again."
  );
}
