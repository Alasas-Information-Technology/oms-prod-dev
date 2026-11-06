
"use client";

import type { ReactNode } from "react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  type DocsTab,
  getDocCounts,
} from "@/lib/my-docs";

type Props = {
  value: DocsTab;
  onChange: (tab: DocsTab) => void;
  counts: ReturnType<typeof getDocCounts>;
  children: ReactNode;
};

export function MyDocsTabs({
  value,
  onChange,
  counts,
  children,
}: Props) {
  return (
    <Tabs
      value={value}
      onValueChange={(v) => onChange(v as DocsTab)}
      className="w-full min-w-0"
    >
      <div className="w-full overflow-x-auto pb-1">
        <TabsList
          aria-label="Document sections"
          className="inline-flex h-auto min-w-max flex-wrap gap-1 bg-transparent p-0"
        >
          <TabsTrigger value="all">
            My Documents
          </TabsTrigger>

          <TabsTrigger value="compliance">
            Compliance Status
          </TabsTrigger>

          <TabsTrigger value="expiring">
            Expiring Soon ({counts.expiring})
          </TabsTrigger>

          <TabsTrigger value="missing">
            Missing ({counts.missing})
          </TabsTrigger>

          <TabsTrigger value="history">
            History
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value={value} className="mt-4 min-w-0">
        {children}
      </TabsContent>
    </Tabs>
  );
}
