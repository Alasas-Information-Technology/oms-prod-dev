import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApprovalProcessList } from "@/components/approval/settings/ApprovalProcessList";

export const metadata: Metadata = { title: "Approval configuration | DIEZ OMS" };

export default async function ApprovalSettingsPage({ searchParams }: {
  searchParams: Promise<{ processId?: string; tab?: string; step?: string }>;
}) {
  const { processId, tab, step } = await searchParams;
  if (typeof processId === "string" && processId.trim()) {
    const target = new URLSearchParams();
    if (tab === "versions" || tab === "history") target.set("tab", "history");
    if (tab === "rules" || tab === "used-for") target.set("tab", tab);
    if (typeof step === "string") target.set("step", step);
    redirect(`/app/settings/approvals/${encodeURIComponent(processId)}${target.size ? `?${target}` : ""}`);
  }
  return <ApprovalProcessList />;
}
