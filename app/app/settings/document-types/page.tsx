import React from "react";
import { Metadata } from "next";
import { DocumentTypesWorkspace } from "@/components/oms/settings/document-types";

export const metadata: Metadata = {
  title: "Document Types Settings | DIEZ OMS",
  description:
    "Enterprise document type registry, onboarding mandatory document compliance, OCR/MRZ date extraction, and retention settings.",
};

export default function DocumentTypesSettingsPage() {
  return <DocumentTypesWorkspace />;
}

