import api from "@/lib/api/axios";

export interface AdminFestival {
  code: string;
  displayName: string;
  greetingEn: string;
  greetingAr: string | null;
  isEnabled: boolean;
  startsOn: string | null;
  endsOn: string | null;
  repeatsYearly: boolean;
  showOnLogin: boolean;
  showOnVendor: boolean;
  motionAllowed: boolean;
  priority: number;
  primaryColor: string | null;
  onPrimaryColor?: string | null;
  onPrimary: string | null;
  primaryText: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
  rowVer: string;
}

export interface UpdateAdminFestivalPayload {
  isEnabled: boolean;
  startsOn: string | null;
  endsOn: string | null;
  repeatsYearly: boolean;
  greetingEn: string;
  greetingAr: string | null;
  showOnLogin: boolean;
  showOnVendor: boolean;
  motionAllowed: boolean;
  priority: number;
  primaryColor: string | null;
  onPrimaryColor?: string | null;
  rowVer: string;
}

export class FestivalApiError extends Error {
  status: number;
  code: string;
  details: string[];

  constructor(status: number, code: string, message: string, details: string[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function parseAxiosError(err: unknown): FestivalApiError {
  const anyErr = err as {
    response?: {
      status?: number;
      data?: {
        code?: string;
        message?: string;
        details?: unknown;
        error?: { code?: string; message?: string; details?: unknown };
      };
    };
  };
  const status = anyErr?.response?.status ?? 500;
  const body = anyErr?.response?.data;
  const inner = body?.error ?? body;
  const code = String(inner?.code || (status === 409 ? "FESTIVAL_CHANGED" : "FESTIVAL_INVALID"));
  const message = String(inner?.message || "Could not save festival theme.");
  const detailsRaw = inner?.details;
  const details = Array.isArray(detailsRaw)
    ? detailsRaw.map(String)
    : message
      ? [message]
      : [];
  return new FestivalApiError(status, code, message, details);
}

export async function listAdminFestivals(signal?: AbortSignal): Promise<AdminFestival[]> {
  try {
    const resp = await api.get("/v1/admin/festivals", { signal });
    const data = resp.data?.data ?? resp.data;
    return Array.isArray(data) ? data : [];
  } catch (err) {
    throw parseAxiosError(err);
  }
}

export async function updateAdminFestival(
  code: string,
  payload: UpdateAdminFestivalPayload,
): Promise<AdminFestival> {
  try {
    const resp = await api.put(`/v1/admin/festivals/${encodeURIComponent(code)}`, payload);
    return (resp.data?.data ?? resp.data) as AdminFestival;
  } catch (err) {
    throw parseAxiosError(err);
  }
}
