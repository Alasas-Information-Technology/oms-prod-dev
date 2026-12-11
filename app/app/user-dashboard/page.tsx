"use client";

import {
  useState,
} from "react";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  DashboardSwitcher,
  type DashboardView,
} from "@/components/oms/dashboard/DashboardSwitcher";

import OutsourceTeamDashboard from "@/components/oms/dashboard/OutsourceTeamDashboard";

import RequestorDashboard from "@/components/oms/dashboard/requestor/RequestorDashboard";

import SectionHeadDashboard from "@/components/oms/dashboard/section-head/SectionHeadDashboard";

function DashboardWorkspace() {
  const [selectedDashboard, setSelectedDashboard] =
    useState<DashboardView>("outsource-team");

  return (
    <div className="flex min-h-full w-full flex-col">

      {/* DASHBOARD SWITCHER */}

      <div className="mx-auto flex w-full max-w-[1680px] justify-end px-4 pt-4 sm:px-6">
        <DashboardSwitcher
          value={selectedDashboard}
          onChange={setSelectedDashboard}
        />
      </div>

      {/* OUTSOURCE TEAM DASHBOARD */}

      {selectedDashboard === "outsource-team" && (
        <OutsourceTeamDashboard />
      )}

      {/* REQUESTOR DASHBOARD */}

      {selectedDashboard === "requestor" && (
        <RequestorDashboard />
      )}

      {/* SECTION HEAD DASHBOARD */}

      {selectedDashboard === "section-head" && (
        <SectionHeadDashboard />
      )}

    </div>
  );
}

export default function UserDashboardPage() {
  const {
    user,
    isLoading,
  } = useAuth();

  if (isLoading || !user?.userId) {
    return <OutsourceTeamDashboard />;
  }

  return (
    <DashboardWorkspace
      key={user.userId}
    />
  );
}