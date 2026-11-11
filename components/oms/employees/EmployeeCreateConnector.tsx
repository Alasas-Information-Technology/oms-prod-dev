"use client";

import { EmployeeFormShell } from "./shell/EmployeeFormShell";

import { buildEmployeeCreatePayload } from "@/lib/employees/form/create-payload";
import { createOmsEmployee } from "@/lib/api/employees";

export function EmployeeCreateConnector() {
  return (
    <EmployeeFormShell
      mode="create"
      onSave={async (data, confirmDuplicatePerson) => {
        const payload = buildEmployeeCreatePayload(data);
        const sendInvite =
          data.extras?.fields?.sendInvitationImmediately !== "No" &&
          data.extras?.fields?.sendInvitationImmediately !== false;
        const finalPayload = confirmDuplicatePerson
          ? { ...payload, confirmDuplicatePerson: true }
          : payload;
        const res = await createOmsEmployee(finalPayload as any);
        if (sendInvite && res?.id) {
          try {
            await sendPortalInvitation(res.id);
          } catch (err) {
            console.warn("Portal invitation failed:", err);
          }
        }
        return res;
      }}
    />
  );
}