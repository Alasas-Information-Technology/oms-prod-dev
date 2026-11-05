
"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  AlertCircle,
  Building2,
  ChevronRight,
  Loader2,
  RefreshCw,
  UserRound,
  UsersRound,
} from "lucide-react";

interface TeamPerson {
  name: string;
  initials: string;
  designation: string | null;
}

interface TeamResponse {
  manager: TeamPerson | null;

  department: {
    name: string | null;
    path: string[];
  };

  directReports: {
    total: number;
    people: TeamPerson[];
  };
}

type LoadStatus =
  | "loading"
  | "ready"
  | "forbidden"
  | "not_linked"
  | "error";

const PAGE_SIZE = 12;

function unwrap(
  value: unknown,
): unknown {
  if (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    const record = value as Record<
      string,
      unknown
    >;

    if (
      record.success === true &&
      record.data !== undefined
    ) {
      return record.data;
    }
  }

  return value;
}

function isTeamResponse(
  value: unknown,
): value is TeamResponse {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return false;
  }

  const data =
    value as Partial<TeamResponse>;

  return (
    !!data.department &&
    Array.isArray(data.department.path) &&
    !!data.directReports &&
    typeof data.directReports.total ===
      "number" &&
    Array.isArray(
      data.directReports.people,
    )
  );
}

function InitialsAvatar({
  initials,
  large = false,
}: {
  initials: string;
  large?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={
        large
          ? "flex size-14 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-700"
          : "flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold text-slate-700"
      }
    >
      {initials || (
        <UserRound className="size-5" />
      )}
    </div>
  );
}

function PersonCard({
  person,
}: {
  person: TeamPerson;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300">
      <InitialsAvatar
        initials={person.initials}
      />

      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900">
          {person.name}
        </p>

        <p className="mt-1 truncate text-xs text-slate-500">
          {person.designation ||
            "Designation not specified"}
        </p>
      </div>
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-5 py-10 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
        <UsersRound className="size-5" />
      </div>

      <h3 className="text-sm font-bold text-slate-800">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function MyTeamPage() {
  const [status, setStatus] =
    useState<LoadStatus>("loading");

  const [team, setTeam] =
    useState<TeamResponse | null>(null);

  const [message, setMessage] =
    useState<string | null>(null);

  const [reloadKey, setReloadKey] =
    useState(0);

  const [visibleCount, setVisibleCount] =
    useState(PAGE_SIZE);

  useEffect(() => {
    const controller =
      new AbortController();

    async function load() {
      setStatus("loading");
      setMessage(null);

      try {
        const response = await fetch(
          "/api/workforce/me/org",
          {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) {
          return;
        }

        if (response.status === 401) {
          setStatus("forbidden");
          setTeam(null);
          setMessage(
            "Please sign in to access My Team.",
          );
          return;
        }

        if (response.status === 403) {
          setStatus("forbidden");
          setTeam(null);
          setMessage(
            "You do not have permission to view My Team.",
          );
          return;
        }

        if (response.status === 409) {
          setStatus("not_linked");
          setTeam(null);
          setMessage(
            "Your account is not linked to an active employee record. Please contact HR.",
          );
          return;
        }

        if (!response.ok) {
          throw new Error(
            "Unable to load your team information.",
          );
        }

        const body: unknown =
          await response.json();

        const data = unwrap(body);

        if (!isTeamResponse(data)) {
          throw new Error(
            "The My Team response is incomplete.",
          );
        }

        if (controller.signal.aborted) {
          return;
        }

        setTeam(data);
        setVisibleCount(PAGE_SIZE);
        setStatus("ready");
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Unable to load My Team.",
        );
      }
    }

    void load();

    return () => controller.abort();
  }, [reloadKey]);

  function refresh() {
    setReloadKey((value) => value + 1);
  }

  if (status === "loading") {
    return (
      <div
        role="status"
        aria-label="Loading team"
        className="space-y-5"
      >
        <div className="h-20 animate-pulse rounded-xl bg-slate-100" />

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        </div>

        <div className="h-52 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (status !== "ready" || !team) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto size-8 text-amber-500" />

        <h2 className="mt-4 text-base font-bold text-slate-900">
          My Team is unavailable
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          {message}
        </p>

        {status === "error" && (
          <button
            type="button"
            onClick={refresh}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white"
          >
            <RefreshCw className="size-4" />
            Retry
          </button>
        )}
      </div>
    );
  }

  const directReports =
    team.directReports.people;

  const visibleReports =
    directReports.slice(
      0,
      visibleCount,
    );

  const remaining =
    directReports.length -
    visibleReports.length;

  return (
    <div className="space-y-5">
      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            My Team
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your reporting structure and
            department information.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>

      {/* MANAGER + DEPARTMENT */}
      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <UserRound className="size-4 text-blue-600" />

            <h3 className="text-sm font-bold text-slate-900">
              Reporting Manager
            </h3>
          </div>

          {team.manager ? (
            <div className="flex items-center gap-4">
              <InitialsAvatar
                initials={
                  team.manager.initials
                }
                large
              />

              <div className="min-w-0">
                <p className="text-base font-bold text-slate-900">
                  {team.manager.name}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {team.manager.designation ||
                    "Designation not specified"}
                </p>

                <p className="mt-2 text-xs font-semibold text-blue-600">
                  Your Reporting Manager
                </p>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No manager assigned"
              description="A reporting manager is not currently available in your employee assignment."
            />
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Building2 className="size-4 text-blue-600" />

            <h3 className="text-sm font-bold text-slate-900">
              Department Hierarchy
            </h3>
          </div>

          {team.department.name && (
            <p className="mb-4 text-base font-bold text-slate-900">
              {team.department.name}
            </p>
          )}

          {team.department.path.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {team.department.path.map(
                (unit, index) => (
                  <div
                    key={`${index}-${unit}`}
                    className="flex items-center gap-2"
                  >
                    {index > 0 && (
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 text-slate-300"
                      />
                    )}

                    <span
                      className={
                        index ===
                        team.department.path
                          .length -
                          1
                          ? "rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
                          : "rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600"
                      }
                    >
                      {unit}
                    </span>
                  </div>
                ),
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {team.department.name
                ? "An organisation hierarchy is not configured for this department."
                : "No department assignment is currently available."}
            </p>
          )}
        </section>
      </div>

      {/* DIRECT REPORTS */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <UsersRound className="size-5 text-blue-600" />

            <h3 className="text-sm font-bold text-slate-900">
              Direct Reports
            </h3>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
            {team.directReports.total}{" "}
            {team.directReports.total === 1
              ? "Employee"
              : "Employees"}
          </span>
        </div>

        {directReports.length === 0 ? (
          <EmptyState
            title="No direct reports"
            description="No active employees are currently assigned to report directly to you."
          />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {visibleReports.map(
                (person, index) => (
                  <PersonCard
                    key={index}
                    person={person}
                  />
                ),
              )}
            </div>

            {remaining > 0 && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount(
                      (count) =>
                        count + PAGE_SIZE,
                    )
                  }
                  className="min-h-11 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Show more ({remaining} remaining)
                </button>
              </div>
            )}

            {team.directReports.total >
              directReports.length && (
              <p className="mt-4 text-center text-xs text-slate-500">
                Showing the first{" "}
                {directReports.length} of{" "}
                {team.directReports.total}{" "}
                direct reports.
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
