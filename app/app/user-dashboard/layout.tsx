import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "My Dashboard | RASIKH - DIEZ OMS" },
};

export default function UserDashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
