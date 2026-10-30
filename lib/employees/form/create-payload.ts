
import type {
  EmployeeFormData,
} from "@/lib/employees/form/types";

import {
  em4RowsKey,
} from "@/components/oms/employees/shell/EmployeeRepeatableEditor";

type Row = Record<string, string>;

const text = (value: unknown): string =>
  typeof value === "string"
    ? value.trim()
    : "";

const optional = (value: unknown) =>
  text(value) || null;

const yes = (value: unknown): boolean =>
  value === true ||
  value === "true" ||
  value === "Yes";

const nullableYes = (
  value: unknown
): boolean | null =>
  value === "" ||
  value === null ||
  value === undefined
    ? null
    : yes(value);

function required(
  value: unknown,
  label: string
): string {
  const result = text(value);

  if (!result) {
    throw new Error(`${label} is required.`);
  }

  return result;
}

function integer(
  value: unknown,
  label: string,
  min: number,
  max: number
): number {
  const raw = text(value);
  const parsed = Number(raw);

  if (
    !raw ||
    !Number.isInteger(parsed) ||
    parsed < min ||
    parsed > max
  ) {
    throw new Error(
      `${label} must be between ${min} and ${max}.`
    );
  }

  return parsed;
}

function nullableInteger(
  value: unknown,
  label: string,
  min: number,
  max: number
): number | null {
  return text(value)
    ? integer(value, label, min, max)
    : null;
}

function readRows(
  fields: Record<string, string>,
  sectionId: string
): Row[] {
  const raw = fields[
    em4RowsKey(sectionId)
  ];

  if (!raw) return [];

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(
      `Invalid data in ${sectionId}.`
    );
  }

  if (
    !Array.isArray(parsed) ||
    parsed.length > 50 ||
    !parsed.every(
      (item) =>
        item &&
        typeof item === "object" &&
        !Array.isArray(item)
    )
  ) {
    throw new Error(
      `${sectionId} must contain at most 50 valid records.`
    );
  }

  return parsed as Row[];
}

