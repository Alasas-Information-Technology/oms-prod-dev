
export type TabId =
  | "overview"
  | "personal"
  | "contact"
  | "assign"
  | "family"
  | "documents"
  | "benefits"
  | "qualification"
  | "experience"
  | "skills"
  | "approval"
  | "additional"
  | "awards"
  | "disciplinary"
  | "sponsorship"
  | "languages"
  | "tenancy"
  | "religiousLeave"
  | "history";

export type FieldType =
  | "text"
  | "date"
  | "email"
  | "tel"
  | "textarea"
  | "select"
  | "number";

export interface FieldSpec {
  key: string;
  label: string;
  required?: boolean;
  type?: FieldType;
  options?: string[];
  wide?: boolean;
  hint?: string;
}

export const TABS: Array<{
  id: TabId;
  title: string;
}> = [
  { id: "overview", title: "Overview" },
  { id: "personal", title: "Personal" },
  { id: "contact", title: "Contact" },
  { id: "assign", title: "Assign" },
  { id: "family", title: "Family" },
  { id: "documents", title: "Documents" },
  { id: "benefits", title: "Benefits" },
  { id: "qualification", title: "Qualification" },
  { id: "experience", title: "Experience" },
  { id: "skills", title: "Skills" },
  { id: "approval", title: "Approval" },
  { id: "additional", title: "Add Info" },
  { id: "awards", title: "Awards" },
  { id: "disciplinary", title: "Disciplinary" },
  { id: "sponsorship", title: "Family Sponsorship" },
  { id: "languages", title: "Languages Known" },
  { id: "tenancy", title: "Tenancy Contract" },
  { id: "religiousLeave", title: "Religious Leave" },
  { id: "history", title: "History" },
];

const yesNo = ["Yes", "No"];

const genders = [
  "Male",
  "Female",
  "Other",
  "Prefer not to say",
];

const relations = [
  "Father",
  "Mother",
  "Spouse",
  "Son",
  "Daughter",
  "Brother",
  "Sister",
  "Guardian",
  "Other",
];

const titles = ["Mr", "Mrs", "Ms", "Dr"];

const select = (
  key: string,
  label: string,
  options: string[],
  required = false
): FieldSpec => ({
  key,
  label,
  type: "select",
  options,
  required,
});

const date = (
  key: string,
  label: string,
  required = false
): FieldSpec => ({
  key,
  label,
  type: "date",
  required,
});

const field = (
  key: string,
  label: string,
  required = false
): FieldSpec => ({
  key,
  label,
  required,
});

const note = (
  key: string,
  label: string,
  required = false
): FieldSpec => ({
  key,
  label,
  required,
  type: "textarea",
  wide: true,
});

// ========================================
// ASSIGN — FOUR GROUPS INSIDE SAME FORM
// ========================================

export const ASSIGN_GROUPS: {
  title: string;
  description: string;
  fields: FieldSpec[];
}[] = [
  {
    title: "Organization & Designation",
    description:
      "Employment hierarchy, job title, grade and reporting lines",
    fields: [
      field(
        "companyName",
        "Legal Employer / Organization",
        true
      ),
      field("businessUnit", "Business Unit", true),
      field("department", "Main Department", true),
      field("section", "Sub Department / Section", true),
      field("assignmentCategory", "Employee Category", true),
      field("position", "Designation / Job Title", true),
      field("gradeNumber", "Grade Code"),
      field("gradeName", "Grade Name"),
      field("reportingManager", "Reporting Manager", true),
      select(
        "assignmentApprovalRole",
        "Legacy Approval Role (reference only)",
        ["HR", "MD", "HOD", "FIN", "GM", "NONE"],
        true
      ),
      field("plantAdmin", "Plant Admin"),
      field("plantManager", "Plant Manager"),
      field("branchHead", "Branch Head"),
    ],
  },
  {
    title: "Work Location & Office",
    description:
      "Location, office facilities and official contact",
    fields: [
      field("location", "Work Location", true),
      field("siteCode", "Site / Plant Code"),
      field("costCenter", "Cost Center"),
      field("officeExtension", "Office Extension"),
      field("roomNumber", "Room Number"),
      {
        ...field("email", "Official Work Email", true),
        type: "email",
      },
      select(
        "workArrangement",
        "Work Arrangement",
        ["ONSITE", "HYBRID", "REMOTE"],
        true
      ),
      field("vehicleNumber", "Vehicle Number"),
    ],
  },
  {
    title: "Shift, Attendance & Entitlements",
    description:
      "Shift allocation, overtime and outsourced employee settings",
    fields: [
      field("shift", "Assigned Shift", true),
      select(
        "otEligible",
        "Overtime Eligible",
        yesNo,
        true
      ),
      select(
        "fullTimeAvailability",
        "Full-Time Availability",
        yesNo,
        true
      ),
      select(
        "attendanceRequired",
        "Attendance Tracking Required",
        yesNo,
        true
      ),
      select(
        "outsourced",
        "Outsourced Employee",
        yesNo,
        true
      ),
      select(
        "accommodationProvided",
        "Company Accommodation",
        yesNo
      ),
      select(
        "systemAccessEnabled",
        "Portal Access Requested (demo)",
        yesNo
      ),
    ],
  },
  {
    title: "Offer, Contract & Probation",
    description:
      "Joining, offer, confirmation and probation dates",
    fields: [
      date("dateOfJoin", "Joining Date", true),
      date("offerDate", "Offer Date"),
      date("confirmationDate", "Confirmation Date"),
      date("contractEndDate", "Contract End Date"),
      select(
        "probationApplicable",
        "On Probation",
        yesNo
      ),
    ],
  },
];

