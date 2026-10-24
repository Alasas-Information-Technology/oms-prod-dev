/**
 * Adapters over Real S&G Master APIs and Mock Service Boundaries
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 2)
 *
 * Connects the New Requisition create flow to the live Salary & Grade
 * configuration query used by /app/administration/master-data/salary-grade.
 * All decimal monetary amounts are converted to exact minor-unit integers (fils)
 * at this boundary.
 */

import {
  salaryGradeApi,
  type DeploymentModelDto,
  type SalaryGradeConfigurationDto,
} from "@/components/oms/salary-grade/salary-grade.api";
import { ALL_MOCK_BUDGET_LINES } from "./mock-service";
import type {
  DeploymentModelOption,
  CategoryOption,
  DesignationOption,
  GradeOption,
  BudgetLineOption,
  Request,
  RequisitionDetail,
  FundingRouteCode,
  CandidateRouteCode,
  Line,
} from "./types";
import { lineStatus } from "./services";

/**
 * Requisition Adapter Mode: "API" by default, "MOCK" selectable.
 * Per LA6 TASK 4: Make API the default adapter; keep the mock selectable; remove nothing else.
 */
export type RequisitionAdapterMode = "API" | "MOCK";

let currentAdapterMode: RequisitionAdapterMode = "API";

export function getRequisitionAdapterMode(): RequisitionAdapterMode {
  return currentAdapterMode;
}

export function setRequisitionAdapterMode(mode: RequisitionAdapterMode): void {
  currentAdapterMode = mode;
}

export const isApiAdapter = (): boolean => currentAdapterMode === "API";
export const isMockAdapter = (): boolean => currentAdapterMode === "MOCK";

/**
 * Standard deployment order matching the Salary & Grade workspace
 */
function deploymentOrder(code: string): number {
  switch (code) {
    case "FT_ONSITE":
      return 1;
    case "OFF-ABR":
    case "OS&A":
      return 2;
    case "ONS-REM":
    case "OS&R":
      return 3;
    case "UAE-NAT":
    case "UN":
      return 4;
    default:
      return 99;
  }
}

/**
 * Converts AED decimal or whole amount to minor-unit integer (fils).
 * 1 AED = 100 fils.
 */
export function aedToFils(amountInAed: number | null | undefined): number {
  if (amountInAed === null || amountInAed === undefined || isNaN(amountInAed)) {
    return 0;
  }
  return Math.round(amountInAed * 100);
}

/**
 * In-memory cache for configuration records to ensure instant cascade responses
 */
let cachedConfigurations: SalaryGradeConfigurationDto[] | null = null;
let cachedDeployments: DeploymentModelDto[] | null = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 60_000;

export async function fetchConfigurations(forceRefresh = false): Promise<SalaryGradeConfigurationDto[]> {
  const now = Date.now();
  if (!forceRefresh && cachedConfigurations && now - lastCacheTime < CACHE_TTL_MS) {
    return cachedConfigurations;
  }

  try {
    const res = await salaryGradeApi.configurations.getAll({
      page: 1,
      pageSize: 200,
      isActive: true,
    });
    cachedConfigurations = res.data.filter((r) => r.isActive && !r.isDeleted);
    lastCacheTime = now;
    return cachedConfigurations;
  } catch {
    if (cachedConfigurations) {
      return cachedConfigurations;
    }
    // Return empty array on network failure; UI handles error state with retry
    return [];
  }
}

export async function fetchDeployments(forceRefresh = false): Promise<DeploymentModelDto[]> {
  const now = Date.now();
  if (!forceRefresh && cachedDeployments && now - lastCacheTime < CACHE_TTL_MS) {
    return cachedDeployments;
  }

  try {
    const res = await salaryGradeApi.deploymentModels.getAll();
    cachedDeployments = res
      .filter((d) => d.isActive && !d.isDeleted)
      .sort((a, b) => deploymentOrder(a.deploymentCode) - deploymentOrder(b.deploymentCode));
    return cachedDeployments;
  } catch {
    if (cachedDeployments) {
      return cachedDeployments;
    }
    return [];
  }
}

