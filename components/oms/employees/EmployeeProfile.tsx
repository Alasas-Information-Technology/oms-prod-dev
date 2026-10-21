
"use client";

import { EmployeeForm } from "./EmployeeForm";

export function EmployeeProfile({
  id,
}: {
  id: string;
}) {
  return (
    <EmployeeForm
      employeeId={id}
      mode="view"
    />
  );
}
