"use client";

import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { useAuth } from "@/context/AuthContext";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import Search from "./Search";
import Fairness from "./Fairness";

export default function SelectionPage() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <p role="status" className="p-4">Checking access…</p>;
  const permissions = user?.permissions ?? [];
  return <ModuleTabs label="Selection" tabs={[
    { id: "search", label: "Search CVs", allowed: userHasPermission(permissions, "SELECTION_TALENT_SEARCH"), content: <Search /> },
    { id: "fairness", label: "Fairness", allowed: userHasPermission(permissions, "FAIRNESS_REPORT_VIEW"), content: <Fairness /> },
  ]} />;
}
