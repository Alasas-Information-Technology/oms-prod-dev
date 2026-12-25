import type {
  EmployeeFormData,
  FormSectionDef,
  FormStepDef,
  FormUiState,
  RequiredFieldMissing,
  SectionState,
  StepProgressResult,
  StepState,
} from "./types";
import { ALL_SECTIONS, SECTION_BY_ID, STEP_BY_ID } from "./steps";
import {
  evaluateClientRequirements,
  type StagedOrSavedDocument,
} from "@/lib/employee-documents/evaluator";

/** Helper to check if a value is non-empty */
export function isFilled(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "boolean") return true; // boolean answered is filled
  return String(value).trim().length > 0;
}

/** Returns today's date formatted as YYYY-MM-DD */
export function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Check if string date A <= string date B (lexicographical comparison for YYYY-MM-DD) */
export function compareDates(a?: string, b?: string): number | null {
  if (!a || !b) return null;
  const cleanA = a.trim();
  const cleanB = b.trim();
  if (!cleanA || !cleanB) return null;
  return cleanA.localeCompare(cleanB);
}

/** Extract value from EmployeeRecord or extras.fields */
export function getFieldValue(
  data: EmployeeFormData,
  key: string
): string | boolean | undefined {
  const { employee, extras } = data;

  // Split name handling for firstName, middleName, lastName
  if (key === "firstName" || key === "middleName" || key === "lastName") {
    const rawVal = extras.fields[key];
    if (isFilled(rawVal)) return rawVal;

    const hasStructuredName =
      "firstName" in extras.fields ||
      "middleName" in extras.fields ||
      "lastName" in extras.fields;
    if (hasStructuredName) {
      return rawVal ?? "";
    }

    const parts = (employee.fullName || "").trim().split(/\s+/).filter(Boolean);
    if (key === "firstName") return parts[0] || "";
    if (key === "lastName") return parts.length > 1 ? parts.slice(1).join(" ") : "";
    if (key === "middleName") return "";
    return "";
  }

  // Work email check
  if (key === "workEmail") {
    return extras.fields.work_email || extras.fields.workEmail || employee.email || "";
  }

  // Offer letter check
  if (key === "offerLetter") {
    return extras.fields.offerLetter || "";
  }

  // Check in EmployeeRecord first
  if (key in employee) {
    const val = (employee as unknown as Record<string, unknown>)[key];
    return val as string | boolean | undefined;
  }

  // Check in extras.fields
  return extras.fields[key];
}

/** Check if an inline entry editor currently has unsaved dirty data */
export function hasUnsavedEntry(
  sectionId: string,
  entryEditors?: Record<string, Record<string, string> | null>
): boolean {
  if (!entryEditors) return false;
  const editor = entryEditors[sectionId];
  if (!editor) return false;
  return Object.values(editor).some((val) => isFilled(val));
}

// ============================================================================
// REQUIRED TO CREATE VALIDATOR
// ============================================================================

/** Computes all missing required fields strictly needed to save/create an employee.
 * Per docs/EMPLOYEE-CREATE-REDESIGN.md Section 4 column "Required to create".
 */
