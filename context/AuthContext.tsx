"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { UserSession } from "@/lib/types/auth.types";

import {
  clearAuthCookie,
  getAuthSession,
} from "@/app/actions/auth";

import { isAxiosError } from "axios";
import api from "@/lib/api/axios";

type AccountContext = {
  user: Pick<UserSession, "userId">;
  employee: (Pick<UserSession, "employeeId" | "employeeCode" | "audience"> & { displayName?: string | null }) | null;
  roles: string[];
  permissions: string[];
};

async function hydrate(session: UserSession): Promise<UserSession> {
  const { data } = await api.get<AccountContext>("/auth/me/context");
  if (data.user.userId.toLowerCase() !== session.userId.toLowerCase()) {
    throw new Error("Account changed during sign-in");
  }
  const employeeName = data.employee?.displayName?.trim();
  return {
    ...session,
    fullName: employeeName || session.fullName,
    roles: data.roles,
    permissions: session.permissions.includes("*")
      ? Array.from(new Set([...data.permissions, "*"])) : data.permissions,
    employeeId: data.employee?.employeeId,
    employeeCode: data.employee?.employeeCode,
    audience: data.employee?.audience,
    isSuperAdmin: data.roles.some(role => role === "SUPER_ADMIN" || role === "SUPERADMIN"),
  };
}

interface AuthContextType {
  user: UserSession | null;

  isLoading: boolean;

  login: (
    username: string,
    password: string,
    confirmRevokeOldest?: boolean
  ) => Promise<UserSession | null>;

  logout: () => Promise<void>;

  fetchUser: () => Promise<void>;

  refreshSession: () => Promise<void>;

  updateUserProfile: (profile: Partial<UserSession>) => void;
}

const AuthContext =
  createContext<
    AuthContextType | undefined
  >(undefined);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {

  const [user, setUser] =
    useState<UserSession | null>(
      null
    );

  const [isLoading, setIsLoading] =
    useState(true);

  const refreshInProgress =
    useRef<Promise<void> | null>(null);

  /**
   * Silent Refresh
   */
  const refreshSession = useCallback(async () => {

      if (
        refreshInProgress.current
      ) {
        return refreshInProgress.current;
      }

      const promise = (async () => {
        try {
          await api.post(
            "/auth/refresh"
          );
        } finally {
          refreshInProgress.current = null;
        }
      })();

      refreshInProgress.current = promise;
      return promise;
    }, []);

  /**
   * Loads authenticated user
   */
  const fetchUser = useCallback(async () => {
    try {
      let session = await getAuthSession();
      if (session === "REFRESH_REQUIRED") {
        await refreshSession();
        session = await getAuthSession();
      }
      setUser(session && typeof session !== "string" ? await hydrate(session) : null);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [refreshSession]);

  /**
   * Enterprise Logout
   */
  const forceLogout =
    async () => {

      try {
        await api.post(
          "/auth/logout"
        );
      } catch (err) {
        console.error(
          err
        );
      }

      try {
        await clearAuthCookie();
      } catch { }

      if (typeof window !== "undefined") {
        document.cookie = "oms_access_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        document.cookie = "oms_refresh_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        try {
          localStorage.removeItem("oms_demo_persona");
          localStorage.removeItem("oms_user_profile");

for (let i = localStorage.length - 1; i >= 0; i--) {
  const key = localStorage.key(i);

  if (key?.startsWith("oms-work-reports-preview-v1:")) {
    localStorage.removeItem(key);
  }
}

        } catch {}
      }

      setUser(
        null
      );

      if (
        typeof window !==
        "undefined"
      ) {
        window.location.href =
          "/login";
      }
    };

  /**
   * Login
   */
    const login =
      async (
        username: string,
        password: string,
        confirmRevokeOldest?: boolean
      ) => {
        try {
          const response =
            await api.post(
              "/auth/login",
              {
                username,
                password,
                confirmRevokeOldest
              }
            );
  
          if (
            !response.data.success
          ) {
  
            throw new Error(
              response.data.message ??
              "Login failed"
            );
          }
  
          /**
           * Login API already set:
           *
           * oms_access_token
           * oms_refresh_token
           * oms_device_id
           */
  
          if (response.data.mustChangePassword) {
            throw Object.assign(new Error("Password change required"), { code: "PASSWORD_CHANGE_REQUIRED" });
          }
          const session =
            await getAuthSession();
  
          const base = session === "REFRESH_REQUIRED" ? response.data?.session : session;
          const resolvedSession = base ? await hydrate(base) : null;
          setUser(resolvedSession);
          return resolvedSession;
        } catch (error) {
          if (!isAxiosError(error)) throw error;
          const data = error.response?.data;
          const code = data?.code ?? data?.error?.code;
          if (["CONFIRM_REVOKE_OLDEST", "TEMPORARY_PASSWORD_EXPIRED", "PASSWORD_CHANGE_REQUIRED"].includes(code)) {
            throw Object.assign(new Error(code), { code });
          }
          throw new Error(data?.message || data?.error?.message || "Login failed");
        }
      };

  /**
   * Logout
   */
  const logout =
    async () => {

      await forceLogout();
    };

  useEffect(() => {
    void Promise.resolve().then(fetchUser);
    const onFocus = () => void fetchUser();
    window.addEventListener("focus", onFocus);
    const interval = window.setInterval(() => {
      void refreshSession().then(fetchUser).catch(() => {});
    }, 10 * 60 * 1000);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchUser, refreshSession]);

  const updateUserProfile = (profile: Partial<UserSession>) => {
    setUser(previous => {
      if (!previous) return previous;
      const updated = { ...previous };
      for (const key of ["fullName", "avatarUrl", "phone", "location", "department"] as const) {
        if (key in profile) updated[key] = profile[key];
      }
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,

        isLoading,

        login,

        logout,

        fetchUser,

        refreshSession,

        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    return {
      user: null,
      isLoading: false,
      login: async () => null,
      logout: async () => {},
      fetchUser: async () => {},
      refreshSession: async () => {},
      updateUserProfile: () => {},
    };
  }

  return context;
}