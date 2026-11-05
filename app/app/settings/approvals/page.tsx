import React from "react";
import { Metadata } from "next";
import { ApprovalSettingsWorkspace } from "@/components/approval/settings/ApprovalSettingsWorkspace";

export const metadata: Metadata = {
  title: "Approval Workflow Settings | DIEZ OMS",
  description:
    "Universal Approval Engine configuration: SLA resolution thresholds, escalation rules, governance policies, version history, and outbox stream health.",
};

export default function ApprovalSettingsPage() {
  return <ApprovalSettingsWorkspace />;
}
