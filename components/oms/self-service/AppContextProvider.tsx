
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/context/AuthContext";

export type AppContextStatus =
  | "loading"
  | "ready"
  | "unauthenticated"
  | "error";

export interface AppMenuItem {
  code: string;
  label: string;
  iconKey: string | null;
  path: string | null;
  children: AppMenuItem[];
}

export interface EmployeeContext {
  employeeId: string | null;
  displayName: string | null;
  initials: string | null;
  audience: string | null;
  photoVersion: string | number | null;
}

export interface AppSessionContext {
  user: {
    userId: string | null;
    username: string | null;
    displayName: string | null;
  };
  employee: EmployeeContext | null;
  roles: string[];
  permissions: string[];
  menu: AppMenuItem[];
  home: string;
}

interface Snapshot {
  sessionKey: string | null;
  status: AppContextStatus;
  data: AppSessionContext | null;
  error: string | null;
}

interface AppContextValue {
  status: AppContextStatus;
  data: AppSessionContext | null;
  error: string | null;
  roles: string[];
  permissions: string[];
  menu: AppMenuItem[];
  home: string | null;
  employee: EmployeeContext | null;
  can: (permission: string) => boolean;
  reload: () => void;
  refreshAfterForbidden: () => void;
}

const REFRESH_INTERVAL = 60_000;
const FORBIDDEN_COOLDOWN = 5_000;
const FORBIDDEN_EVENT = "diez:access-denied";

const AppContext =
  createContext<AppContextValue | null>(null);

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function getString(
  value: unknown,
): string | null {
  return typeof value === "string"
    ? value
    : null;
}

function getStringArray(
  value: unknown,
): string[] {
  if (!Array.isArray(value)) {
    throw new Error(
      "The session permissions response is incomplete.",
    );
  }

  return value.filter(
    (item): item is string =>
      typeof item === "string",
  );
}

function safeInternalPath(
  value: unknown,
): string | null {
  if (
    typeof value !== "string" ||
    !value.startsWith("/app") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f]/.test(value)
  ) {
    return null;
  }

  if (
    value !== "/app" &&
    !value.startsWith("/app/")
  ) {
    return null;
  }

  return value;
}

function normalizeMenu(
  source: unknown,
): AppMenuItem[] {
  if (!Array.isArray(source)) {
    throw new Error(
      "The navigation response is incomplete.",
    );
  }

  let processed = 0;

  function walk(
    list: unknown[],
    depth: number,
  ): AppMenuItem[] {
    if (depth > 8) return [];

    const items: AppMenuItem[] = [];

    for (const item of list) {
      processed++;

      if (processed > 500) break;
      if (!isRecord(item)) continue;

      const code = getString(item.code);
      const label = getString(item.label);

      if (!code || !label) continue;

      const iconKey =
        getString(item.iconKey) ??
        getString(item.icon_key) ??
        getString(item.icon);

      const path = safeInternalPath(
        item.path ?? item.href ?? item.url,
      );

      const children = Array.isArray(
        item.children,
      )
        ? walk(item.children, depth + 1)
        : [];

      items.push({
        code,
        label,
        iconKey,
        path,
        children,
      });
    }

    return items;
  }

  return walk(source, 0);
}

function normalizeContext(
  payload: unknown,
): AppSessionContext {
  if (!isRecord(payload)) {
    throw new Error(
      "Invalid application context.",
    );
  }

  const root =
    payload.success === true &&
    isRecord(payload.data)
      ? payload.data
      : payload;

  if (
    !isRecord(root.user) ||
    !Array.isArray(root.roles) ||
    !Array.isArray(root.permissions)
  ) {
    throw new Error(
      "The application context is incomplete.",
    );
  }

  const employee = isRecord(root.employee)
    ? {
        employeeId:
          getString(root.employee.employeeId),
        displayName:
          getString(root.employee.displayName),
        initials:
          getString(root.employee.initials),
        audience:
          getString(root.employee.audience),
        photoVersion:
          typeof root.employee.photoVersion ===
            "string" ||
          typeof root.employee.photoVersion ===
            "number"
            ? root.employee.photoVersion
            : null,
      }
    : null;

  return {
    user: {
      userId:
        getString(root.user.userId),
      username:
        getString(root.user.username),
      displayName:
        getString(root.user.displayName) ??
        getString(root.user.fullName),
    },

    employee,

    roles: getStringArray(root.roles),
    permissions: getStringArray(
      root.permissions,
    ),

    menu: normalizeMenu(root.menu),

    home:
      safeInternalPath(root.home) ??
      "/app",
  };
}

