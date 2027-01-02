"use client";

import Link from "next/link";

import {
  Building2,
  ArrowRight,
} from "lucide-react";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

import {
  type RequestorSection,
} from "@/lib/fixtures/requestor-dashboard.fixtures";

interface RequestorAssignedSectionsProps {
  sections: RequestorSection[];
}

export function RequestorAssignedSections({
  sections,
}: RequestorAssignedSectionsProps) {
  return (
    <WidgetShell
      title="Assigned Sections"
      scopeLabel={`${sections.length} assigned`}
      minHeight={0}
      className="gap-2 rounded-xl"
    >
      <div className="flex h-full flex-col gap-3">
        <div className="overflow-hidden rounded-lg border border-border/60">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="h-8 px-3 text-[10px]">
                  Section
                </TableHead>

                <TableHead className="h-8 px-2 text-center text-[10px]">
                  Internal
                </TableHead>

                <TableHead className="h-8 px-2 text-center text-[10px]">
                  Outsource
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {sections.map((section) => (
                <TableRow key={section.id}>
                  <TableCell className="px-3 py-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="size-4" />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs font-medium">
                          {section.name}
                        </p>

                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {section.headName}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="px-2 py-2 text-center text-sm font-medium tabular-nums">
                    {section.internalCount}
                  </TableCell>

                  <TableCell className="px-2 py-2 text-center text-sm font-medium tabular-nums">
                    {section.outsourcedCount}
                  </TableCell>
                </TableRow>
              ))}

              {sections.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="py-8 text-center text-xs text-muted-foreground"
                  >
                    No assigned sections.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3">
          <Link
            href="/app/employees"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Workforce
            <ArrowRight className="size-3" />
          </Link>

          <Link
            href="/app/work-reports"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Outsource Workforce
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>
    </WidgetShell>
  );
}