export function requiredToCreate(
  data: EmployeeFormData
): RequiredFieldMissing[] {
  const missing: RequiredFieldMissing[] = [];
  const { employee, extras } = data;

  // --- Step 1: Identity ---
  if (!isFilled(employee.employeeId)) {
    missing.push({
      sectionId: "identity",
      stepId: 1,
      fieldKey: "employeeId",
      label: "Employee ID",
      message: "Employee ID is required.",
    });
  }
  const firstName = getFieldValue(data, "firstName");
  if (!isFilled(firstName)) {
    missing.push({
      sectionId: "identity",
      stepId: 1,
      fieldKey: "firstName",
      label: "First Name",
      message: "First name is required.",
    });
  }
  const lastName = getFieldValue(data, "lastName");
  if (!isFilled(lastName)) {
    missing.push({
      sectionId: "identity",
      stepId: 1,
      fieldKey: "lastName",
      label: "Last Name",
      message: "Last name is required.",
    });
  }

  // --- Step 1: Personal ---
  const nationality = extras.fields.nationality;
  if (!isFilled(nationality)) {
    missing.push({
      sectionId: "personal",
      stepId: 1,
      fieldKey: "nationality",
      label: "Nationality",
      message: "Nationality is required.",
    });
  }
  const gender = extras.fields.gender;
  if (!isFilled(gender)) {
    missing.push({
      sectionId: "personal",
      stepId: 1,
      fieldKey: "gender",
      label: "Gender",
      message: "Gender is required.",
    });
  }
  if (!isFilled(employee.dateOfBirth)) {
    missing.push({
      sectionId: "personal",
      stepId: 1,
      fieldKey: "dateOfBirth",
      label: "Date of Birth",
      message: "Date of birth is required.",
    });
  } else {
    // Cross-field date check for birth date
    const today = getTodayString();
    if (employee.dateOfBirth > today) {
      missing.push({
        sectionId: "personal",
        stepId: 1,
        fieldKey: "dateOfBirth",
        label: "Date of Birth",
        message: "Birth date cannot be in the future.",
      });
    }
    if (employee.dateOfJoin && employee.dateOfBirth >= employee.dateOfJoin) {
      missing.push({
        sectionId: "personal",
        stepId: 1,
        fieldKey: "dateOfBirth",
        label: "Date of Birth",
        message: "Birth date must be earlier than joining date.",
      });
    }
  }

  // --- Step 1: Contact ---
  const workEmail = getFieldValue(data, "workEmail");
  if (!isFilled(workEmail)) {
    missing.push({
      sectionId: "contact",
      stepId: 1,
      fieldKey: "workEmail",
      label: "Work Email",
      message: "Work email is required.",
    });
  }

  // --- Step 6: Employment ---
  if (!isFilled(employee.dateOfJoin)) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "dateOfJoin",
      label: "Joining Date",
      message: "Joining date is required.",
    });
  }
  if (!isFilled(employee.employmentType)) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "employmentType",
      label: "Employment Type",
      message: "Employment type is required.",
    });
  }
  if (!isFilled(employee.status)) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "status",
      label: "Employee Status",
      message: "Employee status is required.",
    });
  }
  if (!isFilled(employee.companyName)) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "companyName",
      label: "Legal Employer",
      message: "Legal employer / company name is required.",
    });
  }
  const offerLetter = getFieldValue(data, "offerLetter");
  if (!isFilled(offerLetter)) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "offerLetter",
      label: "Offer Letter Reference",
      message: "Offer letter reference is required.",
    });
  }

  // Conditional contract end date when fixed term or temporary
  const isFixedOrTemp =
    employee.employmentType === "FIXED_TERM" ||
    employee.employmentType === "TEMPORARY";
  if (isFixedOrTemp && !isFilled(employee.contractEndDate)) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "contractEndDate",
      label: "Contract End Date",
      message: "Contract end date is required for fixed-term or temporary employees.",
    });
  }
  if (
    employee.contractEndDate &&
    employee.dateOfJoin &&
    employee.contractEndDate < employee.dateOfJoin
  ) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "contractEndDate",
      label: "Contract End Date",
      message: "Contract end date must not precede joining date.",
    });
  }

  // Cross-field dates on assign/employment
  const offerDate = extras.fields.offerDate;
  if (offerDate && employee.dateOfJoin && offerDate > employee.dateOfJoin) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "offerDate",
      label: "Offer Date",
      message: "Offer date cannot be after joining date.",
    });
  }
  const confirmationDate = extras.fields.confirmationDate;
  if (
    confirmationDate &&
    employee.dateOfJoin &&
    confirmationDate < employee.dateOfJoin
  ) {
    missing.push({
      sectionId: "employment",
      stepId: 6,
      fieldKey: "confirmationDate",
      label: "Confirmation Date",
      message: "Confirmation date cannot be before joining date.",
    });
  }

  // --- Step 6: Placement ---
  if (!isFilled(employee.businessUnit)) {
    missing.push({
      sectionId: "placement",
      stepId: 6,
      fieldKey: "businessUnit",
      label: "Organisation Unit",
      message: "Organisation unit is required.",
    });
  }
  if (!isFilled(employee.position)) {
    missing.push({
      sectionId: "placement",
      stepId: 6,
      fieldKey: "position",
      label: "Designation / Position",
      message: "Designation is required.",
    });
  }
  if (!isFilled(employee.reportingManager)) {
    missing.push({
      sectionId: "placement",
      stepId: 6,
      fieldKey: "reportingManager",
      label: "Reporting Manager",
      message: "Reporting manager is required.",
    });
  }

  // Grade is required unless outsourced or not permanent/fixed term
  const isDirectHire = !employee.outsourced;
  const isPermanentOrFixed =
    employee.employmentType === "PERMANENT" ||
    employee.employmentType === "FIXED_TERM";
  if (isDirectHire && isPermanentOrFixed) {
    if (!isFilled(employee.gradeNumber)) {
      missing.push({
        sectionId: "placement",
        stepId: 6,
        fieldKey: "gradeNumber",
        label: "Grade Code",
        message: "Grade code is required for direct permanent/fixed-term staff.",
      });
    }
    if (!isFilled(employee.gradeName)) {
      missing.push({
        sectionId: "placement",
        stepId: 6,
        fieldKey: "gradeName",
        label: "Grade Name",
        message: "Grade name is required for direct permanent/fixed-term staff.",
      });
    }
  }

  // --- Step 6: Work setup ---
  if (!isFilled(employee.location)) {
    missing.push({
      sectionId: "workSetup",
      stepId: 6,
      fieldKey: "location",
      label: "Work Location",
      message: "Work location is required.",
    });
  }
  if (!isFilled(employee.shift)) {
    missing.push({
      sectionId: "workSetup",
      stepId: 6,
      fieldKey: "shift",
      label: "Shift",
      message: "Shift is required.",
    });
  }
  if (!isFilled(employee.workArrangement)) {
    missing.push({
      sectionId: "workSetup",
      stepId: 6,
      fieldKey: "workArrangement",
      label: "Work Arrangement",
      message: "Work arrangement is required.",
    });
  }
  if (employee.outsourced === true && !isFilled(employee.outsourceVendor)) {
    missing.push({
      sectionId: "workSetup",
      stepId: 6,
      fieldKey: "outsourceVendor",
      label: "Outsourcing Vendor",
      message: "Vendor name is required when employee is outsourced.",
    });
  }

  // --- Step 6: Probation conditional rule ---
  const probationApp = extras.fields.probationApplicable;
  if (probationApp === "Yes") {
    const months = Number(extras.fields.probationMonths);
    if (!months || months <= 0) {
      missing.push({
        sectionId: "contractProbation",
        stepId: 6,
        fieldKey: "probationMonths",
        label: "Probation Months",
        message: "Probation period must be greater than zero months.",
      });
    }
    const probationEnd = extras.fields.probationEndDate;
    if (probationEnd && employee.dateOfJoin && probationEnd < employee.dateOfJoin) {
      missing.push({
        sectionId: "contractProbation",
        stepId: 6,
        fieldKey: "probationEndDate",
        label: "Probation End Date",
        message: "Probation end date cannot precede joining date.",
      });
    }
  }

  // --- Step 5: Tenancy date rule ---
  const tenancyStart = extras.fields.tenancyStart;
  const tenancyEnd = extras.fields.tenancyEnd;
  if (tenancyStart && tenancyEnd && tenancyEnd < tenancyStart) {
    missing.push({
      sectionId: "tenancy",
      stepId: 5,
      fieldKey: "tenancyEnd",
      label: "Tenancy End Date",
      message: "Tenancy end date cannot precede start date.",
    });
  }

  // --- Step 4: Documents (Mandatory Emirates ID / National ID and Passport) ---
  const docsList: StagedOrSavedDocument[] = [
    ...(data.documents || []).map((d: any) => ({
      id: d.id,
      slotId: d.slotId || d.id,
      stagingId: d.stagingId,
      typeCode: d.typeCode || d.documentType,
      documentType: d.documentType || d.typeCode,
      documentNumber: d.documentNumber,
      issueDate: d.issueDate,
      expiryDate: d.expiryDate,
      placeIssued: d.placeIssued,
      status: d.status,
      isCurrent: d.isCurrent,
    })),
    ...(data.extras.lists.documents || []).map((d: any) => ({
      id: d.id,
      slotId: d.slotId || d.id,
      stagingId: d.stagingId,
      typeCode: d.typeCode || d.documentType,
      documentType: d.documentType || d.typeCode,
      documentNumber: d.documentNumber,
      issueDate: d.issueDate,
      expiryDate: d.expiryDate,
      placeIssued: d.placeIssued,
      status: d.status,
      isCurrent: d.isCurrent,
    })),
  ];

  const evalResult = evaluateClientRequirements(docsList);
  const identityReq = evalResult.requirements.find(
    (r) => r.requirementCode === "IDENTITY_CARD"
  );
  if (!identityReq || (identityReq.state !== "VALID" && identityReq.state !== "EXPIRING")) {
    missing.push({
      sectionId: "documents",
      stepId: 4,
      fieldKey: "identityCard",
      label: "Emirates ID or National ID",
      message:
        identityReq?.state === "EXPIRED"
          ? "Emirates ID or National ID is expired."
          : identityReq?.state === "INCOMPLETE_DATES"
          ? "Emirates ID or National ID is missing required dates or number."
          : "Emirates ID or National ID is required.",
    });
  }

  const passportReq = evalResult.requirements.find(
    (r) => r.requirementCode === "PASSPORT"
  );
  if (!passportReq || (passportReq.state !== "VALID" && passportReq.state !== "EXPIRING")) {
    missing.push({
      sectionId: "documents",
      stepId: 4,
      fieldKey: "passport",
      label: "Passport",
      message:
        passportReq?.state === "EXPIRED"
          ? "Passport is expired."
          : passportReq?.state === "INCOMPLETE_DATES"
          ? "Passport is missing required dates or number."
          : "Passport is required.",
    });
  }

  return missing;
}

