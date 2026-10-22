"use client";

import React from "react";
import {
  Filter,
  RotateCcw,
  Layers,
  ArrowUpDown,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { HubGroupBy, HubSortType, HubTabType } from "@/lib/approval/types";

export interface FilterBarValues {
  subjectType: string;
  stepKey: string;
  status: string;
  overdue: boolean;
  from: string;
  to: string;
  groupBy: HubGroupBy;
  sort: HubSortType;
}

interface HubFilterBarProps {
  values: FilterBarValues;
  onChange: (updates: Partial<FilterBarValues>) => void;
  onReset: () => void;
  activeTab: HubTabType;
}

const STAGE_OPTIONS = [
  { value: "ALL", label: "All Stages" },
  { value: "SECTION_HEAD", label: "Section Head" },
  { value: "DEPT_HEAD", label: "Department Head" },
  { value: "VP", label: "Vice President" },
  { value: "ORG_PRESIDENT", label: "Org President" },
  { value: "HR", label: "Human Resources" },
  { value: "FINANCE", label: "Finance & Accounting" },
  { value: "PROCUREMENT", label: "Procurement" },
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired" },
];

export function HubFilterBar({
  values,
  onChange,
  onReset,
  activeTab,
}: HubFilterBarProps) {
  const isFiltered =
    values.subjectType !== "ALL" ||
    values.stepKey !== "ALL" ||
    values.status !== "ALL" ||
    values.overdue ||
    Boolean(values.from) ||
    Boolean(values.to);

  return (
    <div className="flex flex-col gap-3 p-3.5 bg-card border border-border rounded-lg shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left Side: Select Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Module / Subject Type */}
          <div className="w-44">
            <Select
              value={values.subjectType}
              onValueChange={(val) => onChange({ subjectType: val })}
            >
              <SelectTrigger className="h-11 min-h-[44px] text-xs font-medium bg-card dark:bg-background border-border">
                <SelectValue placeholder="All Modules" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Modules</SelectItem>
                <SelectItem value="REQUISITION_LINE">Requisition Lines</SelectItem>
                <SelectItem value="REQUISITION">Requisitions</SelectItem>
                <SelectItem value="LEAVE_REQUEST">Leave Requests</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Workflow Stage */}
          <div className="w-48">
            <Select
              value={values.stepKey}
              onValueChange={(val) => onChange({ stepKey: val })}
            >
              <SelectTrigger className="h-11 min-h-[44px] text-xs font-medium bg-card dark:bg-background border-border">
                <SelectValue placeholder="All Stages" />
              </SelectTrigger>
              <SelectContent>
                {STAGE_OPTIONS.map((st) => (
                  <SelectItem key={st.value} value={st.value}>
                    {st.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status (especially useful in Completed / In progress tabs) */}
          <div className="w-40">
            <Select
              value={values.status}
              onValueChange={(val) => onChange({ status: val })}
            >
              <SelectTrigger className="h-11 min-h-[44px] text-xs font-medium bg-card dark:bg-background border-border">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((st) => (
                  <SelectItem key={st.value} value={st.value}>
                    {st.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Overdue Only Filter */}
          <button
            type="button"
            onClick={() => onChange({ overdue: !values.overdue })}
            className={`h-11 min-h-[44px] px-3.5 rounded-md border text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${values.overdue
                ? "bg-destructive/10 border-destructive/40 text-destructive shadow-xs font-semibold"
                : "bg-card dark:bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Overdue only</span>
          </button>
        </div>

        {/* Right Side: Group By Toggle, Sort, Reset */}
        <div className="flex flex-wrap items-center gap-3 ml-auto">
          {/* Group by Request Toggle */}
          <div className="flex items-center gap-2 h-11 px-3 py-1 rounded-md border border-border bg-background">
            <Layers className="h-4 w-4 text-muted-foreground" />
            <Label htmlFor="group-toggle" className="text-xs font-medium cursor-pointer">
              Group by request
            </Label>
            <Switch
              id="group-toggle"
              checked={values.groupBy === "request"}
              onCheckedChange={(checked) =>
                onChange({ groupBy: checked ? "request" : "none" })
              }
            />
          </div>

          {/* Sort By Dropdown */}
          <div className="w-40">
            <Select
              value={values.sort}
              onValueChange={(val) => onChange({ sort: val as HubSortType })}
            >
              <SelectTrigger className="h-11 min-h-[44px] text-xs font-medium bg-card dark:bg-background border-border gap-1">
                <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="due">Earliest Due</SelectItem>
                <SelectItem value="submitted">Submission Date</SelectItem>
                <SelectItem value="updated">Recently Updated</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reset Filters Button */}
          {isFiltered && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-11 min-h-[44px] px-3 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1.5 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          )}
        </div>
      </div>

      {/* Date Range Sub-row (active or expandable) */}
      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/60">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mr-1">
          <Calendar className="h-3.5 w-3.5" />
          <span>Date Submitted:</span>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={values.from}
            onChange={(e) => onChange({ from: e.target.value })}
            className="h-9 w-36 text-xs bg-card dark:bg-background border-border"
            placeholder="From"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            value={values.to}
            onChange={(e) => onChange({ to: e.target.value })}
            className="h-9 w-36 text-xs bg-card dark:bg-background border-border"
            placeholder="To"
          />
          {(values.from || values.to) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange({ from: "", to: "" })}
              className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              Clear dates
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
