"use client";

import { useQuery } from "@tanstack/react-query";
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
import { getApprovalCatalog } from "@/lib/approval-config/api";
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

const ORG_LEVEL_STEP_KEY: Record<string, string> = {
  SECTION: "SECTION_HEAD",
  DEPARTMENT: "DEPARTMENT_HEAD",
  VP: "VP",
  BU_SECTOR: "BU_HEAD",
  EXEC_CHAIR: "EXEC_CHAIR",
  CHAIR: "CHAIR",
};

const NON_ORG_STAGE_OPTIONS = [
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
  const { data: catalog } = useQuery({
    queryKey: ["approval-config", "catalog"],
    queryFn: () => getApprovalCatalog(),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const stageOptions = [
    { value: "ALL", label: "All Stages" },
    ...(catalog?.orgLevels ?? []).map(({ code, name }) => ({
      value: ORG_LEVEL_STEP_KEY[code] ?? code,
      label: name,
    })),
    ...NON_ORG_STAGE_OPTIONS,
  ];

  const extraCount = Number(values.status !== "ALL") + Number(Boolean(values.from || values.to));
  const isFiltered = values.subjectType !== "ALL" || values.stepKey !== "ALL" || values.overdue || extraCount > 0;

  function selectFilter(key: "subjectType" | "stepKey" | "status", label: string, options: typeof MODULE_OPTIONS) {
    return (
      <Select value={values[key]} onValueChange={(value) => onChange({ [key]: value })}>
        <SelectTrigger size="sm" aria-label={label} className={values[key] === "ALL" ? "min-h-9 bg-card" : "min-h-9 border-primary/40 bg-primary/10 text-foreground"}>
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
        <div>{selectFilter("stepKey", "Workflow stage", stageOptions)}</div>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={values.overdue}
          onClick={() => onChange({ overdue: !values.overdue })}
          className="h-9 gap-1.5 px-2.5 text-xs aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-foreground"
        >
          <AlertTriangle aria-hidden="true" className="size-3.5" />
          Overdue only
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 gap-1.5 px-2.5 text-xs">
              <Filter aria-hidden="true" className="size-3.5 text-muted-foreground" />
              More filters{extraCount > 0 && <span className="rounded bg-primary/10 px-1.5">{extraCount}</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" aria-label="More approval filters" className="w-72 max-w-[calc(100vw-1.5rem)] space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs font-medium">Status</span>
              {selectFilter("status", "Status", STATUS_OPTIONS)}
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
            <fieldset className="space-y-2 border-t border-border pt-2">
              <legend className="pr-2 text-xs font-medium">Queue display</legend>
              <div className="flex min-h-9 items-center justify-between gap-2">
                <Label htmlFor="group-toggle" className="flex items-center gap-1.5 text-xs">
                  <Layers aria-hidden="true" className="size-3.5 text-muted-foreground" />Group by request
                </Label>
                <Switch id="group-toggle" checked={values.groupBy === "request"} onCheckedChange={(checked) => onChange({ groupBy: checked ? "request" : "none" })} />
              </div>
              <Select value={values.sort} onValueChange={(sort) => onChange({ sort: sort as HubSortType })}>
                <SelectTrigger size="sm" aria-label="Sort approvals" className="w-full bg-card">
                  <ArrowUpDown aria-hidden="true" className="size-3.5 text-muted-foreground" /><SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="due">Earliest due</SelectItem>
                  <SelectItem value="submitted">Submission date</SelectItem>
                  <SelectItem value="updated">Recently updated</SelectItem>
                </SelectContent>
              </Select>
            </fieldset>
          </PopoverContent>
        </Popover>
        {isFiltered && <Button variant="ghost" size="sm" className="h-9 px-2 text-xs" onClick={onReset}><RotateCcw aria-hidden="true" className="size-3.5" />Reset</Button>}
      </div>
    </div>
  );
}
