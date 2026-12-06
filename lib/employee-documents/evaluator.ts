/**
 * Client Requirement Evaluator
 * Conforming to Spec Section 5 and Prompt DF8 TASK 3.
 *
 * Pure function: applies registry flags to a list of staged or saved documents
 * (no hardcoded business rules of its own; registry flags are authoritative).
 * Used for the create screen's live "Required to create" state and completeness progress.
 */

import type {
  DocumentType,
  EvaluatedRequirement,
  ExpiryState,
  RequirementState,
  StagedOrSavedDocument,
} from "./types";

export type { StagedOrSavedDocument };

export interface ClientEvaluationResult {
  satisfied: boolean;
  missingRequirements: string[];
  requirements: EvaluatedRequirement[];
}

/**
 * Default fallback registry types matching Section 4 seed table.
 * Used when registry has not yet loaded over the network.
 */
export const DEFAULT_FALLBACK_REGISTRY: DocumentType[] = [
  {
    id: "default-emirates-id",
    typeCode: "EMIRATES_ID",
    displayName: "Emirates ID",
    category: "IDENTITY",
    folderSlug: "emirates-id",
    appliesTo: "EMPLOYEE",
    requirementCode: "IDENTITY_CARD",
    requirementLevel: "MANDATORY",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 2,
    extractorCode: "UAE_EID",
    warnDays: 60,
    sensitive: true,
    encryptNumber: true,
    allowedContentTypes: ["application/pdf", "image/png", "image/jpeg"],
    maxSizeBytes: 10 * 1024 * 1024,
    sortOrder: 10,
    isSystem: true,
    isActive: true,
  },
  {
    id: "default-national-id",
    typeCode: "NATIONAL_ID",
    displayName: "National ID",
    category: "IDENTITY",
    folderSlug: "national-id",
    appliesTo: "EMPLOYEE",
    requirementCode: "IDENTITY_CARD",
    requirementLevel: "MANDATORY",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 2,
    extractorCode: "GENERIC_DATES",
    warnDays: 60,
    sensitive: true,
    encryptNumber: true,
    allowedContentTypes: ["application/pdf", "image/png", "image/jpeg"],
    maxSizeBytes: 10 * 1024 * 1024,
    sortOrder: 15,
    isSystem: true,
    isActive: true,
  },
  {
    id: "default-passport",
    typeCode: "PASSPORT",
    displayName: "Passport",
    category: "IDENTITY",
    folderSlug: "passport",
    appliesTo: "EMPLOYEE",
    requirementCode: "PASSPORT",
    requirementLevel: "MANDATORY",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 1,
    extractorCode: "MRZ_TD3",
    warnDays: 90,
    sensitive: true,
    encryptNumber: true,
    allowedContentTypes: ["application/pdf", "image/png", "image/jpeg"],
    maxSizeBytes: 10 * 1024 * 1024,
    sortOrder: 20,
    isSystem: true,
    isActive: true,
  },
];

/**
 * Returns today's date formatted as YYYY-MM-DD in Asia/Dubai timezone.
 */
