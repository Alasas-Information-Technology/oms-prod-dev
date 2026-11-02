
import {
  UserDashboardHeader,
} from "@/components/oms/dashboard/UserDashboardHeader";

import {
  UserDashboardCards,
} from "@/components/oms/dashboard/UserDashboardCards";

import {
  UserWorkActivity,
} from "@/components/oms/dashboard/UserWorkActivity";

// =====================================================
// USER DASHBOARD PAGE
// =====================================================

export default function UserDashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 px-4 py-5 sm:px-6">

      {/* ============================================= */}
      {/* TOP DASHBOARD HEADER */}
      {/* ============================================= */}

      <UserDashboardHeader
        title="My Dashboard"
        subtitle="Welcome to your personal DIEZ OMS workspace"
        imageSrc="/images/user-dashboard-hero.png"
      />

      {/* ============================================= */}
      {/* DASHBOARD CONTENT */}
      {/* ============================================= */}

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">

        {/* LEFT: LEAVE BALANCES + REQUISITIONS */}

        <div className="min-w-0">
          <UserDashboardCards />
        </div>

        {/* RIGHT: WORK ACTIVITY CHART */}

        <div className="min-w-0">
          <UserWorkActivity />
        </div>

      </div>

    </main>
  );
}
