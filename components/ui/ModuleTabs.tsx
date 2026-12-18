"use client";

import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type ModuleTab = { id: string; label: string; content: ReactNode; allowed?: boolean };

export function ModuleTabs({ label, tabs, param = "tab" }: {
  label: string;
  tabs: ModuleTab[];
  param?: string;
}) {
  const params = useSearchParams();
  const visible = tabs.filter(tab => tab.allowed !== false);
  const active = visible.find(tab => tab.id === params.get(param)) ?? visible[0];
  if (!active) return <p className="p-4" role="alert">You don’t have access to this page.</p>;
  function select(id: string) {
    const url = new URL(window.location.href);
    url.searchParams.set(param, id);
    if (param === "type") {
      url.searchParams.delete("selected");
      url.searchParams.delete("panel");
    }
    url.hash = "";
    window.history.pushState(null, "", url);
  }
  return <Tabs value={active.id} onValueChange={select} activationMode="manual" className="w-full min-w-0">
    <TabsList aria-label={label} className="px-4 sm:px-6">
      {visible.map(tab => <TabsTrigger key={tab.id} value={tab.id} className="min-h-11 shrink-0">{tab.label}</TabsTrigger>)}
    </TabsList>
    {visible.map(tab => (
      <TabsContent key={tab.id} value={tab.id} className="min-w-0">
        {tab.content}
      </TabsContent>
    ))}
  </Tabs>;
}