export function buildEmployeeCreatePayload(
  data: EmployeeFormData
): Record<string, unknown> {
  const e = data.employee;
  const f = data.extras.fields;

  const employeeCode = required(
    e.employeeId,
    "Employee ID"
  );

  const firstName = required(
    f.firstName,
    "First name"
  );

  const lastName = required(
    f.lastName,
    "Last name"
  );

  const joiningDate = required(
    e.dateOfJoin,
    "Joining date"
  );

  const dateOfBirth = required(
    e.dateOfBirth,
    "Date of birth"
  );

  const nationality = required(
    f.nationality,
    "Nationality"
  );

  const gender = required(
    f.gender,
    "Gender"
  );

  const offerLetterReference = required(
    f.offerLetter,
    "Offer letter reference"
  );

  const orgUnitId = required(
    f.orgUnitId || f.orgUnit || e.businessUnit,
    "Organization unit"
  );

  const employmentType = required(
    e.employmentType,
    "Employment type"
  );

  if (dateOfBirth >= joiningDate) {
    throw new Error(
      "Date of birth must be before joining date."
    );
  }

  const outsourced = Boolean(e.outsourced);

  if (
    outsourced &&
    !text(f.vendorId || e.outsourceVendor)
  ) {
    throw new Error(
      "Vendor is required for an outsourced employee."
    );
  }

  if (
    !outsourced &&
    ["PERMANENT", "FIXED_TERM"].includes(
      employmentType
    ) &&
    !text(f.gradeId || e.gradeNumber || e.gradeName)
  ) {
    throw new Error(
      "Grade is required for permanent or fixed-term direct employees."
    );
  }

  if (
    ["FIXED_TERM", "TEMPORARY"].includes(
      employmentType
    ) &&
    !text(e.contractEndDate)
  ) {
    throw new Error(
      "Contract end date is required."
    );
  }

  if (
    e.contractEndDate &&
    e.contractEndDate < joiningDate
  ) {
    throw new Error(
      "Contract end date cannot be before joining date."
    );
  }

  const sameAsPresent = yes(
    f.sameAsPresent
  );

  function address(
    prefix: "present" | "permanent"
  ) {
    return {
      flatNumber: optional(
        f[`${prefix}FlatNumber`]
      ),
      buildingName: optional(
        f[`${prefix}BuildingName`]
      ),
      streetName: optional(
        f[`${prefix}StreetName`]
      ),
      poBox: optional(
        f[`${prefix}PoBox`]
      ),
      postalCode: optional(
        f[`${prefix}PostalCode`]
      ),
      country:
        optional(f[`${prefix}Country`]) || "United Arab Emirates",
      city:
        optional(f[`${prefix}City`]) || "Dubai",
      fullAddress: optional(
        f[`${prefix}FullAddress`]
      ),
      emailAddress: null,
      residencePhone: null,
      mobileNumber: null,
      websiteUrl: null,
      socialProfileUrl: null,
    };
  }

  const presentAddress = address(
    "present"
  );

  const permanentAddress = sameAsPresent
    ? null
    : address("permanent");

  const emergencyContacts = readRows(
    f,
    "contact"
  ).map((row, index) => ({
    contactName: required(
      row.contactName,
      `Emergency contact ${index + 1} name`
    ),
    relationship: required(
      row.relationship,
      `Emergency contact ${index + 1} relationship`
    ),
    mobileNumber: required(
      row.mobileNumber,
      `Emergency contact ${index + 1} mobile`
    ),
    phoneNumber: optional(
      row.phoneNumber
    ),
    emailAddress: optional(
      row.emailAddress
    ),
    contactPriority: index + 1,
    isPrimary: index === 0,
    remarks: optional(row.remarks),
  }));

  const languages = readRows(
    f,
    "languages"
  ).map((row, index) => ({
    language: required(
      row.language,
      `Language ${index + 1}`
    ),
    read: yes(row.read),
    write: yes(row.write),
    speak: yes(row.speak),
    active: true,
  }));

  const qualifications = readRows(
    f,
    "qualification"
  ).map((row, index) => ({
    qualification: required(
      row.qualification,
      `Qualification ${index + 1}`
    ),
    university: required(
      row.university,
      `Qualification ${index + 1} institute`
    ),
    specialization: optional(
      row.specialization
    ),
    thesis: null,
    description: null,
    country: required(
      row.country,
      `Qualification ${index + 1} country`
    ),
    city: required(
      row.city,
      `Qualification ${index + 1} city`
    ),
    month: nullableInteger(
      row.month,
      "Qualification month",
      1,
      12
    ),
    year: integer(
      row.year,
      "Qualification year",
      1900,
      9999
    ),
    marks: optional(row.marks),
    attested: nullableYes(
      row.attested
    ),
    attestedDetail: null,
    active: true,
  }));

  const experience = readRows(
    f,
    "experience"
  ).map((row, index) => {
    const startDate = required(
      row.startDate,
      `Experience ${index + 1} start date`
    );

    const endDate = required(
      row.endDate,
      `Experience ${index + 1} end date`
    );

    if (endDate < startDate) {
      throw new Error(
        `Experience ${index + 1}: end date cannot precede start date.`
      );
    }

    return {
      employer: required(
        row.employer,
        `Experience ${index + 1} employer`
      ),
      designation: required(
        row.designation,
        `Experience ${index + 1} designation`
      ),
      country: required(
        row.country,
        `Experience ${index + 1} country`
      ),
      location: required(
        row.location,
        `Experience ${index + 1} location`
      ),
      startDate,
      endDate,
      contactPerson: optional(
        row.contactPerson
      ),
      contactDetails: null,
      jobProfile: optional(
        row.jobProfile
      ),
      responsibility: optional(
        row.responsibility
      ),
      active: true,
    };
  });

  const skills = readRows(
    f,
    "skills"
  ).map((row, index) => ({
    category: required(
      row.category,
      `Skill ${index + 1} category`
    ),
    description: optional(
      row.description
    ),
    rating: nullableInteger(
      row.rating,
      "Skill rating",
      1,
      5
    ),
    remarks: text(row.remarks),
    active: true,
  }));

  return {
    employeeCode,
    offerLetterReference,
    firstName,
    middleName: optional(
      f.middleName
    ),
    lastName,

    joiningDate,
    dateOfBirth,
    nationality,
    gender,

    employmentType,
    employmentStatus: e.status,

    orgUnitId,
    isInternational: yes(
      f.isInternational
    ),

    designationId: optional(
      f.designationId
    ),
    gradeId: optional(
      f.gradeId
    ),

    isOutsourced: outsourced,
    vendorId: outsourced
      ? optional(f.vendorId)
      : null,

    workArrangement:
      e.workArrangement || null,

    contractEndDate: optional(
      e.contractEndDate
    ),

    presentAddress,
    sameAsPresent,
    permanentAddress,

    contact: {
      workEmail: optional(
        f.workEmail
      ),
      personalEmail: optional(
        f.personalEmail
      ),
      mobileNumber: optional(
        e.phone
      ),
      alternateMobile: optional(
        f.alternateMobile
      ),
      residencePhone: optional(
        f.residencePhone
      ),
      websiteUrl: null,
      professionalProfileUrl: null,
    },

    emergencyContacts,
    languages,
    qualifications,
    experience,
    skills,
    family: readRows(f, "family").map(
      (row, index) => ({
        name: required(
          row.name,
          `Family member ${index + 1} name`
        ),
        relation: required(
          row.relation,
          `Family member ${index + 1} relationship`
        ),
        gender: required(
          row.gender,
          `Family member ${index + 1} gender`
        ),
        nationality: required(
          row.nationality,
          `Family member ${index + 1} nationality`
        ),
        titleCode: null,
        dob: optional(row.dob),
        placeOfBirth: optional(
          row.placeOfBirth
        ),
        residencePhone: null,
        mobileNumber: optional(
          row.mobileNumber
        ),
        emailAddress: optional(
          row.emailAddress
        ),
        working: nullableYes(
          row.working
        ),
        airTicket: nullableYes(
          row.airTicket
        ),
        insurance: nullableYes(
          row.insurance
        ),
        otherEligibility: null,
        active: true,
      })
    ),
  };
}
