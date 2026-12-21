"use client";

import { useAuth } from "@/context/AuthContext";

/**
 * Enterprise permission verification hook.
 * Strictly gates actions on permissions using can(), never on role names per CLAUDE.md.
 */
export function usePermission() {
  const { user } = useAuth();

  const isSuper = Boolean(user?.isSuperAdmin);

  const can = (permission: string): boolean => {
    if (!user || !user.permissions || !Array.isArray(user.permissions)) {
      return false;
    }
    return (
      user.permissions.includes(permission) ||
      user.permissions.includes("*") ||
      user.permissions.includes("ALL")
    );
  };

  /**
   * Checks if user has at least one of the provided permissions.
   */
  const canAny = (permissions: string[]): boolean => {
    return permissions.some((p) => can(p));
  };

  /**
   * Checks if user has all of the provided permissions.
   */
  const canAll = (permissions: string[]): boolean => {
    return permissions.every((p) => can(p));
  };

  return {
    can,
    canAny,
    canAll,
    permissions: user?.permissions ?? [],
    user,
    isSuperAdmin: isSuper,
  };
}
