/**
 * Client-side mirrors of oms-backend/src/modules/intake/intake.validation.ts (23 Dec FB1 rules).
 * Used for immediate inline feedback before clicking Submit.
 */

export function isValidEmiratesId(value: string | null | undefined): boolean {
  if (!value) return false;
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 15 || !digits.startsWith("784")) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(digits[14 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export function isValidEmail(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function calculateAgeYears(dobIso: string, now: Date = new Date()): number | null {
  if (!dobIso) return null;
  const d = new Date(dobIso);
  if (Number.isNaN(d.getTime())) return null;
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  const m = now.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) age--;
  return age;
}

export interface VendorValidationResult {
  errors: Record<string, string>;
  warnings: Record<string, string>;
  missing: Array<{ step: number; field: string; label: string }>;
}

/**
 * Validates the 6-step vendor form against EMPLOYEE-INTAKE-21-DEC.md section 0b (I19–I24).
 */
export function validateVendorForm(
  form: Record<string, string | boolean>,
  now: Date = new Date(),
): VendorValidationResult {
  const errors: Record<string, string> = {};
  const warnings: Record<string, string> = {};
  const missing: Array<{ step: number; field: string; label: string }> = [];

  const str = (key: string) => String(form[key] ?? "").trim();

  const req = (step: number, field: string, label: string) => {
    if (!str(field)) {
      errors[field] = `${label} is required.`;
      missing.push({ step, field, label });
    }
  };

  // Step 1: Personal
  req(1, "title_code", "Salutation");
  req(1, "first_name", "First name");
  req(1, "last_name", "Last name");
  req(1, "gender", "Gender");
  req(1, "date_of_birth", "Date of birth");
  req(1, "nationality_code", "Nationality");
  req(1, "marital_status", "Marital status");
  req(1, "religion_code", "Religion");
  if (str("religion_code").toUpperCase() === "OTHER") {
    req(1, "religion_other", "Religion (please specify)");
  }

  let dobDate: Date | null = null;
  if (str("date_of_birth")) {
    const d = new Date(str("date_of_birth"));
    const age = calculateAgeYears(str("date_of_birth"), now);
    if (age === null || Number.isNaN(d.getTime())) {
      errors.date_of_birth = "Enter a valid date of birth.";
    } else {
      dobDate = d;
      if (age < 18 || age > 70) {
        errors.date_of_birth = "Age must be between 18 and 70.";
      }
    }
  }

  // Step 2: Work at DIEZ
  req(2, "location_type", "Onshore or offshore");
  req(2, "deployment_date", "Date of joining");
  req(2, "business_unit_text", "Business unit");
  req(2, "department_text", "Department");
  req(2, "job_title_vendor", "Position");

  if (str("deployment_date")) {
    const join = new Date(str("deployment_date"));
    if (Number.isNaN(join.getTime())) {
      errors.deployment_date = "Enter a valid joining date.";
    } else if (join.getTime() > now.getTime()) {
      errors.deployment_date = "Date of joining cannot be in the future.";
    }
    if (str("contract_end_date")) {
      const end = new Date(str("contract_end_date"));
      if (!Number.isNaN(end.getTime()) && end.getTime() <= join.getTime()) {
        errors.contract_end_date = "Contract end date must be after joining date.";
      }
    }
  }
  if (str("work_email") && !isValidEmail(str("work_email"))) {
    errors.work_email = "Enter a valid work email address.";
  }

  // Step 3: Contact and education
  req(3, "personal_email", "Personal email");
  if (str("personal_email") && !isValidEmail(str("personal_email"))) {
    errors.personal_email = "Enter a valid personal email address.";
  }
  req(3, "emergency_name", "Emergency contact name");
  req(3, "emergency_relation", "Emergency contact relation");
  req(3, "emergency_mobile", "Emergency contact mobile");
  req(3, "education_level", "Highest qualification");
  if (/(BACHELOR|MASTER|PHD|DOCTOR|DEGREE)/.test(str("education_level").toUpperCase())) {
    req(3, "university_name", "University name");
  }
  req(3, "education_completion_date", "Education completion date");
  if (str("education_completion_date")) {
    const edDate = new Date(str("education_completion_date"));
    if (Number.isNaN(edDate.getTime())) {
      errors.education_completion_date = "Enter a valid date.";
    } else {
      if (edDate.getTime() > now.getTime()) {
        errors.education_completion_date = "Completion date cannot be in the future.";
      }
      if (dobDate) {
        const minEd = new Date(Date.UTC(dobDate.getUTCFullYear() + 15, dobDate.getUTCMonth(), dobDate.getUTCDate()));
        if (edDate.getTime() < minEd.getTime()) {
          errors.education_completion_date = "Must be at least 15 years after date of birth.";
        }
      }
    }
  }

  // Step 4: IDs
  req(4, "passport_number", "Passport number");
  if (str("passport_expiry") && new Date(str("passport_expiry")).getTime() < now.getTime()) {
    warnings.passport_expiry = "This passport appears to be expired.";
  }

  const isOffshore = str("location_type").toUpperCase() === "OFFSHORE";
  const isUae = ["AE", "ARE", "UAE"].includes(str("nationality_code").toUpperCase());

  if (!isOffshore) {
    req(4, "eid_number", "Emirates ID number");
    if (str("eid_number") && !isValidEmiratesId(str("eid_number"))) {
      errors.eid_number = "Enter a valid 15-digit Emirates ID starting with 784.";
    }
    if (str("eid_expiry") && new Date(str("eid_expiry")).getTime() < now.getTime()) {
      warnings.eid_expiry = "This Emirates ID appears to be expired.";
    }
    if (!isUae) {
      req(4, "visa_number", "Residency visa number");
      if (str("visa_expiry") && new Date(str("visa_expiry")).getTime() < now.getTime()) {
        warnings.visa_expiry = "This residency visa appears to be expired.";
      }
    }
  } else {
    req(4, "national_id_number", "National ID number");
    if (str("national_id_expiry") && new Date(str("national_id_expiry")).getTime() < now.getTime()) {
      warnings.national_id_expiry = "This national ID appears to be expired.";
    }
  }

  return { errors, warnings, missing };
}
