"use client";

import { Suspense } from "react";

import { useAuth } from "@/context/AuthContext";

import { EmployeeDetailShell } from "@/components/oms/employees/detail/EmployeeDetailShell";

import { EmployeeDetailLoading } from "@/components/oms/employees/detail/EmployeeDetailLoading";

export default function MyProfilePage() {
  const { user, isLoading } = useAuth();

  if (isLoading || !user) {
    return (
      <EmployeeDetailLoading
        page
        title="Loading your profile"
        description="Retrieving your employee information."
      />
    );
  }

  return (
    <Suspense
      fallback={
        <EmployeeDetailLoading
          page
          title="Loading your profile"
        />
      }
    >
      <EmployeeDetailShell
        key={user.userId}
        id="me"
        initialTab="overview"
        selfProfile
      />
    </Suspense>
  );
}