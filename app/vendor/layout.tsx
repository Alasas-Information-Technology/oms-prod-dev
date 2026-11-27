import "./vendor-theme.css";
import * as React from "react";
import { VendorPortalProvider } from "@/lib/vendor-portal/i18n";
import { VendorShell } from "@/components/vendor-portal/VendorShell";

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
