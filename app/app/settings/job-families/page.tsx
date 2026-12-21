"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePermission } from "@/hooks/usePermission";
import { userHasRole } from "@/lib/navigation/internal-nav";
import { ModuleTabs } from "@/components/ui/ModuleTabs";
import { JobFamilyCriteria } from "@/components/oms/settings/job-families/JobFamilyCriteria";
import { listJobFamilies } from "@/lib/kscr/api";
import Families from "./Families";
import Profiles from "./Profiles";

function Certifications() {
  const [chosen, setChosen] = useState("");
  const families = useQuery({ queryKey: ["kscr", "certification-families"], queryFn: listJobFamilies });
  if (families.isPending) return <p role="status">Loading job families…</p>;
  if (families.isError) return <p role="alert">Couldn’t load job families.</p>;
  if (!families.data.length) return <p>No job families available.</p>;
  const id = chosen || families.data[0].jobFamilyId;
  return <section className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
    <h1 className="text-2xl font-semibold">Certifications</h1>
    <label className="block">Job family
      <select value={id} onChange={event => setChosen(event.target.value)} className="mt-2 block min-h-11 w-full rounded-md border bg-card px-3">
        {families.data.map(family => <option key={family.jobFamilyId} value={family.jobFamilyId}>{family.familyName}</option>)}
      </select>
    </label>
    <JobFamilyCriteria key={id} familyId={id} certificationsOnly />
  </section>;
}

export default function JobFamiliesPage() {
  const { user, isSuperAdmin } = usePermission();
  if (!user) return null;
  const allowed = isSuperAdmin || userHasRole(user.roles, ["SYSTEM_ADMIN", "HR", "HR_SPECIALIST"]);
  return <ModuleTabs label="Hiring and KSCR" tabs={[
    { id: "families", label: "Job families", allowed, content: <Families /> },
    { id: "profiles", label: "Job profiles", allowed, content: <Profiles /> },
    { id: "certifications", label: "Certifications", allowed, content: <Certifications /> },
  ]} />;
}
