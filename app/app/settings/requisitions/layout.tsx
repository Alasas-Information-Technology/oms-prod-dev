import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Requisition settings",
};

export default function RequisitionSettingsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
