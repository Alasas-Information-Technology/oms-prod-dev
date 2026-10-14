"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Flag,
  HelpCircle,
  Laptop,
  Lock,
  Package,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Amount } from "@/components/budget/Amount";
import {
  getDeploymentModels,
  getCategories,
  getDesignations,
  getGrades,
} from "@/lib/requisition/adapters";
import {
  estimate,
  lineStatus,
  cascadeInvalidation,
  budgetPreview,
} from "@/lib/requisition/services";
import { REQUISITION_SETTINGS } from "@/lib/requisition/settings";
import type {
  Line,
  DeploymentModelOption,
  CategoryOption,
  DesignationOption,
  GradeOption,
  CandidateRouteType,
  BudgetLineOption,
} from "@/lib/requisition/types";
import { cn } from "@/lib/utils";
import { MaskedMoneyInput } from "./MaskedMoneyInput";
import { FundingRouteEditor } from "./FundingRouteEditor";

export interface LineEditorProgressiveFormProps {
  line: Line;
  durationMonths: number;
  onUpdateLine: (line: Line) => void;
  recentDesignations?: string[];
  budgetLines?: BudgetLineOption[];
  orgUnitId?: string;
  departmentName?: string;
  fiscalYear?: number | string;
}

export function LineEditorProgressiveForm({
  line,
  durationMonths,
  onUpdateLine,
  recentDesignations = [
    "Cybersecurity Analyst",
    "Cloud Architect",
    "Data Engineer",
    "Product Manager",
  ],
  budgetLines = [],
  orgUnitId = "dept-digital-security",
  departmentName = "Digital Security",
  fiscalYear = 2026,
}: LineEditorProgressiveFormProps) {
  // Current active section (1 to 6)
  const [openSection, setOpenSection] = useState<number>(() => {
    if (!line.deploymentId) return 1;
    if (!line.categoryId) return 2;
    if (!line.designationId) return 3;
    if (!line.gradeId) return 4;
    if (!line.candidateRoute) return 5;
    return 6;
  });

  // Options State
  const [deployments, setDeployments] = useState<DeploymentModelOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [designations, setDesignations] = useState<DesignationOption[]>([]);
  const [grades, setGrades] = useState<GradeOption[]>([]);

  // Loading & Error States
  const [loadingDeployments, setLoadingDeployments] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingDesignations, setLoadingDesignations] = useState(false);
  const [loadingGrades, setLoadingGrades] = useState(false);

  const [errorDeployments, setErrorDeployments] = useState<string | null>(null);
  const [errorCategories, setErrorCategories] = useState<string | null>(null);
  const [errorDesignations, setErrorDesignations] = useState<string | null>(null);
  const [errorGrades, setErrorGrades] = useState<string | null>(null);

  // Search queries
  const [deploymentSearch, setDeploymentSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [designationSearch, setDesignationSearch] = useState("");

  // Undo history for upstream cascade changes
  const undoRef = useRef<Partial<Line> | null>(null);

  // Responsive mobile summary drawer toggle
  const [mobileSummaryExpanded, setMobileSummaryExpanded] = useState(false);

  // 1. Fetch Deployment Models on mount
  const loadDeployments = async () => {
    setLoadingDeployments(true);
    setErrorDeployments(null);
    try {
      const data = await getDeploymentModels();
      setDeployments(data);
    } catch {
      setErrorDeployments("Failed to load deployment models. Please retry.");
    } finally {
      setLoadingDeployments(false);
    }
  };

  useEffect(() => {
    loadDeployments();
  }, []);

  // 2. Fetch Categories when deploymentId changes
  const loadCategories = async (depId: string) => {
    if (!depId) {
      setCategories([]);
      return;
    }
    setLoadingCategories(true);
    setErrorCategories(null);
    try {
      const data = await getCategories(depId);
      setCategories(data);
    } catch {
      setErrorCategories("Failed to load categories. Please retry.");
    } finally {
      setLoadingCategories(false);
    }
  };

  useEffect(() => {
    if (line.deploymentId) {
      loadCategories(line.deploymentId);
    } else {
      setCategories([]);
    }
  }, [line.deploymentId]);

  // 3. Fetch Designations when deploymentId or categoryId changes
  const loadDesignations = async (depId: string, catId: string) => {
    if (!depId || !catId) {
      setDesignations([]);
      return;
    }
    setLoadingDesignations(true);
    setErrorDesignations(null);
    try {
      const data = await getDesignations(depId, catId);
      setDesignations(data);
    } catch {
      setErrorDesignations("Failed to load designations. Please retry.");
    } finally {
      setLoadingDesignations(false);
    }
  };

  useEffect(() => {
    if (line.deploymentId && line.categoryId) {
      loadDesignations(line.deploymentId, line.categoryId);
    } else {
      setDesignations([]);
    }
  }, [line.deploymentId, line.categoryId]);

  // 4. Fetch Grades when deploymentId, categoryId, or designationId changes
  const loadGrades = async (depId: string, catId: string, desId: string) => {
    if (!depId || !catId || !desId) {
      setGrades([]);
      return;
    }
    setLoadingGrades(true);
    setErrorGrades(null);
    try {
      const data = await getGrades(depId, catId, desId);
      setGrades(data);

      // Pre-select if only one grade exists
      if (data.length === 1 && !line.gradeId) {
        const singleGrade = data[0];
        const est = estimate(singleGrade.band, durationMonths);
        onUpdateLine({
          ...line,
          gradeId: singleGrade.id,
          gradeCode: singleGrade.code,
          gradeBandLabel: `${Math.round(singleGrade.band.min / 100_000)}k–${Math.round(
            singleGrade.band.max / 100_000
          )}k`,
          amountOverride: est.total,
        });
      }
    } catch {
      setErrorGrades("Failed to load grades. Please retry.");
    } finally {
      setLoadingGrades(false);
    }
  };

  useEffect(() => {
    if (line.deploymentId && line.categoryId && line.designationId) {
      loadGrades(line.deploymentId, line.categoryId, line.designationId);
    } else {
      setGrades([]);
    }
  }, [line.deploymentId, line.categoryId, line.designationId]);

  // Selected Option Objects
  const selectedDeployment = useMemo(
    () => deployments.find((d) => d.id === line.deploymentId),
    [deployments, line.deploymentId]
  );
  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === line.categoryId),
    [categories, line.categoryId]
  );
  const selectedDesignation = useMemo(
    () => designations.find((d) => d.id === line.designationId),
    [designations, line.designationId]
  );
  const selectedGrade = useMemo(
    () => grades.find((g) => g.id === line.gradeId),
    [grades, line.gradeId]
  );

  // Suggested Estimate calculation
  const suggestedEstimate = useMemo(() => {
    if (!selectedGrade) return { midpoint: 0, months: durationMonths, total: 0 };
    return estimate(selectedGrade.band, durationMonths);
  }, [selectedGrade, durationMonths]);

  // Derived chips
  const derivedTier = selectedGrade?.tier;
  const derivedBenefits = selectedGrade?.benefits || [];
  const derivedOfficeSetup = selectedGrade?.officeSetup;

  // Global scale for Grade range bars
  const gradeScale = useMemo(() => {
    if (grades.length === 0) return { min: 0, max: 1, range: 1 };
    const min = Math.min(...grades.map((g) => g.band.min));
    const max = Math.max(...grades.map((g) => g.band.max));
    return { min, max, range: Math.max(1, max - min) };
  }, [grades]);

  // Undo Helper
  const triggerUndoToast = (message: string, previousState: Partial<Line>) => {
    undoRef.current = previousState;
    toast(message, {
      action: {
        label: "Undo",
        onClick: () => {
          if (undoRef.current) {
            onUpdateLine({ ...line, ...undoRef.current });
            undoRef.current = null;
          }
        },
      },
    });
  };

  // Section 1: Working Model Select
  const handleSelectDeployment = (dep: DeploymentModelOption) => {
    if (dep.id === line.deploymentId) return;

    if (line.categoryId || line.designationId || line.gradeId) {
      const { message } = cascadeInvalidation("deployment");
      triggerUndoToast(message, {
        deploymentId: line.deploymentId,
        deploymentName: line.deploymentName,
        categoryId: line.categoryId,
        categoryName: line.categoryName,
        designationId: line.designationId,
        designationName: line.designationName,
        gradeId: line.gradeId,
        gradeCode: line.gradeCode,
        amountOverride: line.amountOverride,
      });
    }

    onUpdateLine({
      ...line,
      deploymentId: dep.id,
      deploymentName: dep.name,
      categoryId: "",
      categoryName: "",
      designationId: "",
      designationName: "",
      gradeId: "",
      gradeCode: "",
      gradeBandLabel: "",
      amountOverride: undefined,
    });
    setOpenSection(2);
  };

  // Section 2: Category Select
  const handleSelectCategory = (cat: CategoryOption) => {
    if (cat.id === line.categoryId) return;

    if (line.designationId || line.gradeId) {
      const { message } = cascadeInvalidation("category");
      triggerUndoToast(message, {
        categoryId: line.categoryId,
        categoryName: line.categoryName,
        designationId: line.designationId,
        designationName: line.designationName,
        gradeId: line.gradeId,
        gradeCode: line.gradeCode,
        amountOverride: line.amountOverride,
      });
    }

    onUpdateLine({
      ...line,
      categoryId: cat.id,
      categoryName: cat.name,
      designationId: "",
      designationName: "",
      gradeId: "",
      gradeCode: "",
      gradeBandLabel: "",
      amountOverride: undefined,
    });
    setOpenSection(3);
  };

  // Section 3: Designation Select
  const handleSelectDesignation = (des: DesignationOption) => {
    if (des.id === line.designationId) return;

    if (line.gradeId) {
      const { message } = cascadeInvalidation("designation");
      triggerUndoToast(message, {
        designationId: line.designationId,
        designationName: line.designationName,
        gradeId: line.gradeId,
        gradeCode: line.gradeCode,
        amountOverride: line.amountOverride,
      });
    }

    onUpdateLine({
      ...line,
      designationId: des.id,
      designationName: des.name,
      gradeId: "",
      gradeCode: "",
      gradeBandLabel: "",
      amountOverride: undefined,
    });
    setOpenSection(4);
  };

  // Section 4: Grade Select
  const handleSelectGrade = (grd: GradeOption) => {
    const est = estimate(grd.band, durationMonths);
    onUpdateLine({
      ...line,
      gradeId: grd.id,
      gradeCode: grd.code,
      gradeBandLabel: `${Math.round(grd.band.min / 100_000)}k–${Math.round(grd.band.max / 100_000)}k`,
      amountOverride: est.total,
    });
    setOpenSection(5);
  };

  // Section 5: Candidate Route Select
  const handleSelectCandidateRoute = (route: CandidateRouteType) => {
    onUpdateLine({
      ...line,
      candidateRoute: route,
    });
    setOpenSection(6);
  };

  // Line status & readiness
  const status = lineStatus(line, line.amountOverride || suggestedEstimate.total);
  const summaryPreview = budgetPreview(line, budgetLines);

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full items-start">
      {/* LEFT COLUMN: Progressive Sections 1 to 6 */}
      <div className="flex-1 w-full flex flex-col gap-4">
        {/* ================================================================= */}
        {/* SECTION 1: WORKING MODEL */}
        {/* ================================================================= */}
        <section
          data-testid="section-working-model"
          className="rounded-lg border border-border/80 bg-card overflow-hidden"
        >
          <div
            onClick={() => setOpenSection(1)}
            className="flex items-center justify-between p-4 cursor-pointer hover:bg-surface-2/40 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold border",
                  line.deploymentId
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                    : "bg-surface-2 text-foreground border-border"
                )}
              >
                {line.deploymentId ? <Check className="size-3.5" /> : "1"}
              </span>
              <div>
                <h3 className="font-heading font-semibold text-sm text-foreground">
                  1. Working model
                </h3>
                <p className="text-xs text-muted-foreground">
                  {openSection === 1
                    ? "Where and how will this resource work?"
                    : selectedDeployment?.name || "Not chosen yet"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {deployments.length > 0 && openSection === 1 && (
                <Badge variant="outline" className="text-[11px] font-normal">
                  {deployments.length} models available
                </Badge>
              )}
              {openSection !== 1 && line.deploymentId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenSection(1);
                  }}
                  className="h-7 text-xs text-primary font-medium"
                >
                  Edit
                </Button>
              )}
            </div>
          </div>

          {openSection === 1 && (
            <div className="p-4 pt-0 border-t border-border/40 bg-surface/30">
              {loadingDeployments ? (
                <div className="py-8 text-center text-xs text-muted-foreground animate-pulse">
                  Loading working models…
                </div>
              ) : errorDeployments ? (
                <div className="py-4 flex items-center justify-between text-xs text-destructive">
                  <span>{errorDeployments}</span>
                  <Button size="sm" variant="outline" onClick={loadDeployments}>
                    <RefreshCw className="size-3 mr-1" /> Retry
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
                  {deployments.map((dep) => {
                    const isSelected = dep.id === line.deploymentId;
                    return (
                      <button
                        key={dep.id}
                        type="button"
                        onClick={() => handleSelectDeployment(dep)}
                        className={cn(
                          "flex flex-col text-left p-3.5 rounded-lg border transition-all min-h-[88px] relative",
                          isSelected
                            ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/40"
                            : "border-border/80 bg-surface hover:border-primary/50 hover:bg-surface-2 cursor-pointer"
                        )}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className="font-semibold text-sm text-foreground">
                            {dep.name}
                          </span>
                          {isSelected && <Check className="size-4 text-primary" />}
                        </div>
                        <span className="text-xs text-muted-foreground line-clamp-2">
                          {dep.workSettings || "Standard configuration"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 2: CATEGORY */}
        {/* ================================================================= */}
        <section
          data-testid="section-category"
          className="rounded-lg border border-border/80 bg-card overflow-hidden"
        >
          <div
            onClick={() => line.deploymentId && setOpenSection(2)}
            className={cn(
              "flex items-center justify-between p-4 transition-colors",
              !line.deploymentId ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-surface-2/40"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold border",
                  line.categoryId
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                    : "bg-surface-2 text-foreground border-border"
                )}
              >
                {!line.deploymentId ? (
                  <Lock className="size-3 text-muted-foreground" />
                ) : line.categoryId ? (
                  <Check className="size-3.5" />
                ) : (
                  "2"
                )}
              </span>
              <div>
                <h3 className="font-heading font-semibold text-sm text-foreground">
                  2. Category
                </h3>
                <p className="text-xs text-muted-foreground">
                  {!line.deploymentId
                    ? "Choose a working model first"
                    : openSection === 2
                    ? "Choose a job category"
                    : selectedCategory?.name || "Not chosen yet"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {categories.length > 0 && openSection === 2 && (
                <Badge variant="outline" className="text-[11px] font-normal">
                  {categories.length} categories available
                </Badge>
              )}
              {openSection !== 2 && line.categoryId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenSection(2);
                  }}
                  className="h-7 text-xs text-primary font-medium"
                >
                  Edit
                </Button>
              )}
            </div>
          </div>

          {openSection === 2 && line.deploymentId && (
            <div className="p-4 pt-0 border-t border-border/40 bg-surface/30">
              {loadingCategories ? (
                <div className="py-8 text-center text-xs text-muted-foreground animate-pulse">
                  Loading categories…
                </div>
              ) : errorCategories ? (
                <div className="py-4 flex items-center justify-between text-xs text-destructive">
                  <span>{errorCategories}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => loadCategories(line.deploymentId)}
                  >
                    <RefreshCw className="size-3 mr-1" /> Retry
                  </Button>
                </div>
              ) : categories.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  No categories are configured for this working model.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
                  {categories.map((cat) => {
                    const isSelected = cat.id === line.categoryId;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectCategory(cat)}
                        className={cn(
                          "flex flex-col text-left p-3.5 rounded-lg border transition-all min-h-[80px]",
                          isSelected
                            ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/40"
                            : "border-border/80 bg-surface hover:border-primary/50 hover:bg-surface-2 cursor-pointer"
                        )}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className="font-semibold text-sm text-foreground">
                            {cat.name}
                          </span>
                          {isSelected && <Check className="size-4 text-primary" />}
                        </div>
                        <span className="text-xs text-muted-foreground line-clamp-1">
                          {cat.details || "Active job category"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 3: DESIGNATION */}
        {/* ================================================================= */}
        <section
          data-testid="section-designation"
          className="rounded-lg border border-border/80 bg-card overflow-hidden"
        >
          <div
            onClick={() => line.categoryId && setOpenSection(3)}
            className={cn(
              "flex items-center justify-between p-4 transition-colors",
              !line.categoryId ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-surface-2/40"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold border",
                  line.designationId
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                    : "bg-surface-2 text-foreground border-border"
                )}
              >
                {!line.categoryId ? (
                  <Lock className="size-3 text-muted-foreground" />
                ) : line.designationId ? (
                  <Check className="size-3.5" />
                ) : (
                  "3"
                )}
              </span>
              <div>
                <h3 className="font-heading font-semibold text-sm text-foreground">
                  3. Designation
                </h3>
                <p className="text-xs text-muted-foreground">
                  {!line.categoryId
                    ? "Choose a category first"
                    : openSection === 3
                    ? "Choose a specific role designation"
                    : selectedDesignation?.name || "Not chosen yet"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {designations.length > 0 && openSection === 3 && (
                <Badge variant="outline" className="text-[11px] font-normal">
                  {designations.length} designations available
                </Badge>
              )}
              {openSection !== 3 && line.designationId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenSection(3);
                  }}
                  className="h-7 text-xs text-primary font-medium"
                >
                  Edit
                </Button>
              )}
            </div>
          </div>

          {openSection === 3 && line.categoryId && (
            <div className="p-4 pt-0 border-t border-border/40 bg-surface/30 flex flex-col gap-4">
              {/* Recently used chips */}
              {recentDesignations.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-4 text-xs">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Sparkles className="size-3 text-primary" />
                    Recently used:
                  </span>
                  {recentDesignations.map((title) => {
                    const match = designations.find((d) => d.name === title);
                    return (
                      <button
                        key={title}
                        type="button"
                        disabled={!match}
                        onClick={() => match && handleSelectDesignation(match)}
                        className={cn(
                          "px-2.5 py-1 rounded-full border text-xs transition-colors",
                          match
                            ? "border-border/80 bg-surface hover:bg-surface-2 cursor-pointer text-foreground"
                            : "opacity-40 border-border/40 cursor-not-allowed text-muted-foreground"
                        )}
                      >
                        {title}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Search input */}
              <div className="relative">
                <Search className="size-4 absolute left-3 top-3 text-muted-foreground" />
                <Input
                  placeholder="Search designations…"
                  value={designationSearch}
                  onChange={(e) => setDesignationSearch(e.target.value)}
                  className="pl-9 min-h-[40px] text-xs"
                />
              </div>

              {/* Designations list */}
              {loadingDesignations ? (
                <div className="py-8 text-center text-xs text-muted-foreground animate-pulse">
                  Loading designations…
                </div>
              ) : errorDesignations ? (
                <div className="py-4 flex items-center justify-between text-xs text-destructive">
                  <span>{errorDesignations}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => loadDesignations(line.deploymentId, line.categoryId)}
                  >
                    <RefreshCw className="size-3 mr-1" /> Retry
                  </Button>
                </div>
              ) : designations.length === 0 ? (
                /* Empty state message per section 5.2 */
                <div className="py-6 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
                  <p>
                    No designations are configured for {selectedDeployment?.name || "selected model"} ·{" "}
                    {selectedCategory?.name || "selected category"}. Ask an administrator to add one.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOpenSection(2)}
                    className="h-7 text-xs"
                  >
                    Back to Category
                  </Button>
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-border/40 border border-border/80 rounded-md bg-surface">
                  {designations
                    .filter((d) =>
                      d.name.toLowerCase().includes(designationSearch.toLowerCase())
                    )
                    .map((des) => {
                      const isSelected = des.id === line.designationId;
                      return (
                        <button
                          key={des.id}
                          type="button"
                          onClick={() => handleSelectDesignation(des)}
                          className={cn(
                            "w-full text-left p-3 hover:bg-surface-2 transition-colors flex items-center justify-between text-xs cursor-pointer",
                            isSelected && "bg-primary/5 text-primary font-semibold"
                          )}
                        >
                          <div>
                            <div className="font-medium text-foreground">{des.name}</div>
                            {des.summary && (
                              <div className="text-[11px] text-muted-foreground mt-0.5">
                                {des.summary}
                              </div>
                            )}
                          </div>
                          {isSelected && <Check className="size-4 text-primary" />}
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 4: GRADE */}
        {/* ================================================================= */}
        <section
          data-testid="section-grade"
          className="rounded-lg border border-border/80 bg-card overflow-hidden"
        >
          <div
            onClick={() => line.designationId && setOpenSection(4)}
            className={cn(
              "flex items-center justify-between p-4 transition-colors",
              !line.designationId ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-surface-2/40"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold border",
                  line.gradeId
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                    : "bg-surface-2 text-foreground border-border"
                )}
              >
                {!line.designationId ? (
                  <Lock className="size-3 text-muted-foreground" />
                ) : line.gradeId ? (
                  <Check className="size-3.5" />
                ) : (
                  "4"
                )}
              </span>
              <div>
                <h3 className="font-heading font-semibold text-sm text-foreground">
                  4. Grade
                </h3>
                <p className="text-xs text-muted-foreground">
                  {!line.designationId
                    ? "Choose a designation first"
                    : openSection === 4
                    ? "Choose salary grade and compensation band"
                    : selectedGrade?.code || "Not chosen yet"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {grades.length > 0 && openSection === 4 && (
                <Badge variant="outline" className="text-[11px] font-normal">
                  {grades.length} grade{grades.length > 1 ? "s" : ""}
                </Badge>
              )}
              {openSection !== 4 && line.gradeId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenSection(4);
                  }}
                  className="h-7 text-xs text-primary font-medium"
                >
                  Edit
                </Button>
              )}
            </div>
          </div>

          {openSection === 4 && line.designationId && (
            <div className="p-4 pt-0 border-t border-border/40 bg-surface/30 flex flex-col gap-4">
              {/* Single grade pre-selection note */}
              {grades.length === 1 && (
                <div className="mt-3 p-3 rounded-lg border border-border/80 bg-surface-2/70 text-xs text-muted-foreground flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                  <span>Only one grade is configured for this combination.</span>
                </div>
              )}

              {loadingGrades ? (
                <div className="py-8 text-center text-xs text-muted-foreground animate-pulse">
                  Loading salary grades…
                </div>
              ) : errorGrades ? (
                <div className="py-4 flex items-center justify-between text-xs text-destructive">
                  <span>{errorGrades}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      loadGrades(line.deploymentId, line.categoryId, line.designationId)
                    }
                  >
                    <RefreshCw className="size-3 mr-1" /> Retry
                  </Button>
                </div>
              ) : grades.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
                  <p>No grades are configured for this combination.</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOpenSection(3)}
                    className="h-7 text-xs"
                  >
                    Back to Designation
                  </Button>
                </div>
              ) : (
                /* Grade Cards on Shared Scale */
                <div className="flex flex-col gap-3 pt-3">
                  {grades.map((grd) => {
                    const isSelected = grd.id === line.gradeId;
                    const leftPercent =
                      ((grd.band.min - gradeScale.min) / gradeScale.range) * 100;
                    const widthPercent =
                      ((grd.band.max - grd.band.min) / gradeScale.range) * 100;

                    return (
                      <button
                        key={grd.id}
                        type="button"
                        onClick={() => handleSelectGrade(grd)}
                        className={cn(
                          "flex flex-col text-left p-3.5 rounded-lg border transition-all cursor-pointer relative",
                          isSelected
                            ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/40"
                            : "border-border/80 bg-surface hover:border-primary/50 hover:bg-surface-2"
                        )}
                      >
                        <div className="flex items-center justify-between w-full mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-heading font-bold text-sm text-foreground">
                              {grd.code}
                            </span>
                            {grd.tier && (
                              <Badge variant="outline" className="text-[10px]">
                                {grd.tier.code}
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs font-mono text-foreground font-medium">
                            <Amount value={grd.band.min} /> – <Amount value={grd.band.max} />
                          </span>
                        </div>

                        {/* Shared Scale Range Bar */}
                        <div className="w-full h-2 rounded-full bg-border/40 relative overflow-hidden">
                          <div
                            className={cn(
                              "absolute top-0 bottom-0 rounded-full",
                              isSelected ? "bg-primary" : "bg-muted-foreground/60"
                            )}
                            style={{
                              left: `${leftPercent}%`,
                              width: `${Math.max(widthPercent, 10)}%`,
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 5: CANDIDATE ROUTE */}
        {/* ================================================================= */}
        <section
          data-testid="section-candidate-route"
          className="rounded-lg border border-border/80 bg-card overflow-hidden"
        >
          <div
            onClick={() => line.gradeId && setOpenSection(5)}
            className={cn(
              "flex items-center justify-between p-4 transition-colors",
              !line.gradeId ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-surface-2/40"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold border",
                  line.candidateRoute
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                    : "bg-surface-2 text-foreground border-border"
                )}
              >
                {!line.gradeId ? (
                  <Lock className="size-3 text-muted-foreground" />
                ) : line.candidateRoute ? (
                  <Check className="size-3.5" />
                ) : (
                  "5"
                )}
              </span>
              <div>
                <h3 className="font-heading font-semibold text-sm text-foreground">
                  5. Candidate route
                </h3>
                <p className="text-xs text-muted-foreground">
                  {!line.gradeId
                    ? "Choose a grade first"
                    : openSection === 5
                    ? "Source candidates or identify known candidate"
                    : line.candidateRoute === "KNOWN"
                    ? "Known candidate"
                    : "Unknown candidates"}
                </p>
              </div>
            </div>

            {openSection !== 5 && line.candidateRoute && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenSection(5);
                }}
                className="h-7 text-xs text-primary font-medium"
              >
                Edit
              </Button>
            )}
          </div>

          {openSection === 5 && line.gradeId && (
            <div className="p-4 pt-0 border-t border-border/40 bg-surface/30">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                {REQUISITION_SETTINGS.candidateRoutes.map((cr) => {
                  const isSelected = line.candidateRoute === cr.id;
                  return (
                    <button
                      key={cr.id}
                      type="button"
                      onClick={() => handleSelectCandidateRoute(cr.id)}
                      className={cn(
                        "flex flex-col text-left p-4 rounded-lg border transition-all cursor-pointer",
                        isSelected
                          ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/40"
                          : "border-border/80 bg-surface hover:border-primary/50 hover:bg-surface-2"
                      )}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-semibold text-sm text-foreground">
                          {cr.title}
                        </span>
                        {isSelected && <Check className="size-4 text-primary" />}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {cr.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 6: FUNDING ROUTE */}
        {/* ================================================================= */}
        <section
          data-testid="section-funding-route"
          className="rounded-lg border border-border/80 bg-card overflow-hidden"
        >
          <div
            onClick={() => line.candidateRoute && setOpenSection(6)}
            className={cn(
              "flex items-center justify-between p-4 transition-colors",
              !line.candidateRoute
                ? "opacity-60 cursor-not-allowed"
                : "cursor-pointer hover:bg-surface-2/40"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold border",
                  line.fundingRoute &&
                    (line.fundingRoute === "UNBUDGETED" ||
                      (line.allocations || []).length > 0)
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                    : "bg-surface-2 text-foreground border-border"
                )}
              >
                {!line.candidateRoute ? (
                  <Lock className="size-3 text-muted-foreground" />
                ) : line.fundingRoute &&
                  (line.fundingRoute === "UNBUDGETED" ||
                    (line.allocations || []).length > 0) ? (
                  <Check className="size-3.5" />
                ) : (
                  "6"
                )}
              </span>
              <div>
                <h3 className="font-heading font-semibold text-sm text-foreground">
                  6. Funding route
                </h3>
                <p className="text-xs text-muted-foreground">
                  {!line.candidateRoute
                    ? "Choose candidate route first"
                    : openSection === 6
                    ? "Choose funding route and allocate budget"
                    : line.fundingRoute === "UNBUDGETED"
                    ? "Unbudgeted"
                    : line.fundingRoute === "UNALLOCATED"
                    ? "Unallocated"
                    : "Budgeted"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {openSection !== 6 && line.candidateRoute && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenSection(6);
                  }}
                  className="h-7 text-xs text-primary font-medium"
                >
                  Edit
                </Button>
              )}
            </div>
          </div>

          {openSection === 6 && line.candidateRoute && (
            <div className="p-4 pt-0 border-t border-border/40 bg-surface/30">
              <FundingRouteEditor
                line={line}
                lineEstimate={line.amountOverride || suggestedEstimate.total}
                onUpdateLine={onUpdateLine}
                orgUnitId={orgUnitId}
                departmentName={departmentName}
                fiscalYear={fiscalYear}
                initialBudgetLines={budgetLines}
              />
            </div>
          )}
        </section>
      </div>

      {/* RIGHT COLUMN: Live Line Summary (340px sticky on lg:) */}
      <aside className="w-full lg:w-[340px] shrink-0 rounded-lg border border-border/80 bg-card p-5 flex flex-col gap-4 sticky top-6 shadow-xs text-xs">
        <div className="border-b border-border/60 pb-3">
          <h4 className="font-heading text-sm font-bold text-foreground">
            {selectedDesignation?.name || "New line"}
          </h4>
          <span className="text-muted-foreground">Line Summary</span>
        </div>

        {/* Live Checklist */}
        <div className="flex flex-col gap-2 border-b border-border/60 pb-3">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">1. Model:</span>
            <span className="font-medium text-foreground">
              {selectedDeployment?.name || "Not chosen yet"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">2. Category:</span>
            <span className="font-medium text-foreground">
              {selectedCategory?.name || "Not chosen yet"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">3. Designation:</span>
            <span className="font-medium text-foreground truncate max-w-[180px]">
              {selectedDesignation?.name || "Not chosen yet"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">4. Grade:</span>
            <span className="font-medium text-foreground">
              {selectedGrade?.code || "Not chosen yet"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">5. Candidate:</span>
            <span className="font-medium text-foreground">
              {line.candidateRoute === "KNOWN" ? "Known" : "Unknown"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">6. Funding:</span>
            <span className="font-medium text-foreground">
              {line.fundingRoute === "UNBUDGETED"
                ? "Unbudgeted"
                : line.fundingRoute === "UNALLOCATED"
                ? "Unallocated"
                : "Budgeted"}
            </span>
          </div>
        </div>

        {/* Derived Chips (Tier, Benefits, Office Setup) */}
        {(derivedTier || derivedBenefits.length > 0 || derivedOfficeSetup) && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 pb-3">
            {derivedTier && (
              <Badge variant="outline" className="text-[10px]">
                {derivedTier.code}
              </Badge>
            )}
            {derivedBenefits.map((b) => (
              <Badge key={b.id} variant="secondary" className="text-[10px]">
                {b.name}
              </Badge>
            ))}
            {derivedOfficeSetup && (
              <Badge variant="outline" className="text-[10px] text-primary">
                Office setup
              </Badge>
            )}
          </div>
        )}

        {/* Estimated Cost & Override */}
        <div className="flex flex-col gap-2 border-b border-border/60 pb-3">
          <span className="font-semibold text-foreground">Estimated cost</span>

          {suggestedEstimate.total > 0 && (
            <div className="text-muted-foreground font-mono">
              <Amount value={suggestedEstimate.midpoint} /> × {durationMonths} mo ={" "}
              <Amount value={suggestedEstimate.total} />
            </div>
          )}

          <div className="mt-1 w-full">
            <MaskedMoneyInput
              value={
                line.amountOverride !== undefined
                  ? line.amountOverride
                  : suggestedEstimate.total
              }
              onChange={(fils) => {
                onUpdateLine({ ...line, amountOverride: fils });
              }}
              className="w-full max-w-full"
              ariaLabel="Estimated cost in AED"
            />
          </div>

          {line.amountOverride !== undefined &&
            line.amountOverride !== suggestedEstimate.total && (
              <button
                type="button"
                onClick={() => onUpdateLine({ ...line, amountOverride: undefined })}
                className="text-[11px] text-primary hover:underline text-left cursor-pointer"
              >
                Use suggested <Amount value={suggestedEstimate.total} />
              </button>
            )}
        </div>

        {/* Funding Result (compact budget meter or unbudgeted note) */}
        <div className="flex flex-col gap-1.5 border-b border-border/60 pb-3">
          <span className="font-semibold text-foreground">Funding status</span>
          {line.fundingRoute === "UNBUDGETED" ? (
            <span className="text-muted-foreground leading-relaxed">
              HR reviews first, then Finance sets the funding line.
            </span>
          ) : (line.allocations || []).length === 0 ? (
            <span className="text-muted-foreground">No allocation set yet</span>
          ) : (
            <div className="flex flex-col gap-1">
              {summaryPreview.over ? (
                <span className="text-destructive font-medium flex items-center gap-1">
                  <Flag className="size-3.5" />
                  Over budget by <Amount value={summaryPreview.overBy} /> (Flagged)
                </span>
              ) : (
                <span className="text-emerald-600 font-medium flex items-center gap-1">
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                  Allocated: <Amount value={summaryPreview.thisLine} />
                </span>
              )}
            </div>
          )}
        </div>

        {/* Approval Route Chip */}
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Approval route:</span>
          <Badge variant="secondary" className="text-[10px]">
            {line.fundingRoute === "UNBUDGETED" ? "Includes Finance" : "Standard route"}
          </Badge>
        </div>

        {/* Missing Items Note */}
        {!status.isComplete && (
          <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-[11px] flex items-start gap-1.5 mt-2">
            <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
            <span>To save this line: {status.missingItems.join(", ")}</span>
          </div>
        )}
      </aside>
    </div>
  );
}
