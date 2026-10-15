"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  AlertCircle,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  Laptop,
  Lock,
  Minus,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Amount } from "@/components/budget/Amount";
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
          className="rounded-lg border border-border/80 bg-card overflow-hidden transition-all shadow-xs"
        >
          <div
            onClick={() => setOpenSection(openSection === 1 ? 0 : 1)}
            className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "size-6 rounded-full flex items-center justify-center text-xs font-bold font-mono shrink-0",
                  line.deploymentId
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {line.deploymentId ? <Check className="size-3.5 stroke-[3]" /> : "1"}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm text-foreground">
                  1. Working model
                </span>
                {openSection !== 1 && line.deploymentId && (
                  <span className="text-xs text-muted-foreground">
                    {line.deploymentName || line.deploymentId}
                  </span>
                )}
              </div>
            </div>

            {openSection !== 1 ? (
              <span className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
                <Edit2 className="size-3" />
                <span>Edit</span>
              </span>
            ) : (
              <ChevronUp className="size-4 text-muted-foreground" />
            )}
          </div>

          {openSection === 1 && (
            <div className="p-4 pt-1 border-t border-border/60 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Choose how this role is deployed</span>
                <span className="font-mono">{deployments.length} models available</span>
              </div>

              {loadingDeployments ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 bg-muted/40 animate-pulse rounded-lg border border-border/40" />
                  ))}
                </div>
              ) : errorDeployments ? (
                <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-lg flex items-center justify-between">
                  <span>{errorDeployments}</span>
                  <Button size="sm" variant="outline" onClick={loadDeployments} className="h-7 text-xs">
                    Retry
                  </Button>
                </div>
              ) : (
                <>
                  {deployments.length > 6 && (
                    <div className="relative mb-1">
                      <Search className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                      <Input
                        placeholder="Search working models..."
                        value={deploymentSearch}
                        onChange={(e) => setDeploymentSearch(e.target.value)}
                        className="pl-9 h-9 text-xs"
                      />
                    </div>
                  )}

                  <div
                    role="radiogroup"
                    aria-label="Working models"
                    className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"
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
                            "rounded-lg border p-3 flex flex-col justify-between gap-2 text-left cursor-pointer transition-all",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                            isSelected
                              ? "border-primary bg-primary/5 shadow-xs"
                              : "border-border/80 bg-background hover:border-primary/50"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {getModelIcon(dep.code)}
                              <span className="font-semibold text-xs text-foreground">
                                {dep.name}
                              </span>
                            </div>
                            <div
                              className={cn(
                                "size-4 rounded-full border flex items-center justify-center shrink-0",
                                isSelected ? "border-primary bg-primary text-primary-foreground" : "border-input"
                              )}
                            >
                              {isSelected && <Check className="size-2.5 stroke-[3]" />}
                            </div>
                          </div>
                          <span className="text-[11px] text-muted-foreground line-clamp-2">
                            {dep.workSettings || "Standard corporate deployment model."}
                          </span>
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
          className="rounded-lg border border-border/80 bg-card overflow-hidden transition-all shadow-xs"
        >
          <div
            onClick={() => setOpenSection(openSection === 2 ? 0 : 2)}
            className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "size-6 rounded-full flex items-center justify-center text-xs font-bold font-mono shrink-0",
                  line.resources && line.resources >= 1
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {line.resources && line.resources >= 1 ? (
                  <Check className="size-3.5 stroke-[3]" />
                ) : (
                  "2"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm text-foreground">
                  2. Number of resources
                </span>
                {openSection !== 2 && line.resources && (
                  <span className="text-xs text-muted-foreground">
                    {line.resources} {line.resources === 1 ? "person" : "people"}
                  </span>
                )}
              </div>
            </div>

            {openSection !== 2 ? (
              <span className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
                <Edit2 className="size-3" />
                <span>Edit</span>
              </span>
            ) : (
              <ChevronUp className="size-4 text-muted-foreground" />
            )}
          </div>

          {openSection === 2 && (
            <div className="p-4 pt-1 border-t border-border/60 flex flex-col gap-3">
              <p className="text-xs text-muted-foreground">
                How many people do you need in this role?
              </p>

              <div className="flex items-center gap-3 max-w-xs">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleResourcesChange((line.resources || 1) - 1)}
                  disabled={(line.resources || 1) <= 1}
                  className="size-9 rounded-md"
                  aria-label="Decrease resources"
                >
                  <Minus className="size-4" />
                </Button>

                <input
                  type="number"
                  min={1}
                  max={REQUISITION_SETTINGS.maxResources}
                  value={line.resources ?? 1}
                  onChange={(e) => handleResourcesChange(parseInt(e.target.value, 10))}
                  className="h-9 w-20 rounded-md border border-input bg-background px-3 text-center text-sm font-semibold text-foreground outline-none focus:border-primary"
                  aria-label="Number of resources"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleResourcesChange((line.resources || 1) + 1)}
                  disabled={(line.resources || 1) >= REQUISITION_SETTINGS.maxResources}
                  className="size-9 rounded-md"
                  aria-label="Increase resources"
                >
                  <Plus className="size-4" />
                </Button>

                <span className="text-xs text-muted-foreground">
                  Max {REQUISITION_SETTINGS.maxResources}
                </span>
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
            "rounded-lg border bg-card overflow-hidden transition-all shadow-xs",
            isSection3Locked ? "border-border/50 opacity-60" : "border-border/80"
          )}
        >
          <div
            onClick={() => {
              if (!isSection3Locked) setOpenSection(openSection === 3 ? 0 : 3);
            }}
            className={cn(
              "flex items-center justify-between p-4 transition-colors",
              isSection3Locked ? "cursor-not-allowed" : "cursor-pointer hover:bg-muted/30"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "size-6 rounded-full flex items-center justify-center text-xs font-bold font-mono shrink-0",
                  line.categoryId
                    ? "bg-primary text-primary-foreground"
                    : isSection3Locked
                    ? "bg-muted/60 text-muted-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {line.categoryId ? (
                  <Check className="size-3.5 stroke-[3]" />
                ) : isSection3Locked ? (
                  <Lock className="size-3" />
                ) : (
                  "3"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm text-foreground">
                  3. Category
                </span>
                {isSection3Locked ? (
                  <span className="text-xs text-muted-foreground italic">
                    Choose a working model first
                  </span>
                ) : openSection !== 3 && line.categoryId ? (
                  <span className="text-xs text-muted-foreground">
                    {line.categoryName || line.categoryId}
                  </span>
                ) : null}
              </div>
            </div>

            {!isSection3Locked && (
              openSection !== 3 ? (
                <span className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
                  <Edit2 className="size-3" />
                  <span>Edit</span>
                </span>
              ) : (
                <ChevronUp className="size-4 text-muted-foreground" />
              )
            )}
          </div>

          {openSection === 3 && !isSection3Locked && (
            <div className="p-4 pt-1 border-t border-border/60 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Select functional category</span>
                <span className="font-mono">{categories.length} categories available</span>
              </div>

              {loadingCategories ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 bg-muted/40 animate-pulse rounded-lg border border-border/40" />
                  ))}
                </div>
              ) : errorCategories ? (
                <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-lg flex items-center justify-between">
                  <span>{errorCategories}</span>
                  <Button size="sm" variant="outline" onClick={() => loadCategories(line.deploymentId)} className="h-7 text-xs">
                    Retry
                  </Button>
                </div>
              ) : categories.length === 0 ? (
                <div className="p-4 text-center rounded-lg border border-dashed border-border/80 bg-surface text-xs text-muted-foreground">
                  No categories are configured for {line.deploymentName || "this model"}. Ask an administrator to add one.
                </div>
              ) : (
                <>
                  {categories.length > 6 && (
                    <div className="relative mb-1">
                      <Search className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                      <Input
                        placeholder="Search categories..."
                        value={categorySearch}
                        onChange={(e) => setCategorySearch(e.target.value)}
                        className="pl-9 h-9 text-xs"
                      />
                    </div>
                  )}

                  <div
                    role="radiogroup"
                    aria-label="Categories"
                    className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"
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
                            "rounded-lg border p-3 flex flex-col justify-between gap-1 text-left cursor-pointer transition-all",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                            isSelected
                              ? "border-primary bg-primary/5 shadow-xs"
                              : "border-border/80 bg-background hover:border-primary/50"
                          )}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-xs text-foreground">
                              {cat.name}
                            </span>
                            <div
                              className={cn(
                                "size-4 rounded-full border flex items-center justify-center shrink-0",
                                isSelected ? "border-primary bg-primary text-primary-foreground" : "border-input"
                              )}
                            >
                              {isSelected && <Check className="size-2.5 stroke-[3]" />}
                            </div>
                          </div>
                          {cat.details && (
                            <span className="text-[11px] text-muted-foreground truncate">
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
            "rounded-lg border bg-card overflow-hidden transition-all shadow-xs",
            isSection4Locked ? "border-border/50 opacity-60" : "border-border/80"
          )}
        >
          <div
            onClick={() => {
              if (!isSection4Locked) setOpenSection(openSection === 4 ? 0 : 4);
            }}
            className={cn(
              "flex items-center justify-between p-4 transition-colors",
              isSection4Locked ? "cursor-not-allowed" : "cursor-pointer hover:bg-muted/30"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "size-6 rounded-full flex items-center justify-center text-xs font-bold font-mono shrink-0",
                  line.designationId
                    ? "bg-primary text-primary-foreground"
                    : isSection4Locked
                    ? "bg-muted/60 text-muted-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {line.designationId ? (
                  <Check className="size-3.5 stroke-[3]" />
                ) : isSection4Locked ? (
                  <Lock className="size-3" />
                ) : (
                  "4"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm text-foreground">
                  4. Designation
                </span>
                {isSection4Locked ? (
                  <span className="text-xs text-muted-foreground italic">
                    {!line.deploymentId ? "Choose a working model first" : "Choose a category first"}
                  </span>
                ) : openSection !== 4 && line.designationId ? (
                  <span className="text-xs text-muted-foreground">
                    {line.designationName || line.designationId}
                  </span>
                ) : null}
              </div>
            </div>

            {!isSection4Locked && (
              openSection !== 4 ? (
                <span className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
                  <Edit2 className="size-3" />
                  <span>Edit</span>
                </span>
              ) : (
                <ChevronUp className="size-4 text-muted-foreground" />
              )
            )}
          </div>

          {openSection === 4 && !isSection4Locked && (
            <div className="p-4 pt-1 border-t border-border/60 flex flex-col gap-3">
              {/* Recently Used Chips */}
              {recentDesignations.length > 0 && (
                <div className="flex flex-col gap-1.5 pb-2 border-b border-border/50">
                  <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                    <Sparkles className="size-3 text-primary" />
                    <span>Recently used designations</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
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
                            "rounded-full px-2.5 py-1 text-xs font-medium border transition-all cursor-pointer",
                            isSelected
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-surface-2 hover:bg-muted text-foreground border-border/80"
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
                <span className="font-mono">{designations.length} designations available</span>
              </div>

              {loadingDesignations ? (
                <div className="flex flex-col gap-2 py-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 bg-muted/40 animate-pulse rounded-md border border-border/40" />
                  ))}
                </div>
              ) : errorDesignations ? (
                <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-lg flex items-center justify-between">
                  <span>{errorDesignations}</span>
                  <Button size="sm" variant="outline" onClick={() => loadDesignations(line.deploymentId, line.categoryId)} className="h-7 text-xs">
                    Retry
                  </Button>
                </div>
              ) : designations.length === 0 ? (
                <div className="p-4 text-center rounded-lg border border-dashed border-border/80 bg-surface text-xs text-muted-foreground">
                  No designations are configured for {line.deploymentName || "Model"} · {line.categoryName || "Category"}. Ask an administrator to add one.
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                    <Input
                      placeholder="Search designations by title or code..."
                      value={designationSearch}
                      onChange={(e) => setDesignationSearch(e.target.value)}
                      className="pl-9 h-9 text-xs"
                    />
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-border/60 rounded-md border border-border/80">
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
                            "p-3 flex items-start justify-between gap-2 text-left cursor-pointer transition-colors",
                            "focus:outline-none focus:bg-muted/40 hover:bg-muted/30",
                            isSelected && "bg-primary/5"
                          )}
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-xs text-foreground truncate">
                              {des.name}
                            </span>
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {des.code}
                            </span>
                            {des.summary && (
                              <span className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                                {des.summary}
                              </span>
                            )}
                          </div>
                          {isSelected && (
                            <Check className="size-4 text-primary shrink-0 mt-0.5" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Summary under selected designation */}
                  {selectedDesignation?.summary && (
                    <div className="p-2.5 bg-muted/30 rounded-md border border-border/60 text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground">Role summary: </span>
                      {selectedDesignation.summary}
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
            "rounded-lg border bg-card overflow-hidden transition-all shadow-xs",
            isSection5Locked ? "border-border/50 opacity-60" : "border-border/80"
          )}
        >
          <div
            onClick={() => {
              if (!isSection5Locked) setOpenSection(openSection === 5 ? 0 : 5);
            }}
            className={cn(
              "flex items-center justify-between p-4 transition-colors",
              isSection5Locked ? "cursor-not-allowed" : "cursor-pointer hover:bg-muted/30"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "size-6 rounded-full flex items-center justify-center text-xs font-bold font-mono shrink-0",
                  line.gradeIds && line.gradeIds.length > 0
                    ? "bg-primary text-primary-foreground"
                    : isSection5Locked
                    ? "bg-muted/60 text-muted-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {line.gradeIds && line.gradeIds.length > 0 ? (
                  <Check className="size-3.5 stroke-[3]" />
                ) : isSection5Locked ? (
                  <Lock className="size-3" />
                ) : (
                  "5"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm text-foreground">
                  5. Salary range
                </span>
                {isSection5Locked ? (
                  <span className="text-xs text-muted-foreground italic">
                    Choose a designation first
                  </span>
                ) : openSection !== 5 && line.gradeIds && line.gradeIds.length > 0 ? (
                  <span className="text-xs text-muted-foreground">
                    Grades {line.gradeCodes?.join(", ") || line.gradeCode} (Highest: AED {formatAmount(line.maxSalary || 0)})
                  </span>
                ) : null}
              </div>
            </div>

            {!isSection5Locked && (
              openSection !== 5 ? (
                <span className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
                  <Edit2 className="size-3" />
                  <span>Edit</span>
                </span>
              ) : (
                <ChevronUp className="size-4 text-muted-foreground" />
              )
            )}
          </div>

          {openSection === 5 && !isSection5Locked && (
            <div className="p-4 pt-1 border-t border-border/60">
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
          className="rounded-lg border border-border/80 bg-card overflow-hidden transition-all shadow-xs"
        >
          <div
            onClick={() => setOpenSection(openSection === 6 ? 0 : 6)}
            className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "size-6 rounded-full flex items-center justify-center text-xs font-bold font-mono shrink-0",
                  line.months && line.months >= 1
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {line.months && line.months >= 1 ? (
                  <Check className="size-3.5 stroke-[3]" />
                ) : (
                  "6"
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-heading font-semibold text-sm text-foreground">
                  6. Number of months
                </span>
                {openSection !== 6 && line.months ? (
                  <span className="text-xs text-muted-foreground">
                    {line.months} {line.months === 1 ? "month" : "months"}
                  </span>
                ) : null}
              </div>
            </div>

            {openSection !== 6 ? (
              <span className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
                <Edit2 className="size-3" />
                <span>Edit</span>
              </span>
            ) : (
              <ChevronUp className="size-4 text-muted-foreground" />
            )}
          </div>

          {openSection === 6 && (
            <div className="p-4 pt-1 border-t border-border/60 flex flex-col gap-3">
              <p className="text-xs text-muted-foreground">
                How long do you need them for?
              </p>

              <div className="flex items-center gap-3 max-w-sm">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleMonthsChange((line.months || 12) - 1)}
                  disabled={(line.months || 0) <= 1}
                  className="size-9 rounded-md"
                  aria-label="Decrease months"
                >
                  <Minus className="size-4" />
                </Button>

                <input
                  type="number"
                  min={1}
                  max={REQUISITION_SETTINGS.maxMonths}
                  value={line.months ?? ""}
                  placeholder="Select"
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val)) handleMonthsChange(val);
                  }}
                  className="h-9 w-20 rounded-md border border-input bg-background px-3 text-center text-sm font-semibold text-foreground outline-none focus:border-primary"
                  aria-label="Number of months"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleMonthsChange((line.months || 0) + 1)}
                  disabled={(line.months || 0) >= REQUISITION_SETTINGS.maxMonths}
                  className="size-9 rounded-md"
                  aria-label="Increase months"
                >
                  <Plus className="size-4" />
                </Button>

                {/* Quick Chips: 6, 12, 24 */}
                <div className="flex items-center gap-1.5 ml-2">
                  {[6, 12, 24].map((chip) => {
                    const isSelected = line.months === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleMonthsChange(chip)}
                        className={cn(
                          "size-8 rounded-md text-xs font-mono font-semibold border transition-all cursor-pointer",
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-surface-2 hover:bg-muted text-foreground border-border/80"
                        )}
                      >
                        {chip}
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
        className="hidden lg:flex w-[340px] shrink-0 sticky top-4 flex-col gap-4 rounded-lg border border-border/80 bg-card p-5 text-xs shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <span className="font-heading font-bold text-sm text-foreground truncate">
            {line.designationName || "New line"}
          </span>
          {!currentStatus.isComplete && (
            <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/30">
              Needs details
            </Badge>
          )}
        </div>

        {/* 6 Sections Checklist */}
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Configuration
          </span>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">1. Working model</span>
              <span className={cn("font-medium truncate max-w-[150px]", line.deploymentName ? "text-foreground" : "text-muted-foreground/60 italic")}>
                {line.deploymentName || "Not chosen yet"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">2. Resources</span>
              <span className={cn("font-medium", line.resources ? "text-foreground" : "text-muted-foreground/60 italic")}>
                {line.resources ? `${line.resources} ${line.resources === 1 ? "person" : "people"}` : "Not chosen yet"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">3. Category</span>
              <span className={cn("font-medium truncate max-w-[150px]", line.categoryName ? "text-foreground" : "text-muted-foreground/60 italic")}>
                {line.categoryName || "Not chosen yet"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">4. Designation</span>
              <span className={cn("font-medium truncate max-w-[150px]", line.designationName ? "text-foreground" : "text-muted-foreground/60 italic")}>
                {line.designationName || "Not chosen yet"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">5. Salary range</span>
              <span className={cn("font-medium font-mono truncate max-w-[150px]", line.gradeCodes && line.gradeCodes.length > 0 ? "text-foreground" : "text-muted-foreground/60 italic")}>
                {line.gradeCodes && line.gradeCodes.length > 0 ? line.gradeCodes.join(", ") : "Not chosen yet"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">6. Months</span>
              <span className={cn("font-medium", line.months ? "text-foreground" : "text-muted-foreground/60 italic")}>
                {line.months ? `${line.months} months` : "Not chosen yet"}
              </span>
            </div>
          </div>
        </div>

        <div className="border-t border-border/60" />

        {/* Cost Working (3 Lines) */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Cost working
          </span>
          <div className="flex flex-col gap-1 text-[11px] font-mono text-muted-foreground bg-muted/30 p-2.5 rounded-md border border-border/40">
            <span>• {lineCostResult.working.resources || line.resources || 1} resources</span>
            <span>
              • {lineCostResult.working.maxSalary > 0
                ? `Highest salary AED ${formatAmount(lineCostResult.working.maxSalary)} per month`
                : "Highest salary not set"}
            </span>
            <span>• {lineCostResult.working.months || line.months || 0} months</span>
          </div>
        </div>

        {/* Line Cost Display */}
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-muted-foreground">Line cost</span>
          <Amount
            value={lineCostResult.cost}
            className="text-2xl font-bold font-heading text-foreground tracking-tight"
          />
        </div>

        {/* Request Total With This Line */}
        <div className="pt-2 border-t border-border/60 flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">Request total with this line:</span>
          <Amount value={requestTotalWithThisLine} className="font-bold text-foreground text-sm" />
        </div>

        {/* Missing Items Note */}
        {missingCostItems.length > 0 && (
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-md text-[11px] text-amber-700 dark:text-amber-400 flex items-start gap-1.5">
            <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
            <span>To cost this line: {missingCostItems.join(", ")}</span>
          </div>
        )}
      </aside>

      {/* 3. Below 1024px: Collapsed Bottom Bar with Expanding Drawer */}
      <div
        data-testid="mobile-line-summary-bar"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-border/80 bg-card/95 backdrop-blur-md px-4 py-2.5 shadow-lg"
      >
        <div className="flex items-center justify-between text-xs">
          <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground uppercase font-semibold">
              Line cost
            </span>
            <Amount value={lineCostResult.cost} className="font-bold text-foreground text-sm" />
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
              className="h-7 px-2.5 text-[11px] font-medium flex items-center gap-1"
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
          <div className="mt-3 pt-3 border-t border-border/60 max-h-[50vh] overflow-y-auto flex flex-col gap-3">
            <div className="flex flex-col gap-1 text-[11px] font-mono text-muted-foreground bg-muted/40 p-2 rounded">
              <span>• {lineCostResult.working.resources || 1} resources</span>
              <span>
                • {lineCostResult.working.maxSalary > 0
                  ? `Highest salary AED ${formatAmount(lineCostResult.working.maxSalary)} per month`
                  : "Highest salary not set"}
              </span>
              <span>• {lineCostResult.working.months || 0} months</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Request total with this line:</span>
              <Amount value={requestTotalWithThisLine} className="font-bold text-foreground" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
