import { Method, account } from "./Accounts";
import { clearSecrets } from "@/components/auth/PasswordFields";
import { toast } from "sonner";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usersApi } from "@/lib/api/authorization";
import {
  changeState,
  openWork,
  nextCode,
  saveVendor,
  failure,
} from "@/lib/api/vendors";
import type { VendorRecord } from "@/lib/vendor-portal/types";

export const fields = {
  name: "Vendor name",
  code: "Code",
  contactEmail: "Contact email",
  contactPerson: "Contact person",
  phone: "Phone",
  address: "Address",
  trn: "TRN",
  oracleSupplierNumber: "Oracle supplier number",
  tradeLicenseNo: "Trade licence number",
  tradeLicenseExpiry: "Trade licence expiry",
};
export function VendorForm({
  vendor: v,
  stateOnly = false,
  done,
  dirty,
}: {
  vendor?: VendorRecord;
  stateOnly?: boolean;
  done?: () => void;
  dirty?: () => void;
}) {
  const router = useRouter();
  const [saving, busy] = useState(false),
    [error, show] = useState(""),
    [admin, include] = useState(false);
  const [search, find] = useState("");
  const contacts = useQuery({
    queryKey: ["contacts", search],
    queryFn: () =>
      usersApi.getUsers({ search, isActive: true, userType: "INTERNAL" }),
    enabled: !stateOnly && search.length > 1,
  });
  const code = useQuery({
    queryKey: ["next-code"],
    queryFn: nextCode,
    enabled: !v,
    gcTime: 0,
  });
  const work = useQuery({
    queryKey: ["open-work", v?.vendorId],
    queryFn: () => openWork(v!.vendorId),
    enabled: stateOnly && v?.active,
    gcTime: 0,
  });
  const action = stateOnly
    ? v?.active
      ? "Deactivate"
      : "Reactivate"
    : v
      ? "Save changes"
      : "Create vendor";
  return (
    <form
      className="grid gap-4 p-4 [&_input]:min-h-11"
      onChange={dirty}
      onSubmit={async (e) => {
        e.preventDefault();
        if (saving) return;
        const form = e.currentTarget,
          data = new FormData(form);
        const reason = String(data.get("reason") ?? "").trim();
        if (v && reason.length < 3)
          return show("Give a reason of at least three characters.");
        busy(true);
        show("");
        try {
          if (v && stateOnly) await changeState(v, reason);
          else {
            const firstAdmin = admin ? account(data) : undefined;
            const saved = await saveVendor(
              {
                ...Object.fromEntries(data),
                firstAdmin,
                rowVersion: v?.rowVersion,
              },
              v?.vendorId,
            );
            if (firstAdmin?.password)
              toast.success(
                <>
                  Account created. Share the temporary password with{" "}
                  <bdi>{String(firstAdmin.displayName)}</bdi> yourself. They
                  must change it when they first sign in.
                </>,
              );
            if (!v)
              router.replace(
                "/app/vendors/" +
                  encodeURIComponent(saved.vendorId) +
                  "?tab=documents",
              );
          }
          done?.();
        } catch (err) {
          show(failure(err));
        } finally {
          clearSecrets(form);
          busy(false);
        }
      }}
    >
      {stateOnly ? (
        v?.active && (
          <p role="status">
            {work.isError
              ? "Could not check open work."
              : (work.data ?? "Checking open work…")}
          </p>
        )
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => {
              const frozen =
                v?.licenceSource === "DOCUMENT" &&
                key.startsWith("tradeLicense");
              return (
                <label key={key}>
                  {fields[key]}
                  <Input
                    name={key}
                    type={
                      key === "contactEmail"
                        ? "email"
                        : key === "tradeLicenseExpiry"
                          ? "date"
                          : "text"
                    }
                    required={["name", "code", "contactEmail"].includes(key)}
                    pattern={key === "trn" ? "[0-9]{15}" : undefined}
                    disabled={frozen || Boolean(v && key === "code")}
                    defaultValue={
                      v?.[key] ?? (key === "code" ? code.data : undefined)
                    }
                  />
                  {frozen && "From the accepted trade licence"}
                </label>
              );
            })}
          </div>
          <label>
            Find DIEZ contact
            <Input
              type="search"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <label>
            DIEZ contact
            <select
              name="diezContactUserId"
              className="block min-h-11 w-full rounded-md border"
              defaultValue={v?.diezContactUserId}
            >
              <option value="">None</option>
              {v?.diezContactUserId && (
                <option value={v.diezContactUserId}>
                  {v.diezContact?.displayName}
                </option>
              )}
              {contacts.data?.data
                .filter(
                  (u) =>
                    u.profile?.displayName && u.userId !== v?.diezContactUserId,
                )
                .map((u) => (
                  <option value={u.userId} key={u.userId}>
                    {u.profile?.displayName}
                  </option>
                ))}
            </select>
          </label>
          {!v && (
            <>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={admin}
                  onChange={(e) => include(e.target.checked)}
                />
                First vendor administrator
              </label>
              {admin && (
                <>
                  <label>
                    Administrator name
                    <Input name="displayName" required />
                  </label>
                  <label>
                    Administrator email
                    <Input type="email" name="email" required />
                  </label>
                  <Method />
                </>
              )}
            </>
          )}
        </>
      )}
      {v && (
        <label>
          Reason
          <Input name="reason" required minLength={3} maxLength={400} />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <Button
        className="min-h-12 text-secondary"
        disabled={saving || Boolean(stateOnly && v?.active && !work.data)}
      >
        {action}
      </Button>
    </form>
  );
}
