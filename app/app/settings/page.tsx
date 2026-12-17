"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { INTERNAL_NAV_GROUPS } from "@/lib/navigation/internal-nav";
import { Card } from "@/components/ui/card";

const entries = INTERNAL_NAV_GROUPS.flatMap(group => group.items.flatMap(item => item.items ?? []));

export default function SettingsHome() {
  const { user, can, canAny, isSuperAdmin } = usePermission();
  if (!user) return null;
  const permitted = (id: string) => isSuperAdmin || Boolean(entries.find(item => item.id === id)?.isPermitted?.(user));
  const employee = canAny(["EMPLOYEE_DOCUMENT_TYPE_MANAGE", "EMPLOYEE_FILES_ADMIN"]);
  const vendor = can("VENDOR_DOCUMENT_REQUIREMENTS_MANAGE");
  const groups = [
    { name: "Requests and approvals", cards: [
      { title: "Requisitions", path: "requisitions", show: permitted("sub-requisition-settings") },
      { title: "Approvals", path: "approvals", show: can("APPROVAL_DESIGN_VIEW") },
      { title: "Sourcing", path: "sourcing", show: permitted("sub-sourcing-settings") },
    ] },
    { name: "Hiring and KSCR", cards: [
      { title: "Job families", path: "job-families", show: permitted("sub-kscr-job-families") },
    ] },
    { name: "People and leave", cards: [
      { title: "Leave setup", path: "leave", show: permitted("sub-leave-setup") },
    ] },
    { name: "Vendors and documents", cards: [
      { title: "Document types", path: employee ? "document-types" : "document-types?tab=company", show: employee || vendor },
    ] },
    { name: "Budget", cards: [
      { title: "Budget setup", path: "budget", show: isSuperAdmin },
    ] },
  ];
  return <main className="mx-auto w-full max-w-6xl space-y-7 p-4 sm:p-6">
    <h1 className="text-2xl font-bold">Settings</h1>
    {groups.map(group => {
      const visible = group.cards.filter(card => card.show);
      return visible.length > 0 && <section key={group.name} className="space-y-3">
        <h2 className="font-semibold">{group.name}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map(card => <Card key={card.path} className="p-0">
            <Link href={`/app/settings/${card.path}`} className="flex min-h-12 items-center justify-between gap-3 rounded-xl p-4 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
              {card.title}<ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
            </Link>
          </Card>)}
        </div>
      </section>;
    })}
    {!groups.some(group => group.cards.some(card => card.show)) && <p>No settings are available for this account.</p>}
  </main>;
}
