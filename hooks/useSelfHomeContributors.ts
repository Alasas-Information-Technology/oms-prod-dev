
"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

export type HomeResource<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "not_connected" }
  | { status: "forbidden" }
  | { status: "error"; message: string };

export interface ProfileField {
  key: string;
  label: string;
  value: string | number | boolean | null;
}

export interface HomeProfile {
  employee: {
    employeeCode: string;
    fullName: string;
    status: string | null;
  };
  canEditContact: boolean;
  sections: Array<{
    id: string;
    fields: ProfileField[];
    items: Array<{
      itemKey: string | null;
      fields: ProfileField[];
    }>;
  }>;
}

export interface HomeTeam {
  manager: {
    name: string;
    initials: string;
    designation: string | null;
  } | null;
  department: {
    name: string | null;
    path: string[];
  };
  directReports: {
    total: number;
    people: Array<{
      name: string;
      initials: string;
      designation: string | null;
    }>;
  };
}

export interface ApprovalCounts {
  pending: number;
  overdue: number;
  delegated: number;
}

export interface HomeTask {
  id: string;
  title: string;
  description: string;
  href: string;
}

class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

function record(
  value: unknown,
): Record<string, unknown> | null {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  return value as Record<string, unknown>;
}

function unwrap(value: unknown): unknown {
  const root = record(value);

  if (
    root?.success === true &&
    root.data !== undefined
  ) {
    return root.data;
  }

  return value;
}

async function getJson(
  url: string,
  signal: AbortSignal,
): Promise<unknown> {
  const response = await fetch(url, {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });

  const raw: unknown =
    await response.json().catch(() => null);

  if (!response.ok) {
    const body = record(raw);

    throw new HttpError(
      response.status,
      typeof body?.message === "string"
        ? body.message
        : "Unable to load this section.",
    );
  }

  return unwrap(raw);
}

function errorState<T>(
  error: unknown,
): HomeResource<T> {
  if (error instanceof HttpError) {
    if (
      error.statusCode === 401 ||
      error.statusCode === 403
    ) {
      return { status: "forbidden" };
    }

    if (
      error.statusCode === 404 ||
      error.statusCode === 501
    ) {
      return { status: "not_connected" };
    }

    return {
      status: "error",
      message: error.message,
    };
  }

  return {
    status: "error",
    message: "Unable to reach the service.",
  };
}

function validProfile(
  value: unknown,
): value is HomeProfile {
  const data = record(value);

  return Boolean(
    data &&
    record(data.employee) &&
    Array.isArray(data.sections) &&
    typeof data.canEditContact === "boolean",
  );
}

function validTeam(
  value: unknown,
): value is HomeTeam {
  const data = record(value);
  const department = record(data?.department);
  const reports = record(data?.directReports);

  return Boolean(
    data &&
    (data.manager === null ||
      record(data.manager)) &&
    department &&
    Array.isArray(department.path) &&
    reports &&
    Number.isSafeInteger(reports.total) &&
    Array.isArray(reports.people),
  );
}

function count(
  value: unknown,
): number | null {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return null;
  }

  return value;
}

function validApprovalCounts(
  value: unknown,
): value is ApprovalCounts {
  const data = record(value);

  return (
    data !== null &&
    count(data.pending) !== null &&
    count(data.overdue) !== null &&
    count(data.delegated) !== null
  );
}

function requestCount(
  value: unknown,
): HomeResource<number> {
  const data = record(value);
  const requests = record(data?.requests);

  if (!requests) {
    return { status: "not_connected" };
  }

  if (requests.status === "FORBIDDEN") {
    return { status: "forbidden" };
  }

  if (requests.status === "ERROR") {
    return {
      status: "error",
      message: "Unable to load requests.",
    };
  }

  if (requests.status !== "OK") {
    return { status: "not_connected" };
  }

  const details = record(requests.data);

  const result =
    count(requests.count) ??
    count(details?.count);

  if (result === null) {
    return { status: "not_connected" };
  }

  return {
    status: "ready",
    data: result,
  };
}

