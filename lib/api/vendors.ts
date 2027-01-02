import api from "@/lib/api/axios";
import { isAxiosError } from "axios";
import type {
  VendorRecord,
  VendorChange,
  VendorDirectoryPage,
  VendorOpenWork,
} from "@/lib/vendor-portal/types";

export const vendorPath = (id: string) => "/vendors/" + encodeURIComponent(id);
export const directory = async (
  params: Record<string, string>,
  signal?: AbortSignal,
) =>
  (
    await api.get<VendorDirectoryPage>("/vendors", {
      params,
      signal,
    })
  ).data;
export const nextCode = async () =>
  (await api.get<{ code: string }>("/vendors/next-code")).data.code;
export const record = async (id: string) => {
  const { data } = await api.get<VendorRecord>(vendorPath(id));
  if (typeof data.isActive !== "boolean")
    throw new Error("Vendor status unavailable");
  return data;
};
export const historyRows = async (id: string) =>
  (await api.get<{ items: VendorChange[] }>(vendorPath(id) + "/history")).data
    .items;
export const openWork = async (id: string) =>
  (await api.get<VendorOpenWork>(vendorPath(id) + "/open-work")).data;
export const saveVendor = async (data: object, id?: string) =>
  id
    ? (await api.put<VendorRecord>(vendorPath(id), data)).data
    : (await api.post<VendorRecord>("/vendors", data)).data;
export const changeState = (vendor: VendorRecord, reason: string) =>
  api.post(
    vendorPath(vendor.vendorId) +
      (vendor.isActive ? "/deactivate" : "/reactivate"),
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
    CURRENT_PASSWORD_INCORRECT: "The temporary or current password is incorrect.",
    PASSWORD_REUSED: "Choose a password you have not used recently.",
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

import type {
  ManagedUser,
  ManagedDocument,
  PasswordRule,
} from "@/lib/vendor-portal/types";
export const policy = async () =>
  (await api.get<{ rules: PasswordRule[] }>("/auth/password-policy")).data
    .rules;
export async function choosePassword(
  currentPassword: string,
  newPassword: string,
) {
  await api.post("/auth/change-password", { currentPassword, newPassword });
  // Replace the limited JWT before routing through the portal selector.
  await api.post("/auth/refresh");
}
export const managedUsers = async (id: string) =>
  (await api.get<{ items: ManagedUser[] }>(vendorPath(id) + "/users")).data
    .items;
export const addUser = (id: string, data: object) =>
  api.post(vendorPath(id) + "/users", data);
export const updateUser = (
  id: string,
  user: string,
  data: object,
  action?: "resend" | "temporary-password" | "unlock",
) => {
  const path = vendorPath(id) + "/users/" + encodeURIComponent(user);
  return action ? api.post(path + "/" + action, data) : api.put(path, data);
};
export const documents = async (id: string) =>
  (await api.get<{ items: ManagedDocument[] }>(vendorPath(id) + "/documents"))
    .data.items;
export const upload = (id: string, requirement: string, data: FormData) =>
  api.post(
    vendorPath(id) + "/documents/" + encodeURIComponent(requirement),
    data,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
