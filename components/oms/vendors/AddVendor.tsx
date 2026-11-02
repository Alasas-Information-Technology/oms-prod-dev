
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  Building2,
  ShieldCheck,
  ContactRound,
  Save,
} from "lucide-react";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  addVendorRecord,
  type VendorRecord,
} from "./vendor-ui-store";

type VendorDraft = Omit<VendorRecord, "id">;

const EMPTY_VENDOR: VendorDraft = {
  name: "",
  code: "",
  accreditationStatus: "PENDING",
  tradeLicenseNo: "",
  tradeLicenseExpiry: "",
  trnNumber: "",
  contactEmail: "",
  contactPhone: "",
  coordinator: "",
  oracleSupplierNumber: "",
  isActive: true,
};

type FormFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  maxLength?: number;
  placeholder?: string;
};

function FormField({
  label,
  value,
  onChange,
  required = false,
  type = "text",
  maxLength,
  placeholder,
}: FormFieldProps) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-semibold text-[#252d55]">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>

      <input
        type={type}
        required={required}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="
          h-11 w-full min-w-0 rounded-lg
          border border-slate-200 bg-white px-3
          text-sm text-[#252d55]
          outline-none transition-all
          focus:border-blue-400 focus:ring-2 focus:ring-blue-100
        "
      />
    </label>
  );
}

function FormSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      className="
        rounded-2xl border border-slate-200
        bg-gradient-to-br from-white to-slate-50
        p-5
        shadow-[0_4px_0_rgba(30,41,75,0.035),0_10px_18px_rgba(30,41,75,0.07)]
      "
    >
      <h2 className="mb-5 flex items-center gap-2 text-base font-semibold text-[#252d55]">
        {icon}
        {title}
      </h2>

      {children}
    </section>
  );
}

export function AddVendor() {
  const router = useRouter();

  const [draft, setDraft] =
    React.useState<VendorDraft>(EMPTY_VENDOR);

  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  function update<K extends keyof VendorDraft>(
    key: K,
    value: VendorDraft[K]
  ) {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!draft.name.trim() || !draft.code.trim()) {
      setError("Vendor name and vendor code are required.");
      return;
    }

    if (draft.tradeLicenseExpiry) {
      const date = new Date(
        `${draft.tradeLicenseExpiry}T00:00:00`
      );

      if (Number.isNaN(date.getTime())) {
        setError("Please enter a valid licence expiry date.");
        return;
      }
    }

    setSaving(true);

    try {
      const id = crypto.randomUUID();

      addVendorRecord({
        ...draft,
        id,
        name: draft.name.trim(),
        code: draft.code.trim(),
        contactEmail: draft.contactEmail.trim(),
      });

      router.push(
        `/app/vendors/${encodeURIComponent(id)}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save the vendor."
      );
      setSaving(false);
    }
  }

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-12">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Vendors", href: "/app/vendors" },
          { label: "Add Vendor", isCurrent: true },
        ]}
      />

      <div className="mx-auto w-full max-w-[1160px] space-y-5 px-4 pt-5 sm:px-6">
        <Link
          href="/app/vendors"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#252d55]"
        >
          <ArrowLeft className="size-4" />
          Back to Vendors
        </Link>

        <div>
          <h1 className="text-2xl font-semibold text-[#252d55]">
            Register New Vendor
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create a new supplier profile for the outsourcing
            management system.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <FormSection
            title="General Information"
            icon={<Building2 className="size-4" />}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Vendor Name"
                required
                value={draft.name}
                maxLength={200}
                placeholder="Enter registered company name"
                onChange={(v) => update("name", v)}
              />

              <FormField
                label="Vendor Code"
                required
                value={draft.code}
                maxLength={20}
                placeholder="e.g. FALCON_TECH"
                onChange={(v) => update("code", v)}
              />

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#252d55]">
                  Accreditation Status
                </span>

                <select
                  value={draft.accreditationStatus}
                  onChange={(event) =>
                    update(
                      "accreditationStatus",
                      event.target.value as VendorDraft["accreditationStatus"]
                    )
                  }
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#252d55] outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value="PENDING">Pending</option>
                  <option value="ACCREDITED">Accredited</option>
                  <option value="REJECTED">Not Accredited</option>
                </select>
              </label>

              <label className="flex items-center gap-3 self-end rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-[#252d55]">
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(event) =>
                    update("isActive", event.target.checked)
                  }
                  className="size-4 accent-[#252d55]"
                />
                Active Vendor
              </label>
            </div>
          </FormSection>

          <FormSection
            title="Registration & Compliance"
            icon={<ShieldCheck className="size-4" />}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Trade Licence Number"
                value={draft.tradeLicenseNo}
                maxLength={50}
                placeholder="Enter trade licence number"
                onChange={(v) =>
                  update("tradeLicenseNo", v)
                }
              />

              <FormField
                label="Trade Licence Expiry"
                type="date"
                value={draft.tradeLicenseExpiry}
                onChange={(v) =>
                  update("tradeLicenseExpiry", v)
                }
              />

              <FormField
                label="Tax Registration Number (TRN)"
                value={draft.trnNumber}
                maxLength={20}
                placeholder="Enter TRN"
                onChange={(v) => update("trnNumber", v)}
              />

              <FormField
                label="Oracle Supplier Number"
                value={draft.oracleSupplierNumber}
                maxLength={30}
                placeholder="Enter Oracle supplier number"
                onChange={(v) =>
                  update("oracleSupplierNumber", v)
                }
              />
            </div>
          </FormSection>

          <FormSection
            title="Contact & Coordination"
            icon={<ContactRound className="size-4" />}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Coordinator (Demo Name)"
                value={draft.coordinator}
                placeholder="Enter coordinator name"
                onChange={(v) =>
                  update("coordinator", v)
                }
              />

              <FormField
                label="Contact Email"
                type="email"
                value={draft.contactEmail}
                maxLength={255}
                placeholder="vendor@company.com"
                onChange={(v) =>
                  update("contactEmail", v)
                }
              />

              <FormField
                label="Contact Number"
                type="tel"
                value={draft.contactPhone}
                maxLength={30}
                placeholder="+971..."
                onChange={(v) =>
                  update("contactPhone", v)
                }
              />
            </div>

            <p className="mt-4 text-xs text-slate-500">
              The production version should use an internal user
              selector for the coordinator ID. This form uses a
              text field for UI testing.
            </p>
          </FormSection>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <Link
              href="/app/vendors"
              className="inline-flex h-11 items-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-[#252d55] hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="
                inline-flex h-11 items-center gap-2
                rounded-lg bg-[#252d55] px-5
                text-sm font-semibold text-white
                shadow-[0_3px_0_#171d39,0_8px_14px_rgba(25,34,70,0.14)]
                transition-all hover:bg-[#343e70]
                disabled:cursor-not-allowed disabled:opacity-60
              "
            >
              <Save className="size-4" />
              {saving ? "Saving..." : "Add Vendor (Demo)"}
            </button>
          </div>
        </form>

        <p className="text-xs text-slate-400">
          This is a UI-only form. Records are stored locally
          in the browser, not in the OMS database.
        </p>
      </div>
    </div>
  );
}
