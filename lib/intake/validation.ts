/**
 * Client-side mirrors of oms-backend/src/modules/intake/intake.validation.ts
 * so vendors get immediate inline feedback before clicking Submit.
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

export function isValidUaeMobile(value: string | null | undefined): boolean {
  if (!value) return false;
  const digits = value.replace(/\D/g, "");
  return (
    /^9715\d{8}$/.test(digits) ||
    /^05\d{8}$/.test(digits) ||
    /^5\d{8}$/.test(digits)
  );
}

export function isValidEmail(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function calculateAgeYears(dobIso: string, now: Date = new Date()): number | null {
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
  req(1, "place_of_birth", "Place of birth");
  req(1, "country_of_birth_code", "Country of birth");
  req(1, "father_name", "Father's name");
  req(1, "mother_name", "Mother's name");

  if (str("date_of_birth")) {
    const age = calculateAgeYears(str("date_of_birth"), now);
    if (age === null) {
      errors.date_of_birth = "Enter a valid date of birth.";
    } else if (age < 18 || age > 70) {
      errors.date_of_birth = "Age must be between 18 and 70.";
    }
  }

  if (str("marital_status").toUpperCase() === "MARRIED") {
    req(1, "marriage_date", "Marriage date");
  }

  // Step 2: Contact & Emergency
  req(2, "mobile", "Mobile number");
  req(2, "personal_email", "Personal email");
  req(2, "emergency_name", "UAE emergency contact name");
  req(2, "emergency_relation", "UAE emergency relation");
  req(2, "emergency_mobile", "UAE emergency mobile");
  req(2, "emergency_emirate", "UAE emergency emirate");
  req(2, "home_emergency_name", "Home-country emergency name");
  req(2, "home_emergency_relation", "Home-country emergency relation");
  req(2, "home_emergency_mobile", "Home-country emergency mobile");

  if (str("personal_email") && !isValidEmail(str("personal_email"))) {
    errors.personal_email = "Enter a valid personal email address.";
  }
  if (str("work_email") && !isValidEmail(str("work_email"))) {
    errors.work_email = "Enter a valid work email address.";
  }
  if (str("mobile") && !isValidUaeMobile(str("mobile"))) {
    errors.mobile = "Enter a valid UAE mobile (e.g. 971501234567 or 0501234567).";
  }
  if (str("emergency_mobile") && !isValidUaeMobile(str("emergency_mobile"))) {
    errors.emergency_mobile = "Enter a valid UAE mobile (e.g. 971501234567 or 0501234567).";
  }

  // Step 3: Relative in DIEZ
  if (Boolean(form.has_relative_in_diez)) {
    req(3, "relative_name", "Relative name");
    req(3, "relative_relation", "Relative relation");
  }

  // Step 4: Education
  req(4, "education_level", "Highest qualification");
  if (/(BACHELOR|MASTER|PHD|DOCTOR|DEGREE)/.test(str("education_level").toUpperCase())) {
    req(4, "university_name", "University name");
    req(4, "country_of_education_code", "Country of education");
  }

  // Step 5: Work at DIEZ
  req(5, "vendor_staff_no", "Vendor staff number");
  req(5, "deployment_date", "Date of joining");
  req(5, "business_unit_text", "Business unit");
  req(5, "department_text", "Department");
  req(5, "job_title_vendor", "Position");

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

  // Step 6: IDs
  req(6, "eid_number", "Emirates ID number");
  if (str("eid_number") && !isValidEmiratesId(str("eid_number"))) {
    errors.eid_number = "Enter a valid 15-digit Emirates ID starting with 784.";
  }
  req(6, "eid_expiry", "Emirates ID expiry");
  if (str("eid_expiry") && new Date(str("eid_expiry")).getTime() < now.getTime()) {
    warnings.eid_expiry = "This Emirates ID appears to be expired.";
  }

  req(6, "passport_number", "Passport number");
  req(6, "passport_country_code", "Passport issuing country");
  req(6, "passport_expiry", "Passport expiry");
  if (str("passport_expiry") && new Date(str("passport_expiry")).getTime() < now.getTime()) {
    warnings.passport_expiry = "This passport appears to be expired.";
  }

  const isUae = ["AE", "ARE", "UAE"].includes(str("nationality_code").toUpperCase());
  if (!isUae) {
    req(6, "visa_number", "Residency visa number");
    req(6, "visa_expiry", "Residency visa expiry");
    if (str("visa_expiry") && new Date(str("visa_expiry")).getTime() < now.getTime()) {
      warnings.visa_expiry = "This residency visa appears to be expired.";
    }
  }

  // Step 7: Declaration
  if (!form.declaration_signed || !str("declaration_date")) {
    errors.declaration_signed = "Confirm the signed form and enter the date signed.";
    missing.push({ step: 7, field: "declaration_signed", label: "Signed form confirmation & date" });
  }

  return { errors, warnings, missing };
}