export interface RequiredProgressResult {
  totalRequired: number;
  completedRequired: number;
  missingList: RequiredFieldMissing[];
  percentage: number;
}

/** Calculates current progress toward satisfying minimum creation criteria.
 * Returns { totalRequired, completedRequired, missingList, percentage }.
 */
export function getRequiredProgress(
  data: EmployeeFormData
): RequiredProgressResult {
  const missingList = requiredToCreate(data);
  const { employee, extras } = data;

  // Base required items:
  // identity: employeeId, firstName, lastName (3)
  // personal: nationality, gender, dateOfBirth (3)
  // contact: workEmail (1)
  // employment: dateOfJoin, employmentType, status, companyName, offerLetter (5)
  // placement: businessUnit, position, reportingManager (3)
  // workSetup: location, shift, workArrangement (3)
  // documents: identityCard, passport (2)
  let totalRequired = 20;

  const isFixedOrTemp =
    employee.employmentType === "FIXED_TERM" ||
    employee.employmentType === "TEMPORARY";
  if (isFixedOrTemp) totalRequired += 1;

  const isDirectHire = !employee.outsourced;
  const isPermanentOrFixed =
    employee.employmentType === "PERMANENT" ||
    employee.employmentType === "FIXED_TERM";
  if (isDirectHire && isPermanentOrFixed) totalRequired += 2;

  if (employee.outsourced === true) totalRequired += 1;

  const probationApp = extras.fields.probationApplicable;
  if (probationApp === "Yes") totalRequired += 1;

  const completedRequired = Math.max(0, totalRequired - missingList.length);
  const percentage =
    totalRequired > 0
      ? Math.round((completedRequired / totalRequired) * 100)
      : 100;

  return {
    totalRequired,
    completedRequired,
    missingList,
    percentage,
  };
}