export const ASSIGN_CONDITIONAL: Record<
  string,
  FieldSpec
> = {
  outsourceVendor: field(
    "outsourceVendor",
    "Outsourcing Vendor",
    true
  ),
  overtimeRate: field(
    "overtimeRate",
    "Overtime Rate / Rule Reference"
  ),
  accommodationDetails: field(
    "accommodationDetails",
    "Accommodation Details"
  ),
  probationMonths: {
    ...field(
      "probationMonths",
      "Probation Period (months)",
      true
    ),
    type: "number",
  },
  probationEndDate: date(
    "probationEndDate",
    "Probation End Date"
  ),
};

// ========================================
// SINGLE RECORD TABS
// ========================================

export const SINGLE: Partial<
  Record<TabId, FieldSpec[]>
> = {
  overview: [
    field("employeeId", "EMP Number", true),
    field("offerLetter", "Offer Letter Reference", true),
    field("machineCode", "Attendance / Machine Code"),
    select("salutation", "Title", titles),
    field("firstName", "First Name", true),
    field("middleName", "Middle Name"),
    field("lastName", "Last Name", true),
    date("dateOfJoin", "Joining Date", true),
    date("endOfService", "End of Service"),
    select(
      "employmentType",
      "Employee Type",
      [
        "PERMANENT",
        "FIXED_TERM",
        "TEMPORARY",
        "PART_TIME",
        "INTERN",
      ],
      true
    ),
    select(
      "status",
      "Employee Status",
      ["ACTIVE", "ON_LEAVE", "INACTIVE"],
      true
    ),
    select(
      "organizationType",
      "Organization Type",
      ["Government", "Private", "Free Zone", "Other"]
    ),
    field(
      "companyName",
      "Organization / Legal Employer",
      true
    ),
    field("organizationCountry", "Organization Country"),
    select("isInternational", "Is International", yesNo),
  ],

  personal: [
    field("nationality", "Nationality", true),
    select("gender", "Gender", genders, true),
    field("religion", "Religion (optional)"),
    field("motherTongue", "Mother Tongue"),
    date("dateOfBirth", "Birth Date", true),
    field("placeOfBirth", "Place of Birth"),
    field("countryOfBirth", "Country of Birth"),
    select("maritalStatus", "Marital Status", [
      "Single",
      "Married",
      "Divorced",
      "Widowed",
      "Other",
    ]),
    date("anniversaryDate", "Anniversary Date"),
    field("height", "Height (cm)"),
    field("weight", "Weight (kg)"),
    select("bloodGroup", "Blood Group", [
      "A+",
      "A-",
      "B+",
      "B-",
      "AB+",
      "AB-",
      "O+",
      "O-",
    ]),
  ],

  // Completion and validation use the same fields.
  // Presentation is handled inside EmployeeForm.tsx.
  assign: ASSIGN_GROUPS.flatMap((group) => group.fields),

  additional: [
    field("previousNationality", "Previous Nationality"),
    field("regionOfBirth", "Region of Birth"),
    field("firstPointOfEntry", "First Point of Entry"),
    date("dateOfDeath", "Date of Death"),
    date("dateOfChange", "Date of Change"),
    field("reasonForChange", "Reason for Change"),
    field("adPath", "AD Directory Path (reference only)"),
    date("lastDateVerified", "Last Date Verified"),
    field("organisation", "Organization"),
    field("locationExtra", "Location"),
    field("area", "Area"),
    field("plateNumber1", "Plate Number 1"),
    field("plateNumber2", "Plate Number 2"),
    field("tagNumber1", "Tag Number 1"),
    field("tagNumber2", "Tag Number 2"),
    note("otherNotes", "Additional HR Notes"),
  ],

  tenancy: [
    select(
      "tenancyType",
      "Tenancy Contract Type",
      ["Building", "Villa", "Apartment", "Room", "Other"],
      true
    ),
    field("tenancyName", "Name in Contract", true),
    date("tenancyStart", "Contract Start Date", true),
    date("tenancyEnd", "Contract End Date", true),
    note("tenancyAddress", "Address in Contract", true),
    select("tenancyActive", "Active", yesNo),
  ],

  religiousLeave: [
    note(
      "religiousLeaveDetails",
      "Religious Leave Details",
      true
    ),
  ],
};

