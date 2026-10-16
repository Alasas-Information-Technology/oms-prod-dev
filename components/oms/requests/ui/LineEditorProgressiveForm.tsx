"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit2,
  Laptop,
  Lock,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import NumberFlow from "@number-flow/react";
import { NumberFlowInput } from "./NumberFlowInput";
import { SalaryRangeSelector } from "./SalaryRangeSelector";
import {
  getDeploymentModels,
  getCategories,
  getDesignations,
  getGrades,
} from "@/lib/requisition/adapters";
import {
  cascadeInvalidation,
  lineCost,
  lineStatus,
  linesSummary,
  maxSalary,
} from "@/lib/requisition/services";
import { REQUISITION_SETTINGS } from "@/lib/requisition/settings";
import { formatAmount } from "@/lib/money";
import type {
  Line,
  DeploymentModelOption,
  CategoryOption,
  DesignationOption,
  GradeOption,
} from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface LineEditorProgressiveFormProps {
  line: Line;
  onUpdateLine: (line: Line) => void;
  allLines?: Line[];
  editingIndex?: number | null;
  recentDesignations?: Array<{ id: string; name: string; code: string }>;
}

const DEFAULT_RECENT_DESIGNATIONS = [
  { id: "des-sec-analyst", name: "Security Analyst", code: "SEC-ANA" },
  { id: "des-cloud-arch", name: "Cloud Architect", code: "CLD-ARC" },
  { id: "des-data-eng", name: "Data Engineer", code: "DAT-ENG" },
  { id: "des-devops", name: "DevOps Engineer", code: "DEV-OPS" },
  { id: "des-sys-admin", name: "Systems Administrator", code: "SYS-ADM" },
];