// ============================================================================
// SECTION STATUS ENGINE
// ============================================================================

/** Calculates the granular state for a section card.
 * Respects the table in docs/EMPLOYEE-CREATE-REDESIGN.md Section 4.
 */
export function sectionStatus(
  sectionDefOrId: FormSectionDef | string,
  data: EmployeeFormData,
  ui: FormUiState
): SectionState {
  const sectionDef =
    typeof sectionDefOrId === "string"
      ? SECTION_BY_ID.get(sectionDefOrId)
      : sectionDefOrId;

  if (!sectionDef) return "not_started";

  const { id } = sectionDef;

  // 1. Locked by permission
  if (ui.lockedSections && ui.lockedSections[id]) {
    return "locked";
  }

  // 2. Unsaved entry active in inline editor card
  if (hasUnsavedEntry(id, ui.entryEditors)) {
    return "needs_attention";
  }

  // 3. Marked "None" / not applicable
  if (sectionDef.hasNoneOption && ui.noneFlags[id]) {
    return "not_applicable";
  }

  const { employee, extras, documents } = data;

  // 4. Missing required-to-create fields AFTER create was attempted
  if (ui.attemptedCreate) {
    const allMissing = requiredToCreate(data);
    const hasMissingInThisSection = allMissing.some(
      (m) => m.sectionId === id
    );
    if (hasMissingInThisSection) {
      return "needs_attention";
    }
  }

  // 5. Evaluate completion rules per Section 4 table
  switch (id) {
    case "identity": {
      const idOk = isFilled(employee.employeeId);
      const firstOk = isFilled(getFieldValue(data, "firstName"));
      const lastOk = isFilled(getFieldValue(data, "lastName"));
      if (idOk && firstOk && lastOk) return "complete";
      if (idOk || firstOk || lastOk) return "in_progress";
      return "not_started";
    }

    case "personal": {
      const natOk = isFilled(extras.fields.nationality);
      const genOk = isFilled(extras.fields.gender);
      const dobOk = isFilled(employee.dateOfBirth);

      // Check dates if filled
      const today = getTodayString();
      const validDob =
        dobOk &&
        employee.dateOfBirth <= today &&
        (!employee.dateOfJoin || employee.dateOfBirth < employee.dateOfJoin);

      if (natOk && genOk && validDob) return "complete";
      if (
        natOk ||
        genOk ||
        dobOk ||
        isFilled(extras.fields.maritalStatus) ||
        isFilled(extras.fields.bloodGroup)
      ) {
        return "in_progress";
      }
      return "not_started";
    }

    case "contact": {
      const presentAddressOk =
        isFilled(extras.fields.present_flat) &&
        isFilled(extras.fields.present_building) &&
        isFilled(extras.fields.present_postal) &&
        isFilled(extras.fields.present_country) &&
        isFilled(extras.fields.present_city) &&
        isFilled(extras.fields.present_mobile);

      const hasEmergency = (extras.lists.emergencyContacts?.length || extras.lists.emergency?.length || 0) > 0;
      const emailOk = isFilled(getFieldValue(data, "workEmail"));

      if (presentAddressOk && hasEmergency && emailOk) return "complete";
      if (
        emailOk ||
        hasEmergency ||
        isFilled(extras.fields.present_mobile) ||
        isFilled(extras.fields.present_city)
      ) {
        return "in_progress";
      }
      return "not_started";
    }

    case "languages": {
      const count = extras.lists.languages?.length || 0;
      if (count > 0) return "complete";
      return "not_started";
    }

    case "additional": {
      if (extras.reviewed?.additional || ui.touched?.additional) {
        return "complete";
      }
      const hasAnyField = Object.entries(extras.fields).some(
        ([k, v]) =>
          [
            "previousNationality",
            "regionOfBirth",
            "firstPointOfEntry",
            "additionalRemarks",
          ].includes(k) && isFilled(v)
      );
      if (hasAnyField) return "complete";
      return "optional";
    }

    case "qualification": {
      const count = extras.lists.qualification?.length || 0;
      if (count > 0) return "complete";
      return "not_started";
    }

    case "experience": {
      const count = extras.lists.experience?.length || 0;
      if (count > 0) return "complete";
      return "not_started";
    }

    case "skills": {
      const count = extras.lists.skills?.length || 0;
      if (count > 0) return "complete";
      return "not_started";
    }

    case "awards": {
      const count = extras.lists.awards?.length || 0;
      if (count > 0) return "complete";
      // Starts in optional default state
      return "optional";
    }

    case "disciplinary": {
      const count = extras.lists.disciplinary?.length || 0;
      if (count > 0) return "complete";
      return "optional";
    }

    case "family": {
      const count = extras.lists.family?.length || 0;
      if (count > 0) return "complete";
      return "not_started";
    }

    case "sponsorship": {
      const count = extras.lists.sponsorship?.length || 0;
      if (count > 0) return "complete";
      return "optional";
    }

    case "religiousLeave": {
      const text = extras.fields.religiousLeaveDetails;
      if (isFilled(text)) return "complete";
      return "optional";
    }

    case "documents": {
      const docsList: StagedOrSavedDocument[] = [
        ...(documents || []).map((d: any) => ({
          id: d.id,
          slotId: d.slotId || d.id,
          stagingId: d.stagingId,
          typeCode: d.typeCode || d.documentType,
          documentType: d.documentType || d.typeCode,
          documentNumber: d.documentNumber,
          issueDate: d.issueDate,
          expiryDate: d.expiryDate,
          placeIssued: d.placeIssued,
          status: d.status,
          isCurrent: d.isCurrent,
        })),
        ...(extras.lists.documents || []).map((d: any) => ({
          id: d.id,
          slotId: d.slotId || d.id,
          stagingId: d.stagingId,
          typeCode: d.typeCode || d.documentType,
          documentType: d.documentType || d.typeCode,
          documentNumber: d.documentNumber,
          issueDate: d.issueDate,
          expiryDate: d.expiryDate,
          placeIssued: d.placeIssued,
          status: d.status,
          isCurrent: d.isCurrent,
        })),
      ];

      if (docsList.length === 0) return "not_started";

      const evaluation = evaluateClientRequirements(docsList);
      if (evaluation.satisfied) return "complete";
      return "in_progress";
    }

    case "benefits": {
      const count = extras.lists.benefits?.length || 0;
      if (count > 0) return "complete";
      return "not_started";
    }

    case "tenancy": {
      const typeOk = isFilled(extras.fields.tenancyType);
      const nameOk = isFilled(extras.fields.tenancyName);
      const startOk = isFilled(extras.fields.tenancyStart);
      const endOk = isFilled(extras.fields.tenancyEnd);
      const addrOk = isFilled(extras.fields.tenancyAddress);

      const datesConsistent =
        startOk && endOk
          ? extras.fields.tenancyEnd >= extras.fields.tenancyStart
          : true;

      if (typeOk && nameOk && startOk && endOk && addrOk && datesConsistent) {
        return "complete";
      }
      if (typeOk || nameOk || startOk || endOk || addrOk) {
        return "in_progress";
      }
      return "not_started";
    }

    case "assets": {
      const hasAnyAsset =
        isFilled(employee.vehicleNumber) ||
        isFilled(extras.fields.plateNumber1) ||
        isFilled(extras.fields.plateNumber2) ||
        isFilled(extras.fields.tagNumber1) ||
        isFilled(extras.fields.tagNumber2) ||
        isFilled(extras.fields.companyAccommodation);

      if (hasAnyAsset) return "complete";
      return "optional";
    }

    case "employment": {
      const joinOk = isFilled(employee.dateOfJoin);
      const typeOk = isFilled(employee.employmentType);
      const statusOk = isFilled(employee.status);
      const compOk = isFilled(employee.companyName);
      const offerOk = isFilled(getFieldValue(data, "offerLetter"));

      const isFixedOrTemp =
        employee.employmentType === "FIXED_TERM" ||
        employee.employmentType === "TEMPORARY";
      const contractEndOk = !isFixedOrTemp || isFilled(employee.contractEndDate);

      const datesConsistent =
        (!employee.contractEndDate ||
          !employee.dateOfJoin ||
          employee.contractEndDate >= employee.dateOfJoin) &&
        (!extras.fields.offerDate ||
          !employee.dateOfJoin ||
          extras.fields.offerDate <= employee.dateOfJoin) &&
        (!extras.fields.confirmationDate ||
          !employee.dateOfJoin ||
          extras.fields.confirmationDate >= employee.dateOfJoin);

      if (
        joinOk &&
        typeOk &&
        statusOk &&
        compOk &&
        offerOk &&
        contractEndOk &&
        datesConsistent
      ) {
        return "complete";
      }
      if (joinOk || typeOk || statusOk || compOk || offerOk) {
        return "in_progress";
      }
      return "not_started";
    }

    case "placement": {
      const buOk = isFilled(employee.businessUnit);
      const posOk = isFilled(employee.position);
      const mgrOk = isFilled(employee.reportingManager);

      const isDirectHire = !employee.outsourced;
      const isPermanentOrFixed =
        employee.employmentType === "PERMANENT" ||
        employee.employmentType === "FIXED_TERM";
      const gradeRequired = isDirectHire && isPermanentOrFixed;
      const gradeOk =
        !gradeRequired ||
        (isFilled(employee.gradeNumber) && isFilled(employee.gradeName));

      if (buOk && posOk && mgrOk && gradeOk) return "complete";
      if (buOk || posOk || mgrOk || isFilled(employee.gradeNumber)) {
        return "in_progress";
      }
      return "not_started";
    }

    case "workSetup": {
      const locOk = isFilled(employee.location);
      const shiftOk = isFilled(employee.shift);
      const arrOk = isFilled(employee.workArrangement);
      const otAnswered = employee.otEligible !== undefined && employee.otEligible !== null;
      const attAnswered = employee.attendanceRequired !== undefined && employee.attendanceRequired !== null;
      const outAnswered = employee.outsourced !== undefined && employee.outsourced !== null;

      const vendorOk = !employee.outsourced || isFilled(employee.outsourceVendor);

      if (
        locOk &&
        shiftOk &&
        arrOk &&
        otAnswered &&
        attAnswered &&
        outAnswered &&
        vendorOk
      ) {
        return "complete";
      }
      if (locOk || shiftOk || arrOk || employee.outsourced) {
        return "in_progress";
      }
      return "not_started";
    }

    case "contractProbation": {
      const probApp = extras.fields.probationApplicable;
      if (probApp === "Yes") {
        const months = Number(extras.fields.probationMonths);
        const monthsOk = months > 0;
        const endOk =
          !extras.fields.probationEndDate ||
          !employee.dateOfJoin ||
          extras.fields.probationEndDate >= employee.dateOfJoin;

        if (monthsOk && endOk) return "complete";
        return "in_progress";
      }
      // If probation is No or untouched, and dates are consistent
      if (probApp === "No") return "complete";
      return "optional";
    }

    case "approvalRights": {
      const count = extras.lists.approvalRights?.length || extras.lists.approval?.length || 0;
      if (count > 0) return "complete";
      return "optional";
    }

    default:
      return "not_started";
  }
}

