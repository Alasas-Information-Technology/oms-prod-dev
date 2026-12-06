import { describe, it, expect } from "vitest";
import {
  sectionStatus,
  stepStatus,
  requiredToCreate,
  completeness,
  getTodayString,
} from "../progress-engine";
import {
  INITIAL_EMPLOYEE_RECORD,
  INITIAL_UI_STATE,
} from "../use-employee-form-state";
import { emptyHrmsExtras } from "@/components/oms/employees/employee-hrms";
import type { EmployeeFormData, FormUiState } from "../types";

function createMockFormData(
  overrides?: Partial<EmployeeFormData>
): EmployeeFormData {
  return {
    employee: {
      ...INITIAL_EMPLOYEE_RECORD,
      ...(overrides?.employee || {}),
    },
    extras: {
      ...emptyHrmsExtras(),
      ...(overrides?.extras || {}),
      fields: {
        ...(overrides?.extras?.fields || {}),
      },
      lists: {
        ...(overrides?.extras?.lists || {}),
      },
      reviewed: {
        ...(overrides?.extras?.reviewed || {}),
      },
    },
    documents: overrides?.documents || [],
  };
}

describe("Progress Engine - Section 4 Table & Validation Rules", () => {
  const baseUi: FormUiState = { ...INITIAL_UI_STATE };

  // --------------------------------------------------------------------------
  // Step 1: Identity & Contact
  // --------------------------------------------------------------------------
  describe("Step 1: Identity Card", () => {
    it("is not_started when empty", () => {
      const data = createMockFormData();
      expect(sectionStatus("identity", data, baseUi)).toBe("not_started");
    });

    it("is in_progress when partially filled", () => {
      const data = createMockFormData({
        employee: { ...INITIAL_EMPLOYEE_RECORD, employeeId: "EMP-001" },
      });
      expect(sectionStatus("identity", data, baseUi)).toBe("in_progress");
    });

    it("is complete when employeeId, firstName, and lastName are provided", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          employeeId: "EMP-001",
          fullName: "Aisha Rahman",
        },
      });
      expect(sectionStatus("identity", data, baseUi)).toBe("complete");
    });

    it("flags missing fields in requiredToCreate", () => {
      const data = createMockFormData();
      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "identity"
      );
      expect(missing.map((m) => m.fieldKey)).toEqual([
        "employeeId",
        "firstName",
        "lastName",
      ]);
    });
  });

  describe("Step 1: Personal Card", () => {
    it("is not_started when empty", () => {
      const data = createMockFormData();
      expect(sectionStatus("personal", data, baseUi)).toBe("not_started");
    });

    it("is complete when nationality, gender, and valid birth date are filled", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          dateOfBirth: "1995-05-12",
          dateOfJoin: "2026-01-01",
        },
        extras: {
          ...emptyHrmsExtras(),
          fields: {
            nationality: "United Arab Emirates",
            gender: "Female",
          },
        },
      });
      expect(sectionStatus("personal", data, baseUi)).toBe("complete");
    });

    it("enforces birth date cannot be in the future", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 2);
      const futureDate = tomorrow.toISOString().split("T")[0];

      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          dateOfBirth: futureDate,
        },
        extras: {
          ...emptyHrmsExtras(),
          fields: {
            nationality: "United Arab Emirates",
            gender: "Female",
          },
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "personal" && m.fieldKey === "dateOfBirth"
      );
      expect(missing.some((m) => m.message.includes("future"))).toBe(true);
      expect(sectionStatus("personal", data, baseUi)).not.toBe("complete");
    });

    it("enforces birth date must precede joining date", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          dateOfBirth: "2026-05-01",
          dateOfJoin: "2026-01-01",
        },
        extras: {
          ...emptyHrmsExtras(),
          fields: {
            nationality: "Emirati",
            gender: "Male",
          },
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "personal" && m.fieldKey === "dateOfBirth"
      );
      expect(
        missing.some((m) => m.message.includes("earlier than joining date"))
      ).toBe(true);
      expect(sectionStatus("personal", data, baseUi)).not.toBe("complete");
    });
  });

  describe("Step 1: Contact Card", () => {
    it("requires work email for creation", () => {
      const data = createMockFormData();
      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "contact"
      );
      expect(missing.map((m) => m.fieldKey)).toContain("workEmail");
    });

    it("is complete when work email, all present address fields, and at least 1 emergency contact exist", () => {
      const data = createMockFormData({
        employee: { ...INITIAL_EMPLOYEE_RECORD, email: "aisha@diez.ae" },
        extras: {
          ...emptyHrmsExtras(),
          fields: {
            present_flat: "102",
            present_building: "Silicon Tower",
            present_postal: "00000",
            present_country: "UAE",
            present_city: "Dubai",
            present_mobile: "+971501234567",
          },
          lists: {
            emergency: [
              {
                id: "em-1",
                name: "Omar Rahman",
                relation: "Brother",
                mobile: "+971509998877",
              },
            ],
          },
        },
      });

      expect(sectionStatus("contact", data, baseUi)).toBe("complete");
    });
  });

  describe("Step 1: Languages Card", () => {
    it("is not required to create", () => {
      const data = createMockFormData();
      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "languages"
      );
      expect(missing.length).toBe(0);
    });

    it("is complete when at least 1 language is added", () => {
      const data = createMockFormData({
        extras: {
          ...emptyHrmsExtras(),
          lists: {
            languages: [
              {
                id: "lang-1",
                language: "Arabic",
                read: "Yes",
                write: "Yes",
                speak: "Yes",
              },
            ],
          },
        },
      });
      expect(sectionStatus("languages", data, baseUi)).toBe("complete");
    });

    it("supports None option (Not recorded) which sets status to not_applicable", () => {
      const data = createMockFormData();
      const ui: FormUiState = {
        ...baseUi,
        noneFlags: { languages: true },
      };
      expect(sectionStatus("languages", data, ui)).toBe("not_applicable");
    });
  });

  describe("Step 1: Additional Info (More Details)", () => {
    it("is complete once touched or marked reviewed", () => {
      const data = createMockFormData();
      const ui: FormUiState = {
        ...baseUi,
        touched: { additional: true },
      };
      expect(sectionStatus("additional", data, ui)).toBe("complete");
    });
  });

  // --------------------------------------------------------------------------
  // Step 2: Career & Records
  // --------------------------------------------------------------------------
  describe("Step 2: Qualifications", () => {
    it("is complete when 1 entry is added", () => {
      const data = createMockFormData({
        extras: {
          ...emptyHrmsExtras(),
          lists: {
            qualification: [
              {
                id: "q1",
                level: "Bachelor",
                institute: "UAE University",
                year: "2016",
              },
            ],
          },
        },
      });
      expect(sectionStatus("qualification", data, baseUi)).toBe("complete");
    });

    it("supports None option (No formal qualifications)", () => {
      const data = createMockFormData();
      const ui: FormUiState = {
        ...baseUi,
        noneFlags: { qualification: true },
      };
      expect(sectionStatus("qualification", data, ui)).toBe("not_applicable");
    });
  });

  describe("Step 2: Experience", () => {
    it("is complete when 1 entry is added", () => {
      const data = createMockFormData({
        extras: {
          ...emptyHrmsExtras(),
          lists: {
            experience: [
              {
                id: "exp-1",
                company: "Tech Corp",
                designation: "Developer",
              },
            ],
          },
        },
      });
      expect(sectionStatus("experience", data, baseUi)).toBe("complete");
    });

    it("supports None option (First job)", () => {
      const data = createMockFormData();
      const ui: FormUiState = {
        ...baseUi,
        noneFlags: { experience: true },
      };
      expect(sectionStatus("experience", data, ui)).toBe("not_applicable");
    });
  });

  describe("Step 2: Skills", () => {
    it("is complete when 1 entry is added", () => {
      const data = createMockFormData({
        extras: {
          ...emptyHrmsExtras(),
          lists: {
            skills: [
              { id: "s-1", skill: "TypeScript", rating: "5" },
            ],
          },
        },
      });
      expect(sectionStatus("skills", data, baseUi)).toBe("complete");
    });
  });

  describe("Step 2: Awards & Disciplinary (Restricted/Optional Defaults)", () => {
    it("awards defaults to optional state", () => {
      const data = createMockFormData();
      expect(sectionStatus("awards", data, baseUi)).toBe("optional");
    });

    it("disciplinary returns locked when marked locked in ui", () => {
      const data = createMockFormData();
      const ui: FormUiState = {
        ...baseUi,
        lockedSections: { disciplinary: true },
      };
      expect(sectionStatus("disciplinary", data, ui)).toBe("locked");
    });
  });

  // --------------------------------------------------------------------------
  // Step 3: Family & Sponsorship
  // --------------------------------------------------------------------------
  describe("Step 3: Family, Sponsorship, Religious Leave", () => {
    it("family supports None option (No dependants)", () => {
      const data = createMockFormData();
      const ui: FormUiState = {
        ...baseUi,
        noneFlags: { family: true },
      };
      expect(sectionStatus("family", data, ui)).toBe("not_applicable");
    });

    it("religiousLeave is complete when details text is populated", () => {
      const data = createMockFormData({
        extras: {
          ...emptyHrmsExtras(),
          fields: {
            religiousLeaveDetails: "Hajj pilgrimage entitlement 2026",
          },
        },
      });
      expect(sectionStatus("religiousLeave", data, baseUi)).toBe("complete");
    });
  });

  // --------------------------------------------------------------------------
  // Step 4: Documents (Section 5 Mandatory Rules)
  // --------------------------------------------------------------------------
  describe("Step 4: Documents", () => {
    it("is not_started when no documents exist", () => {
      const data = createMockFormData();
      expect(sectionStatus("documents", data, baseUi)).toBe("not_started");
    });

    it("is in_progress when only one mandatory requirement is satisfied", () => {
      const data = createMockFormData({
        documents: [
          {
            id: "doc-1",
            documentType: "PASSPORT",
            linkedPerson: "Employee",
            documentCode: "PASS-01",
            documentNumber: "N12345678",
            status: "ACTIVE",
            issueDate: "2020-01-01",
            expiryDate: "2030-01-01",
            placeIssued: "Dubai",
            filename: "passport.pdf",
            file: new File([], "passport.pdf"),
          },
        ],
      });
      expect(sectionStatus("documents", data, baseUi)).toBe("in_progress");
    });

    it("is complete when both Emirates ID and Passport are satisfied with valid dates", () => {
      const data = createMockFormData({
        documents: [
          {
            id: "doc-1",
            documentType: "PASSPORT",
            linkedPerson: "Employee",
            documentCode: "PASS-01",
            documentNumber: "N12345678",
            status: "ACTIVE",
            issueDate: "2020-01-01",
            expiryDate: "2030-01-01",
            placeIssued: "Dubai",
            filename: "passport.pdf",
            file: new File([], "passport.pdf"),
          },
          {
            id: "doc-2",
            documentType: "EMIRATES_ID",
            linkedPerson: "Employee",
            documentCode: "EID-01",
            documentNumber: "784-1990-1234567-1",
            status: "ACTIVE",
            issueDate: "2021-01-01",
            expiryDate: "2031-01-01",
            placeIssued: "Dubai",
            filename: "eid.pdf",
            file: new File([], "eid.pdf"),
          },
        ],
      });
      expect(sectionStatus("documents", data, baseUi)).toBe("complete");
    });

    it("flags missing documents in requiredToCreate", () => {
      const data = createMockFormData();
      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "documents"
      );
      expect(missing.map((m) => m.fieldKey)).toEqual([
        "identityCard",
        "passport",
      ]);
    });

    it("does not allow None option to bypass mandatory documents (None removed in Spec 5)", () => {
      const data = createMockFormData();
      const ui: FormUiState = {
        ...baseUi,
        noneFlags: { documents: true },
      };
      // Since hasNoneOption is false for documents, none flag is ignored
      expect(sectionStatus("documents", data, ui)).toBe("not_started");
    });
  });

  // --------------------------------------------------------------------------
  // Step 5: Benefits, Housing & Assets
  // --------------------------------------------------------------------------
  describe("Step 5: Benefits, Tenancy & Assets", () => {
    it("benefits is complete with 1 entry", () => {
      const data = createMockFormData({
        extras: {
          ...emptyHrmsExtras(),
          lists: {
            benefits: [
              { id: "b1", benefit: "Medical Insurance", amount: "5000" },
            ],
          },
        },
      });
      expect(sectionStatus("benefits", data, baseUi)).toBe("complete");
    });

    it("tenancy requires all lease fields and checks tenancyEnd >= tenancyStart", () => {
      const data = createMockFormData({
        extras: {
          ...emptyHrmsExtras(),
          fields: {
            tenancyType: "Apartment",
            tenancyName: "Aisha Rahman",
            tenancyStart: "2026-01-01",
            tenancyEnd: "2025-12-31", // invalid: end before start
            tenancyAddress: "Dubai Marina",
          },
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "tenancy"
      );
      expect(missing.some((m) => m.fieldKey === "tenancyEnd")).toBe(true);
      expect(sectionStatus("tenancy", data, baseUi)).not.toBe("complete");
    });

    it("assets is complete when vehicle number or plate number is provided", () => {
      const data = createMockFormData({
        employee: { ...INITIAL_EMPLOYEE_RECORD, vehicleNumber: "DXB-98765" },
      });
      expect(sectionStatus("assets", data, baseUi)).toBe("complete");
    });
  });

  // --------------------------------------------------------------------------
  // Step 6: Job & Approval
  // --------------------------------------------------------------------------
  describe("Step 6: Employment Card", () => {
    it("requires joining date, type, status, company name, offer letter", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          status: "" as any,
        },
      });
      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "employment"
      );
      const keys = missing.map((m) => m.fieldKey);
      expect(keys).toContain("dateOfJoin");
      expect(keys).toContain("employmentType");
      expect(keys).toContain("status");
      expect(keys).toContain("companyName");
      expect(keys).toContain("offerLetter");
    });

    it("conditionally requires contractEndDate when fixed term or temporary", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          employmentType: "FIXED_TERM",
          dateOfJoin: "2026-01-01",
          companyName: "DIEZ",
          status: "ACTIVE",
        },
        extras: {
          ...emptyHrmsExtras(),
          fields: { offerLetter: "OFF-001" },
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.fieldKey === "contractEndDate"
      );
      expect(missing.length).toBe(1);
    });

    it("enforces offerDate <= dateOfJoin and confirmationDate >= dateOfJoin", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          dateOfJoin: "2026-06-01",
        },
        extras: {
          ...emptyHrmsExtras(),
          fields: {
            offerDate: "2026-07-01", // invalid: after joining
            confirmationDate: "2026-05-01", // invalid: before joining
          },
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "employment"
      );
      expect(missing.some((m) => m.fieldKey === "offerDate")).toBe(true);
      expect(missing.some((m) => m.fieldKey === "confirmationDate")).toBe(true);
    });
  });

  describe("Step 6: Placement Card", () => {
    it("requires gradeNumber and gradeName for direct permanent employees", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          outsourced: false,
          employmentType: "PERMANENT",
          businessUnit: "Digital Services",
          position: "Software Engineer",
          reportingManager: "Layla Hassan",
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "placement"
      );
      const keys = missing.map((m) => m.fieldKey);
      expect(keys).toContain("gradeNumber");
      expect(keys).toContain("gradeName");
    });

    it("exempts outsourced staff from grade requirements", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          outsourced: true,
          outsourceVendor: "Staffing Solutions",
          employmentType: "PERMANENT",
          businessUnit: "Digital Services",
          position: "Support Engineer",
          reportingManager: "Layla Hassan",
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "placement" && m.fieldKey.startsWith("grade")
      );
      expect(missing.length).toBe(0);
    });
  });

  describe("Step 6: Work Setup Card", () => {
    it("requires outsourceVendor if outsourced is true", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          outsourced: true,
          outsourceVendor: "", // missing
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.fieldKey === "outsourceVendor"
      );
      expect(missing.length).toBe(1);
    });
  });

  describe("Step 6: Contract & Probation Card", () => {
    it("validates probation months > 0 when probationApplicable is Yes", () => {
      const data = createMockFormData({
        employee: { ...INITIAL_EMPLOYEE_RECORD, dateOfJoin: "2026-01-01" },
        extras: {
          ...emptyHrmsExtras(),
          fields: {
            probationApplicable: "Yes",
            probationMonths: "0", // invalid
          },
        },
      });

      const missing = requiredToCreate(data).filter(
        (m) => m.sectionId === "contractProbation" && m.fieldKey === "probationMonths"
      );
      expect(missing.length).toBe(1);
    });
  });

  // --------------------------------------------------------------------------
  // UI State: Unsaved Entries & Attempted Create
  // --------------------------------------------------------------------------
  describe("UI-Only States: Unsaved Entries & Creation Attempts", () => {
    it("returns needs_attention for a section if its inline editor has unsaved dirty data", () => {
      const data = createMockFormData({
        extras: {
          ...emptyHrmsExtras(),
          lists: {
            qualification: [
              { id: "q1", level: "Bachelor", institute: "UAEU" },
            ],
          },
        },
      });

      // Section would otherwise be complete
      expect(sectionStatus("qualification", data, baseUi)).toBe("complete");

      // Now user has typed an uncommitted new entry
      const dirtyUi: FormUiState = {
        ...baseUi,
        entryEditors: {
          qualification: { institute: "Harvard", level: "Master" },
        },
      };

      expect(sectionStatus("qualification", data, dirtyUi)).toBe("needs_attention");
    });

    it("returns needs_attention on incomplete required sections if attemptedCreate is true", () => {
      const data = createMockFormData(); // empty identity
      expect(sectionStatus("identity", data, baseUi)).toBe("not_started");

      const attemptedUi: FormUiState = {
        ...baseUi,
        attemptedCreate: true,
      };

      expect(sectionStatus("identity", data, attemptedUi)).toBe("needs_attention");
    });
  });

  // --------------------------------------------------------------------------
  // Step-Level Status & Global Completeness
  // --------------------------------------------------------------------------
  describe("Step Status & Global Profile Completeness", () => {
    it("computes step percentage based on completed and not-applicable sections", () => {
      const data = createMockFormData();
      const ui: FormUiState = {
        ...baseUi,
        noneFlags: {
          languages: true,
          additional: true,
        },
      };

      const result = stepStatus(1, data, ui);
      // Step 1 has 5 sections: identity, personal, contact, languages (na), additional (na)
      // 2 of 5 = 40%
      expect(result.percent).toBe(40);
      expect(result.completedSections).toBe(2);
      expect(result.totalSections).toBe(5);
    });

    it("computes overall profile completeness across all 18 sections", () => {
      const data = createMockFormData({
        employee: {
          ...INITIAL_EMPLOYEE_RECORD,
          employeeId: "EMP-001",
          fullName: "Aisha Rahman",
        },
        extras: {
          ...emptyHrmsExtras(),
          lists: {
            skills: [{ id: "s1", skill: "TypeScript", rating: "5" }],
          },
        },
      });
      const result = completeness(data, baseUi);
      expect(result.totalCount).toBe(18);
      expect(result.completedCount).toBeGreaterThanOrEqual(1);
      expect(result.percentage).toBeGreaterThan(0);
      expect(result.cardCompletedCount).toBeGreaterThanOrEqual(2); // identity + skills
    });
  });
});
