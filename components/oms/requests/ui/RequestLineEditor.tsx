"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  X,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  TrendingUp,
  Calendar,
  Users,
  Briefcase,
  Clock,
  ArrowRight,
  Info,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ReqButton,
  ReqField,
  ReqInput,
  ReqSelect,
  ReqNumberInput,
  ReqMoneyInput,
  ReqSwitch,
  ReqCard,
  ReqBanner,
} from "./req-components";
import {
  RequestLine,
  RequestLineAssignment,
  RequestLineCommercials,
} from "../foundation/requisition.types";
import {
  getDepartmentsForUser,
  getBudgetLinesForDepartment,
  getEngagementModels,
  BudgetLineOption,
  DepartmentOption,
} from "../foundation/master-adapters";
import {
  calculatePerPersonCost,
  calculateLineTotal,
  budgetCheck,
  rateRange,
} from "../foundation/cost-helpers";
import {
  TEMPORARY_LOCATIONS,
  TEMPORARY_PROJECTS,
} from "../temporary-lookups";
import { ORG_UNITS } from "@/src/lib/demo-data/org";

interface RequestLineEditorProps {
  isOpen: boolean;
  lineIndex: number;
  lineData?: RequestLine | null;
  jobTitle?: string;
  onSave: (line: RequestLine) => void;
  onCancel: () => void;
}

const DURATION_OPTIONS = [
  { value: "1", label: "1 Month" },
  { value: "3", label: "3 Months" },
  { value: "6", label: "6 Months" },
  { value: "9", label: "9 Months" },
  { value: "12", label: "12 Months" },
  { value: "18", label: "18 Months" },
  { value: "24", label: "24 Months" },
  { value: "36", label: "36 Months" },
];

const HISTORICAL_RATE_DATA = [
  { month: "Oct", rate: 20500 },
  { month: "Nov", rate: 21000 },
  { month: "Dec", rate: 21200 },
  { month: "Jan", rate: 21500 },
  { month: "Feb", rate: 21800 },
  { month: "Mar", rate: 22000 },
];

