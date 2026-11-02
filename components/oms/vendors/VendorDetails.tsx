
"use client";

import * as React from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  ShieldCheck,
  FileText,
  ContactRound,
} from "lucide-react";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  readVendorRecords,
  type VendorRecord,
} from "./vendor-ui-store";

function InfoField({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-[#252d55]">
        {value || "—"}
      </p>
    </div>
  );
}

function Section({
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

export function VendorDetails({ id }: { id: string }) {
  const [vendor, setVendor] =
    React.useState<VendorRecord | null>(null);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    const records = readVendorRecords();
    setVendor(records.find((v) => v.id === id) ?? null);
    setLoaded(true);
  }, [id]);

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-12">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Vendors", href: "/app/vendors" },
          { label: "Vendor Details", isCurrent: true },
        ]}
      />

      <div className="mx-auto w-full max-w-[1250px] space-y-5 px-4 pt-5 sm:px-6">
        <Link
          href="/app/vendors"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#252d55]"
        >
          <ArrowLeft className="size-4" />
          Back to Vendors
        </Link>

        {!loaded ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Loading vendor...
          </div>
        ) : !vendor ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <h1 className="text-lg font-semibold">
              Vendor not found
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              This vendor is not available in the current browser
              demonstration records.
            </p>
          </div>
        ) : (
          <>
            <div
              className="
                rounded-2xl border border-slate-200
                bg-gradient-to-br from-white to-[#f4f7ff]
                p-5
                shadow-[0_5px_0_rgba(30,41,75,0.04),0_12px_24px_rgba(30,41,75,0.09)]
              "
            >
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex size-14 items-center justify-center rounded-xl bg-indigo-50 shadow-[0_3px_0_#d5def1]">
                  <Building2 className="size-7 text-[#34416f]" />
                </div>

                <div className="min-w-0 flex-1">
                  <h1 className="break-words text-xl font-semibold text-[#252d55] sm:text-2xl">
                    {vendor.name}
                  </h1>

                  <p className="mt-1 text-sm text-slate-500">
                    {vendor.code}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        vendor.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {vendor.isActive ? "Active" : "Inactive"}
                    </span>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {vendor.accreditationStatus === "ACCREDITED"
                        ? "Accredited"
                        : vendor.accreditationStatus === "PENDING"
                          ? "Pending Accreditation"
                          : "Not Accredited"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <Section
              title="General Information"
              icon={<Building2 className="size-4" />}
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <InfoField
                  label="Registered Vendor Name"
                  value={vendor.name}
                />
                <InfoField
                  label="Vendor Code"
                  value={vendor.code}
                />
                <InfoField
                  label="Vendor Status"
                  value={vendor.isActive ? "Active" : "Inactive"}
                />
              </div>
            </Section>

            <Section
              title="Registration & Compliance"
              icon={<ShieldCheck className="size-4" />}
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <InfoField
                  label="Accreditation Status"
                  value={vendor.accreditationStatus}
                />
                <InfoField
                  label="Trade Licence Number"
                  value={vendor.tradeLicenseNo}
                />
                <InfoField
                  label="Trade Licence Expiry"
                  value={vendor.tradeLicenseExpiry}
                />
                <InfoField
                  label="TRN"
                  value={vendor.trnNumber}
                />
                <InfoField
                  label="Oracle Supplier Number"
                  value={vendor.oracleSupplierNumber}
                />
              </div>
            </Section>

            <Section
              title="Contact & Coordination"
              icon={<ContactRound className="size-4" />}
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <InfoField
                  label="Vendor Coordinator"
                  value={vendor.coordinator}
                />
                <InfoField
                  label="Email Address"
                  value={vendor.contactEmail}
                />
                <InfoField
                  label="Contact Number"
                  value={vendor.contactPhone}
                />
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {vendor.contactEmail && (
                  <a
                    href={`mailto:${vendor.contactEmail}`}
                    className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 hover:underline"
                  >
                    <Mail className="size-4" />
                    Send Email
                  </a>
                )}

                {vendor.contactPhone && (
                  <a
                    href={`tel:${vendor.contactPhone}`}
                    className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 hover:underline"
                  >
                    <Phone className="size-4" />
                    Call Contact
                  </a>
                )}
              </div>
            </Section>

            <Section
              title="Related Activity"
              icon={<FileText className="size-4" />}
            >
              <p className="text-sm leading-relaxed text-slate-500">
                Vendor requisitions, placements, contracts and
                onboarding activity will be available here when
                the actual backend APIs are connected.
              </p>
            </Section>
          </>
        )}

        <p className="text-xs text-slate-400">
          UI preview only. Supplier information is not loaded
          from the production database.
        </p>
      </div>
    </div>
  );
}