// ========================================
// CONTACT DETAILS
// ========================================

export const CONTACT_PRESENT: FieldSpec[] = [
  field("flat", "Flat / Villa Number", true),
  field("building", "Building / Street", true),
  field("postal", "PO Box / PIN / Zip Code", true),
  field("country", "Country", true),
  field("city", "City", true),
  {
    ...field("email", "Email"),
    type: "email",
  },
  field("residencePhone", "Residence Phone"),
  {
    ...field("mobile", "Mobile", true),
    type: "tel",
  },
  note("address", "Full Address"),
  field("website", "Website"),
  field("social", "Social / Professional Link"),
];

export const CONTACT_EMERGENCY: FieldSpec[] = [
  field("name", "Contact Name", true),
  select(
    "relation",
    "Relationship",
    relations,
    true
  ),
  {
    ...field("phone", "Telephone"),
    type: "tel",
  },
  {
    ...field("mobile", "Mobile", true),
    type: "tel",
  },
];

// ========================================
// REPEATING RECORD TABS
// ========================================

export const REPEATING: Partial<
  Record<
    TabId,
    {
      title: string;
      fields: FieldSpec[];
    }
  >
> = {
  family: {
    title: "Family Member",
    fields: [
      select("title", "Title", titles),
      field("name", "Name", true),
      select("relation", "Relation", relations, true),
      select("gender", "Gender", genders, true),
      date("dob", "Date of Birth"),
      field("nationality", "Nationality", true),
      field("placeOfBirth", "Place of Birth"),
      field("resPhone", "Residence Phone"),
      {
        ...field("mobile", "Mobile"),
        type: "tel",
      },
      {
        ...field("email", "Email"),
        type: "email",
      },
      select("working", "Currently Working", yesNo),
      select("airTicket", "Air Ticket Eligible", yesNo),
      select("insurance", "Insurance Eligible", yesNo),
      field(
        "otherEligibility",
        "Other Eligibility / Details"
      ),
    ],
  },

  benefits: {
    title: "Benefit",
    fields: [
      field("beneficiary", "Beneficiary", true),
      select(
        "benefit",
        "Benefit Type",
        [
          "Accommodation Allowance",
          "Air Ticket",
          "Medical",
          "Insurance",
          "Transport",
          "Bonus",
          "Other",
        ],
        true
      ),
      select(
        "frequency",
        "Benefit Frequency",
        [
          "Monthly",
          "Quarterly",
          "Half Yearly",
          "Annually",
          "One-Time",
        ],
        true
      ),
      date("start", "Start Date", true),
      date("end", "End Date", true),
      field(
        "sector",
        "Eligibility Sector (Air Ticket)"
      ),
      {
        ...field(
          "amount",
          "Eligibility Amount (Air Ticket)"
        ),
        type: "number",
      },
    ],
  },

  qualification: {
    title: "Qualification",
    fields: [
      select(
        "qualification",
        "Qualification",
        [
          "10th",
          "12th",
          "Diploma",
          "Bachelor Degree",
          "Master Degree",
          "PhD",
          "Certification",
          "Other",
        ],
        true
      ),
      field(
        "university",
        "University / Institution",
        true
      ),
      field("specialization", "Specialization / Thesis"),
      field("description", "Description"),
      field("country", "Country", true),
      field("city", "City", true),
      select("month", "Completion Month", [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ]),
      field("year", "Completion Year", true),
      field("marks", "Marks / Percentage"),
      select("attested", "Documents Attested", yesNo),
      field("attestedDetail", "Attested Detail"),
    ],
  },

  experience: {
    title: "Work Experience",
    fields: [
      field("employer", "Employer Name", true),
      field("designation", "Designation", true),
      field("country", "Country", true),
      field("location", "Location", true),
      date("start", "Start Date", true),
      date("end", "End Date", true),
      field("contactPerson", "Contact Person"),
      field("contactDetails", "Contact Details"),
      field("jobProfile", "Job Profile"),
      note("responsibility", "Responsibility"),
    ],
  },

  skills: {
    title: "Skill",
    fields: [
      select(
        "category",
        "Skill Category",
        [
          "Attention to Detail",
          "Communication Skills",
          "Computer Skills",
          "Customer Service",
          "Flexibility Skills",
          "Hard-working",
          "Interpersonal Skills",
          "Management Skills",
          "Organizational Skills",
          "Others",
          "Reliable",
          "Research and Planning Skills",
        ],
        true
      ),
      field("description", "Description"),
      select("rating", "Rating", [
        "1", "2", "3", "4", "5",
      ]),
      field("remarks", "Remarks", true),
    ],
  },

  approval: {
    title: "Approval Right",
    fields: [
      select(
        "applicationType",
        "Application Type",
        [
          "Common Approval",
          "Leave Approval",
          "Attendance Approval",
          "Expense Approval",
          "Other",
        ],
        true
      ),
      select(
        "approver",
        "Approver Role",
        [
          "HR",
          "MD",
          "HOD",
          "FIN",
          "GM",
          "NONE",
        ],
        true
      ),
      select(
        "priority",
        "Priority",
        [
          "10", "9", "8", "7", "6",
          "5", "4", "3", "2", "1",
        ],
        true
      ),
    ],
  },

  awards: {
    title: "Award / Appreciation",
    fields: [
      select(
        "type",
        "Type",
        [
          "Staff Award",
          "Appreciation",
          "Recognition",
          "Certificate",
          "Other",
        ],
        true
      ),
      field("year", "Year"),
      note("remarks", "Remarks"),
    ],
  },

  disciplinary: {
    title: "Disciplinary / Warning",
    fields: [
      select(
        "type",
        "Type",
        [
          "Verbal Warning",
          "Written Warning",
          "Final Warning",
          "Counselling",
          "Other",
        ],
        true
      ),
      note("remarks", "Remarks"),
    ],
  },

  sponsorship: {
    title: "Family Sponsorship",
    fields: [
      field("name", "Name", true),
      select("relation", "Relation", relations, true),
      {
        ...field("mobile", "Mobile", true),
        type: "tel",
      },
      {
        ...field("email", "Email"),
        type: "email",
      },
      date("visaStart", "Visa Start Date", true),
      date("visaEnd", "Visa End Date", true),
      field(
        "passportNo",
        "Passport No (fictional demo only)",
        true
      ),
      field("origin", "Place of Origin", true),
      date(
        "passportExpiry",
        "Passport Expiry Date",
        true
      ),
      select("active", "Active", yesNo),
    ],
  },

  languages: {
    title: "Language",
    fields: [
      select(
        "language",
        "Language",
        [
          "English",
          "Arabic",
          "Hindi",
          "Urdu",
          "Malayalam",
          "Tamil",
          "Bengali",
          "Tagalog",
          "French",
          "Other",
        ],
        true
      ),
      select("read", "Read", yesNo),
      select("write", "Write", yesNo),
      select("speak", "Speak", yesNo),
      select("active", "Active", yesNo),
    ],
  },
};

export const DOCUMENT_TYPES = [
  "Passport",
  "Labour Card",
  "Contract",
  "Health Insurance Card",
  "Visa",
  "Employee ID",
  "Job Description",
  "Bonus",
  "Benefits",
  "Tenancy Contract",
  "Labour Contract",
  "Employee Data Declaration Form",
  "NIN / National ID",
  "Emirates ID",
  "Driving License",
  "Other",
];