// ============================================================================
// STEP STATUS ENGINE
// ============================================================================

/** Calculates step-level status, ring percentage, and blocker indicators.
 * Per docs/EMPLOYEE-CREATE-REDESIGN.md Section 3:
 * - ring percentage: (complete + not_applicable sections) / total sections
 *   (optional sections count once touched/completed so a step is not stuck at 0%)
 * - step status:
 *   - "complete" when every required section is Complete or Not applicable
 *   - "needs_attention" if any section in the step has "needs_attention"
 *   - "in_progress" if any section is in_progress or complete
 *   - "not_started" otherwise
 */
export function stepStatus(
  stepDefOrId: FormStepDef | number,
  data: EmployeeFormData,
  ui: FormUiState
): StepProgressResult {
  const step =
    typeof stepDefOrId === "number"
      ? STEP_BY_ID.get(stepDefOrId)
      : stepDefOrId;

  if (!step) {
    return {
      stepId: 0,
      status: "not_started",
      percent: 0,
      completedSections: 0,
      totalSections: 0,
      missingRequiredCount: 0,
      hasBlocker: false,
    };
  }

  const sectionStates = step.sections.map((sec) => ({
    sec,
    state: sectionStatus(sec, data, ui),
  }));

  const allMissing = requiredToCreate(data);
  const stepMissing = allMissing.filter((m) => m.stepId === step.id);

  let completedOrNa = 0;
  let hasNeedsAttention = false;
  let hasInProgress = false;

  for (const { sec, state } of sectionStates) {
    if (state === "complete" || state === "not_applicable") {
      completedOrNa++;
    }
    if (state === "needs_attention") {
      hasNeedsAttention = true;
    }
    if (state === "in_progress" || state === "complete") {
      hasInProgress = true;
    }
  }

  const totalSections = step.sections.length;
  const percent = totalSections > 0 ? Math.round((completedOrNa / totalSections) * 100) : 0;

  // Check if all required sections of this step are satisfied
  const requiredSections = step.sections.filter(
    (s) => s.requiredToCreate.length > 0
  );
  const allRequiredCompleteOrNa = requiredSections.every((s) => {
    const st = sectionStatus(s, data, ui);
    return st === "complete" || st === "not_applicable";
  });

  let status: StepState = "not_started";
  if (hasNeedsAttention) {
    status = "needs_attention";
  } else if (
    allRequiredCompleteOrNa &&
    (requiredSections.length > 0 || completedOrNa === totalSections)
  ) {
    status = "complete";
  } else if (hasInProgress || completedOrNa > 0) {
    status = "in_progress";
  }

  return {
    stepId: step.id,
    status,
    percent,
    completedSections: completedOrNa,
    totalSections,
    missingRequiredCount: stepMissing.length,
    hasBlocker: hasNeedsAttention || stepMissing.length > 0,
  };
}