export function AppContextProvider({
  children,
}: {
  children: ReactNode;
}) {
  const {
    user,
    isLoading: authLoading,
  } = useAuth();

  const sessionKey = user
    ? `${user.userId}:${user.loginSessionId}`
    : null;

  const [snapshot, setSnapshot] =
    useState<Snapshot>({
      sessionKey: null,
      status: "unauthenticated",
      data: null,
      error: null,
    });

  const activeRequest =
    useRef<AbortController | null>(null);

  const requestNumber = useRef(0);
  const lastFetchedAt = useRef(0);
  const lastForbiddenRefresh = useRef(0);

  const load = useCallback(async () => {
    if (!sessionKey) return;

    activeRequest.current?.abort();

    const controller =
      new AbortController();

    activeRequest.current = controller;

    const requestId =
      ++requestNumber.current;

    setSnapshot({
      sessionKey,
      status: "loading",
      data: null,
      error: null,
    });

    try {
      const response = await fetch(
        "/api/auth/me/context",
        {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        },
      );

      if (
        controller.signal.aborted ||
        requestId !== requestNumber.current
      ) {
        return;
      }

      if (response.status === 401) {
        setSnapshot({
          sessionKey,
          status: "unauthenticated",
          data: null,
          error: null,
        });

        return;
      }

      if (!response.ok) {
        throw new Error(
          response.status === 403
            ? "Your application access could not be verified."
            : "Unable to load your application permissions.",
        );
      }

      const payload: unknown =
        await response.json();

      if (
        controller.signal.aborted ||
        requestId !== requestNumber.current
      ) {
        return;
      }

      const normalized =
        normalizeContext(payload);

      setSnapshot({
        sessionKey,
        status: "ready",
        data: normalized,
        error: null,
      });
    } catch (error) {
      if (
        controller.signal.aborted ||
        requestId !== requestNumber.current
      ) {
        return;
      }

      setSnapshot({
        sessionKey,
        status: "error",
        data: null,
        error:
          error instanceof Error
            ? error.message
            : "Unable to load application access.",
      });
    } finally {
      if (
        !controller.signal.aborted &&
        requestId === requestNumber.current
      ) {
        lastFetchedAt.current = Date.now();
      }
    }
  }, [sessionKey]);

  useEffect(() => {
    if (authLoading) return;

    if (!sessionKey) {
      activeRequest.current?.abort();
      requestNumber.current++;

      setSnapshot({
        sessionKey: null,
        status: "unauthenticated",
        data: null,
        error: null,
      });

      return;
    }

    void load();

    return () => {
      activeRequest.current?.abort();
    };
  }, [authLoading, sessionKey, load]);

  const refreshAfterForbidden =
    useCallback(() => {
      if (!sessionKey) return;

      const now = Date.now();

      if (
        now - lastForbiddenRefresh.current <
        FORBIDDEN_COOLDOWN
      ) {
        return;
      }

      lastForbiddenRefresh.current = now;
      void load();
    }, [load, sessionKey]);

  useEffect(() => {
    if (!sessionKey) return;

    function handleFocus() {
      if (
        Date.now() - lastFetchedAt.current >=
        REFRESH_INTERVAL
      ) {
        void load();
      }
    }

    function handleForbidden() {
      refreshAfterForbidden();
    }

    window.addEventListener(
      "focus",
      handleFocus,
    );

    window.addEventListener(
      FORBIDDEN_EVENT,
      handleForbidden,
    );

    return () => {
      window.removeEventListener(
        "focus",
        handleFocus,
      );

      window.removeEventListener(
        FORBIDDEN_EVENT,
        handleForbidden,
      );
    };
  }, [
    load,
    sessionKey,
    refreshAfterForbidden,
  ]);

  const status: AppContextStatus =
    authLoading
      ? "loading"
      : !sessionKey
        ? "unauthenticated"
        : snapshot.sessionKey !== sessionKey
          ? "loading"
          : snapshot.status;

  const data =
    status === "ready"
      ? snapshot.data
      : null;

  const value = useMemo<AppContextValue>(
    () => ({
      status,
      data,
      error:
        status === "error"
          ? snapshot.error
          : null,

      roles: data?.roles ?? [],
      permissions:
        data?.permissions ?? [],

      menu: data?.menu ?? [],
      home: data?.home ?? null,
      employee: data?.employee ?? null,

      can: (permission: string) =>
        status === "ready" &&
        data !== null &&
        data.permissions.includes(
          permission,
        ),

      reload: () => {
        void load();
      },

      refreshAfterForbidden,
    }),
    [
      status,
      data,
      snapshot.error,
      load,
      refreshAfterForbidden,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error(
      "useAppContext must be used inside AppContextProvider.",
    );
  }

  return context;
}

export function useCan(
  permission: string,
): boolean {
  const context = useAppContext();
  return context.can(permission);
}

export function useMenu(): AppMenuItem[] {
  return useAppContext().menu;
}

/**
 * Call this when a protected frontend API
 * returns HTTP 403. It requests a fresh
 * permission context without reloading
 * the whole application.
 */
export function reportAccessDenied(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event(FORBIDDEN_EVENT),
    );
  }
}
