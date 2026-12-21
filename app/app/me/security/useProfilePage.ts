"use client";

import { useState, useEffect, useCallback } from "react";
import { ProfileTab, UserProfile } from "./profile.types";
import { ActiveSession } from "@/lib/types/session.types";
import { sessionsApi } from "@/lib/api/sessions";
import { usersApi, vendorUsersApi } from "@/lib/api/authorization";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import axios from "axios";

function formatRoleName(role?: string): string {
  if (!role) return "";
  return role
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function useProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const [activeTab, selectTab] = useState<ProfileTab>("profile");

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  // Compute reactive profile from AuthContext
  const initialRole = formatRoleName(user?.roles?.[0] || user?.userType);
  const initialName = user?.fullName || user?.username || "";
  const [profile, setProfile] = useState<UserProfile>({
    id: user?.userId ?? "",
    fullName: initialName,
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    location: user?.location ?? "",
    department: user?.department ?? "",
    role: initialRole,
    title: initialRole,
    employeeId: user?.employeeId ?? "",
    memberSince: "",
    accountStatus: "",
    avatarInitials: initialName.slice(0, 2).toUpperCase(),
  });

  // Fetch live API profile data on mount
  useEffect(() => {
    async function fetchLiveProfile() {
      if (!user?.userId) return;
      try {
        const liveData = user.userType === "VENDOR"
          ? await vendorUsersApi.getVendorUserById(user.userId)
          : await usersApi.getUserById(user.userId);

        if (liveData) {
          const fields = liveData.profile;
          const updates = {
            fullName: fields?.displayName || user.fullName || user.username,
            phone: fields?.phoneNumber || user.phone || "",
            location: user.location || "",
            department: fields?.departmentName || user.department || "",
            employeeId: fields?.employeeId || user.employeeId || "",
            email: liveData.email || user.email,
          };
          const role = formatRoleName(user.roles?.[0] || user.userType);
          setProfile(prev => ({
            ...prev, ...updates, id: user.userId, role,
            title: [role, updates.department].filter(Boolean).join(" · "),
            memberSince: liveData.createdAt, accountStatus: liveData.status,
          }));

          // Also sync to AuthContext so TopBar updates
          updateUserProfile(updates);
        }
      } catch (err) {
        console.error("Failed to fetch live profile data:", err);
      }
    }
    fetchLiveProfile();
  }, [user?.userId, user?.userType]);

  // Sessions state
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  // ── Fetch sessions ──────────────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const { sessions: data } = await sessionsApi.getSessions();
      setSessions(data);
    } catch {
      setSessionsError("Failed to load sessions. Please try again.");
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") !== "sessions") return;
    const timer = window.setTimeout(() => {
      selectTab("sessions");
      void fetchSessions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchSessions]);

  const setActiveTab = (tab: ProfileTab) => {
    selectTab(tab);
    if (tab === "sessions") void fetchSessions();
  };

  // ── Terminate single session ────────────────────────────────────────────────
  const handleTerminateSession = async (loginSessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.loginSessionId !== loginSessionId));
    try {
      await sessionsApi.revokeSession(loginSessionId);
      toast.success("Session successfully terminated.");
    } catch {
      fetchSessions();
      toast.error("Failed to terminate session.");
    }
  };

  // ── Terminate all other sessions ────────────────────────────────────────────
  const handleTerminateAllOther = async () => {
    setSessions((prev) => prev.filter((s) => s.isCurrentSession));
    try {
      await sessionsApi.revokeAllOtherSessions();
      toast.success("All other active sessions terminated.");
    } catch {
      fetchSessions();
      toast.error("Failed to terminate sessions.");
    }
  };

  // ── Profile update action ───────────────────────────────────────────────────
  const handleSaveProfile = (updates: Partial<UserProfile>) => {
    setProfile((prev) => {
      const merged = { ...prev, ...updates };
      merged.title = `${merged.role} · ${merged.department}`;
      return merged;
    });

    // Synchronize globally with AuthContext & Topbar Account Dropdown
    updateUserProfile({
      fullName: updates.fullName,
      phone: updates.phone,
      location: updates.location,
      department: updates.department,
      employeeId: updates.employeeId,
      email: updates.email,
    });

    setIsEditProfileOpen(false);
    toast.success("User profile successfully updated.");
  };

  // ── Password change action ──────────────────────────────────────────────────
  const handleSavePassword = async (oldPassword: string, newPassword: string) => {
    try {
      await axios.post("/api/authorization/credentials/change-password", {
        oldPassword,
        newPassword,
      });
      setProfile((prev) => ({ ...prev, lastPasswordChange: 0 }));
      setIsChangePasswordOpen(false);
      toast.success("Password changed successfully.");
    } catch (err) {
      toast.error((axios.isAxiosError(err) && err.response?.data?.message) || "Failed to change password. Please verify current password.");
    }
  };

  return {
    activeTab,
    setActiveTab,
    profile,
    sessions,
    sessionsLoading,
    sessionsError,
    isEditProfileOpen,
    setIsEditProfileOpen,
    isChangePasswordOpen,
    setIsChangePasswordOpen,
    fetchSessions,
    handleTerminateSession,
    handleTerminateAllOther,
    handleSaveProfile,
    handleSavePassword,
  };
}