export function getDubaiTodayDate(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

/**
 * Calculates calendar day difference (targetDate - todayDate) in Asia/Dubai timezone.
 */
export function diffDaysDubai(
  targetDateStr: string,
  todayDateStr: string
): number {
  if (!targetDateStr || !todayDateStr) return 0;
  const [ty, tm, td] = targetDateStr.split("-").map((n) => parseInt(n, 10));
  const [by, bm, bd] = todayDateStr.split("-").map((n) => parseInt(n, 10));

  if (isNaN(ty) || isNaN(tm) || isNaN(td)) return 0;
  if (isNaN(by) || isNaN(bm) || isNaN(bd)) return 0;

  const targetUtc = Date.UTC(ty, tm - 1, td);
  const baseUtc = Date.UTC(by, bm - 1, bd);

  return Math.round((targetUtc - baseUtc) / (1000 * 3600 * 24));
}

/**
 * Pure expiry state calculator conforming to Spec Section 5 and backend logic.
 */
export function calculateExpiryState(
  expiryDateStr: string | null | undefined,
  todayDubai: string = getDubaiTodayDate(),
  warnDays: number = 30
): ExpiryState {
  if (!expiryDateStr || !expiryDateStr.trim()) {
    return "NO_EXPIRY";
  }

  const diff = diffDaysDubai(expiryDateStr.trim(), todayDubai);

  if (diff < 0) {
    return "EXPIRED";
  }
  if (diff <= warnDays) {
    return "EXPIRING";
  }
  return "VALID";
}

/**
 * Evaluates mandatory document requirements for a person against the current/staged documents
 * applying only registry flags.
 */
export function evaluateClientRequirements(
  documents: StagedOrSavedDocument[] = [],
  registryTypes: DocumentType[] = DEFAULT_FALLBACK_REGISTRY,
  todayDubai: string = getDubaiTodayDate()
): ClientEvaluationResult {
  const registry =
    registryTypes && registryTypes.length > 0
      ? registryTypes
      : DEFAULT_FALLBACK_REGISTRY;

  // 1. Group mandatory requirements from the registry
  const mandatoryTypes = registry.filter(
    (t) => t.requirementLevel === "MANDATORY" && t.requirementCode && t.isActive !== false
  );

  const requirementMap = new Map<
    string,
    {
      requirementCode: string;
      displayName: string;
      allowedTypeCodes: string[];
      warnDays: number;
      types: DocumentType[];
    }
  >();

  for (const t of mandatoryTypes) {
    const code = t.requirementCode!;
    if (!requirementMap.has(code)) {
      let displayName = t.displayName;
      if (code === "IDENTITY_CARD") {
        displayName = "Emirates ID or National ID";
      } else if (code === "PASSPORT") {
        displayName = "Passport";
      }
      requirementMap.set(code, {
        requirementCode: code,
        displayName,
        allowedTypeCodes: [t.typeCode.toUpperCase()],
        warnDays: t.warnDays || 30,
        types: [t],
      });
    } else {
      const entry = requirementMap.get(code)!;
      entry.allowedTypeCodes.push(t.typeCode.toUpperCase());
      entry.types.push(t);
      if (t.warnDays && t.warnDays > entry.warnDays) {
        entry.warnDays = t.warnDays;
      }
    }
  }

  // 2. Normalize documents
  const activeDocs = documents.filter((d) => {
    if (d.isCurrent === false) return false;
    if (d.status === "IDLE") return false;
    return true;
  });

  const evaluatedList: EvaluatedRequirement[] = [];
  const missingRequirements: string[] = [];
  let allSatisfied = true;

  // 3. Evaluate each mandatory requirement
  for (const [code, meta] of Array.from(requirementMap.entries())) {
    const matchingDoc = activeDocs.find((d) => {
      const docTypeCode = String(
        d.typeCode || d.documentType || ""
      ).trim().toUpperCase();
      return (
        meta.allowedTypeCodes.includes(docTypeCode) ||
        docTypeCode === code.toUpperCase()
      );
    });

    if (!matchingDoc) {
      evaluatedList.push({
        requirementCode: code,
        requirementLevel: "MANDATORY",
        displayName: meta.displayName,
        state: "MISSING",
        warnDays: meta.warnDays,
      });
      missingRequirements.push(meta.displayName);
      allSatisfied = false;
      continue;
    }

    // Determine the matched registry type rules
    const docTypeCode = String(
      matchingDoc.typeCode || matchingDoc.documentType || ""
    ).trim().toUpperCase();
    const matchedType =
      meta.types.find((t) => t.typeCode.toUpperCase() === docTypeCode) ||
      meta.types[0];

    const needsNumber = matchedType.numberRule === "REQUIRED";
    const needsIssue = matchedType.issueDateRule === "REQUIRED";
    const needsExpiry = matchedType.expiryDateRule === "REQUIRED";

    const hasNumber = !needsNumber || Boolean(matchingDoc.documentNumber?.trim());
    const hasIssue = !needsIssue || Boolean(matchingDoc.issueDate?.trim());
    const hasExpiry = !needsExpiry || Boolean(matchingDoc.expiryDate?.trim());

    if (!hasNumber || !hasIssue || !hasExpiry) {
      evaluatedList.push({
        requirementCode: code,
        requirementLevel: "MANDATORY",
        displayName: meta.displayName,
        state: "INCOMPLETE_DATES",
        satisfiedByDocumentId: matchingDoc.id || matchingDoc.slotId,
        satisfiedByTypeCode: docTypeCode,
        warnDays: matchedType.warnDays,
      });
      missingRequirements.push(meta.displayName);
      allSatisfied = false;
      continue;
    }

    // Check expiry
    let reqState: RequirementState = "VALID";
    let daysRemaining: number | undefined;

    if (matchingDoc.expiryDate?.trim()) {
      const expState = calculateExpiryState(
        matchingDoc.expiryDate.trim(),
        todayDubai,
        matchedType.warnDays
      );
      daysRemaining = diffDaysDubai(matchingDoc.expiryDate.trim(), todayDubai);

      if (expState === "EXPIRED") {
        reqState = "EXPIRED";
        // An expired document does NOT satisfy the create requirement
        allSatisfied = false;
        missingRequirements.push(meta.displayName);
      } else if (expState === "EXPIRING") {
        reqState = "EXPIRING";
      } else {
        reqState = "VALID";
      }
    }

    evaluatedList.push({
      requirementCode: code,
      requirementLevel: "MANDATORY",
      displayName: meta.displayName,
      state: reqState,
      satisfiedByDocumentId: matchingDoc.id || matchingDoc.slotId,
      satisfiedByTypeCode: docTypeCode,
      daysRemaining,
      warnDays: matchedType.warnDays,
    });
  }

  return {
    satisfied: allSatisfied,
    missingRequirements,
    requirements: evaluatedList,
  };
}
