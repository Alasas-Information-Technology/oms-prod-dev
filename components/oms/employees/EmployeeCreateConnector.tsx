"use client";

import { EmployeeFormShell } from "./shell/EmployeeFormShell";

import { buildEmployeeCreatePayload } from "@/lib/employees/form/create-payload";
import { createOmsEmployee } from "@/lib/api/employees";

export function EmployeeCreateConnector() {
  return (
    <EmployeeFormShell
      mode="create"
      onSave={async (data) => {
        await createOmsEmployee(
          buildEmployeeCreatePayload(data)
        );
      }}
    />
  );
}