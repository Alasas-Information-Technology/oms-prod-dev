import type {
  KscrJobFamilyDetail,
  KscrJobFamilyItem,
  KscrJobProfileDetail,
  KscrJobProfileItem,
  KscrOwnerUnit,
  KscrWeightHistoryBatch,
  SaveJobFamilyOwnershipPayload,
  SaveJobProfileWeightsPayload,
  UpdateJobProfilePayload,
} from "./types";

export class KscrApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "KscrApiError";
    this.status = status;
    this.code = code;
  }
}

async function readApiError(response: Response): Promise<KscrApiError> {
  let message = `Request failed (${response.status})`;
  let code: string | undefined;

  try {
    const body = (await response.json()) as {
      message?: string | string[];
      error?: string;
      code?: string;
    };
    if (Array.isArray(body.message)) {
      message = body.message.join("; ");
    } else if (typeof body.message === "string" && body.message.trim()) {
      message = body.message;
    } else if (typeof body.error === "string" && body.error.trim()) {
      message = body.error;
    }
    if (typeof body.code === "string" && body.code.trim()) {
      code = body.code;
    }
  } catch {
    // Keep default status message when body is not JSON.
  }

  return new KscrApiError(response.status, message, code);
}

async function kscrRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const isGet = !init?.method || init.method === "GET";
  const headers = new Headers(init?.headers);
  if (isGet) {
    headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
  }
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`/api/kscr${path}`, {
    ...init,
    cache: isGet ? "no-store" : init?.cache,
    headers,
  });

  if (!response.ok) {
    throw await readApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function listOwnerUnits(): Promise<KscrOwnerUnit[]> {
  return kscrRequest<KscrOwnerUnit[]>("/owner-units");
}

export function listJobFamilies(): Promise<KscrJobFamilyItem[]> {
  return kscrRequest<KscrJobFamilyItem[]>("/job-families");
}

export function getJobFamily(jobFamilyId: string): Promise<KscrJobFamilyDetail> {
  return kscrRequest<KscrJobFamilyDetail>(`/job-families/${jobFamilyId}`);
}

export function saveJobFamilyOwnership(
  jobFamilyId: string,
  payload: SaveJobFamilyOwnershipPayload,
): Promise<KscrJobFamilyDetail> {
  return kscrRequest<KscrJobFamilyDetail>(`/job-families/${jobFamilyId}/ownership`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function listJobProfiles(params?: {
  q?: string;
  jobFamilyId?: string | null;
}): Promise<KscrJobProfileItem[]> {
  const search = new URLSearchParams();
  if (params?.q?.trim()) {
    search.set("q", params.q.trim());
  }
  if (params?.jobFamilyId) {
    search.set("jobFamilyId", params.jobFamilyId);
  }
  const qs = search.toString();
  return kscrRequest<KscrJobProfileItem[]>(`/job-profiles${qs ? `?${qs}` : ""}`);
}

export function getJobProfile(salaryGradeId: string): Promise<KscrJobProfileDetail> {
  return kscrRequest<KscrJobProfileDetail>(`/job-profiles/${salaryGradeId}`);
}

export function updateJobProfile(
  salaryGradeId: string,
  payload: UpdateJobProfilePayload,
): Promise<KscrJobProfileDetail> {
  return kscrRequest<KscrJobProfileDetail>(`/job-profiles/${salaryGradeId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function saveJobProfileFamilies(
  salaryGradeId: string,
  jobFamilyIds: string[],
): Promise<KscrJobProfileDetail> {
  return kscrRequest<KscrJobProfileDetail>(`/job-profiles/${salaryGradeId}/families`, {
    method: "PUT",
    body: JSON.stringify({ jobFamilyIds }),
  });
}

export function saveJobProfileWeights(
  salaryGradeId: string,
  payload: SaveJobProfileWeightsPayload,
): Promise<KscrJobProfileDetail> {
  return kscrRequest<KscrJobProfileDetail>(`/job-profiles/${salaryGradeId}/weights`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function listJobProfileWeightHistory(
  salaryGradeId: string,
): Promise<KscrWeightHistoryBatch[]> {
  return kscrRequest<KscrWeightHistoryBatch[]>(`/job-profiles/${salaryGradeId}/weights/history`);
}
