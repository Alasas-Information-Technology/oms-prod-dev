"use client";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Funnel } from "lucide-react";

const activities = [
  {
    action: "Budget Allocated",
    department: "IT",
    type: "Allocation",
    date: "22 Mar 2026",
    amount: "AED 250,000",
  },
  {
    action: "Manpower Request Approved",
    department: "HR",
    type: "Commitment",
    date: "23 Mar 2026",
    amount: "AED 45,000",
  },
  {
    action: "Budget Supplement Approved",
    department: "Finance",
    type: "Supplement",
    date: "24 Mar 2026",
    amount: "AED 100,000",
  },
  {
    action: "Vendor Budget Assigned",
    department: "Procurement",
    type: "Allocation",
    date: "25 Mar 2026",
    amount: "AED 75,000",
  },
  {
    action: "Budget Transfer",
    department: "Operations",
    type: "Transfer",
    date: "26 Mar 2026",
    amount: "AED 50,000",
  },
];

export function RecentBudgetActivities() {
  return (
    <div className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs w-full flex flex-col justify-between">
      <div className="p-4 border-b border-border/70 flex items-center justify-between bg-card">
        <div>
          <h3 className="font-semibold text-base text-foreground">
            Recent Budget Activities
          </h3>
          <p className="text-xs text-muted-foreground">
            Latest budget transactions and approvals
          </p>
        </div>

        <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg">
          <Funnel className="h-4 w-4" />
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40">
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pl-6">Action</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">Department</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">Type</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">Date</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 text-right pr-6">Amount</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {activities.slice(0, 5).map((activity) => (
              <TableRow key={activity.action} className="hover:bg-muted/30 transition-colors border-b border-border/60">
                <TableCell className="pl-6 py-3.5 font-medium text-foreground">{activity.action}</TableCell>
                <TableCell className="py-3.5 text-sm">{activity.department}</TableCell>
                <TableCell className="py-3.5 text-sm">{activity.type}</TableCell>
                <TableCell className="py-3.5 text-sm text-muted-foreground">{activity.date}</TableCell>
                <TableCell className="text-right pr-6 py-3.5 font-medium font-mono text-sm">
                  {activity.amount}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="px-6 py-3 border-t border-border/70 bg-muted/20 text-xs text-muted-foreground">
        Showing <strong className="text-foreground font-semibold">5</strong> recent activities
      </div>
    </div>
  );
}