export function LineEditorProgressiveForm({
  line,
  onUpdateLine,
  allLines = [],
  editingIndex = null,
  recentDesignations = DEFAULT_RECENT_DESIGNATIONS,
}: LineEditorProgressiveFormProps) {
  // Current open section (1 to 6)
  const [openSection, setOpenSection] = useState<number>(() => {
    if (!line.deploymentId) return 1;
    if (!line.resources || line.resources < 1) return 2;
    if (!line.categoryId) return 3;
    if (!line.designationId) return 4;
    if (!line.gradeIds || line.gradeIds.length === 0) return 5;
    if (!line.months || line.months < 1) return 6;
    return 1; // All complete, open first or keep compact
  });

  // Mobile / tablet summary drawer expansion (< 1024px)
  const [mobileSummaryExpanded, setMobileSummaryExpanded] = useState(false);

  // Master options state
  const [deployments, setDeployments] = useState<DeploymentModelOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [designations, setDesignations] = useState<DesignationOption[]>([]);
  const [grades, setGrades] = useState<GradeOption[]>([]);

  // Loading & error states
  const [loadingDeployments, setLoadingDeployments] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingDesignations, setLoadingDesignations] = useState(false);
  const [loadingGrades, setLoadingGrades] = useState(false);

  const [errorDeployments, setErrorDeployments] = useState<string | null>(null);
  const [errorCategories, setErrorCategories] = useState<string | null>(null);
  const [errorDesignations, setErrorDesignations] = useState<string | null>(null);
  const [errorGrades, setErrorGrades] = useState<string | null>(null);

  // Search input filters
  const [deploymentSearch, setDeploymentSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [designationSearch, setDesignationSearch] = useState("");

  // Undo reference for cascade changes
  const undoRef = useRef<Partial<Line> | null>(null);

  // 1. Fetch Deployment Models
  const loadDeployments = async () => {
    setLoadingDeployments(true);
    setErrorDeployments(null);
    try {
      const data = await getDeploymentModels();
      setDeployments(data);
    } catch {
      setErrorDeployments("Failed to load working models. Please retry.");
    } finally {
      setLoadingDeployments(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(() => {
      if (!ignore) {
        loadDeployments();
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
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
    let ignore = false;
    const timer = setTimeout(() => {
      if (line.deploymentId) {
        if (!ignore) {
          loadCategories(line.deploymentId);
        }
      } else {
        if (!ignore) {
          setCategories([]);
        }
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [line.deploymentId]);

  // 3. Fetch Designations when deploymentId & categoryId change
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
    let ignore = false;
    const timer = setTimeout(() => {
      if (line.deploymentId && line.categoryId) {
        if (!ignore) {
          loadDesignations(line.deploymentId, line.categoryId);
        }
      } else {
        if (!ignore) {
          setDesignations([]);
        }
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [line.deploymentId, line.categoryId]);

  // 4. Fetch Grades when deploymentId, categoryId & designationId change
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
    } catch {
      setErrorGrades("Failed to load grades. Please retry.");
    } finally {
      setLoadingGrades(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(() => {
      if (line.deploymentId && line.categoryId && line.designationId) {
        if (!ignore) {
          loadGrades(line.deploymentId, line.categoryId, line.designationId);
        }
      } else {
        if (!ignore) {
          setGrades([]);
        }
      }
    }, 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [line.deploymentId, line.categoryId, line.designationId]);

  // Selected Option Objects
  const selectedDesignation = useMemo(
    () => designations.find((d) => d.id === line.designationId),
    [designations, line.designationId]
  );

  // Undo Toast Trigger
  const triggerUndoToast = (message: string, previousState: Partial<Line>) => {
    undoRef.current = previousState;
    toast(message, {
      duration: 8000,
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

  // Section 1: Working Model Selected
  const handleSelectDeployment = (dep: DeploymentModelOption) => {
    if (dep.id === line.deploymentId) return;

    if (line.categoryId || line.designationId || (line.gradeIds && line.gradeIds.length > 0)) {
      const { message } = cascadeInvalidation("deploymentId");
      triggerUndoToast(message, {
        deploymentId: line.deploymentId,
        deploymentName: line.deploymentName,
        categoryId: line.categoryId,
        categoryName: line.categoryName,
        designationId: line.designationId,
        designationName: line.designationName,
        gradeIds: line.gradeIds,
        gradeCodes: line.gradeCodes,
        maxSalary: line.maxSalary,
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
      gradeIds: [],
      gradeCodes: [],
      maxSalary: undefined,
    });
    setOpenSection(2);
  };

  // Section 2: Resources Changed
  const handleResourcesChange = (newCount: number) => {
    const valid = Math.max(1, Math.min(REQUISITION_SETTINGS.maxResources, Math.trunc(newCount || 1)));
    onUpdateLine({ ...line, resources: valid });
  };

  // Section 3: Category Selected
  const handleSelectCategory = (cat: CategoryOption) => {
    if (cat.id === line.categoryId) return;

    if (line.designationId || (line.gradeIds && line.gradeIds.length > 0)) {
      const { message } = cascadeInvalidation("categoryId");
      triggerUndoToast(message, {
        categoryId: line.categoryId,
        categoryName: line.categoryName,
        designationId: line.designationId,
        designationName: line.designationName,
        gradeIds: line.gradeIds,
        gradeCodes: line.gradeCodes,
        maxSalary: line.maxSalary,
      });
    }

    onUpdateLine({
      ...line,
      categoryId: cat.id,
      categoryName: cat.name,
      designationId: "",
      designationName: "",
      gradeIds: [],
      gradeCodes: [],
      maxSalary: undefined,
    });
    setOpenSection(4);
  };

  // Section 4: Designation Selected
  const handleSelectDesignation = (des: DesignationOption) => {
    if (des.id === line.designationId) return;

    if (line.gradeIds && line.gradeIds.length > 0) {
      const { message } = cascadeInvalidation("designationId");
      triggerUndoToast(message, {
        designationId: line.designationId,
        designationName: line.designationName,
        gradeIds: line.gradeIds,
        gradeCodes: line.gradeCodes,
        maxSalary: line.maxSalary,
      });
    }

    onUpdateLine({
      ...line,
      designationId: des.id,
      designationName: des.name,
      gradeIds: [],
      gradeCodes: [],
      maxSalary: undefined,
    });
    setOpenSection(5);
  };

  // Section 5: Salary Range (Grades) Selected
  const handleGradeIdsChange = (gradeIds: string[]) => {
    const chosenGrades = grades.filter((g) => gradeIds.includes(g.id));
    const codes = chosenGrades.map((g) => g.code);
    const highestMax = maxSalary(gradeIds, grades);

    onUpdateLine({
      ...line,
      gradeIds,
      gradeCodes: codes,
      gradeId: gradeIds[0] || "",
      gradeCode: codes[0] || "",
      maxSalary: highestMax > 0 ? highestMax : undefined,
    });
  };

  // Section 6: Months Changed
  const handleMonthsChange = (newMonths: number) => {
    const valid = Math.max(1, Math.min(REQUISITION_SETTINGS.maxMonths, Math.trunc(newMonths || 1)));
    onUpdateLine({ ...line, months: valid });
  };

  // Calculations from services (components do zero arithmetic)
  const lineCostResult = useMemo(() => {
    return lineCost(line, grades);
  }, [line, grades]);

  const currentStatus = useMemo(() => {
    return lineStatus(line);
  }, [line]);

  // Request total with this line
  const requestTotalWithThisLine = useMemo(() => {
    const linesToEstimate = [...allLines];
    if (editingIndex !== null && linesToEstimate[editingIndex]) {
      linesToEstimate[editingIndex] = line;
    } else {
      linesToEstimate.push(line);
    }
    return linesSummary(linesToEstimate, grades).total;
  }, [allLines, editingIndex, line, grades]);

  // Dependencies and Locking
  const isSection3Locked = !line.deploymentId;
  const isSection4Locked = !line.deploymentId || !line.categoryId;
  const isSection5Locked = !line.deploymentId || !line.categoryId || !line.designationId;

  // Filtered lists
  const filteredDeployments = useMemo(() => {
    if (!deploymentSearch.trim()) return deployments;
    const q = deploymentSearch.toLowerCase();
    return deployments.filter(
      (d) => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q)
    );
  }, [deployments, deploymentSearch]);

  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return categories;
    const q = categorySearch.toLowerCase();
    return categories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [categories, categorySearch]);

  const filteredDesignations = useMemo(() => {
    if (!designationSearch.trim()) return designations;
    const q = designationSearch.toLowerCase();
    return designations.filter(
      (d) => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q)
    );
  }, [designations, designationSearch]);

  // Missing items specifically for costing this line
  const missingCostItems = useMemo(() => {
    const missing: string[] = [];
    if (!line.gradeIds || line.gradeIds.length === 0) missing.push("Salary range");
    if (!line.months || line.months < 1) missing.push("Months");
    if (!line.resources || line.resources < 1) missing.push("Resources");
    return missing;
  }, [line.gradeIds, line.months, line.resources]);

  // Configuration Steps and Navigation
  const configurationSteps = useMemo(() => [
    {
      id: 1,
      name: "Working model",
      shortName: "Model",
      value: line.deploymentName,
      isComplete: Boolean(line.deploymentId),
      isLocked: false,
    },
    {
      id: 2,
      name: "Resources",
      shortName: "Headcount",
      value: line.resources ? `${line.resources} ${line.resources === 1 ? "person" : "people"}` : null,
      isComplete: Boolean(line.resources && line.resources > 0),
      isLocked: false,
    },
    {
      id: 3,
      name: "Category",
      shortName: "Category",
      value: line.categoryName,
      isComplete: Boolean(line.categoryId),
      isLocked: isSection3Locked,
    },
    {
      id: 4,
      name: "Designation",
      shortName: "Designation",
      value: line.designationName,
      isComplete: Boolean(line.designationId),
      isLocked: isSection4Locked,
    },
    {
      id: 5,
      name: "Salary range",
      shortName: "Salary band",
      value: line.gradeCodes && line.gradeCodes.length > 0 ? line.gradeCodes.join(", ") : null,
      isComplete: Boolean(line.gradeIds && line.gradeIds.length > 0),
      isLocked: isSection5Locked,
    },
    {
      id: 6,
      name: "Duration",
      shortName: "Duration",
      value: line.months ? `${line.months} months` : null,
      isComplete: Boolean(line.months && line.months > 0),
      isLocked: false,
    },
  ], [line, isSection3Locked, isSection4Locked, isSection5Locked]);

  const completedSectionsCount = useMemo(() => {
    return configurationSteps.filter((s) => s.isComplete).length;
  }, [configurationSteps]);

  const completionPercent = Math.round((completedSectionsCount / 6) * 100);

  const firstIncompleteStep = useMemo(() => {
    return configurationSteps.find((s) => !s.isComplete && !s.isLocked) || null;
  }, [configurationSteps]);

  const monthlyBurnRate = useMemo(() => {
    const count = line.resources || 1;
    const max = lineCostResult.working.maxSalary || 0;
    return count * max;
  }, [line.resources, lineCostResult.working.maxSalary]);

  const lineContributionPercent = useMemo(() => {
    if (requestTotalWithThisLine <= 0 || lineCostResult.cost <= 0) return 0;
    return Math.min(100, Math.round((lineCostResult.cost / requestTotalWithThisLine) * 100));
  }, [lineCostResult.cost, requestTotalWithThisLine]);

  const handleStepJump = (stepId: number, isLocked: boolean) => {
    if (isLocked) {
      toast.error("Please configure the preceding steps first.");
      return;
    }
    setOpenSection(stepId);
  };

  // Model Icon Picker
  const getModelIcon = (code: string) => {
    switch (code) {
      case "FT_ONSITE":
        return <Building2 className="size-5 text-primary" />;
      case "ONS-REM":
      case "OS&R":
        return <Laptop className="size-5 text-primary" />;
      case "OFF-ABR":
      case "OS&A":
        return <Building2 className="size-5 text-primary" />;
      case "UAE-NAT":
      case "UN":
      default:
        return <Users className="size-5 text-primary" />;
    }
  };

  return (
    <div className="w-full flex flex-col lg:flex-row gap-6 items-start pb-20 lg:pb-0">
      {/* 1. Left Form Column (Flexible progressive sections) */}
      <div className="flex-1 w-full min-w-0 flex flex-col gap-4">
        {/* ================================================================= */}
        {/* SECTION 1: Working Model                                          */}
        {/* ================================================================= */}
        <section
          data-testid="section-working-model"
          className={cn(
            "rounded-2xl border bg-card transition-all duration-200 overflow-hidden shadow-2xs",
            openSection === 1
              ? "border-secondary/60 shadow-md ring-2 ring-secondary/20 bg-card"
              : "border-border/70 hover:border-secondary/40 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 bg-card/90"
          )}
        >
          <div
            onClick={() => setOpenSection(openSection === 1 ? 0 : 1)}
            className="flex items-center justify-between p-4 sm:p-5 cursor-pointer hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <span
                className={cn(
                  "size-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition-all duration-200",
                  line.deploymentId
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 scale-100"
                    : openSection === 1
                    ? "bg-secondary text-secondary-foreground shadow-xs ring-4 ring-secondary/20 scale-105"
                    : "bg-muted text-muted-foreground border border-border/60"
                )}
              >
                {line.deploymentId ? <Check className="size-4 stroke-[2.5]" /> : "1"}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm sm:text-base text-foreground tracking-tight">
                  1. Working model
                </span>
                {openSection !== 1 && line.deploymentId && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-secondary/10 text-secondary border border-secondary/20 w-fit mt-0.5">
                    {line.deploymentName || line.deploymentId}
                  </span>
                )}
              </div>
            </div>

            {openSection !== 1 ? (
              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/20 border border-secondary/25 flex items-center gap-1.5 transition-all active:scale-95">
                <Edit2 className="size-3" />
                <span>Edit</span>
              </span>
            ) : (
              <div className="size-7 rounded-lg bg-muted/60 text-muted-foreground flex items-center justify-center transition-transform duration-200">
                <ChevronUp className="size-4" />
              </div>
            )}
          </div>

          {openSection === 1 && (
            <div className="p-5 pt-2 border-t border-border/60 flex flex-col gap-4 animate-in fade-in-0 slide-in-from-top-1 duration-200">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Select the operational working model for this role</span>
                <span className="tabular-nums font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[11px]">
                  {deployments.length} models available
                </span>
              </div>

              {loadingDeployments ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 py-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-24 bg-muted/40 animate-pulse rounded-2xl border border-border/40" />
                  ))}
                </div>
              ) : errorDeployments ? (
                <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-xl flex items-center justify-between border border-destructive/20">
                  <span>{errorDeployments}</span>
                  <Button size="sm" variant="outline" onClick={loadDeployments} className="h-7 text-xs rounded-lg">
                    Retry
                  </Button>
                </div>
              ) : (
                <>
                  {deployments.length > 6 && (
                    <div className="relative mb-1">
                      <Search className="size-4 absolute left-3 top-3 text-muted-foreground" />
                      <Input
                        placeholder="Search working models..."
                        value={deploymentSearch}
                        onChange={(e) => setDeploymentSearch(e.target.value)}
                        className="pl-9 h-10 text-xs rounded-xl border-border/80 bg-background/70"
                      />
                    </div>
                  )}

                  <div
                    role="radiogroup"
                    aria-label="Working models"
                    className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5"
                  >
                    {filteredDeployments.map((dep) => {
                      const isSelected = dep.id === line.deploymentId;
                      return (
                        <div
                          key={dep.id}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() => handleSelectDeployment(dep)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSelectDeployment(dep);
                            }
                          }}
                          className={cn(
                            "group rounded-2xl border p-4 flex flex-col justify-between gap-3 text-left cursor-pointer transition-all duration-200",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-1 hover:-translate-y-1 hover:shadow-sm active:scale-[0.98]",
                            isSelected
                              ? "border-secondary bg-secondary/10 shadow-xs ring-2 ring-secondary/30"
                              : "border-border/70 bg-card hover:border-secondary/40 hover:bg-muted/30"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div
                              className={cn(
                                "size-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 duration-200",
                                isSelected
                                  ? "bg-secondary/20 text-secondary border border-secondary/30"
                                  : "bg-primary/10 text-primary border border-primary/20"
                              )}
                            >
                              {getModelIcon(dep.code)}
                            </div>
                            <div
                              className={cn(
                                "size-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 transition-all",
                                isSelected ? "border-secondary scale-105" : "border-muted-foreground/30"
                              )}
                            >
                              {isSelected && <div className="size-2 rounded-full bg-secondary" />}
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className={cn("font-semibold text-xs transition-colors", isSelected ? "text-foreground font-bold" : "text-foreground")}>
                              {dep.name}
                            </span>
                            <span className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                              {dep.workSettings || "Standard corporate deployment model."}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 2: Number of Resources                                   */}
        {/* ================================================================= */}
        <section
          data-testid="section-resources"
          className={cn(
            "rounded-2xl border bg-card transition-all duration-200 overflow-hidden shadow-2xs",
            openSection === 2
              ? "border-secondary/60 shadow-md ring-2 ring-secondary/20 bg-card"
              : "border-border/70 hover:border-secondary/40 hover:shadow-xs hover:-translate-y-0.5 transition-all duration-200 bg-card/90"
          )}
        >
          <div
            onClick={() => setOpenSection(openSection === 2 ? 0 : 2)}
            className="flex items-center justify-between p-4 sm:p-5 cursor-pointer hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <span
                className={cn(
                  "size-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition-all duration-200",
                  line.resources && line.resources >= 1
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 scale-100"
                    : openSection === 2
                    ? "bg-secondary text-secondary-foreground shadow-xs ring-4 ring-secondary/20 scale-105"
                    : "bg-muted text-muted-foreground border border-border/60"
                )}
              >
                {line.resources && line.resources >= 1 ? (
                  <Check className="size-4 stroke-[2.5]" />
                ) : (
                  "2"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm sm:text-base text-foreground tracking-tight">
                  2. Number of resources
                </span>
                {openSection !== 2 && line.resources && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-secondary/10 text-secondary border border-secondary/20 w-fit mt-0.5">
                    <NumberFlow value={line.resources} /> {line.resources === 1 ? "person" : "people"}
                  </span>
                )}
              </div>
            </div>

            {openSection !== 2 ? (
              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/20 border border-secondary/25 flex items-center gap-1.5 transition-all active:scale-95">
                <Edit2 className="size-3" />
                <span>Edit</span>
              </span>
            ) : (
              <div className="size-7 rounded-lg bg-muted/60 text-muted-foreground flex items-center justify-center transition-transform duration-200">
                <ChevronUp className="size-4" />
              </div>
            )}
          </div>

          {openSection === 2 && (
            <div className="p-5 pt-2 border-t border-border/60 flex flex-col gap-4 animate-in fade-in-0 slide-in-from-top-1 duration-200">
              <p className="text-xs text-muted-foreground">
                Specify how many headcount positions are required for this role.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border/50 max-w-lg">
                <NumberFlowInput
                  value={line.resources || 1}
                  min={1}
                  max={REQUISITION_SETTINGS.maxResources}
                  onChange={handleResourcesChange}
                  ariaLabel="resources"
                />

                {/* Quick Headcount Preset Chips */}
                <div className="flex items-center gap-1.5 sm:border-l sm:border-border/60 sm:pl-3 flex-wrap">
                  {[1, 2, 3, 5, 10].map((num) => {
                    const isSelected = line.resources === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleResourcesChange(num)}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-semibold tabular-nums border transition-all cursor-pointer hover:-translate-y-0.5 active:scale-95 shadow-2xs",
                          isSelected
                            ? "bg-secondary text-secondary-foreground border-secondary shadow-xs scale-105"
                            : "bg-surface-2 hover:bg-muted text-foreground border-border/80 hover:border-secondary/30"
                        )}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 3: Category                                              */}
        {/* ================================================================= */}
        <section
          data-testid="section-category"
          className={cn(
            "rounded-2xl border bg-card transition-all duration-200 overflow-hidden shadow-2xs",
            isSection3Locked
              ? "border-border/40 bg-muted/20 opacity-70"
              : openSection === 3
              ? "border-secondary/60 shadow-md ring-2 ring-secondary/20 bg-card"
              : "border-border/70 hover:border-border/90 hover:shadow-xs bg-card/90"
          )}
        >
          <div
            onClick={() => {
              if (!isSection3Locked) setOpenSection(openSection === 3 ? 0 : 3);
            }}
            className={cn(
              "flex items-center justify-between p-4 sm:p-5 transition-colors",
              isSection3Locked ? "cursor-not-allowed" : "cursor-pointer hover:bg-muted/30"
            )}
          >
            <div className="flex items-center gap-3.5">
              <span
                className={cn(
                  "size-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition-all",
                  line.categoryId
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : isSection3Locked
                    ? "bg-muted/60 text-muted-foreground border border-border/40"
                    : openSection === 3
                    ? "bg-secondary text-secondary-foreground shadow-xs ring-4 ring-secondary/20"
                    : "bg-muted text-muted-foreground border border-border/60"
                )}
              >
                {line.categoryId ? (
                  <Check className="size-4 stroke-[2.5]" />
                ) : isSection3Locked ? (
                  <Lock className="size-3.5" />
                ) : (
                  "3"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm sm:text-base text-foreground tracking-tight">
                  3. Category
                </span>
                {isSection3Locked ? (
                  <span className="text-xs text-muted-foreground italic mt-0.5">
                    Choose a working model first
                  </span>
                ) : openSection !== 3 && line.categoryId ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-muted/60 text-foreground border border-border/50 w-fit mt-0.5">
                    {line.categoryName || line.categoryId}
                  </span>
                ) : null}
              </div>
            </div>

            {!isSection3Locked && (
              openSection !== 3 ? (
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/20 border border-secondary/25 flex items-center gap-1.5 transition-colors">
                  <Edit2 className="size-3" />
                  <span>Edit</span>
                </span>
              ) : (
                <div className="size-7 rounded-lg bg-muted/60 text-muted-foreground flex items-center justify-center">
                  <ChevronUp className="size-4" />
                </div>
              )
            )}
          </div>

          {openSection === 3 && !isSection3Locked && (
            <div className="p-5 pt-2 border-t border-border/60 flex flex-col gap-4 animate-in fade-in-0 slide-in-from-top-1 duration-200">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Select the functional specialization category</span>
                <span className="tabular-nums font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[11px]">
                  {categories.length} categories available
                </span>
              </div>

              {loadingCategories ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 py-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 bg-muted/40 animate-pulse rounded-2xl border border-border/40" />
                  ))}
                </div>
              ) : errorCategories ? (
                <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-xl flex items-center justify-between border border-destructive/20">
                  <span>{errorCategories}</span>
                  <Button size="sm" variant="outline" onClick={() => loadCategories(line.deploymentId)} className="h-7 text-xs rounded-lg">
                    Retry
                  </Button>
                </div>
              ) : categories.length === 0 ? (
                <div className="p-4 text-center rounded-2xl border border-dashed border-border/80 bg-surface text-xs text-muted-foreground">
                  No categories are configured for {line.deploymentName || "this model"}. Ask an administrator to add one.
                </div>
              ) : (
                <>
                  {categories.length > 6 && (
                    <div className="relative mb-1">
                      <Search className="size-4 absolute left-3 top-3 text-muted-foreground" />
                      <Input
                        placeholder="Search categories..."
                        value={categorySearch}
                        onChange={(e) => setCategorySearch(e.target.value)}
                        className="pl-9 h-10 text-xs rounded-xl border-border/80 bg-background/70 focus:border-secondary focus:ring-secondary/20"
                      />
                    </div>
                  )}

                  <div
                    role="radiogroup"
                    aria-label="Categories"
                    className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5"
                  >
                    {filteredCategories.map((cat) => {
                      const isSelected = cat.id === line.categoryId;
                      return (
                        <div
                          key={cat.id}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() => handleSelectCategory(cat)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSelectCategory(cat);
                            }
                          }}
                          className={cn(
                            "rounded-2xl border p-4 flex flex-col justify-between gap-2.5 text-left cursor-pointer transition-all duration-150 group",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-1 hover:-translate-y-1 hover:shadow-sm active:scale-[0.98]",
                            isSelected
                              ? "border-secondary bg-secondary/10 shadow-xs ring-2 ring-secondary/30"
                              : "border-border/70 bg-card hover:border-secondary/40 hover:bg-muted/30"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={cn("font-semibold text-xs transition-colors", isSelected ? "text-secondary font-bold" : "text-foreground group-hover:text-foreground")}>
                              {cat.name}
                            </span>
                            <div
                              className={cn(
                                "size-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors",
                                isSelected ? "border-secondary" : "border-muted-foreground/30 group-hover:border-secondary/50"
                              )}
                            >
                              {isSelected && <div className="size-2 rounded-full bg-secondary" />}
                            </div>
                          </div>
                          {cat.details && (
                            <span className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                              {cat.details}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 4: Designation                                           */}
        {/* ================================================================= */}
        <section
          data-testid="section-designation"
          className={cn(
            "rounded-2xl border bg-card transition-all duration-200 overflow-hidden shadow-2xs",
            isSection4Locked
              ? "border-border/40 bg-muted/20 opacity-70"
              : openSection === 4
              ? "border-secondary/60 shadow-md ring-2 ring-secondary/20 bg-card"
              : "border-border/70 hover:border-border/90 hover:shadow-xs bg-card/90"
          )}
        >
          <div
            onClick={() => {
              if (!isSection4Locked) setOpenSection(openSection === 4 ? 0 : 4);
            }}
            className={cn(
              "flex items-center justify-between p-4 sm:p-5 transition-colors",
              isSection4Locked ? "cursor-not-allowed" : "cursor-pointer hover:bg-muted/30"
            )}
          >
            <div className="flex items-center gap-3.5">
              <span
                className={cn(
                  "size-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition-all",
                  line.designationId
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : isSection4Locked
                    ? "bg-muted/60 text-muted-foreground border border-border/40"
                    : openSection === 4
                    ? "bg-secondary text-secondary-foreground shadow-xs ring-4 ring-secondary/20"
                    : "bg-muted text-muted-foreground border border-border/60"
                )}
              >
                {line.designationId ? (
                  <Check className="size-4 stroke-[2.5]" />
                ) : isSection4Locked ? (
                  <Lock className="size-3.5" />
                ) : (
                  "4"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm sm:text-base text-foreground tracking-tight">
                  4. Designation
                </span>
                {isSection4Locked ? (
                  <span className="text-xs text-muted-foreground italic mt-0.5">
                    {!line.deploymentId ? "Choose a working model first" : "Choose a category first"}
                  </span>
                ) : openSection !== 4 && line.designationId ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-muted/60 text-foreground border border-border/50 w-fit mt-0.5">
                    {line.designationName || line.designationId}
                  </span>
                ) : null}
              </div>
            </div>

            {!isSection4Locked && (
              openSection !== 4 ? (
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/20 border border-secondary/25 flex items-center gap-1.5 transition-colors">
                  <Edit2 className="size-3" />
                  <span>Edit</span>
                </span>
              ) : (
                <div className="size-7 rounded-lg bg-muted/60 text-muted-foreground flex items-center justify-center">
                  <ChevronUp className="size-4" />
                </div>
              )
            )}
          </div>

          {openSection === 4 && !isSection4Locked && (
            <div className="p-5 pt-2 border-t border-border/60 flex flex-col gap-4 animate-in fade-in-0 slide-in-from-top-1 duration-200">
              {/* Recently Used Chips */}
              {recentDesignations.length > 0 && (
                <div className="flex flex-col gap-2 pb-3 border-b border-border/50">
                  <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
                    <Sparkles className="size-3.5 text-secondary" />
                    <span>Recently used designations</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {recentDesignations.map((rec) => {
                      const isSelected = rec.name === line.designationName;
                      return (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => {
                            const found = designations.find((d) => d.name === rec.name || d.id === rec.id);
                            if (found) {
                              handleSelectDesignation(found);
                            } else {
                              onUpdateLine({
                                ...line,
                                designationId: rec.id,
                                designationName: rec.name,
                                gradeIds: [],
                                gradeCodes: [],
                                maxSalary: undefined,
                              });
                              setOpenSection(5);
                            }
                          }}
                          className={cn(
                            "rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5 active:scale-95",
                            isSelected
                              ? "bg-secondary text-secondary-foreground border-secondary shadow-xs ring-2 ring-secondary/30 scale-[1.02]"
                              : "bg-surface-2 hover:bg-secondary/10 hover:border-secondary/40 text-foreground border-border/70"
                          )}
                        >
                          {rec.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Searchable Designation List */}
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Select job title / designation</span>
                <span className="tabular-nums font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[11px]">
                  {designations.length} designations available
                </span>
              </div>

              {loadingDesignations ? (
                <div className="flex flex-col gap-2.5 py-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-14 bg-muted/40 animate-pulse rounded-xl border border-border/40" />
                  ))}
                </div>
              ) : errorDesignations ? (
                <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-xl flex items-center justify-between border border-destructive/20">
                  <span>{errorDesignations}</span>
                  <Button size="sm" variant="outline" onClick={() => loadDesignations(line.deploymentId, line.categoryId)} className="h-7 text-xs rounded-lg">
                    Retry
                  </Button>
                </div>
              ) : designations.length === 0 ? (
                <div className="p-4 text-center rounded-2xl border border-dashed border-border/80 bg-surface text-xs text-muted-foreground">
                  No designations are configured for {line.deploymentName || "Model"} · {line.categoryName || "Category"}. Ask an administrator to add one.
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="size-4 absolute left-3 top-3 text-muted-foreground" />
                    <Input
                      placeholder="Search designations by title or code..."
                      value={designationSearch}
                      onChange={(e) => setDesignationSearch(e.target.value)}
                      className="pl-9 h-10 text-xs rounded-xl border-border/80 bg-background/70 focus:border-secondary focus:ring-secondary/20"
                    />
                  </div>

                  <div className="max-h-64 overflow-y-auto divide-y divide-border/50 rounded-xl border border-border/80 bg-background/50">
                    {filteredDesignations.map((des) => {
                      const isSelected = des.id === line.designationId;
                      return (
                        <div
                          key={des.id}
                          tabIndex={0}
                          onClick={() => handleSelectDesignation(des)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSelectDesignation(des);
                            }
                          }}
                          className={cn(
                            "p-3.5 flex items-start justify-between gap-3 text-left cursor-pointer transition-all duration-150 group",
                            "focus:outline-none focus:bg-muted/40 hover:bg-secondary/5",
                            isSelected && "bg-secondary/10 border-l-4 border-secondary"
                          )}
                        >
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-2">
                              <span className={cn("font-semibold text-xs truncate transition-colors", isSelected ? "text-secondary font-bold" : "text-foreground group-hover:text-foreground")}>
                                {des.name}
                              </span>
                              <span className="tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                {des.code}
                              </span>
                            </div>
                            {des.summary && (
                              <span className="text-xs text-muted-foreground mt-0.5 line-clamp-1 leading-relaxed">
                                {des.summary}
                              </span>
                            )}
                          </div>
                          {isSelected && (
                            <div className="size-5 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0 mt-0.5 shadow-2xs animate-in zoom-in-75 duration-150">
                              <Check className="size-3.5 stroke-[2.5]" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Summary under selected designation */}
                  {selectedDesignation?.summary && (
                    <div className="p-3.5 bg-secondary/5 rounded-xl border border-secondary/20 text-xs text-muted-foreground flex items-start gap-2.5">
                      <Building2 className="size-4 text-secondary shrink-0 mt-0.5" />
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-foreground">Role master overview</span>
                        <span className="leading-relaxed">{selectedDesignation.summary}</span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 5: Salary Range (Graphical Multi-Select)                  */}
        {/* ================================================================= */}
        <section
          data-testid="section-salary-range"
          className={cn(
            "rounded-2xl border bg-card transition-all duration-200 overflow-hidden shadow-2xs",
            isSection5Locked
              ? "border-border/40 bg-muted/20 opacity-70"
              : openSection === 5
              ? "border-secondary/60 shadow-md ring-2 ring-secondary/20 bg-card"
              : "border-border/70 hover:border-border/90 hover:shadow-xs bg-card/90"
          )}
        >
          <div
            onClick={() => {
              if (!isSection5Locked) setOpenSection(openSection === 5 ? 0 : 5);
            }}
            className={cn(
              "flex items-center justify-between p-4 sm:p-5 transition-colors",
              isSection5Locked ? "cursor-not-allowed" : "cursor-pointer hover:bg-muted/30"
            )}
          >
            <div className="flex items-center gap-3.5">
              <span
                className={cn(
                  "size-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition-all",
                  line.gradeIds && line.gradeIds.length > 0
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : isSection5Locked
                    ? "bg-muted/60 text-muted-foreground border border-border/40"
                    : openSection === 5
                    ? "bg-secondary text-secondary-foreground shadow-xs ring-4 ring-secondary/20"
                    : "bg-muted text-muted-foreground border border-border/60"
                )}
              >
                {line.gradeIds && line.gradeIds.length > 0 ? (
                  <Check className="size-4 stroke-[2.5]" />
                ) : isSection5Locked ? (
                  <Lock className="size-3.5" />
                ) : (
                  "5"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm sm:text-base text-foreground tracking-tight">
                  5. Salary range
                </span>
                {isSection5Locked ? (
                  <span className="text-xs text-muted-foreground italic mt-0.5">
                    Choose a designation first
                  </span>
                ) : openSection !== 5 && line.gradeIds && line.gradeIds.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-muted/60 text-foreground border border-border/50 w-fit mt-0.5">
                    Grades {line.gradeCodes?.join(", ") || line.gradeCode} (Highest: AED {formatAmount(line.maxSalary || 0)})
                  </span>
                ) : null}
              </div>
            </div>

            {!isSection5Locked && (
              openSection !== 5 ? (
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/20 border border-secondary/25 flex items-center gap-1.5 transition-colors">
                  <Edit2 className="size-3" />
                  <span>Edit</span>
                </span>
              ) : (
                <div className="size-7 rounded-lg bg-muted/60 text-muted-foreground flex items-center justify-center">
                  <ChevronUp className="size-4" />
                </div>
              )
            )}
          </div>

          {openSection === 5 && !isSection5Locked && (
            <div className="p-5 pt-2 border-t border-border/60 animate-in fade-in-0 slide-in-from-top-1 duration-200">
              <SalaryRangeSelector
                grades={grades}
                selectedGradeIds={line.gradeIds || []}
                onChange={handleGradeIdsChange}
                isLoading={loadingGrades}
                error={errorGrades}
                onRetry={() => loadGrades(line.deploymentId, line.categoryId, line.designationId)}
              />
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* SECTION 6: Number of Months                                      */}
        {/* ================================================================= */}
        <section
          data-testid="section-months"
          className={cn(
            "rounded-2xl border bg-card transition-all duration-200 overflow-hidden shadow-2xs",
            openSection === 6
              ? "border-secondary/60 shadow-md ring-2 ring-secondary/20 bg-card"
              : "border-border/70 hover:border-border/90 hover:shadow-xs bg-card/90"
          )}
        >
          <div
            onClick={() => setOpenSection(openSection === 6 ? 0 : 6)}
            className="flex items-center justify-between p-4 sm:p-5 cursor-pointer hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <span
                className={cn(
                  "size-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition-all",
                  line.months && line.months >= 1
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : openSection === 6
                    ? "bg-secondary text-secondary-foreground shadow-xs ring-4 ring-secondary/20"
                    : "bg-muted text-muted-foreground border border-border/60"
                )}
              >
                {line.months && line.months >= 1 ? (
                  <Check className="size-4 stroke-[2.5]" />
                ) : (
                  "6"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm sm:text-base text-foreground tracking-tight">
                  6. Number of months
                </span>
                {openSection !== 6 && line.months ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-secondary/10 text-secondary border border-secondary/20 w-fit mt-0.5">
                    <NumberFlow value={line.months} /> {line.months === 1 ? "month" : "months"}
                  </span>
                ) : null}
              </div>
            </div>

            {openSection !== 6 ? (
              <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/20 border border-secondary/25 flex items-center gap-1.5 transition-colors">
                <Edit2 className="size-3" />
                <span>Edit</span>
              </span>
            ) : (
              <div className="size-7 rounded-lg bg-muted/60 text-muted-foreground flex items-center justify-center">
                <ChevronUp className="size-4" />
              </div>
            )}
          </div>

          {openSection === 6 && (
            <div className="p-5 pt-2 border-t border-border/60 flex flex-col gap-4 animate-in fade-in-0 slide-in-from-top-1 duration-200">
              <p className="text-xs text-muted-foreground">
                Specify the duration (in months) for which these resources will be engaged.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-muted/30 border border-border/50 max-w-lg">
                <NumberFlowInput
                  value={line.months || 12}
                  min={1}
                  max={REQUISITION_SETTINGS.maxMonths}
                  suffix="mo"
                  onChange={handleMonthsChange}
                  ariaLabel="months"
                />

                {/* Quick Chips: 3, 6, 12, 18, 24 */}
                <div className="flex items-center flex-wrap gap-1.5 sm:border-l sm:border-border/60 sm:pl-3">
                  {[3, 6, 12, 18, 24].map((chip) => {
                    const isSelected = line.months === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleMonthsChange(chip)}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-semibold tabular-nums border transition-all cursor-pointer shadow-2xs active:scale-95 hover:-translate-y-0.5",
                          isSelected
                            ? "bg-secondary text-secondary-foreground border-secondary shadow-xs ring-2 ring-secondary/30 scale-105"
                            : "bg-surface-2 hover:bg-secondary/10 hover:border-secondary/40 text-foreground border-border/80"
                        )}
                      >
                        {chip}m
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* 2. Right Column: Sticky Line Summary (>= 1024px / lg) */}
      <aside
        data-testid="line-summary-aside"
        className="hidden lg:flex w-[360px] shrink-0 sticky top-4 flex-col gap-4 rounded-2xl border border-border/70 bg-card/95 backdrop-blur-md p-5 text-xs shadow-sm overflow-hidden"
      >
        {/* Brand trim line */}
        <div className="h-1 -mx-5 -mt-5 mb-0.5 rounded-t-2xl bg-gradient-to-r from-secondary via-accent to-primary" />

        {/* Header with Role Title & Status */}
        <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 rounded-xl bg-secondary/15 border border-secondary/25 flex items-center justify-center text-secondary shrink-0 shadow-2xs">
              <Briefcase className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-heading font-bold text-sm text-foreground truncate" title={line.designationName || "New Role Line"}>
                {line.designationName || "New Role Line"}
              </span>
              <span className="text-[11px] text-muted-foreground truncate">
                {editingIndex !== null ? `Line #${editingIndex + 1} • ` : ""}
                {line.deploymentName || "Configuration pending"}
              </span>
            </div>
          </div>
          {currentStatus.isComplete ? (
            <Badge variant="outline" className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 shrink-0 shadow-2xs flex items-center gap-1">
              <CheckCircle2 className="size-3" />
              Complete
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 shrink-0 shadow-2xs flex items-center gap-1">
              <AlertCircle className="size-3" />
              {6 - completedSectionsCount} left
            </Badge>
          )}
        </div>

        {/* Visual Progress Bar */}
        <div className="flex flex-col gap-1.5 bg-muted/30 p-2.5 rounded-xl border border-border/40">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground font-medium">Configuration progress</span>
            <span className="font-semibold text-foreground tabular-nums">
              {completedSectionsCount} of 6 steps
            </span>
          </div>
          <div className="h-1.5 w-full bg-muted-foreground/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-secondary to-primary rounded-full transition-all duration-300 ease-out"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>

        {/* Interactive 6 Steps Checklist */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Configuration Steps
            </span>
            <span className="text-[10px] text-muted-foreground/80 italic">Click to jump</span>
          </div>
          <div className="flex flex-col gap-1">
            {configurationSteps.map((step) => {
              const isActive = openSection === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleStepJump(step.id, step.isLocked)}
                  disabled={step.isLocked}
                  className={cn(
                    "w-full text-left flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-all text-xs group",
                    isActive
                      ? "bg-secondary/15 border-secondary/35 text-foreground shadow-2xs"
                      : step.isLocked
                      ? "bg-transparent border-transparent opacity-50 cursor-not-allowed"
                      : "bg-transparent border-transparent hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {step.isComplete ? (
                      <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                    ) : isActive ? (
                      <span className="size-2 rounded-full bg-secondary ring-2 ring-secondary/30 shrink-0 mx-0.5 animate-pulse" />
                    ) : step.isLocked ? (
                      <Lock className="size-3 text-muted-foreground/60 shrink-0 mx-0.5" />
                    ) : (
                      <span className="size-2 rounded-full bg-muted-foreground/30 shrink-0 mx-0.5" />
                    )}
                    <span className={cn("text-xs font-medium truncate", isActive && "font-semibold text-foreground")}>
                      {step.id}. {step.name}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "text-[11px] font-medium truncate max-w-[130px] ml-2 text-right",
                      step.value
                        ? "text-foreground font-semibold"
                        : step.isLocked
                        ? "text-muted-foreground/40 italic"
                        : "text-muted-foreground/60 italic group-hover:text-secondary group-hover:underline"
                    )}
                  >
                    {step.value || (step.isLocked ? "Locked" : "Select →")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border/60" />

        {/* Cost Formula Breakdown */}
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Cost Calculation
          </span>
          <div className="flex flex-col gap-2 text-xs bg-muted/40 p-3 rounded-xl border border-border/50">
            <div className="grid grid-cols-3 gap-2 pb-2 border-b border-border/40 text-center">
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Headcount</span>
                <span className="font-bold text-foreground tabular-nums text-xs">
                  <NumberFlow value={lineCostResult.working.resources || line.resources || 1} />
                </span>
              </div>
              <div className="flex flex-col border-x border-border/40 px-1">
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Max Monthly</span>
                {lineCostResult.working.maxSalary > 0 ? (
                  <span className="font-bold text-foreground tabular-nums text-xs truncate">
                    <NumberFlow
                      value={lineCostResult.working.maxSalary / 100}
                      format={{ style: "currency", currency: "AED", maximumFractionDigits: 0 }}
                      locales="en-AE"
                    />
                  </span>
                ) : (
                  <span className="font-medium text-muted-foreground/60 text-xs italic">Unset</span>
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Duration</span>
                <span className="font-bold text-foreground tabular-nums text-xs">
                  <NumberFlow value={lineCostResult.working.months || line.months || 0} /> mo
                </span>
              </div>
            </div>

            {/* Monthly Burn Rate Row */}
            <div className="flex items-center justify-between text-[11px] pt-0.5">
              <span className="text-muted-foreground">Monthly burn rate:</span>
              <span className="font-semibold text-foreground tabular-nums">
                {monthlyBurnRate > 0 ? (
                  <NumberFlow
                    value={monthlyBurnRate / 100}
                    format={{ style: "currency", currency: "AED", maximumFractionDigits: 0 }}
                    locales="en-AE"
                  />
                ) : (
                  "AED 0"
                )}
                <span className="text-muted-foreground font-normal"> / mo</span>
              </span>
            </div>
          </div>
        </div>

        {/* Estimated Line Cost Hero Card */}
        <div className="flex flex-col gap-1.5 p-4 rounded-xl bg-gradient-to-br from-secondary/15 via-secondary/10 to-transparent border border-secondary/25 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-secondary uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="size-3 text-secondary animate-pulse" />
              <span>Estimated Line Cost</span>
            </span>
            {lineContributionPercent > 0 && (
              <span className="text-[10px] font-semibold text-secondary/90 bg-secondary/10 border border-secondary/20 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                <TrendingUp className="size-2.5" />
                {lineContributionPercent}% of req.
              </span>
            )}
          </div>
          <NumberFlow
            value={lineCostResult.cost / 100}
            format={{
              style: "currency",
              currency: "AED",
              maximumFractionDigits: 0,
              minimumFractionDigits: 0,
            }}
            locales="en-AE"
            className="text-2xl sm:text-3xl font-extrabold font-heading text-foreground tracking-tight group-hover:scale-[1.01] transition-transform"
          />
        </div>

        {/* Request Total Impact */}
        <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Total requisition with line:</span>
          <NumberFlow
            value={requestTotalWithThisLine / 100}
            format={{
              style: "currency",
              currency: "AED",
              maximumFractionDigits: 0,
              minimumFractionDigits: 0,
            }}
            locales="en-AE"
            className="font-bold text-foreground text-sm tabular-nums"
          />
        </div>

        {/* Smart Next Step CTA or Guidance */}
        {firstIncompleteStep ? (
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/25 rounded-xl text-[11px] text-amber-700 dark:text-amber-400 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="size-3.5 shrink-0" />
              <span className="truncate">Next: {firstIncompleteStep.name}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleStepJump(firstIncompleteStep.id, false)}
              className="h-6 px-2 text-[10px] font-semibold border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 shrink-0 gap-1"
            >
              <span>Configure</span>
              <ArrowRight className="size-2.5" />
            </Button>
          </div>
        ) : (
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span className="font-medium">All parameters configured and verified</span>
          </div>
        )}
      </aside>

      {/* 3. Below 1024px: Collapsed Bottom Bar with Expanding Drawer */}
      <div
        data-testid="mobile-line-summary-bar"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-border/80 bg-card/95 backdrop-blur-md px-4 py-2.5 shadow-lg"
      >
        {/* Brand trim line */}
        <div className="h-0.5 -mx-4 -mt-2.5 mb-2 bg-gradient-to-r from-secondary via-accent to-primary" />

        <div className="flex items-center justify-between text-xs">
          <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground uppercase font-semibold">
              Line cost
            </span>
            <NumberFlow
              value={lineCostResult.cost / 100}
              format={{
                style: "currency",
                currency: "AED",
                maximumFractionDigits: 0,
                minimumFractionDigits: 0,
              }}
              locales="en-AE"
              className="font-bold text-foreground text-sm tabular-nums"
            />
          </div>

          <div className="flex items-center gap-3">
            {missingCostItems.length > 0 ? (
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                Needs details
              </span>
            ) : (
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                Complete
              </span>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMobileSummaryExpanded((prev) => !prev)}
              className="h-7 px-2.5 text-[11px] font-medium flex items-center gap-1 rounded-lg hover:border-secondary/40 active:scale-95 transition-all"
            >
              <span>{mobileSummaryExpanded ? "Hide" : "Summary"}</span>
              {mobileSummaryExpanded ? (
                <ChevronDown className="size-3.5" />
              ) : (
                <ChevronUp className="size-3.5" />
              )}
            </Button>
          </div>
        </div>

        {/* Expanded Drawer Upward */}
        {mobileSummaryExpanded && (
          <div className="mt-3 pt-3 border-t border-border/60 max-h-[50vh] overflow-y-auto flex flex-col gap-3 animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
            <div className="flex flex-col gap-1.5 text-xs text-muted-foreground bg-muted/40 p-3 rounded-xl border border-border/40">
              <span className="flex items-center gap-1">
                • <NumberFlow value={lineCostResult.working.resources || 1} /> resources
              </span>
              <span>
                • {lineCostResult.working.maxSalary > 0 ? (
                  <>
                    Highest salary{" "}
                    <NumberFlow
                      value={lineCostResult.working.maxSalary / 100}
                      format={{ style: "currency", currency: "AED", maximumFractionDigits: 0 }}
                      locales="en-AE"
                    />{" "}
                    per month
                  </>
                ) : (
                  "Highest salary not set"
                )}
              </span>
              <span className="flex items-center gap-1">
                • <NumberFlow value={lineCostResult.working.months || 0} /> months
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Request total with this line:</span>
              <NumberFlow
                value={requestTotalWithThisLine / 100}
                format={{
                  style: "currency",
                  currency: "AED",
                  maximumFractionDigits: 0,
                  minimumFractionDigits: 0,
                }}
                locales="en-AE"
                className="font-bold text-foreground tabular-nums"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
