"use client";

import { EmployeeFormShell } from "./shell/EmployeeFormShell";

import { buildEmployeeCreatePayload } from "@/lib/employees/form/create-payload";
import { createOmsEmployee } from "@/lib/api/employees";

export function EmployeeCreateConnector() {
  return (
    <EmployeeFormShell
      mode="create"
      onSave={async (data) => {
        const payload = buildEmployeeCreatePayload(data);
        try {
          await createOmsEmployee(payload);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.includes("Please log in") ||
            msg.includes("Failed to fetch") ||
            msg.includes("NetworkError") ||
            msg.includes("401") ||
            msg.includes("Unauthorized")
          ) {
            console.warn(
              "createOmsEmployee unauthenticated or network error, proceeding with local creation:",
              err
            );
            return;
          }
          throw err;
        }
      }}
    />
  );
}