function profileTasks(
  profile: HomeProfile,
): HomeTask[] {
  if (!profile.canEditContact) {
    return [];
  }

  const contact = profile.sections.find(
    (section) => section.id === "contact",
  );

  if (!contact) {
    return [];
  }

  const fields = new Map(
    contact.fields.map(
      (field) => [field.key, field.value],
    ),
  );

  const tasks: HomeTask[] = [];

  const missing = (key: string) => {
    const value = fields.get(key);

    return (
      value === null ||
      value === undefined ||
      (typeof value === "string" &&
        value.trim() === "")
    );
  };

  if (missing("mobile")) {
    tasks.push({
      id: "mobile",
      title: "Add your mobile number",
      description:
        "Keep your contact information up to date.",
      href: "/app/me/profile",
    });
  }

  if (missing("personalEmail")) {
    tasks.push({
      id: "personal-email",
      title: "Add your personal email",
      description:
        "Complete your personal contact information.",
      href: "/app/me/profile",
    });
  }

  if (contact.items.length === 0) {
    tasks.push({
      id: "emergency-contact",
      title: "Add an emergency contact",
      description:
        "Provide someone HR can contact in an emergency.",
      href: "/app/me/profile",
    });
  }

  return tasks;
}

export function useSelfHomeContributors(
  canShowApprovals: boolean,
) {
  const [revision, setRevision] = useState(0);

  const [profile, setProfile] =
    useState<HomeResource<HomeProfile>>({
      status: "loading",
    });

  const [team, setTeam] =
    useState<HomeResource<HomeTeam>>({
      status: "loading",
    });

  const [requests, setRequests] =
    useState<HomeResource<number>>({
      status: "loading",
    });

  const [approvals, setApprovals] =
    useState<HomeResource<ApprovalCounts>>({
      status: "loading",
    });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setProfile({ status: "loading" });
    setTeam({ status: "loading" });
    setRequests({ status: "loading" });

    async function loadProfile() {
      try {
        const result = await getJson(
          "/api/workforce/me/profile",
          signal,
        );

        if (signal.aborted) return;

        if (!validProfile(result)) {
          throw new Error(
            "Profile response is incomplete.",
          );
        }

        setProfile({
          status: "ready",
          data: result,
        });
      } catch (error) {
        if (!signal.aborted) {
          setProfile(errorState(error));
        }
      }
    }

    async function loadTeam() {
      try {
        const result = await getJson(
          "/api/workforce/me/org",
          signal,
        );

        if (signal.aborted) return;

        if (!validTeam(result)) {
          throw new Error(
            "Team response is incomplete.",
          );
        }

        setTeam({
          status: "ready",
          data: result,
        });
      } catch (error) {
        if (!signal.aborted) {
          setTeam(errorState(error));
        }
      }
    }

    async function loadRequests() {
      try {
        const result = await getJson(
          "/api/workforce/me/home",
          signal,
        );

        if (!signal.aborted) {
          setRequests(requestCount(result));
        }
      } catch (error) {
        if (!signal.aborted) {
          setRequests(errorState(error));
        }
      }
    }

    void loadProfile();
    void loadTeam();
    void loadRequests();

    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!canShowApprovals) {
      setApprovals({
        status: "forbidden",
      });
      return;
    }

    const controller = new AbortController();

    setApprovals({ status: "loading" });

    async function loadApprovals() {
      try {
        const result = await getJson(
          "/api/approval/inbox/counts",
          controller.signal,
        );

        if (controller.signal.aborted) return;

        if (!validApprovalCounts(result)) {
          throw new Error(
            "Approval counts response is incomplete.",
          );
        }

        setApprovals({
          status: "ready",
          data: result,
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          setApprovals(errorState(error));
        }
      }
    }

    void loadApprovals();

    return () => controller.abort();
  }, [canShowApprovals, revision]);

  const tasks = useMemo(
    () =>
      profile.status === "ready"
        ? profileTasks(profile.data)
        : [],
    [profile],
  );

  return {
    profile,
    team,
    requests,
    approvals,
    tasks,
    refresh: () =>
      setRevision((current) => current + 1),
  };
}
