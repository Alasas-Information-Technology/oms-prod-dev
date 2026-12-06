import "./vendor-theme.css";
import * as React from "react";
import type { Metadata } from "next";
import { VendorPortalProvider } from "@/lib/vendor-portal/i18n";
import { VendorShell } from "@/components/vendor-portal/VendorShell";

export const metadata: Metadata = {
  title: {
    template: "%s | DIEZ Vendor Portal",
    default: "Vendor Portal | DIEZ OMS",
  },
  description: "Secure vendor accreditation, tender submission, and workforce operations portal for DIEZ partners.",
};

export default function VendorPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <VendorPortalProvider>
      <VendorShell>{children}</VendorShell>
    </VendorPortalProvider>
  );
}