export function RequestLineEditor({
  isOpen,
  lineIndex,
  lineData,
  jobTitle = "Oracle HCM Functional Consultant",
  onSave,
  onCancel,
}: RequestLineEditorProps) {
  // Master options
  const departments = useMemo(() => getDepartmentsForUser(), []);
  const engagementModels = useMemo(() => getEngagementModels(), []);
  const locationOptions = useMemo(
    () => TEMPORARY_LOCATIONS.map((l) => ({ value: l.name, label: l.name })),
    []
  );
  const projectOptions = useMemo(
    () => TEMPORARY_PROJECTS.map((p) => ({ value: p.name, label: p.name })),
    []
  );

  // Form State
  const [location, setLocation] = useState<string>("Dubai Silicon Oasis Campus");
  const [isRemoteOrHybrid, setIsRemoteOrHybrid] = useState<boolean>(false);
  const [departmentId, setDepartmentId] = useState<string>("");
  const [project, setProject] = useState<string>("HR Transformation Program");
  const [startDate, setStartDate] = useState<string>("2026-03-01");
  const [durationMonths, setDurationMonths] = useState<number>(12);
  const [isExtendable, setIsExtendable] = useState<boolean>(true);

  const [engagementModelId, setEngagementModelId] = useState<string>("onsite");
  const [numberOfPeople, setNumberOfPeople] = useState<number>(2);
  const [monthlyRate, setMonthlyRate] = useState<number>(22000);
  const [budgetLineId, setBudgetLineId] = useState<string>("");

  const [justification, setJustification] = useState<string>(
    "Required to support the HR transformation program by providing technical expertise in system configuration, payroll reconciliation, and operational reporting."
  );

  // Notifications and validation state
  const [deptChangeNotice, setDeptChangeNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [showCancelConfirm, setShowCancelConfirm] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);

  // Available budget lines for selected department
  const availableBudgetLines = useMemo(() => {
    if (!departmentId) return [];
    return getBudgetLinesForDepartment(departmentId);
  }, [departmentId]);

  // Seed / Initialize state when lineData or isOpen changes
  useEffect(() => {
    if (!isOpen) return;

    if (lineData) {
      setLocation(lineData.assignment.location || "Dubai Silicon Oasis Campus");
      setIsRemoteOrHybrid(Boolean(lineData.assignment.isRemoteOrHybrid));
      setDepartmentId(lineData.assignment.departmentOrgUnitId || "");
      setProject(lineData.assignment.projectOrInitiative || "HR Transformation Program");
      setStartDate(lineData.assignment.expectedStartDate || "2026-03-01");
      setDurationMonths(lineData.assignment.durationMonths || 12);
      setIsExtendable(Boolean(lineData.assignment.isExtendable));

      setEngagementModelId(lineData.commercials.engagementModelId || "onsite");
      setNumberOfPeople(lineData.commercials.numberOfPeople || 2);
      setMonthlyRate(lineData.commercials.estimatedMonthlyRate || 22000);
      setBudgetLineId(lineData.commercials.budgetLineId || "");

      setJustification(
        lineData.justification ||
          "Required to support the HR transformation program by providing technical expertise in system configuration, payroll reconciliation, and operational reporting."
      );
    } else {
      // Default to first department if none set
      const defaultDept = departments[0]?.id || "";
      setLocation("Dubai Silicon Oasis Campus");
      setIsRemoteOrHybrid(false);
      setDepartmentId(defaultDept);
      setProject("HR Transformation Program");
      setStartDate("2026-03-01");
      setDurationMonths(12);
      setIsExtendable(true);

      setEngagementModelId("onsite");
      setNumberOfPeople(2);
      setMonthlyRate(22000);
      setBudgetLineId("");

      setJustification(
        "Required to support the HR transformation program by providing technical expertise in system configuration, payroll reconciliation, and operational reporting."
      );
    }

    setDeptChangeNotice(null);
    setErrors([]);
    setShowCancelConfirm(false);
    setIsDirty(false);
  }, [isOpen, lineData, departments]);

  // Auto-select budget line if department has one and none selected
  useEffect(() => {
    if (availableBudgetLines.length > 0 && !budgetLineId) {
      setBudgetLineId(availableBudgetLines[0].id);
    }
  }, [availableBudgetLines, budgetLineId]);

  // Handle department change: clear budget line & show notice
  const handleDepartmentChange = (newDeptId: string) => {
    if (newDeptId !== departmentId) {
      setDepartmentId(newDeptId);
      setBudgetLineId("");
      setDeptChangeNotice(
        "You changed the department, so please choose the budget line again."
      );
      setIsDirty(true);
    }
  };

  // Calculations
  const costPerPerson = useMemo(
    () => calculatePerPersonCost(monthlyRate, durationMonths),
    [monthlyRate, durationMonths]
  );
  const costForLine = useMemo(
    () => calculateLineTotal(monthlyRate, durationMonths, numberOfPeople),
    [monthlyRate, durationMonths, numberOfPeople]
  );

  // Selected Budget Line info & Budget Check
  const selectedBudgetLine = useMemo(
    () => availableBudgetLines.find((b) => b.id === budgetLineId),
    [availableBudgetLines, budgetLineId]
  );

  const budgetCheckResult = useMemo(() => {
    if (!selectedBudgetLine) return null;
    return budgetCheck(selectedBudgetLine.availableAmount, costForLine);
  }, [selectedBudgetLine, costForLine]);

  // Benchmark Rate Guide
  const benchmarkRange = useMemo(() => {
    return rateRange("G7", engagementModelId);
  }, [engagementModelId]);

  const benchmarkComparison = useMemo(() => {
    if (monthlyRate < benchmarkRange.min) {
      return "Your rate is below the usual range.";
    }
    if (monthlyRate > benchmarkRange.max) {
      return "Your rate is above the usual range.";
    }
    return "Your rate is inside the usual range.";
  }, [monthlyRate, benchmarkRange]);

  // Department Select Options with Parent Org Unit
  const departmentSelectOptions = useMemo(() => {
    return departments.map((d) => {
      const parentName = d.parentId && ORG_UNITS[d.parentId] ? ORG_UNITS[d.parentId].name : null;
      return {
        value: d.id,
        label: d.name,
        sublabel: parentName ? `Parent: ${parentName}` : undefined,
      };
    });
  }, [departments]);

  // Budget Line Select Options
  const budgetLineSelectOptions = useMemo(() => {
    return availableBudgetLines.map((b) => ({
      value: b.id,
      label: `${b.code} — ${b.name}`,
      sublabel: `AED ${b.availableAmount.toLocaleString()} available`,
    }));
  }, [availableBudgetLines]);

  // Engagement Model Select Options
  const engagementModelSelectOptions = useMemo(() => {
    return engagementModels.map((em) => ({
      value: em.id,
      label: em.name,
      sublabel: em.description,
    }));
  }, [engagementModels]);

  // Selected engagement model description
  const selectedEngagementModelDesc = useMemo(() => {
    const em = engagementModels.find((m) => m.id === engagementModelId);
    return em?.description;
  }, [engagementModels, engagementModelId]);

  // Cancel Handler
  const handleCancelClick = () => {
    if (isDirty) {
      setShowCancelConfirm(true);
    } else {
      onCancel();
    }
  };

  // Validation & Save Handler
  const handleSave = () => {
    const validationErrors: string[] = [];

    if (!location) validationErrors.push("Please select a Location.");
    if (!departmentId) validationErrors.push("Please select a Department.");
    if (!project) validationErrors.push("Please select a Project or initiative.");
    if (!startDate) validationErrors.push("Please choose an Expected start date.");
    if (!durationMonths || durationMonths <= 0)
      validationErrors.push("Please select how long you need these people.");
    if (!engagementModelId)
      validationErrors.push("Please select an Engagement model.");
    if (!numberOfPeople || numberOfPeople < 1 || numberOfPeople > 50)
      validationErrors.push("Please enter number of people between 1 and 50.");
    if (!monthlyRate || monthlyRate <= 0)
      validationErrors.push("Please enter a valid estimated monthly rate.");
    if (!budgetLineId)
      validationErrors.push("Please choose a budget line for this department.");
    if (!justification || justification.trim().length < 30)
      validationErrors.push(
        "Please provide a business justification of at least 30 characters."
      );
    if (justification && justification.length > 500)
      validationErrors.push("Business justification cannot exceed 500 characters.");

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      const container = document.getElementById("line-editor-top");
      if (container) container.scrollIntoView({ behavior: "smooth" });
      return;
    }

    const savedLine: RequestLine = {
      lineNo: lineData?.lineNo || `L${lineIndex + 1}`,
      assignment: {
        location,
        isRemoteOrHybrid,
        departmentOrgUnitId: departmentId,
        projectOrInitiative: project,
        expectedStartDate: startDate,
        durationMonths,
        isExtendable,
      },
      commercials: {
        engagementModelId,
        numberOfPeople,
        estimatedMonthlyRate: monthlyRate,
        budgetLineId,
      },
      justification: justification.trim(),
      status: lineData?.status || "DRAFT",
      route: lineData?.route || [],
      positions: lineData?.positions || [],
      history: lineData?.history || [],
    };

    onSave(savedLine);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="line-editor-title"
      className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end"
    >
      <div className="w-full max-w-5xl bg-background text-foreground h-full overflow-y-auto flex flex-col shadow-2xl relative border-l">
        {/* Header */}
        <div
          id="line-editor-top"
          className="sticky top-0 z-20 bg-background/95 backdrop-blur-md border-b px-6 py-4 flex items-center justify-between"
        >
          <div>
            <h2 id="line-editor-title" className="text-2xl font-bold tracking-tight">
              Request line {lineIndex + 1}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Specify the assignment details, headcount, rate and funding for this group.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancelClick}
            aria-label="Close line editor"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 md:p-8 space-y-8 flex-1 pb-32">
          {/* Validation Banner */}
          {errors.length > 0 && (
            <ReqBanner
              type="danger"
              title={`${errors.length} thing${errors.length > 1 ? "s" : ""} need${
                errors.length === 1 ? "s" : ""
              } your attention`}
            >
              <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </ReqBanner>
          )}

          {/* Department Change Notice */}
          {deptChangeNotice && (
            <ReqBanner type="info" title="Department updated">
              <p className="text-sm">{deptChangeNotice}</p>
            </ReqBanner>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left Column: Cards 1, 2, 3 */}
            <div className="lg:col-span-2 space-y-8">
              {/* CARD 1: ASSIGNMENT DETAILS */}
              <ReqCard
                badge={1}
                title="Assignment Details"
                subtitle="Where and for how long do you need these people?"
              >
                <div className="space-y-6 mt-4">
                  {/* Location & Remote Switch */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                    <ReqField label="Location" required helper="Primary work location in UAE.">
                      <ReqSelect
                        value={location}
                        onChange={(e) => {
                          setLocation(e.target.value);
                          setIsDirty(true);
                        }}
                        options={locationOptions}
                      />
                    </ReqField>

                    <div className="flex flex-col gap-2 pb-1">
                      <span className="text-sm font-semibold text-foreground">
                        Works remotely or hybrid?
                      </span>
                      <ReqSwitch
                        checked={isRemoteOrHybrid}
                        onChange={(checked) => {
                          setIsRemoteOrHybrid(checked);
                          setIsDirty(true);
                        }}
                        label="Yes"
                        offLabel="No"
                      />
                    </div>
                  </div>

                  {/* Department */}
                  <ReqField
                    label="Department"
                    required
                    helper="Only org units that allow requisitions are shown."
                  >
                    <ReqSelect
                      value={departmentId}
                      onChange={(e) => handleDepartmentChange(e.target.value)}
                      options={departmentSelectOptions}
                      placeholder="Select department..."
                    />
                  </ReqField>

                  {/* Project / Initiative */}
                  <ReqField label="Project or initiative" required>
                    <ReqSelect
                      value={project}
                      onChange={(e) => {
                        setProject(e.target.value);
                        setIsDirty(true);
                      }}
                      options={projectOptions}
                    />
                  </ReqField>

                  {/* Expected Start Date & Duration */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                    <ReqField
                      label="Expected start date"
                      required
                      helper="Day Month Year, for example 01 Mar 2026."
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          value={startDate}
                          min={new Date().toISOString().split("T")[0]}
                          onChange={(e) => {
                            setStartDate(e.target.value);
                            setIsDirty(true);
                          }}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </div>
                    </ReqField>

                    <ReqField label="How long" required helper="Contract duration in months.">
                      <ReqSelect
                        value={String(durationMonths)}
                        onChange={(e) => {
                          setDurationMonths(Number(e.target.value));
                          setIsDirty(true);
                        }}
                        options={DURATION_OPTIONS}
                      />
                    </ReqField>
                  </div>

                  {/* Extendable Switch */}
                  <div className="pt-2">
                    <span className="text-sm font-semibold text-foreground block mb-2">
                      Can this be extended?
                    </span>
                    <ReqSwitch
                      checked={isExtendable}
                      onChange={(checked) => {
                        setIsExtendable(checked);
                        setIsDirty(true);
                      }}
                      label="Yes"
                      offLabel="No"
                    />
                  </div>
                </div>
              </ReqCard>

              {/* CARD 2: BUDGET AND COMMERCIALS */}
              <ReqCard
                badge={2}
                title="Budget and Commercials"
                subtitle="What will this cost?"
              >
                <div className="space-y-6 mt-4">
                  {/* Engagement Model */}
                  <ReqField
                    label="How will they work? (Engagement model)"
                    required
                    helper={selectedEngagementModelDesc}
                  >
                    <ReqSelect
                      value={engagementModelId}
                      onChange={(e) => {
                        setEngagementModelId(e.target.value);
                        setIsDirty(true);
                      }}
                      options={engagementModelSelectOptions}
                    />
                  </ReqField>

                  {/* Number of people & Monthly Rate */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <ReqField
                      label="Number of people"
                      required
                      helper="Enter between 1 and 50 resources."
                    >
                      <ReqNumberInput
                        value={numberOfPeople}
                        onChange={(val) => {
                          setNumberOfPeople(val);
                          setIsDirty(true);
                        }}
                        min={1}
                        max={50}
                      />
                    </ReqField>

                    <ReqField
                      label="Estimated monthly rate for each person (AED)"
                      required
                      helper="Rate excluding VAT."
                    >
                      <ReqMoneyInput
                        value={monthlyRate ? monthlyRate.toLocaleString() : ""}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, "");
                          const parsed = parseInt(raw, 10) || 0;
                          setMonthlyRate(parsed);
                          setIsDirty(true);
                        }}
                      />
                    </ReqField>
                  </div>

                  {/* Cost Calculations Breakdown (Read-Only) */}
                  <div className="bg-muted/40 p-4 rounded-lg border space-y-3">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground font-medium">
                        Cost for each person
                      </span>
                      <span className="font-semibold text-foreground">
                        AED {costPerPerson.toLocaleString()}
                        <span className="text-xs text-muted-foreground ml-1.5 font-normal">
                          ({monthlyRate.toLocaleString()} × {durationMonths} mo)
                        </span>
                      </span>
                    </div>

                    <div className="border-t pt-3 flex justify-between items-center">
                      <div>
                        <span className="text-base font-bold text-foreground block">
                          Cost for this line
                        </span>
                        <span className="text-xs text-muted-foreground">
                          AED {monthlyRate.toLocaleString()} × {durationMonths} months ×{" "}
                          {numberOfPeople} {numberOfPeople === 1 ? "person" : "people"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-bold text-primary">
                          AED {costForLine.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Budget Line (Cost Centre) */}
                  <ReqField
                    label="Budget line (cost centre)"
                    required
                    helper={
                      !departmentId
                        ? "Choose a department first"
                        : "Select the funding line for the chosen department."
                    }
                  >
                    <ReqSelect
                      disabled={!departmentId}
                      value={budgetLineId}
                      onChange={(e) => {
                        setBudgetLineId(e.target.value);
                        setIsDirty(true);
                      }}
                      options={budgetLineSelectOptions}
                      placeholder={
                        !departmentId
                          ? "Choose a department first"
                          : availableBudgetLines.length === 0
                          ? "No budget lines found for this department"
                          : "Select budget line..."
                      }
                    />
                  </ReqField>

                  {/* Budget Message Directly Under Budget Line */}
                  {budgetCheckResult && (
                    <div
                      className={`p-3.5 rounded-lg border flex items-start gap-3 ${
                        budgetCheckResult.status === "WITHIN"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                          : "bg-amber-50 border-amber-200 text-amber-900"
                      }`}
                    >
                      {budgetCheckResult.status === "WITHIN" ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div className="text-sm">
                        <p className="font-semibold">
                          {budgetCheckResult.status === "WITHIN"
                            ? "Within the available budget"
                            : `Above the available budget by AED ${budgetCheckResult.shortfall.toLocaleString()}`}
                        </p>
                        {budgetCheckResult.status === "EXCEEDS" && (
                          <p className="mt-0.5 text-xs opacity-90">
                            You can still send this request. The approvers will see this
                            explanation during the approval review.
                          </p>
                        )}
                        {budgetCheckResult.status === "WITHIN" && (
                          <p className="mt-0.5 text-xs opacity-90">
                            Available remaining after this line: AED{" "}
                            {budgetCheckResult.remainingAfterRequest.toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </ReqCard>

              {/* CARD 3: BUSINESS JUSTIFICATION */}
              <ReqCard
                badge={3}
                title="Business Justification"
                subtitle="Why do you need these people?"
              >
                <div className="space-y-4 mt-4">
                  <ReqField
                    label="Justification description"
                    required
                    helper="Provide operational context and business objectives (at least 30 characters)."
                  >
                    <textarea
                      rows={5}
                      value={justification}
                      onChange={(e) => {
                        setJustification(e.target.value);
                        setIsDirty(true);
                      }}
                      maxLength={500}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                      placeholder="e.g. Required to support the HR transformation program by providing technical expertise..."
                    />
                  </ReqField>

                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span>
                      {justification.length < 30 ? (
                        <span className="text-amber-600 font-medium">
                          Please enter at least 30 characters ({justification.length}/30)
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-medium">Minimum reached</span>
                      )}
                    </span>
                    <span className="font-semibold">
                      {justification.length} of 500 characters
                    </span>
                  </div>

                  <div className="bg-muted/40 p-4 rounded-lg border text-sm text-muted-foreground flex items-start gap-2.5">
                    <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-foreground mb-0.5">
                        Need help with this section?
                      </p>
                      <p>
                        Example: "Required to support the HR transformation program by
                        providing technical expertise in Oracle HCM configuration, payroll
                        reconciliation, and operational reporting."
                      </p>
                    </div>
                  </div>
                </div>
              </ReqCard>
            </div>

            {/* Right Column: Rate Guide & Benchmark Panel */}
            <div className="space-y-6 sticky top-24">
              <div className="bg-card rounded-xl border p-6 shadow-xs space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-lg font-bold tracking-tight">Rate guide</h3>
                    <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground font-medium">
                      Example figures
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Similar roles usually cost AED {benchmarkRange.min.toLocaleString()} to{" "}
                    {benchmarkRange.max.toLocaleString()} a month.
                  </p>
                  <p className="text-sm font-semibold text-primary mt-2 flex items-center gap-1.5">
                    <ArrowRight className="w-4 h-4" />
                    {benchmarkComparison}
                  </p>
                </div>

                {/* 6-Month Trend Chart */}
                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      6-Month Trend
                    </span>
                    <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" /> +6%
                    </span>
                  </div>
                  <div className="h-32 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={HISTORICAL_RATE_DATA}
                        margin={{ top: 5, right: 10, left: -25, bottom: 0 }}
                      >
                        <XAxis
                          dataKey="month"
                          tick={{ fontSize: 11 }}
                          stroke="#888888"
                          tickLine={false}
                        />
                        <YAxis
                          domain={[19000, 23000]}
                          tick={{ fontSize: 10 }}
                          stroke="#888888"
                          tickLine={false}
                          tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                        />
                        <Tooltip
                          formatter={(value: any) => [
                            `AED ${Number(value).toLocaleString()}`,
                            "Avg Rate",
                          ]}
                          contentStyle={{
                            borderRadius: "8px",
                            fontSize: "12px",
                            backgroundColor: "var(--background)",
                            borderColor: "var(--border)",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="rate"
                          stroke="var(--primary)"
                          strokeWidth={3}
                          dot={{ r: 3, fill: "var(--primary)" }}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Rates rose 6 percent over the last 6 months across regional IT suppliers.
                  </p>
                </div>

                {/* 3 Large Benchmark Metric Tiles */}
                <div className="border-t pt-4 space-y-3">
                  <div className="bg-muted/40 p-3.5 rounded-lg border flex items-center gap-3">
                    <Clock className="w-5 h-5 text-primary shrink-0" />
                    <div>
                      <span className="text-xs text-muted-foreground block">
                        Fulfillment Time
                      </span>
                      <span className="text-sm font-bold text-foreground">
                        Usually filled in 24 days
                      </span>
                    </div>
                  </div>

                  <div className="bg-muted/40 p-3.5 rounded-lg border flex items-center gap-3">
                    <Briefcase className="w-5 h-5 text-secondary shrink-0" />
                    <div>
                      <span className="text-xs text-muted-foreground block">Market Demand</span>
                      <span className="text-sm font-bold text-foreground">
                        Demand for this role: High
                      </span>
                    </div>
                  </div>

                  <div className="bg-muted/40 p-3.5 rounded-lg border flex items-center gap-3">
                    <Users className="w-5 h-5 text-accent shrink-0" />
                    <div>
                      <span className="text-xs text-muted-foreground block">Talent Pool</span>
                      <span className="text-sm font-bold text-foreground">
                        People available: 285
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Actions Bar */}
        <div className="sticky bottom-0 z-20 bg-background/95 backdrop-blur-md border-t px-6 py-4 flex items-center justify-between">
          <ReqButton variant="secondary" onClick={handleCancelClick}>
            Cancel
          </ReqButton>

          <ReqButton variant="primary" onClick={handleSave}>
            Save this line
          </ReqButton>
        </div>
      </div>

      {/* Cancel Confirmation Dialog */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-background max-w-md w-full rounded-xl border p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-2">Discard changes to this line?</h3>
            <p className="text-sm text-muted-foreground mb-6">
              You have unsaved changes in this line editor. Are you sure you want to close
              without saving?
            </p>
            <div className="flex justify-end gap-3">
              <ReqButton
                variant="primary"
                onClick={() => setShowCancelConfirm(false)}
                autoFocus
              >
                Keep editing
              </ReqButton>
              <ReqButton
                variant="quiet"
                className="text-destructive hover:bg-destructive/10"
                onClick={() => {
                  setShowCancelConfirm(false);
                  onCancel();
                }}
              >
                Discard changes
              </ReqButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
