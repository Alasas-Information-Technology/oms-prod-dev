"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ReqButton,
  ReqField,
  ReqInput,
  ReqSelect,
  ReqChipInput,
  ReqCard,
  ReqStepper,
  ReqBanner,
  ReqHelpBox,
} from "@/components/oms/requests/ui/req-components";
import { RequestLineEditor } from "@/components/oms/requests/ui/RequestLineEditor";
import {
  generateRequestNo,
  saveDraft,
} from "@/components/oms/requests/foundation/requisition.mock";
import {
  ResourceRequest,
  RoleDetails,
  RequestLine,
} from "@/components/oms/requests/foundation/requisition.types";
import {
  JOB_TITLES,
  CATEGORIES,
  ROLE_TYPES,
  EXPERIENCE_LEVELS,
} from "@/components/oms/requests/foundation/temporary-lookups";
import {
  getDepartmentsForUser,
  getBudgetLinesForDepartment,
} from "@/components/oms/requests/foundation/master-adapters";
import {
  calculateLineTotal,
  budgetCheck,
} from "@/components/oms/requests/foundation/cost-helpers";
import { ORG_UNITS } from "@/src/lib/demo-data/org";
import {
  Plus,
  Copy,
  Trash2,
  Edit,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Clock,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const INITIAL_ROLE_DETAILS: RoleDetails = {
  jobTitle: "Oracle HCM Functional Consultant",
  category: "Technology",
  roleType: "Individual Contributor",
  experienceLevel: "Senior",
  keySkills: ["Oracle Cloud HCM", "Core HR", "Fast Formula"],
  niceToHaveSkills: ["Payroll Integration"],
};

export default function CreateResourceRequestPage() {
  const router = useRouter();
  const { user } = useAuth();

  // Step state
  const [step, setStep] = useState(1);
  const [savedAt, setSavedAt] = useState<string>("");

  // Form state
  const [roleDetails, setRoleDetails] = useState<RoleDetails>(INITIAL_ROLE_DETAILS);
  const [lines, setLines] = useState<RequestLine[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  // Line Editor Drawer State
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [editingLineIndex, setEditingLineIndex] = useState<number>(-1);
  const [editingLineData, setEditingLineData] = useState<RequestLine | null>(null);

  // Line Deletion & Undo State
  const [deleteCandidateIndex, setDeleteCandidateIndex] = useState<number | null>(null);
  const [recentlyDeleted, setRecentlyDeleted] = useState<{
    line: RequestLine;
    index: number;
    timerId: NodeJS.Timeout;
  } | null>(null);

  // Department name resolver
  const departmentMap = useMemo(() => {
    const list = getDepartmentsForUser();
    const map: Record<string, string> = {};
    list.forEach((d) => {
      map[d.id] = d.name;
    });
    return map;
  }, []);

  // Seed default initial line if empty on Step 2
  const seedDubaiLine = () => {
    const line1: RequestLine = {
      lineNo: "L1",
      assignment: {
        location: "Dubai Silicon Oasis Campus",
        isRemoteOrHybrid: false,
        departmentOrgUnitId: "dept-digital-security",
        projectOrInitiative: "HR Transformation Program",
        expectedStartDate: "2026-03-01",
        durationMonths: 12,
        isExtendable: true,
      },
      commercials: {
        engagementModelId: "onsite",
        numberOfPeople: 2,
        estimatedMonthlyRate: 22000,
        budgetLineId: "bl-002",
      },
      justification:
        "Required to support the HR transformation program by providing technical expertise in system configuration, payroll reconciliation, and operational reporting.",
      status: "DRAFT",
      route: [],
      positions: [],
      history: [],
    };
    return line1;
  };

  // Validation for Step 1
  const validateStep1 = () => {
    const errs = [];
    if (!roleDetails.jobTitle) errs.push("Please select a Job Title.");
    if (!roleDetails.category) errs.push("Please select a Category.");
    if (!roleDetails.roleType) errs.push("Please select a Role Type.");
    if (!roleDetails.experienceLevel) errs.push("Please select an Experience Level.");
    if (roleDetails.keySkills.length < 3)
      errs.push("Please add at least 3 key skills.");
    setErrors(errs);
    return errs.length === 0;
  };

  const handleNext = () => {
    if (step === 1) {
      if (validateStep1()) {
        setErrors([]);
        // If no lines yet, initialize with the seeded Dubai line per acceptance criteria
        if (lines.length === 0) {
          setLines([seedDubaiLine()]);
        }
        setStep(2);
      }
    } else if (step === 2) {
      if (lines.length === 0) {
        setErrors(["Please add at least one request line before continuing."]);
      } else {
        setErrors([]);
        setStep(3);
      }
    }
  };

  // Line Editor Handlers
  const handleOpenAddLine = () => {
    setEditingLineIndex(lines.length);
    setEditingLineData(null);
    setIsEditorOpen(true);
  };

  const handleOpenEditLine = (index: number) => {
    setEditingLineIndex(index);
    setEditingLineData(lines[index]);
    setIsEditorOpen(true);
  };

  const handleOpenCopyLine = (index: number) => {
    const sourceLine = lines[index];
    const copied: RequestLine = {
      ...sourceLine,
      lineNo: `L${lines.length + 1}`,
      commercials: { ...sourceLine.commercials },
      assignment: { ...sourceLine.assignment },
      route: [],
      positions: [],
      history: [],
    };
    setEditingLineIndex(lines.length);
    setEditingLineData(copied);
    setIsEditorOpen(true);
  };

  const handleSaveLineFromEditor = (savedLine: RequestLine) => {
    if (editingLineIndex >= 0 && editingLineIndex < lines.length) {
      // Updating existing line
      const updated = [...lines];
      updated[editingLineIndex] = savedLine;
      setLines(updated);
    } else {
      // Adding new line
      setLines([...lines, savedLine]);
    }
    setIsEditorOpen(false);
    setEditingLineIndex(-1);
    setEditingLineData(null);
  };

  // Line Delete & Undo Handlers
  const handleConfirmDeleteLine = () => {
    if (deleteCandidateIndex === null) return;
    const index = deleteCandidateIndex;
    const lineToDelete = lines[index];

    // Clear existing undo timer if any
    if (recentlyDeleted) {
      clearTimeout(recentlyDeleted.timerId);
    }

    const updated = lines.filter((_, i) => i !== index);
    setLines(updated);
    setDeleteCandidateIndex(null);

    // Setup 10-second undo window
    const timerId = setTimeout(() => {
      setRecentlyDeleted(null);
    }, 10000);

    setRecentlyDeleted({
      line: lineToDelete,
      index,
      timerId,
    });
  };

  const handleUndoDelete = () => {
    if (!recentlyDeleted) return;
    clearTimeout(recentlyDeleted.timerId);
    const restored = [...lines];
    restored.splice(recentlyDeleted.index, 0, recentlyDeleted.line);
    setLines(restored);
    setRecentlyDeleted(null);
  };

  // Save Draft to LocalStorage
  const handleSaveDraft = async () => {
    const draft: ResourceRequest = {
      id: `req-${Date.now()}`,
      requestNo: generateRequestNo(),
      requestorId: user?.userId || "u1",
      requestorName: user?.fullName || user?.username || "Current User",
      fiscalYearId: "fy-2026",
      roleDetails,
      lines,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "DRAFT",
    };
    await saveDraft(draft);
    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    setSavedAt(nowTime);
  };

  const handleAddSkill = (type: "key" | "nice", skill: string) => {
    if (!skill) return;
    if (type === "key") {
      if (roleDetails.niceToHaveSkills.includes(skill)) {
        setErrors([`"${skill}" is already in nice-to-have skills.`]);
        return;
      }
      if (!roleDetails.keySkills.includes(skill)) {
        setRoleDetails((prev) => ({
          ...prev,
          keySkills: [...prev.keySkills, skill],
        }));
        setErrors([]);
      }
    } else {
      if (roleDetails.keySkills.includes(skill)) {
        setErrors([`"${skill}" is already a key skill.`]);
        return;
      }
      if (!roleDetails.niceToHaveSkills.includes(skill)) {
        setRoleDetails((prev) => ({
          ...prev,
          niceToHaveSkills: [...prev.niceToHaveSkills, skill],
        }));
        setErrors([]);
      }
    }
  };

  const formatAED = (val: number) => `AED ${val.toLocaleString("en-US")}`;

  // Department Aggregations for Summary Card
  const departmentBreakdown = useMemo(() => {
    const breakdown: Record<
      string,
      { name: string; totalAED: number; peopleCount: number; lineCount: number }
    > = {};

    lines.forEach((l) => {
      const deptId = l.assignment.departmentOrgUnitId;
      const deptName =
        departmentMap[deptId] ||
        ORG_UNITS[deptId]?.name ||
        deptId ||
        "Unassigned Department";
      const total = calculateLineTotal(
        l.commercials.estimatedMonthlyRate,
        l.assignment.durationMonths,
        l.commercials.numberOfPeople
      );

      if (!breakdown[deptId]) {
        breakdown[deptId] = {
          name: deptName,
          totalAED: 0,
          peopleCount: 0,
          lineCount: 0,
        };
      }
      breakdown[deptId].totalAED += total;
      breakdown[deptId].peopleCount += l.commercials.numberOfPeople;
      breakdown[deptId].lineCount += 1;
    });

    return Object.values(breakdown);
  }, [lines, departmentMap]);

  // Total lines, people, and AED calculations
  const totalPeople = useMemo(
    () => lines.reduce((acc, l) => acc + (l.commercials.numberOfPeople || 0), 0),
    [lines]
  );

  const grandTotalAED = useMemo(
    () =>
      lines.reduce(
        (acc, l) =>
          acc +
          calculateLineTotal(
            l.commercials.estimatedMonthlyRate,
            l.assignment.durationMonths,
            l.commercials.numberOfPeople
          ),
        0
      ),
    [lines]
  );

  // 30-Second Background Autosave
  useEffect(() => {
    const timer = setInterval(() => {
      handleSaveDraft();
    }, 30000);
    return () => clearInterval(timer);
  }, [roleDetails, lines, user]);

  return (
    <div className="bg-background min-h-screen text-foreground font-sans antialiased pb-24">
      <main className="max-w-[1200px] mx-auto w-full px-6 py-8">
        {/* Title & Helper */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Create resource request</h1>
          <p className="text-muted-foreground mt-2">
            Find the right people. Tell us what you need.
          </p>
        </div>

        {/* Stepper */}
        <div className="mb-10 bg-card p-6 rounded-xl border shadow-xs">
          <ReqStepper
            steps={[
              "Step 1 of 3: Role details",
              "Step 2 of 3: Request lines",
              "Step 3 of 3: Review and send",
            ]}
            current={step - 1}
          />
        </div>

        {/* Errors Banner */}
        {errors.length > 0 && (
          <div className="mb-6">
            <ReqBanner
              type="danger"
              title={`${errors.length} thing${errors.length > 1 ? "s" : ""} need${
                errors.length === 1 ? "s" : ""
              } your attention`}
            >
              <ul className="list-disc pl-5 mt-2 space-y-1">
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </ReqBanner>
          </div>
        )}

        {/* 10-Second Undo Banner for Deleted Lines */}
        {recentlyDeleted && (
          <div className="mb-6 bg-slate-900 text-white px-5 py-3.5 rounded-xl flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-3">
              <Trash2 className="w-5 h-5 text-red-400" />
              <span className="text-sm font-medium">
                {recentlyDeleted.line.lineNo} was removed.
              </span>
            </div>
            <button
              type="button"
              onClick={handleUndoDelete}
              className="inline-flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RotateCcw className="w-4 h-4" /> Undo (10s)
            </button>
          </div>
        )}

        {/* STEP 1: ROLE DETAILS */}
        {step === 1 && (
          <div className="space-y-8 animate-in fade-in duration-200">
            <ReqCard
              title="Role details"
              subtitle="These details are the same for every line in this request."
              badge={1}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 mt-6">
                <ReqField label="Job title" required helper="Use the official position title.">
                  <ReqSelect
                    value={roleDetails.jobTitle}
                    options={JOB_TITLES}
                    placeholder="Search job titles..."
                    onChange={(e) =>
                      setRoleDetails({ ...roleDetails, jobTitle: e.target.value })
                    }
                  />
                </ReqField>

                <ReqField label="Category" required>
                  <ReqSelect
                    value={roleDetails.category}
                    options={CATEGORIES}
                    onChange={(e) =>
                      setRoleDetails({ ...roleDetails, category: e.target.value })
                    }
                  />
                </ReqField>

                <ReqField label="Role type" required>
                  <ReqSelect
                    value={roleDetails.roleType}
                    options={ROLE_TYPES}
                    onChange={(e) =>
                      setRoleDetails({ ...roleDetails, roleType: e.target.value })
                    }
                  />
                </ReqField>

                <ReqField label="Experience level" required>
                  <ReqSelect
                    value={roleDetails.experienceLevel}
                    options={EXPERIENCE_LEVELS}
                    onChange={(e) =>
                      setRoleDetails({ ...roleDetails, experienceLevel: e.target.value })
                    }
                  />
                </ReqField>

                <ReqField
                  label="Key skills"
                  required
                  helper={
                    roleDetails.keySkills.length < 3
                      ? `Add at least 3 skills. ${roleDetails.keySkills.length} of 3 added.`
                      : "Minimum skills added."
                  }
                >
                  <ReqChipInput
                    skills={roleDetails.keySkills}
                    onRemove={(s) =>
                      setRoleDetails({
                        ...roleDetails,
                        keySkills: roleDetails.keySkills.filter((x) => x !== s),
                      })
                    }
                    onAdd={(s) => handleAddSkill("key", s)}
                  />
                </ReqField>

                <ReqField
                  label="Nice to have skills"
                  helper="Optional. Cannot be in the key skills list."
                >
                  <ReqChipInput
                    skills={roleDetails.niceToHaveSkills}
                    onRemove={(s) =>
                      setRoleDetails({
                        ...roleDetails,
                        niceToHaveSkills: roleDetails.niceToHaveSkills.filter(
                          (x) => x !== s
                        ),
                      })
                    }
                    onAdd={(s) => handleAddSkill("nice", s)}
                  />
                </ReqField>
              </div>
            </ReqCard>

            <ReqHelpBox />
          </div>
        )}

        {/* STEP 2: REQUEST LINES */}
        {step === 2 && (
          <div className="animate-in fade-in duration-200 flex flex-col lg:flex-row gap-8 items-start">
            <div className="flex-1 space-y-6 w-full">
              <div className="p-4 rounded-xl border bg-card text-foreground font-medium text-base">
                A line is one group of people you need, for one department, place and
                period. Add a line for each different need.
              </div>

              {lines.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-16 border-2 border-dashed rounded-xl bg-card text-center space-y-4">
                  <div className="w-14 h-14 bg-muted rounded-full flex items-center justify-center text-muted-foreground">
                    <Plus className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">No request lines yet</h3>
                    <p className="text-muted-foreground mt-1 max-w-sm">
                      Build your first line with assignment, budget, and justification
                      details.
                    </p>
                  </div>
                  <ReqButton variant="primary" onClick={handleOpenAddLine}>
                    <Plus className="w-5 h-5 mr-2" /> Add a request line
                  </ReqButton>
                </div>
              ) : (
                <div className="space-y-6">
                  {lines.map((l, i) => {
                    const lineTotal = calculateLineTotal(
                      l.commercials.estimatedMonthlyRate,
                      l.assignment.durationMonths,
                      l.commercials.numberOfPeople
                    );

                    // Check missing fields for "Not finished yet"
                    const missing = [];
                    if (!l.assignment.departmentOrgUnitId) missing.push("Department");
                    if (!l.assignment.location) missing.push("Location");
                    if (!l.commercials.numberOfPeople) missing.push("Number of people");
                    if (!l.commercials.engagementModelId)
                      missing.push("Engagement Model");
                    if (!l.commercials.budgetLineId) missing.push("Budget line");
                    if (!l.justification || l.justification.trim().length < 30)
                      missing.push("Business justification (min 30 chars)");

                    // Budget Check for this line
                    const deptBudgetLines = getBudgetLinesForDepartment(
                      l.assignment.departmentOrgUnitId
                    );
                    const blObj = deptBudgetLines.find(
                      (b) => b.id === l.commercials.budgetLineId
                    );
                    const bCheck = blObj ? budgetCheck(blObj.availableAmount, lineTotal) : null;

                    const deptDisplayName =
                      departmentMap[l.assignment.departmentOrgUnitId] ||
                      ORG_UNITS[l.assignment.departmentOrgUnitId]?.name ||
                      l.assignment.departmentOrgUnitId ||
                      "Unassigned";

                    return (
                      <ReqCard key={i}>
                        {missing.length > 0 && (
                          <div className="mb-4">
                            <ReqBanner type="warning" title="Not finished yet">
                              <p className="text-sm">Missing: {missing.join(", ")}</p>
                            </ReqBanner>
                          </div>
                        )}

                        {/* Line Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                              {i + 1}
                            </span>
                            <h3 className="text-xl font-bold">Line {i + 1}</h3>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <ReqButton
                              variant="secondary"
                              className="h-9 px-3 text-sm"
                              onClick={() => handleOpenEditLine(i)}
                            >
                              <Edit className="w-4 h-4 mr-1.5" /> Edit this line
                            </ReqButton>
                            <ReqButton
                              variant="secondary"
                              className="h-9 px-3 text-sm"
                              onClick={() => handleOpenCopyLine(i)}
                            >
                              <Copy className="w-4 h-4 mr-1.5" /> Copy this line
                            </ReqButton>
                            <ReqButton
                              variant="secondary"
                              className="h-9 px-3 text-sm text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteCandidateIndex(i)}
                            >
                              <Trash2 className="w-4 h-4 mr-1.5" /> Delete this line
                            </ReqButton>
                          </div>
                        </div>

                        {/* Assignment Details Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 border-y">
                          <div>
                            <p className="text-xs text-muted-foreground uppercase font-medium">
                              Department
                            </p>
                            <p className="font-semibold text-sm mt-0.5">{deptDisplayName}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground uppercase font-medium">
                              Place
                            </p>
                            <p className="font-semibold text-sm mt-0.5">
                              {l.assignment.location}
                              {l.assignment.isRemoteOrHybrid && " (Hybrid)"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground uppercase font-medium">
                              Start / Duration
                            </p>
                            <p className="font-semibold text-sm mt-0.5">
                              {l.assignment.expectedStartDate} (
                              {l.assignment.durationMonths} mo)
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground uppercase font-medium">
                              Headcount
                            </p>
                            <p className="font-semibold text-sm mt-0.5">
                              {l.commercials.numberOfPeople} people
                            </p>
                          </div>
                        </div>

                        {/* Commercials & Budget Message */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4 items-start">
                          <div className="md:col-span-2 space-y-1.5">
                            <p className="text-xs text-muted-foreground uppercase font-medium">
                              Model & Budget Line
                            </p>
                            <p className="font-semibold text-sm">
                              {l.commercials.engagementModelId} •{" "}
                              {blObj ? blObj.code : l.commercials.budgetLineId || "No budget line"}
                            </p>
                            {bCheck && (
                              <div
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md mt-1 ${
                                  bCheck.status === "WITHIN"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {bCheck.status === "WITHIN" ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Within the available budget</span>
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                                    <span>
                                      Above the available budget by AED{" "}
                                      {bCheck.shortfall.toLocaleString()}
                                    </span>
                                  </>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="md:col-span-2 text-left md:text-right">
                            <p className="text-xs text-muted-foreground uppercase font-medium">
                              Line Total
                            </p>
                            <p className="text-2xl font-bold text-primary mt-0.5">
                              {formatAED(lineTotal)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {formatAED(l.commercials.estimatedMonthlyRate)}/mo ×{" "}
                              {l.assignment.durationMonths} mo ×{" "}
                              {l.commercials.numberOfPeople} people
                            </p>
                          </div>
                        </div>
                      </ReqCard>
                    );
                  })}

                  <ReqButton
                    variant="secondary"
                    onClick={handleOpenAddLine}
                    className="w-full h-14 border-dashed font-semibold"
                  >
                    <Plus className="w-5 h-5 mr-2" /> Add a request line
                  </ReqButton>
                </div>
              )}
            </div>

            {/* Right-hand Summary Card */}
            <div className="w-full lg:w-[360px] shrink-0 sticky top-24 space-y-6">
              <ReqCard title="Request Summary">
                <div className="space-y-4 mt-4">
                  <div className="flex justify-between items-center border-b pb-2.5 text-sm">
                    <span className="text-muted-foreground">Number of lines</span>
                    <span className="font-bold text-foreground">{lines.length}</span>
                  </div>

                  <div className="flex justify-between items-center border-b pb-2.5 text-sm">
                    <span className="text-muted-foreground">Number of people</span>
                    <span className="font-bold text-foreground">{totalPeople}</span>
                  </div>

                  <div className="flex justify-between items-center border-b pb-2.5 text-sm">
                    <span className="text-muted-foreground font-semibold">
                      Total commitment
                    </span>
                    <span className="font-bold text-xl text-primary">
                      {formatAED(grandTotalAED)}
                    </span>
                  </div>

                  {/* Department Breakdown */}
                  {departmentBreakdown.length > 0 && (
                    <div className="pt-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-2.5">
                        Totals by Department
                      </span>
                      <div className="space-y-2">
                        {departmentBreakdown.map((dept, idx) => (
                          <div
                            key={idx}
                            className="bg-muted/40 p-2.5 rounded-lg border text-xs flex justify-between items-center"
                          >
                            <div>
                              <p className="font-bold text-foreground">{dept.name}</p>
                              <p className="text-muted-foreground">
                                {dept.lineCount} line{dept.lineCount > 1 ? "s" : ""} ·{" "}
                                {dept.peopleCount} people
                              </p>
                            </div>
                            <span className="font-bold text-sm text-foreground">
                              {formatAED(dept.totalAED)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Summary Actions */}
                  <div className="pt-4 border-t space-y-2">
                    <ReqButton
                      variant="primary"
                      className="w-full"
                      onClick={() => handleNext()}
                    >
                      Next: review
                    </ReqButton>
                    <ReqButton
                      variant="secondary"
                      className="w-full"
                      onClick={handleSaveDraft}
                    >
                      Save as draft
                    </ReqButton>
                  </div>
                </div>
              </ReqCard>
            </div>
          </div>
        )}

        {/* STEP 3: REVIEW AND SEND */}
        {step === 3 && (
          <div className="animate-in fade-in duration-200 flex flex-col items-center justify-center p-16 text-center bg-card rounded-xl border space-y-6">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Review and send</h2>
              <p className="text-muted-foreground text-base mt-2 max-w-lg">
                Your resource request has {lines.length} line
                {lines.length > 1 ? "s" : ""} totaling {formatAED(grandTotalAED)}.
                Ready to submit for department approval.
              </p>
            </div>

            <div className="flex gap-4">
              <ReqButton variant="secondary" onClick={() => setStep(2)}>
                Back to lines
              </ReqButton>
              <ReqButton
                variant="primary"
                className="h-12 px-8 text-base"
                onClick={async () => {
                  await handleSaveDraft();
                  alert("Resource request submitted successfully!");
                  router.push("/app/requests");
                }}
              >
                Submit for approval
              </ReqButton>
            </div>
          </div>
        )}
      </main>

      {/* Line Deletion Confirmation Modal */}
      {deleteCandidateIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-background max-w-md w-full rounded-xl border p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-2">Delete this line?</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Are you sure you want to delete Line {deleteCandidateIndex + 1}? You will have
              10 seconds to undo this action.
            </p>
            <div className="flex justify-end gap-3">
              <ReqButton
                variant="secondary"
                onClick={() => setDeleteCandidateIndex(null)}
              >
                Keep line
              </ReqButton>
              <ReqButton
                variant="primary"
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={handleConfirmDeleteLine}
              >
                Delete line
              </ReqButton>
            </div>
          </div>
        </div>
      )}

      {/* Wide Side Panel Line Item Editor */}
      <RequestLineEditor
        isOpen={isEditorOpen}
        lineIndex={editingLineIndex}
        lineData={editingLineData}
        jobTitle={roleDetails.jobTitle}
        onSave={handleSaveLineFromEditor}
        onCancel={() => {
          setIsEditorOpen(false);
          setEditingLineIndex(-1);
          setEditingLineData(null);
        }}
      />

      {/* Sticky Bottom Actions Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-md border-t shadow-sm p-4 px-8 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <ReqButton
            variant="secondary"
            onClick={() => (step > 1 ? setStep(step - 1) : router.back())}
          >
            Back
          </ReqButton>
          {savedAt && (
            <span className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-600" /> Saved at {savedAt}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <ReqButton variant="quiet" onClick={handleSaveDraft}>
            Save as draft
          </ReqButton>
          {step < 3 && (
            <ReqButton variant="primary" onClick={handleNext}>
              {step === 2 ? "Next: review" : "Next step"}
            </ReqButton>
          )}
        </div>
      </div>
    </div>
  );
}
