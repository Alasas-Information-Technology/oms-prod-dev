"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { settingsGroups } from "@/lib/navigation/internal-nav";
import { Card } from "@/components/ui/card";

export default function SettingsHome() {
  const { user } = usePermission();
  if (!user) return null;
  const groups = settingsGroups(user);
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
