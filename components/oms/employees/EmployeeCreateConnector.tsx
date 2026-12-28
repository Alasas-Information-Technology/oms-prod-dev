"use client";

import { EmployeeFormShell } from "./shell/EmployeeFormShell";

import { buildEmployeeCreatePayload } from "@/lib/employees/form/create-payload";
import { createOmsEmployee, sendPortalInvitation } from "@/lib/api/employees";

export function EmployeeCreateConnector() {
  return (
    <EmployeeFormShell
      mode="create"
      onSave={async (data, confirmDuplicatePerson) => {
        const payload = buildEmployeeCreatePayload(data);
        const sendInviteRaw = data.extras?.fields?.sendInvitationImmediately;
        const sendInvite =
          sendInviteRaw !== "No" && sendInviteRaw !== "false";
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