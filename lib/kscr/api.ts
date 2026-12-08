import type {
  KscrJobFamilyDetail,
  KscrJobFamilyItem,
  KscrJobProfileDetail,
  KscrJobProfileItem,
  KscrOwnerUnit,
  KscrJobFamilyWeights,
  SaveJobFamilyOwnershipPayload,
  SaveJobFamilyWeightsPayload,
  UpdateJobProfilePayload,
} from "./types";

export interface KscrJobFamilyWithWeights
  extends KscrJobFamilyItem {
  weightsState: KscrWeightsState;
}

export type SaveJobFamilyWeightsPayload =
  SaveJobProfileWeightsPayload;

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

async function readApiError(
  response: Response,
): Promise<KscrApiError> {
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
    } else if (
      typeof body.message === "string" &&
      body.message.trim()
    ) {
      message = body.message;
    } else if (
      typeof body.error === "string" &&
      body.error.trim()
    ) {
      message = body.error;
    }

    if (typeof body.code === "string") {
      code = body.code;
    }
  } catch {
    // Preserve the HTTP status error.
  }

  return new KscrApiError(
    response.status,
    message,
    code,
  );
}

async function kscrRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const isGet =
    !init?.method || init.method === "GET";

  const headers = new Headers(init?.headers);

  if (isGet) {
    headers.set(
      "Cache-Control",
      "no-cache, no-store, must-revalidate",
    );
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

function familyPath(id: string) {
  return `/job-families/${encodeURIComponent(id)}`;
}

function profilePath(id: string) {
  return `/job-profiles/${encodeURIComponent(id)}`;
}

export function listOwnerUnits(): Promise<KscrOwnerUnit[]> {
  return kscrRequest("/owner-units");
}

export function listJobFamilies(): Promise<
  KscrJobFamilyWithWeights[]
> {
  return kscrRequest("/job-families");
}

export function getJobFamily(
  jobFamilyId: string,
): Promise<KscrJobFamilyDetail> {
  return kscrRequest(familyPath(jobFamilyId));
}

export function saveJobFamilyOwnership(
  jobFamilyId: string,
  payload: SaveJobFamilyOwnershipPayload,
): Promise<KscrJobFamilyDetail> {
  return kscrRequest(
    `${familyPath(jobFamilyId)}/ownership`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
}

export function getJobFamilyWeights(
  jobFamilyId: string,
): Promise<KscrPillarWeight[]> {
  return kscrRequest(
    `${familyPath(jobFamilyId)}/weights`,
  );
}

export function saveJobFamilyWeights(
  jobFamilyId: string,
  payload: SaveJobFamilyWeightsPayload,
): Promise<KscrPillarWeight[]> {
  return kscrRequest(
    `${familyPath(jobFamilyId)}/weights`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
}

export function listJobFamilyWeightHistory(
  jobFamilyId: string,
): Promise<KscrWeightHistoryBatch[]> {
  return kscrRequest(
    `${familyPath(jobFamilyId)}/weights/history`,
  );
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

  return kscrRequest(
    `/job-profiles${qs ? `?${qs}` : ""}`,
  );
}

export function getJobProfile(
  salaryGradeId: string,
): Promise<KscrJobProfileDetail> {
  return kscrRequest(profilePath(salaryGradeId));
}

export function updateJobProfile(
  salaryGradeId: string,
  payload: UpdateJobProfilePayload,
): Promise<KscrJobProfileDetail> {
  return kscrRequest(profilePath(salaryGradeId), {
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

export function getJobFamilyWeights(jobFamilyId: string): Promise<KscrJobFamilyWeights> {
  return kscrRequest(`/job-families/${encodeURIComponent(jobFamilyId)}/weights`);
}

export function saveJobFamilyWeights(
  jobFamilyId: string,
  payload: SaveJobFamilyWeightsPayload,
): Promise<KscrJobFamilyWeights> {
  return kscrRequest(`/job-families/${encodeURIComponent(jobFamilyId)}/weights`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}
