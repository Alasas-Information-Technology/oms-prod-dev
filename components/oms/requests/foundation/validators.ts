/**
 * Resource Request Plain-Language Validators
 * 
 * Enforces business constraints and returns friendly, helpful plain-language
 * error sentences (no error codes) per accessibility and UX guidelines.
 */

import {
  Position,
  RequestLine,
  RoleDetails,
} from "./requisition.types";
import { calculatePerPersonCost } from "./cost-helpers";

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  errorList: string[];
}

/**
 * Validates common role details across the request.
 * - Job title required
 * - Category required
 * - Role type required
 * - Experience level required
 * - At least 3 key skills required
 */
export function validateRoleDetails(roleDetails?: RoleDetails | null): ValidationResult {
  const errors: Record<string, string> = {};

  if (!roleDetails) {
    return {
      isValid: false,
      errors: { form: "Please enter the role details to continue." },
      errorList: ["Please enter the role details to continue."],
    };
  }

  if (!roleDetails.jobTitle || roleDetails.jobTitle.trim() === "") {
    errors.jobTitle = "Please select or enter a position title.";
  }

  if (!roleDetails.category || roleDetails.category.trim() === "") {
    errors.category = "Please choose a category for this role.";
  }

  if (!roleDetails.roleType || roleDetails.roleType.trim() === "") {
    errors.roleType = "Please select the engagement role type.";
  }

  if (!roleDetails.experienceLevel || roleDetails.experienceLevel.trim() === "") {
    errors.experienceLevel = "Please specify the required experience level.";
  }

  const cleanSkills = (roleDetails.keySkills || [])
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (cleanSkills.length < 3) {
    errors.keySkills = "Please add at least 3 key skills required for this role.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    errorList: Object.values(errors),
  };
}

/**
 * Validates a single commercial request line.
 * - Location, department, duration (1-36 months), expected start date
 * - People count (1-50), estimated monthly rate (> 0), budget line
 * - Justification (1-500 characters)
 */
export function validateLine(line?: RequestLine | null): ValidationResult {
  const errors: Record<string, string> = {};

  if (!line) {
    return {
      isValid: false,
      errors: { line: "Line information is missing." },
      errorList: ["Line information is missing."],
    };
  }

  // Assignment Validation
  if (!line.assignment?.location || line.assignment.location.trim() === "") {
    errors.location = "Please choose a primary work location.";
  }

  if (
    !line.assignment?.departmentOrgUnitId ||
    line.assignment.departmentOrgUnitId.trim() === ""
  ) {
    errors.departmentOrgUnitId = "Please select the department for this position.";
  }

  const duration = line.assignment?.durationMonths;
  if (!duration || isNaN(duration) || duration < 1 || duration > 36) {
    errors.durationMonths = "Please enter an engagement duration between 1 and 36 months.";
  }

  if (!line.assignment?.expectedStartDate || line.assignment.expectedStartDate.trim() === "") {
    errors.expectedStartDate = "Please select a valid expected start date.";
  }

  // Commercials Validation
  if (!line.commercials?.engagementModelId || line.commercials.engagementModelId.trim() === "") {
    errors.engagementModelId = "Please choose a mode of deployment.";
  }

  const people = line.commercials?.numberOfPeople;
  if (!people || isNaN(people) || people < 1 || people > 50) {
    errors.numberOfPeople = "Please enter the number of people between 1 and 50.";
  }

  const rate = line.commercials?.estimatedMonthlyRate;
  if (rate === undefined || isNaN(rate) || rate <= 0) {
    errors.estimatedMonthlyRate = "Please enter an estimated monthly rate greater than 0 AED.";
  }

  if (!line.commercials?.budgetLineId || line.commercials.budgetLineId.trim() === "") {
    errors.budgetLineId = "Please choose a budget line to fund this position.";
  }

  // Justification Validation
  const just = line.justification;
  if (!just || just.trim() === "") {
    errors.justification = "Please provide a brief justification for this requirement.";
  } else if (just.length > 500) {
    errors.justification = "Please shorten your justification to under 500 characters.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    errorList: Object.values(errors),
  };
}

/**
 * Validates a specific Position item created under an approved line.
 * - Details (workLocation, start/end dates, valid salary band)
 * - Funding adds up to the position's cost over its duration
 * - Required attachments present if named candidate or mandatory specs
 */
export function validatePosition(
  position?: Position | null,
  durationMonths: number = 12,
  monthlyRate: number = 22000
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!position) {
    return {
      isValid: false,
      errors: { position: "Position data is missing." },
      errorList: ["Position data is missing."],
    };
  }

  const posNo = position.positionNo || 1;

  // Details
  if (!position.details?.workLocation || position.details.workLocation.trim() === "") {
    errors.workLocation = `Please specify the work location for position #${posNo}.`;
  }

  if (!position.details?.start || !position.details?.end) {
    errors.dates = `Please set valid start and end dates for position #${posNo}.`;
  }

  const salaryMin = position.details?.salaryMin ?? 0;
  const salaryMax = position.details?.salaryMax ?? 0;
  if (salaryMin <= 0 || salaryMax < salaryMin) {
    errors.salary = `Please ensure the salary band minimum is greater than 0 and the maximum is at least equal to minimum.`;
  }

  // Named Candidate checks
  if (position.details?.candidateRoute === "NAMED_CANDIDATE") {
    if (
      !position.details.namedCandidate?.name ||
      position.details.namedCandidate.name.trim() === ""
    ) {
      errors.namedCandidate = `Please provide the candidate's full name for position #${posNo}.`;
    }

    if (!position.attachments || position.attachments.length === 0) {
      errors.attachments = `Please attach at least one verification document (Passport, CV or ID) for position #${posNo}.`;
    }
  }

  // Funding Mathematics
  const expectedTotalCost = calculatePerPersonCost(monthlyRate, durationMonths);
  const totalAllocated = (position.roleFunding?.allocations || []).reduce(
    (sum, a) => sum + (a.amount || 0),
    0
  );

  if (totalAllocated !== expectedTotalCost) {
    errors.funding = `Funding allocations must add up to the total position commitment of AED ${expectedTotalCost.toLocaleString(
      "en-US"
    )} (currently allocated: AED ${totalAllocated.toLocaleString("en-US")}).`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    errorList: Object.values(errors),
  };
}
