import * as XLSX from "xlsx";
import { fiscalYearsApi } from "@/lib/api/fiscal-years";
import { budgetCategoriesApi } from "@/lib/api/budget-categories";
import { orgUnitsApi } from "@/lib/api/organization";
import { ICreateBudgetLinePayload } from "@/lib/api/budget-lines";

export interface ParsedBudgetLineRow extends ICreateBudgetLinePayload {
  rowIndex: number;
  isValid: boolean;
  errors: string[];
}

export interface ParseResult {
  rows: ParsedBudgetLineRow[];
  validCount: number;
  invalidCount: number;
  totalBudget: number;
}

/**
 * Downloads the official Budget Lines Excel Template (.xlsx)
 * - Sheet 1: 'BudgetLines' with required columns and a sample row
 * - Sheet 2: 'Information' containing all fiscalYearId, orgUnitId, budgetCategoryId and their names
 */
export async function downloadBudgetLineTemplate(currentUserId?: string): Promise<void> {
  // 1. Fetch live reference data
  let fiscalYears: any[] = [];
  let budgetCategories: any[] = [];
  let orgUnits: any[] = [];

  try {
    const [fyRes, bcRes, orgRes] = await Promise.allSettled([
      fiscalYearsApi.getAll(),
      budgetCategoriesApi.getAll(),
      orgUnitsApi.getUnits({ pageSize: 100 }),
    ]);

    if (fyRes.status === "fulfilled" && Array.isArray(fyRes.value)) {
      fiscalYears = fyRes.value;
    }
    if (bcRes.status === "fulfilled" && Array.isArray(bcRes.value)) {
      budgetCategories = bcRes.value;
    }
    if (orgRes.status === "fulfilled" && orgRes.value) {
      const val: any = orgRes.value;
      orgUnits = Array.isArray(val) ? val : Array.isArray(val.data) ? val.data : [];
    }
  } catch (error) {
    console.warn("Could not fetch some reference data for template:", error);
  }

  // Fallbacks if lists are empty
  const defaultFyId = fiscalYears[0]?.fiscalYearId || "C58E6FC4-3DC2-443C-9C81-7C0B1E3F86AC";
  const defaultOrgId = orgUnits[0]?.orgUnitId || "11111111-DAFA-4111-A111-000000000001";
  const defaultCatId = budgetCategories[0]?.budgetCategoryId || "B8F76ADA-7D19-469B-82D8-AFEE309FDD9A";
  const defaultUserId = currentUserId || "3AA581E5-954C-43F3-AB67-E0E7014A5A91";

  // 2. Prepare Sheet 1: BudgetLines Template
  const templateHeaders = [
    "fiscalYearId",
    "orgUnitId",
    "budgetCategoryId",
    "lineCode",
    "lineName",
    "oracleAccountString",
    "currencyCode",
    "ownerUserId",
    "unitCode",
    "annualBudget",
  ];

  const sampleRows = [
    {
      fiscalYearId: defaultFyId,
      orgUnitId: defaultOrgId,
      budgetCategoryId: defaultCatId,
      lineCode: "BL-2026-IT-001",
      lineName: "IT Hardware and Server Infrastructure Refresh",
      oracleAccountString: "01.100.5210.000.0000",
      currencyCode: "AED",
      ownerUserId: defaultUserId,
      unitCode: "UNIT-IT-INFRA",
      annualBudget: 1500000,
    },
  ];

  const wsTemplate = XLSX.utils.json_to_sheet(sampleRows, {
    header: templateHeaders,
  });

  // Set column widths for readability in Sheet 1
  wsTemplate["!cols"] = [
    { wch: 40 }, // fiscalYearId
    { wch: 40 }, // orgUnitId
    { wch: 40 }, // budgetCategoryId
    { wch: 20 }, // lineCode
    { wch: 45 }, // lineName
    { wch: 26 }, // oracleAccountString
    { wch: 14 }, // currencyCode
    { wch: 40 }, // ownerUserId
    { wch: 20 }, // unitCode
    { wch: 18 }, // annualBudget
  ];

  // 3. Prepare Sheet 2: Information Sheet with reference data
  const infoRows: any[] = [];

  // Fiscal Years section
  fiscalYears.forEach((fy) => {
    infoRows.push({
      "Entity Type": "Fiscal Year",
      "Reference ID (Copy to Sheet 1)": fy.fiscalYearId,
      "Code": fy.code,
      "Name / Description": `${fy.code} (${fy.startDate || ""} - ${fy.endDate || ""})`,
      "Status": fy.status || "OPEN",
    });
  });

  // Organization Units section
  orgUnits.forEach((org) => {
    infoRows.push({
      "Entity Type": "Organization Unit",
      "Reference ID (Copy to Sheet 1)": org.orgUnitId,
      "Code": org.code || org.orgCode || "",
      "Name / Description": org.name || org.orgName || "",
      "Status": org.status || "ACTIVE",
    });
  });

  // Budget Categories section
  budgetCategories.forEach((cat) => {
    infoRows.push({
      "Entity Type": "Budget Category",
      "Reference ID (Copy to Sheet 1)": cat.budgetCategoryId,
      "Code": cat.code,
      "Name / Description": cat.name,
      "Status": cat.expenseType || "CAPEX",
    });
  });

  // If infoRows is empty (e.g. offline/error), insert standard defaults
  if (infoRows.length === 0) {
    infoRows.push(
      {
        "Entity Type": "Fiscal Year",
        "Reference ID (Copy to Sheet 1)": "C58E6FC4-3DC2-443C-9C81-7C0B1E3F86AC",
        "Code": "FY2026",
        "Name / Description": "Fiscal Year 2026",
        "Status": "OPEN",
      },
      {
        "Entity Type": "Organization Unit",
        "Reference ID (Copy to Sheet 1)": "11111111-DAFA-4111-A111-000000000001",
        "Code": "DAFZA",
        "Name / Description": "Dubai Airport Free Zone Authority",
        "Status": "ACTIVE",
      },
      {
        "Entity Type": "Budget Category",
        "Reference ID (Copy to Sheet 1)": "B8F76ADA-7D19-469B-82D8-AFEE309FDD9A",
        "Code": "IT_HARDWARE",
        "Name / Description": "IT Hardware & Equipment",
        "Status": "CAPEX",
      }
    );
  }

  const wsInfo = XLSX.utils.json_to_sheet(infoRows);
  wsInfo["!cols"] = [
    { wch: 22 }, // Entity Type
    { wch: 42 }, // Reference ID
    { wch: 20 }, // Code
    { wch: 45 }, // Name / Description
    { wch: 16 }, // Status
  ];

  // 4. Build Workbook
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsTemplate, "BudgetLines");
  XLSX.utils.book_append_sheet(wb, wsInfo, "Information");

  // 5. Trigger browser download
  XLSX.writeFile(wb, "Budget_Lines_Upload_Template.xlsx");
}

