// Field names accepted by the workforce profile update endpoint.
export const rootFields = new Set(`firstName middleName lastName offerLetter machineCode salutation dateOfJoin endOfService employmentType status organizationType organizationCountry isInternational`.split(/\s+/));
export const profileFields = new Set(`
  nationality religion gender motherTongue dateOfBirth placeOfBirth countryOfBirth maritalStatus anniversaryDate height weight bloodGroup
  workEmail personalEmail mobile alternateMobile residencePhone website professionalProfile
  orgUnitId designationId gradeId gradeCategoryId deploymentId reportingManagerId employeeCategory plantAdmin plantManager branchHead location siteCode workArrangement shift otEligible attendanceRequired outsourced vendorId systemAccessEnabled contractEndDate vehicleNumber
  previousNationality regionOfBirth firstPointOfEntry dateOfDeath dateOfChange reasonForChange adPath lastDateVerified organisation locationExtra area plateNumber1 plateNumber2 tagNumber1 tagNumber2 otherNotes
  tenancyType tenancyName tenancyStartDate tenancyEndDate tenancyAddress tenancyActive
  religiousLeaveDetails religiousLeaveStart religiousLeaveEnd
`.trim().split(/\s+/));
export const addressFields = new Set("flat building street poBox postal country city address email residencePhone mobile website social".split(" "));

export const listFields: Record<string, string[]> = {
  emergencyContacts: "name relation phone mobile email priority primary remarks".split(" "),
  family: "title name relation gender dob nationality placeOfBirth phone mobile email working airTicket insurance otherEligibility".split(" "),
  benefits: "beneficiary beneficiaryFamilyMemberId benefit frequency startDate endDate sector amount currency".split(" "),
  qualification: "qualification university specialization thesis description country city completionMonth year marks attested attestedDetail".split(" "),
  experience: "employer designation country location startDate endDate contactPerson contactDetails jobProfile responsibility".split(" "),
  skills: "category description rating remarks".split(" "),
  approval: "applicationType approver priority effectiveFrom effectiveTo".split(" "),
  awards: "type year remarks date".split(" "),
  disciplinary: "type date remarks status".split(" "),
  sponsorship: "familyMemberId name relation mobile email visaStartDate visaEndDate passportExpiryDate origin active".split(" "),
  languages: "language read write speak active".split(" "),
};

export const fieldAliases: Record<string, string> = {
  email: "workEmail",
  phone: "mobile",
  assignmentCategory: "employeeCategory",
  reportingManager: "reportingManagerId",
  gradeNumber: "gradeId",
  position: "designationId",
  businessUnit: "orgUnitId",
  outsourceVendor: "vendorId",
  tenancyStart: "tenancyStartDate",
  tenancyEnd: "tenancyEndDate",
};

export const listAliases: Record<string, string> = {
  resPhone: "phone",
  start: "startDate",
  end: "endDate",
  month: "completionMonth",
  visaStart: "visaStartDate",
  visaEnd: "visaEndDate",
  passportExpiry: "passportExpiryDate",
};

const booleanFields = new Set(`
  otEligible attendanceRequired outsourced systemAccessEnabled tenancyActive
  isInternational primary working airTicket insurance attested active read write speak
`.trim().split(/\s+/));

export function editValue(key: string, value: string) {
  if (value === "") return null;
  if (booleanFields.has(key)) return value === "Yes" || value === "true";
  if (key === "completionMonth") {
    const month = ["January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"].indexOf(value);
    if (month >= 0) return month + 1;
  }
  return value;
}