// ============================================================================
// PROFILE COMPLETENESS CALCULATOR
// ============================================================================

export const LEGACY_SECTION_CODES = [
  "overview",
  "personal",
  "contact",
  "assign",
  "family",
  "documents",
  "benefits",
  "qualification",
  "experience",
  "skills",
  "approval",
  "additional",
  "awards",
  "disciplinary",
  "sponsorship",
  "languages",
  "tenancy",
  "religiousLeave",
] as const;

export interface CompletenessResult {
  completedCount: number;
  totalCount: number;
  percentage: number;
  cardCompletedCount: number;
  cardTotalCount: number;
  cardPercentage: number;
  sectionStates: Record<string, SectionState>;
  legacyStates: Record<string, SectionState>;
}

/** Calculates global profile completeness across all 18 legacy sections.
 * Per docs/EMPLOYEE-CREATE-REDESIGN.md Section 3:
 * "A separate 'Profile completeness' bar counts all 18 sections."
 */
export function completeness(
  data: EmployeeFormData,
  ui?: Partial<FormUiState>
): CompletenessResult {
  const fullUi: FormUiState = {
    activeStep: 1,
    activeSection: "identity",
    attemptedCreate: false,
    entryEditors: {},
    noneFlags: {},
    touched: {},
    ...ui,
  };

  const cardStates: Record<string, SectionState> = {};
  for (const section of ALL_SECTIONS) {
    cardStates[section.id] = sectionStatus(section, data, fullUi);
  }

  const legacyStates: Record<string, SectionState> = {};
  let completedCount = 0;

  for (const code of LEGACY_SECTION_CODES) {
    let isCodeComplete = false;
    let isCodeNa = false;

    if (code === "overview") {
      const idSt = cardStates["identity"];
      const empSt = cardStates["employment"];
      isCodeComplete =
        (idSt === "complete" || idSt === "not_applicable") &&
        (empSt === "complete" || empSt === "not_applicable");
      legacyStates[code] = isCodeComplete
        ? "complete"
        : idSt === "in_progress" || empSt === "in_progress"
        ? "in_progress"
        : "not_started";
    } else if (code === "assign") {
      const pSt = cardStates["placement"];
      const wSt = cardStates["workSetup"];
      const cSt = cardStates["contractProbation"];
      isCodeComplete =
        (pSt === "complete" || pSt === "not_applicable") &&
        (wSt === "complete" || wSt === "not_applicable") &&
        (cSt === "complete" || cSt === "not_applicable" || cSt === "optional");
      legacyStates[code] = isCodeComplete ? "complete" : "in_progress";
    } else if (code === "approval") {
      const st = cardStates["approvalRights"];
      isCodeComplete = st === "complete" || st === "not_applicable";
      isCodeNa = st === "not_applicable";
      legacyStates[code] = st;
    } else {
      const st = cardStates[code] || "not_started";
      isCodeComplete = st === "complete" || st === "not_applicable";
      isCodeNa = st === "not_applicable";
      legacyStates[code] = st;
    }

    if (isCodeComplete || isCodeNa) {
      completedCount++;
    }
  }

  let cardCompletedCount = 0;
  for (const st of Object.values(cardStates)) {
    if (st === "complete" || st === "not_applicable") {
      cardCompletedCount++;
    }
  }
  const cardTotalCount = ALL_SECTIONS.length;

  const totalCount = LEGACY_SECTION_CODES.length; // 18
  const percentage =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return {
    completedCount,
    totalCount,
    percentage,
    cardCompletedCount,
    cardTotalCount,
    cardPercentage:
      cardTotalCount > 0
        ? Math.round((cardCompletedCount / cardTotalCount) * 100)
        : 0,
    sectionStates: cardStates,
    legacyStates,
  };
}