/**
 * Parses an uploaded Excel file (.xlsx, .xls) and produces validated rows with code-level defaults:
 * - status defaults to 'ACTIVE'
 * - createdBy is populated from logged-in user ID
 */
export async function parseBudgetLineExcel(
  file: File,
  currentUserId: string
): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });

  // Get first sheet or sheet named BudgetLines
  const sheetName = wb.SheetNames.includes("BudgetLines")
    ? "BudgetLines"
    : wb.SheetNames[0];

  const sheet = wb.Sheets[sheetName];
  if (!sheet) {
    throw new Error("No valid spreadsheet found in workbook.");
  }

  // Parse raw rows as array of objects
  const rawRows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  if (!rawRows || rawRows.length === 0) {
    throw new Error("The uploaded spreadsheet is empty.");
  }

  const fallbackUserId = currentUserId || "3AA581E5-954C-43F3-AB67-E0E7014A5A91";

  const rows: ParsedBudgetLineRow[] = rawRows.map((raw, idx) => {
    const rowIndex = idx + 2; // Row 1 is header
    const errors: string[] = [];

    const fiscalYearId = String(raw.fiscalYearId || "").trim();
    const orgUnitId = String(raw.orgUnitId || "").trim();
    const budgetCategoryId = String(raw.budgetCategoryId || "").trim();
    const lineCode = String(raw.lineCode || "").trim();
    const lineName = String(raw.lineName || "").trim();
    const oracleAccountString = String(raw.oracleAccountString || "").trim();
    const currencyCode = String(raw.currencyCode || "AED").trim().toUpperCase();
    const ownerUserId = String(raw.ownerUserId || fallbackUserId).trim();
    const unitCode = String(raw.unitCode || "UNIT-IT-INFRA").trim();
    const rawBudget = String(raw.annualBudget || "0").replace(/,/g, "").trim();
    const annualBudget = parseFloat(rawBudget);

    if (!fiscalYearId) errors.push("Missing fiscalYearId");
    if (!orgUnitId) errors.push("Missing orgUnitId");
    if (!budgetCategoryId) errors.push("Missing budgetCategoryId");
    if (!lineCode) errors.push("Missing lineCode");
    if (!lineName) errors.push("Missing lineName");
    if (!oracleAccountString) errors.push("Missing oracleAccountString");
    if (isNaN(annualBudget) || annualBudget < 0) errors.push("Invalid annualBudget value");

    return {
      rowIndex,
      fiscalYearId,
      orgUnitId,
      budgetCategoryId,
      lineCode,
      lineName,
      oracleAccountString,
      currencyCode: currencyCode || "AED",
      status: "ACTIVE", // code-level default as requested
      ownerUserId: ownerUserId || fallbackUserId,
      unitCode: unitCode || "UNIT-IT-INFRA",
      annualBudget: isNaN(annualBudget) ? 0 : annualBudget,
      createdBy: fallbackUserId, // code-level user ID as requested
      isValid: errors.length === 0,
      errors,
    };
  });

  const validRows = rows.filter((r) => r.isValid);
  const totalBudget = validRows.reduce((sum, r) => sum + r.annualBudget, 0);

  return {
    rows,
    validCount: validRows.length,
    invalidCount: rows.length - validRows.length,
    totalBudget,
  };
}
