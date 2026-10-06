"use client";

import { useState } from "react";
import { Search, Building2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const departmentBudgets = [
  { department: "IT", year: "2026", allocated: "AED 1,000,000", committed: "AED 650,000", available: "AED 350,000", utilization: "65%" },
  { department: "Operations", year: "2026", allocated: "AED 2,000,000", committed: "AED 1,200,000", available: "AED 800,000", utilization: "60%" },
  { department: "HR", year: "2026", allocated: "AED 500,000", committed: "AED 300,000", available: "AED 200,000", utilization: "60%" },
  { department: "Finance", year: "2025", allocated: "AED 700,000", committed: "AED 420,000", available: "AED 280,000", utilization: "60%" },
  { department: "Procurement", year: "2025", allocated: "AED 800,000", committed: "AED 510,000", available: "AED 290,000", utilization: "64%" },
  { department: "Marketing", year: "2026", allocated: "AED 400,000", committed: "AED 220,000", available: "AED 180,000", utilization: "55%" },
  { department: "Facilities", year: "2026", allocated: "AED 900,000", committed: "AED 700,000", available: "AED 200,000", utilization: "78%" },
];

export function DepartmentBudgetTable() {
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("2026");

  const filteredData = departmentBudgets.filter(
    (item) =>
      item.department.toLowerCase().includes(search.toLowerCase()) &&
      (year === "all" || item.year === year)
  );

  return (
    <div className="flex flex-col space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-lg border border-border/80 shadow-2xs">
        <div className="relative flex-1 max-w-md w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 min-h-[40px] text-sm bg-surface-2/60 border-border/80"
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium">Year:</span>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="h-9 w-[110px] rounded-lg border border-border/80 bg-surface-2/60 text-xs">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="2026">2026</SelectItem>
                <SelectItem value="2025">2025</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <span className="text-xs text-muted-foreground">
            Total: <strong className="text-foreground font-semibold">{filteredData.length}</strong>
          </span>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="flex flex-col justify-between rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs">
        <div className="overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40 sticky top-0 z-10">
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pl-6">
                  Department
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Year
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Allocated
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Committed
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Available
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 text-right pr-6">
                  Utilization
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-14 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
                        <Building2 className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">No departments found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        Try clearing or modifying your search filter.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredData.map((row, index) => (
                  <TableRow
                    key={index}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    <TableCell className="pl-6 py-3.5 font-medium text-foreground">
                      {row.department}
                    </TableCell>
                    <TableCell className="py-3.5 text-sm">{row.year}</TableCell>
                    <TableCell className="py-3.5 text-sm font-mono">{row.allocated}</TableCell>
                    <TableCell className="py-3.5 text-sm font-mono">{row.committed}</TableCell>
                    <TableCell className="py-3.5 text-sm font-mono">{row.available}</TableCell>
                    <TableCell className="py-3.5 text-right pr-6 text-sm font-semibold text-foreground">
                      {row.utilization}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border/70 bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground shrink-0">
          <span>
            Showing <strong className="text-foreground font-semibold">{filteredData.length}</strong> department budgets
          </span>
        </div>
      </div>
    </div>
  );
}