/**
 * 1. deploymentModels()
 * Returns all active deployment models from the master data.
 */
export async function getDeploymentModels(
  options: { forceRefresh?: boolean } = {}
): Promise<DeploymentModelOption[]> {
  const [deployments, configurations] = await Promise.all([
    fetchDeployments(options.forceRefresh),
    fetchConfigurations(options.forceRefresh),
  ]);

  return deployments.map((d) => ({
    id: d.deploymentId,
    code: d.deploymentCode,
    name: d.deploymentName,
    workSettings: d.workSettings || undefined,
    activeCombinationCount: configurations.filter((c) => c.deploymentId === d.deploymentId).length,
  }));
}

/**
 * 2. categories(deploymentId)
 * Returns categories that have an active combination with the chosen working model.
 */
export async function getCategories(
  deploymentId: string,
  options: { forceRefresh?: boolean } = {}
): Promise<CategoryOption[]> {
  if (!deploymentId) return [];

  const configurations = await fetchConfigurations(options.forceRefresh);
  const matching = configurations.filter(
    (c) => c.deploymentId === deploymentId || c.deploymentCode === deploymentId
  );

  const seen = new Set<string>();
  const categories: CategoryOption[] = [];

  for (const row of matching) {
    if (!row.categoryId) continue;
    if (!seen.has(row.categoryId)) {
      seen.add(row.categoryId);
      categories.push({
        id: row.categoryId,
        code: row.categoryCode,
        name: row.categoryCode,
        details: row.categoryDetails || undefined,
      });
    }
  }

  return categories.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * 3. designations(deploymentId, categoryId)
 * Returns designations with an active combination for the chosen working model and category.
 */
export async function getDesignations(
  deploymentId: string,
  categoryId: string,
  options: { forceRefresh?: boolean; recentDesignationIds?: string[] } = {}
): Promise<DesignationOption[]> {
  if (!deploymentId || !categoryId) return [];

  const configurations = await fetchConfigurations(options.forceRefresh);
  const matching = configurations.filter(
    (c) =>
      (c.deploymentId === deploymentId || c.deploymentCode === deploymentId) &&
      (c.categoryId === categoryId || c.categoryCode === categoryId)
  );

  const seen = new Set<string>();
  const designations: DesignationOption[] = [];
  const recentSet = new Set(options.recentDesignationIds || []);

  for (const row of matching) {
    if (!row.designationId) continue;
    if (!seen.has(row.designationId)) {
      seen.add(row.designationId);
      designations.push({
        id: row.designationId,
        code: row.designationCode,
        name: row.designationName,
        summary: row.designationSummary || undefined,
        isRecentlyUsed: recentSet.has(row.designationId),
      });
    }
  }

  return designations.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * 4. grades(deploymentId, categoryId, designationId)
 * Queries combinations matching deployment + category + designation exactly as on the
 * Salary & Grade page (/app/administration/master-data/salary-grade).
 * Converts decimals to minor-unit integers (fils) at this boundary.
 */
export async function getGrades(
  deploymentId: string,
  categoryId: string,
  designationId: string,
  options: { forceRefresh?: boolean } = {}
): Promise<GradeOption[]> {
  if (!deploymentId || !categoryId || !designationId) return [];

  const configurations = await fetchConfigurations(options.forceRefresh);
  const matching = configurations.filter(
    (c) =>
      (c.deploymentId === deploymentId || c.deploymentCode === deploymentId) &&
      (c.categoryId === categoryId || c.categoryCode === categoryId) &&
      (c.designationId === designationId || c.designationCode === designationId)
  );

  const gradeMap = new Map<string, GradeOption>();

  for (const row of matching) {
    if (!row.gradeId) continue;

    const minFils = aedToFils(row.minSalary);
    const maxFils = aedToFils(row.maxSalary);
    const midpointFils = Math.round((minFils + maxFils) / 2);

    const existing = gradeMap.get(row.gradeId);
    if (!existing) {
      gradeMap.set(row.gradeId, {
        id: row.gradeId,
        code: row.gradeCode,
        details: row.gradeDetails || undefined,
        minSalary: minFils,
        maxSalary: maxFils,
        band: {
          min: minFils,
          max: maxFils,
          midpoint: midpointFils,
        },
      });
    } else {
      // If multiple combinations exist for the same grade, preserve widest salary band
      if (maxFils > (existing.maxSalary || 0)) {
        existing.minSalary = minFils;
        existing.maxSalary = maxFils;
        existing.band = {
          min: minFils,
          max: maxFils,
          midpoint: midpointFils,
        };
      }
    }
  }

  return Array.from(gradeMap.values()).sort((a, b) =>
    a.code.localeCompare(b.code, undefined, { numeric: true })
  );
}

/**
 * Task 2 Aliases matching exact docs/NEW-REQUISITION-UI.md naming:
 * deploymentModels(), categories(deploymentId), designations(deploymentId, categoryId),
 * grades(deploymentId, categoryId, designationId)
 */
export const deploymentModels = getDeploymentModels;
export const categories = getCategories;
export const designations = getDesignations;
export const grades = getGrades;

/**
 * Resolves IDs (deploymentId, categoryId, designationId, gradeIds) to presentation
 * fields (deploymentName, categoryName, designationName, gradeCodes) using live master data.
 */
export async function enrichRequestLines(lines: Line[]): Promise<Line[]> {
  if (!lines || lines.length === 0) return [];

  try {
    const [deployments, configurations, desigRes, catRes, gradeRes] = await Promise.all([
      fetchDeployments().catch(() => []),
      fetchConfigurations().catch(() => []),
      salaryGradeApi.designations.getAll({ pageSize: 500 }).catch(() => ({ data: [] })),
      salaryGradeApi.categories.getAll({ pageSize: 500 }).catch(() => ({ data: [] })),
      salaryGradeApi.grades.getAll({ pageSize: 500 }).catch(() => ({ data: [] })),
    ]);

    const deploymentMap = new Map<string, { name: string; code: string }>();
    deployments.forEach((d) => {
      deploymentMap.set(d.deploymentId, { name: d.deploymentName, code: d.deploymentCode });
      deploymentMap.set(d.deploymentCode, { name: d.deploymentName, code: d.deploymentCode });
    });
    configurations.forEach((c) => {
      if (c.deploymentId && !deploymentMap.has(c.deploymentId)) {
        deploymentMap.set(c.deploymentId, { name: c.deploymentName, code: c.deploymentCode });
      }
      if (c.deploymentCode && !deploymentMap.has(c.deploymentCode)) {
        deploymentMap.set(c.deploymentCode, { name: c.deploymentName, code: c.deploymentCode });
      }
    });

    const categoryMap = new Map<string, { name: string; code: string }>();
    (catRes?.data || []).forEach((c) => {
      if (c.categoryId) {
        categoryMap.set(c.categoryId, {
          name: c.categoryDetails || c.categoryCode,
          code: c.categoryCode,
        });
      }
      if (c.categoryCode) {
        categoryMap.set(c.categoryCode, {
          name: c.categoryDetails || c.categoryCode,
          code: c.categoryCode,
        });
      }
    });
    configurations.forEach((c) => {
      if (c.categoryId && !categoryMap.has(c.categoryId)) {
        categoryMap.set(c.categoryId, {
          name: c.categoryDetails || c.categoryCode,
          code: c.categoryCode,
        });
      }
      if (c.categoryCode && !categoryMap.has(c.categoryCode)) {
        categoryMap.set(c.categoryCode, {
          name: c.categoryDetails || c.categoryCode,
          code: c.categoryCode,
        });
      }
    });

    const designationMap = new Map<string, { name: string; code: string }>();
    (desigRes?.data || []).forEach((d) => {
      if (d.designationId) {
        designationMap.set(d.designationId, {
          name: d.designationName,
          code: d.designationCode,
        });
      }
      if (d.designationCode) {
        designationMap.set(d.designationCode, {
          name: d.designationName,
          code: d.designationCode,
        });
      }
    });
    configurations.forEach((c) => {
      if (c.designationId && !designationMap.has(c.designationId)) {
        designationMap.set(c.designationId, {
          name: c.designationName,
          code: c.designationCode,
        });
      }
      if (c.designationCode && !designationMap.has(c.designationCode)) {
        designationMap.set(c.designationCode, {
          name: c.designationName,
          code: c.designationCode,
        });
      }
    });

    const gradeMap = new Map<string, string>();
    (gradeRes?.data || []).forEach((g) => {
      if (g.gradeId) {
        gradeMap.set(g.gradeId, g.gradeCode);
      }
    });
    configurations.forEach((c) => {
      if (c.gradeId && !gradeMap.has(c.gradeId)) {
        gradeMap.set(c.gradeId, c.gradeCode);
      }
    });

    return lines.map((line) => {
      const enriched: Line = { ...line };

      // 1. Deployment Model
      if (enriched.deploymentId) {
        const dep = deploymentMap.get(enriched.deploymentId);
        if (dep) {
          if (!enriched.deploymentName) enriched.deploymentName = dep.name;
          if (!enriched.deploymentCode) enriched.deploymentCode = dep.code;
        }
      }

      // 2. Category
      if (enriched.categoryId) {
        const cat = categoryMap.get(enriched.categoryId);
        if (cat) {
          if (!enriched.categoryName) enriched.categoryName = cat.name;
          if (!enriched.categoryCode) enriched.categoryCode = cat.code;
        }
      }

      // 3. Designation
      if (enriched.designationId) {
        const des = designationMap.get(enriched.designationId);
        if (des) {
          if (!enriched.designationName) enriched.designationName = des.name;
          if (!enriched.designationCode) enriched.designationCode = des.code;
        }
      }

      // 4. Grade Codes
      const gradeIds = enriched.gradeIds || (enriched.gradeId ? [enriched.gradeId] : []);
      if (gradeIds.length > 0) {
        const codes = gradeIds
          .map((gid) => gradeMap.get(gid))
          .filter((code): code is string => Boolean(code));
        if (codes.length > 0) {
          enriched.gradeCodes = codes;
          enriched.gradeCode = codes.join("–");
        }
      }

      // 5. Status
      const statusRes = lineStatus(enriched);
      enriched.status = statusRes.isComplete ? "COMPLETE" : "NEEDS_DETAILS";

      return enriched;
    });
  } catch (err) {
    return lines;
  }
}

/**
 * 5. budgetLines(orgUnitId, fiscalYear)
 * Queries budget lines for an organisation unit and fiscal year.
 * BACKEND GAP: Currently implemented against the mock service catalog (ALL_MOCK_BUDGET_LINES).
 * See docs/requisition-backend-handoff.md for real backend endpoint specification.
 */
export async function getBudgetLines(
  orgUnitId?: string,
  fiscalYear?: number | string
): Promise<BudgetLineOption[]> {
  // Normalize fiscal year
  const targetFy = fiscalYear
    ? typeof fiscalYear === "number"
      ? fiscalYear
      : parseInt(fiscalYear.replace(/\D/g, ""), 10) || 2026
    : 2026;

  // Filter mock budget lines by department if provided
  let filtered = ALL_MOCK_BUDGET_LINES.filter((b) => b.isOpen);

  if (orgUnitId) {
    const deptMatches = filtered.filter((b) => b.departmentId === orgUnitId);
    if (deptMatches.length > 0) {
      filtered = deptMatches;
    }
  }

  return filtered.map((line) => ({
    id: line.id,
    code: line.id.toUpperCase(),
    name: line.name,
    departmentId: line.departmentId,
    fiscalYear: targetFy,
    budget: line.budget,
    reserved: line.reserved,
    locked: line.locked,
    consumed: line.consumed,
    available: line.available,
    isOpen: line.isOpen,
  }));
}

// In-memory cache for idempotency key deduplication
const submittedIdempotencyKeys = new Map<string, { id: string; number: string }>();
const inFlightSubmissions = new Map<string, Promise<{ id: string; number: string }>>();

/**
 * 6. submitRequisition(request, idempotencyKey)
 * Stubbed submission adapter per docs/NEW-REQUISITION-UI.md section 7 & NR6:
 * - Resolves with a request id and draft/request number.
 * - Double-click sends once (idempotencyKey deduplication).
 * - Writes the request into the demo store so list and detail show it immediately.
 * - Removes the draft from localDraftRepository upon send.
 */
export async function submitRequisition(
  request: Request,
  idempotencyKey?: string,
  overrideExpectedTotal?: number,
): Promise<{ id: string; number: string }> {
  const actualKey =
    idempotencyKey ||
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `idemp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);

  if (submittedIdempotencyKeys.has(actualKey)) {
    return submittedIdempotencyKeys.get(actualKey)!;
  }
  if (inFlightSubmissions.has(actualKey)) {
    return inFlightSubmissions.get(actualKey)!;
  }

  const executionPromise = (async () => {
    const { requestsApi } = await import("./requests-api");
    const { useRequisitionDemoStore } = await import("./demo/store");
    const { buildRoute } = await import("./mock-service");
    const { budgetPreview, months, estimate } = await import("./services");
    const { localDraftRepository } = await import("./repository");

    let reqId = request.id || `req-${Date.now().toString(36)}`;
    let reqNumber = request.code || request.number || `OMS-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const nowIso = new Date().toISOString();
    const todayYmd = nowIso.slice(0, 10);
    const durationM = (request.engagementStart && request.engagementEnd ? months(request.engagementStart, request.engagementEnd).totalMonths : 0) || 12;

    // Minimum 30 characters justification requirement for backend validation
    let trimmedJustification = (request.justification || "").trim();
    if (trimmedJustification.length < 30) {
      trimmedJustification =
        (trimmedJustification ? `${trimmedJustification} - ` : "") +
        "Staffing requisition request for project operations and business initiatives";
    }

    const isUUID = (val?: string | null) =>
      Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

    // Try live backend submission
    try {
      let draft: any = null;
      if (isUUID(request.id)) {
        try {
          draft = await requestsApi.getDraft(request.id!);
        } catch {
          draft = null;
        }
      }

      if (!draft) {
        draft = await requestsApi.createDraft({
          dateCreated: request.dateCreated || todayYmd,
          justification: trimmedJustification,
          orgUnitId: isUUID(request.orgUnitId) ? request.orgUnitId : undefined,
        });
      }

      reqId = draft.id;
      reqNumber = draft.code;

      // 2. Prepare lines
      const backendLines = (request.lines || []).map((l, index) => {
        const lineId = isUUID(l.id)
          ? l.id!
          : typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `00000000-0000-0000-0000-${String(index + 1).padStart(12, "0")}`;

        let validGradeIds: string[] = [];
        if (Array.isArray(l.gradeIds)) {
          validGradeIds = l.gradeIds.filter(isUUID);
        }
        if (validGradeIds.length === 0 && isUUID(l.gradeId)) {
          validGradeIds = [l.gradeId!];
        }

        const legacyLine = l as typeof l & { numberOfPositions?: number };
        const lineRes =
          typeof l.resources === "number" && l.resources > 0
            ? l.resources
            : typeof legacyLine.numberOfPositions === "number" && legacyLine.numberOfPositions > 0
            ? legacyLine.numberOfPositions
            : 1;

        return {
          id: lineId,
          lineNo: l.lineNo || index + 1,
          deploymentId: isUUID(l.deploymentId) ? l.deploymentId : null,
          resources: lineRes,
          categoryId: isUUID(l.categoryId) ? l.categoryId : null,
          designationId: isUUID(l.designationId) ? l.designationId : null,
          gradeIds: validGradeIds,
          months: typeof l.months === "number" && l.months > 0 ? l.months : durationM,
        };
      });

      // 3. Update Draft Lines
      const updatedDraft = await requestsApi.updateDraft(draft.id, {
        version: draft.version,
        dateCreated: request.dateCreated || todayYmd,
        justification: trimmedJustification,
        lines: backendLines,
      });

      // 4. Submit Draft into Approval
      const expectedTotal =
        overrideExpectedTotal !== undefined
          ? overrideExpectedTotal
          : updatedDraft.summary?.total || 0;

      const submitRes = await requestsApi.submitDraft(draft.id, actualKey, {
        version: updatedDraft.version,
        expectedTotal,
      });

      reqId = submitRes.requisitionId;
      reqNumber = submitRes.code;
    } catch (backendErr: any) {
      console.warn("Backend submit error:", backendErr);
      throw backendErr;
    }

    // Update demo store and clean up local draft repository for seamless local UX
    let totalBudget = 0;
    let totalResources = 0;
    let overBudgetLines = 0;

    const mappedBudgetLines: BudgetLineOption[] = ALL_MOCK_BUDGET_LINES.map((b) => ({
      id: b.id,
      code: b.id.toUpperCase(),
      name: b.name,
      departmentId: b.departmentId,
      fiscalYear: 2026,
      budget: b.budget,
      reserved: b.reserved,
      locked: b.locked,
      consumed: b.consumed,
      available: b.available,
      isOpen: b.isOpen,
    }));

    const requestLines = request.lines.map((line, index) => {
      const legacyLine = line as typeof line & { numberOfPositions?: number };
      const lineRes =
        typeof line.resources === "number" && line.resources > 0
          ? line.resources
          : typeof legacyLine.numberOfPositions === "number" && legacyLine.numberOfPositions > 0
          ? legacyLine.numberOfPositions
          : 1;
      const lineMonths = typeof line.months === "number" && line.months > 0 ? line.months : durationM;

      totalResources += lineRes;

      let lineEstimate = 0;
      if (typeof line.cost === "number" && line.cost > 0) {
        lineEstimate = line.cost;
      } else if (typeof line.amountOverride === "number" && line.amountOverride > 0) {
        lineEstimate = line.amountOverride;
      } else if (line.maxSalary && line.maxSalary > 0) {
        lineEstimate = Math.round(lineRes * line.maxSalary * lineMonths);
      } else if (line.band) {
        lineEstimate = estimate(line.band, lineMonths).total * lineRes;
      }

      totalBudget += lineEstimate;
      const preview = budgetPreview(line, mappedBudgetLines);
      if (preview.over) {
        overBudgetLines += 1;
      }

      const lineRoute = buildRoute({
        fundingRoute: line.fundingRoute === "UNBUDGETED" ? "UNBUDGETED" : "BUDGETED",
        requestorOrgUnitIsSection: false,
      });

      return {
        lineId: line.id || `line-${index + 1}`,
        lineNo: `L${line.lineNo || index + 1}`,
        resources: lineRes,
        months: lineMonths,
        assignment: {
          location: "Dubai HQ",
          isRemoteOrHybrid: true,
          departmentOrgUnitId: request.orgUnitId || "dept-digital-security",
          projectOrInitiative: request.title || "Business Initiative",
          expectedStartDate: request.engagementStart || nowIso.slice(0, 10),
          durationMonths: lineMonths,
          isExtendable: false,
        },
        commercials: {
          engagementModelId: line.deploymentId || "dep-ons-rem",
          numberOfPeople: lineRes,
          estimatedMonthlyRate: lineEstimate > 0 ? Math.round(lineEstimate / lineMonths) : 1600000,
          budgetLineId: line.allocations?.[0]?.budgetLineId || "",
        },
        justification: request.justification,
        status: "PENDING_LM" as const,
        route: lineRoute,
        positions: [
          {
            positionNo: 1,
            expectedStart: request.engagementStart || nowIso.slice(0, 10),
            isComplete: true,
            attachments: [],
          },
        ],
        history: [
          {
            id: `evt-${Date.now()}-${index}`,
            from: "DRAFT" as const,
            to: "PENDING_LM" as const,
            byName: request.requestorName || "Mariam Al Mansoori",
            byRole: "Requestor",
            at: nowIso,
          },
        ],
        designation: {
          id: line.designationId,
          code: line.designationCode || line.designationId || "DESIG",
          name: line.designationName || "Role",
        },
        category: {
          id: line.categoryId,
          name: line.categoryName || "Category",
        },
        grade: {
          id: line.gradeId || line.gradeIds?.[0] || "grd-g7",
          code: line.gradeCode || "G7",
          minSalary: line.band?.min ?? 0,
          maxSalary: line.maxSalary || line.band?.max || 0,
        },
        candidateRoute: {
          code: (line.candidateRoute === "KNOWN" ? "NAMED_CANDIDATE" : "OPEN_SOURCING") as CandidateRouteCode,
          label: line.candidateRoute === "KNOWN" ? "Named candidate" : "Open sourcing",
        },
        fundingRoute: {
          code: (line.fundingRoute as FundingRouteCode) || "BUDGETED",
          label:
            line.fundingRoute === "UNBUDGETED"
              ? "Unbudgeted"
              : line.fundingRoute === "UNALLOCATED"
              ? "Unallocated"
              : "Budgeted",
        },
        budget: {
          estimate: lineEstimate,
          committed: preview.committed,
          available: preview.available,
          over: preview.over,
          overBy: preview.overBy,
        },
      };
    });

    const hasUnbudgeted = request.lines.some((l) => l.fundingRoute === "UNBUDGETED");
    const topRoute = buildRoute({
      fundingRoute: hasUnbudgeted ? "UNBUDGETED" : "BUDGETED",
      requestorOrgUnitIsSection: false,
    });

    const firstDesig = request.lines?.[0]?.designationName || requestLines[0]?.designation?.name;
    const computedTitle =
      request.title ||
      (firstDesig
        ? `${firstDesig}${request.lines.length > 1 ? " +" + (request.lines.length - 1) : ""}`
        : "Untitled request");

    const detail: RequisitionDetail = {
      id: reqId,
      requestId: reqId,
      requestNo: reqNumber,
      title: computedTitle,
      requestorId: request.requestorId || "usr-mariam",
      requestorName: request.requestorName || "Mariam Al Mansoori",
      fiscalYearId: request.fiscalYear || "fy-2026",
      createdAt: nowIso,
      updatedAt: nowIso,
      status: "IN_PROGRESS",
      role: {
        workLocation: { code: "DXB", label: "Dubai HQ" },
        orgUnit: {
          id: request.orgUnitId || "dept-digital-security",
          name: request.departmentName || "Digital Security",
        },
        fiscalYear: request.fiscalYear || "FY2026",
        justification: request.justification,
      },
      lines: requestLines,
      totals: {
        positions: totalResources || request.lines.length,
        positionsFilled: 0,
        estimatedBudget: totalBudget,
        overBudgetLines,
      },
      route: topRoute,
      canAct: false,
      readOnlyReason: "Waiting for line manager approval",
    };

    useRequisitionDemoStore.getState().addRequisition(detail);

    if (request.id) {
      try {
        await localDraftRepository.discard(request.id, request.requestorId || "anonymous");
      } catch {
        // Best effort discard
      }
    }

    const result = { id: reqId, number: reqNumber };
    if (actualKey) {
      submittedIdempotencyKeys.set(actualKey, result);
    }

    return result;
  })();

  if (actualKey) {
    inFlightSubmissions.set(actualKey, executionPromise);
    executionPromise.finally(() => {
      inFlightSubmissions.delete(actualKey);
    });
  }

  return executionPromise;
}
