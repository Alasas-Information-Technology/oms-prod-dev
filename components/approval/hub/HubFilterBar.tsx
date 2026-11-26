"use client";

import React from "react";
import {
  Filter,
  RotateCcw,
  Layers,
  ArrowUpDown,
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
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { HubGroupBy, HubSortType } from "@/lib/approval/types";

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

const MODULE_OPTIONS = [
  { value: "ALL", label: "All modules" },
  { value: "REQUISITION_LINE", label: "Requisition lines" },
  { value: "REQUISITION", label: "Requisitions" },
  { value: "LEAVE_REQUEST", label: "Leave requests" },
];

export function HubFilterBar({ values, onChange, onReset }: HubFilterBarProps) {
  const extraCount = Number(values.status !== "ALL") + Number(values.overdue) + Number(Boolean(values.from || values.to));
  const isFiltered = values.subjectType !== "ALL" || values.stepKey !== "ALL" || extraCount > 0;

  function selectFilter(key: "subjectType" | "stepKey" | "status", label: string, options: typeof MODULE_OPTIONS) {
    return (
      <Select value={values[key]} onValueChange={(value) => onChange({ [key]: value })}>
        <SelectTrigger size="sm" aria-label={label} className={values[key] === "ALL" ? "bg-card" : "border-primary/40 bg-primary/10"}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
        </SelectContent>
      </Select>
    );
  }

  return (
    <div className="contents">
      <div className="flex max-w-full flex-wrap items-center gap-1.5">
        <div>{selectFilter("subjectType", "Module", MODULE_OPTIONS)}</div>
        <div>{selectFilter("stepKey", "Workflow stage", STAGE_OPTIONS)}</div>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs">
              <Filter aria-hidden="true" className="size-3.5 text-primary" />
              More filters{extraCount > 0 && <span className="rounded bg-primary/10 px-1.5">{extraCount}</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" aria-label="More approval filters" className="w-72 max-w-[calc(100vw-1.5rem)] space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs font-medium">Status</span>
              {selectFilter("status", "Status", STATUS_OPTIONS)}
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="approval-overdue" className="flex items-center gap-2"><AlertTriangle className="size-4 text-amber-600" />Overdue only</Label>
              <Switch id="approval-overdue" checked={values.overdue} onCheckedChange={(overdue) => onChange({ overdue })} />
            </div>
            <fieldset className="space-y-2 border-t border-border pt-2">
              <legend className="pr-2 text-xs font-medium">Date submitted</legend>
              {(["from", "to"] as const).map((key) => (
                <label key={key} className="flex items-center justify-between gap-3 text-xs">
                  {key === "from" ? "From" : "To"}
                  <Input type="date" value={values[key]} onChange={(e) => onChange({ [key]: e.target.value })} className="h-8 min-h-0 w-40 text-xs" />
                </label>
              ))}
              {(values.from || values.to) && <Button variant="ghost" size="sm" onClick={() => onChange({ from: "", to: "" })}>Clear dates</Button>}
            </fieldset>
          </PopoverContent>
        </Popover>
        {isFiltered && <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={onReset}><RotateCcw className="size-3.5" />Reset</Button>}
      </div>
      <div className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1.5">
        <div className="flex min-h-8 items-center gap-1.5">
          <Layers aria-hidden="true" className="size-3.5 text-muted-foreground" />
          <Label htmlFor="group-toggle" className="text-xs">Group by request</Label>
          <Switch id="group-toggle" checked={values.groupBy === "request"} onCheckedChange={(checked) => onChange({ groupBy: checked ? "request" : "none" })} />
        </div>
        <Select value={values.sort} onValueChange={(sort) => onChange({ sort: sort as HubSortType })}>
          <SelectTrigger size="sm" aria-label="Sort approvals" className="w-auto bg-card">
            <ArrowUpDown aria-hidden="true" className="size-3.5 text-muted-foreground" /><SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="due">Earliest due</SelectItem>
            <SelectItem value="submitted">Submission date</SelectItem>
            <SelectItem value="updated">Recently updated</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
