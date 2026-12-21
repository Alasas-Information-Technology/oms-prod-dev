import type { Metadata } from "next";
import { ApprovalProcessList } from "@/components/approval/settings/ApprovalProcessList";

export const metadata: Metadata = { title: "Approval configuration | DIEZ OMS" };

export default function ApprovalSettingsPage() {
  return <ApprovalProcessList />;
}
