import { describe, it, expect } from "vitest";
import {
  evaluateClientRequirements,
  calculateExpiryState,
  diffDaysDubai,
  getDubaiTodayDate,
  DEFAULT_FALLBACK_REGISTRY,
} from "../evaluator";
import type { StagedOrSavedDocument, DocumentType } from "../types";

describe("Client Requirement Evaluator (Pure Function)", () => {
  const FIXED_TODAY = "2026-08-04"; // Reference Dubai today

  it("returns both mandatory requirements as MISSING when document list is empty", () => {
    const result = evaluateClientRequirements([], DEFAULT_FALLBACK_REGISTRY, FIXED_TODAY);
    expect(result.satisfied).toBe(false);
    expect(result.missingRequirements).toEqual([
      "Emirates ID or National ID",
      "Passport",
    ]);
    expect(result.requirements).toHaveLength(2);
    expect(result.requirements[0].state).toBe("MISSING");
    expect(result.requirements[1].state).toBe("MISSING");
  });

  it("returns in_progress when only Passport is provided", () => {
    const docs: StagedOrSavedDocument[] = [
      {
        typeCode: "PASSPORT",
        documentNumber: "A12345678",
        issueDate: "2020-01-01",
        expiryDate: "2030-01-01",
      },
    ];

    const result = evaluateClientRequirements(docs, DEFAULT_FALLBACK_REGISTRY, FIXED_TODAY);
    expect(result.satisfied).toBe(false);
    expect(result.missingRequirements).toEqual(["Emirates ID or National ID"]);

    const passportReq = result.requirements.find(
      (r) => r.requirementCode === "PASSPORT"
    );
    expect(passportReq?.state).toBe("VALID");

    const identityReq = result.requirements.find(
      (r) => r.requirementCode === "IDENTITY_CARD"
    );
    expect(identityReq?.state).toBe("MISSING");
  });

  it("is satisfied when both Emirates ID and Passport have valid dates beyond warnDays", () => {
    const docs: StagedOrSavedDocument[] = [
      {
        typeCode: "PASSPORT",
        documentNumber: "A12345678",
        issueDate: "2020-01-01",
        expiryDate: "2030-01-01",
      },
      {
        typeCode: "EMIRATES_ID",
        documentNumber: "784-1990-1234567-1",
        issueDate: "2022-01-01",
        expiryDate: "2032-01-01",
      },
    ];

    const result = evaluateClientRequirements(docs, DEFAULT_FALLBACK_REGISTRY, FIXED_TODAY);
    expect(result.satisfied).toBe(true);
    expect(result.missingRequirements).toHaveLength(0);
    expect(result.requirements.every((r) => r.state === "VALID")).toBe(true);
  });

  it("allows National ID (NATIONAL_ID) to satisfy IDENTITY_CARD requirement", () => {
    const docs: StagedOrSavedDocument[] = [
      {
        typeCode: "NATIONAL_ID",
        documentNumber: "NID-998877",
        issueDate: "2022-01-01",
        expiryDate: "2032-01-01",
      },
      {
        typeCode: "PASSPORT",
        documentNumber: "A12345678",
        issueDate: "2020-01-01",
        expiryDate: "2030-01-01",
      },
    ];

    const result = evaluateClientRequirements(docs, DEFAULT_FALLBACK_REGISTRY, FIXED_TODAY);
    expect(result.satisfied).toBe(true);
    const identityReq = result.requirements.find(
      (r) => r.requirementCode === "IDENTITY_CARD"
    );
    expect(identityReq?.state).toBe("VALID");
    expect(identityReq?.satisfiedByTypeCode).toBe("NATIONAL_ID");
  });

  it("flags INCOMPLETE_DATES if documentNumber, issueDate, or expiryDate is missing", () => {
    const docs: StagedOrSavedDocument[] = [
      {
        typeCode: "PASSPORT",
        documentNumber: "A12345678",
        issueDate: "", // Missing issue date
        expiryDate: "2030-01-01",
      },
      {
        typeCode: "EMIRATES_ID",
        documentNumber: "", // Missing document number
        issueDate: "2022-01-01",
        expiryDate: "2032-01-01",
      },
    ];

    const result = evaluateClientRequirements(docs, DEFAULT_FALLBACK_REGISTRY, FIXED_TODAY);
    expect(result.satisfied).toBe(false);
    expect(result.requirements[0].state).toBe("INCOMPLETE_DATES");
    expect(result.requirements[1].state).toBe("INCOMPLETE_DATES");
  });

  it("flags EXPIRING when remaining days are within warnDays (inclusive)", () => {
    // FIXED_TODAY is 2026-08-04.
    // 30 days from today is 2026-09-03.
    // Emirates ID warnDays is 60. So 2026-09-03 has 30 days remaining (<= 60 days).
    const docs: StagedOrSavedDocument[] = [
      {
        typeCode: "EMIRATES_ID",
        documentNumber: "784-1990-1234567-1",
        issueDate: "2021-01-01",
        expiryDate: "2026-09-03", // 30 days left
      },
      {
        typeCode: "PASSPORT",
        documentNumber: "A12345678",
        issueDate: "2020-01-01",
        expiryDate: "2030-01-01",
      },
    ];

    const result = evaluateClientRequirements(docs, DEFAULT_FALLBACK_REGISTRY, FIXED_TODAY);
    const eidReq = result.requirements.find(
      (r) => r.requirementCode === "IDENTITY_CARD"
    );
    expect(eidReq?.state).toBe("EXPIRING");
    expect(eidReq?.daysRemaining).toBe(30);
    // EXPIRING is still considered valid/satisfied for creation
    expect(result.satisfied).toBe(true);
  });

  it("flags EXPIRED when expiryDate is before today (Asia/Dubai) and refuses satisfaction", () => {
    const docs: StagedOrSavedDocument[] = [
      {
        typeCode: "EMIRATES_ID",
        documentNumber: "784-1990-1234567-1",
        issueDate: "2020-01-01",
        expiryDate: "2026-08-03", // Expired yesterday
      },
      {
        typeCode: "PASSPORT",
        documentNumber: "A12345678",
        issueDate: "2020-01-01",
        expiryDate: "2030-01-01",
      },
    ];

    const result = evaluateClientRequirements(docs, DEFAULT_FALLBACK_REGISTRY, FIXED_TODAY);
    const eidReq = result.requirements.find(
      (r) => r.requirementCode === "IDENTITY_CARD"
    );
    expect(eidReq?.state).toBe("EXPIRED");
    expect(result.satisfied).toBe(false);
    expect(result.missingRequirements).toContain("Emirates ID or National ID");
  });

  it("pure calculateExpiryState handles boundaries accurately", () => {
    // Target is today: 0 days remaining -> EXPIRING (warnDays = 30)
    expect(calculateExpiryState("2026-08-04", "2026-08-04", 30)).toBe("EXPIRING");
    // Target is yesterday: -1 days remaining -> EXPIRED
    expect(calculateExpiryState("2026-08-03", "2026-08-04", 30)).toBe("EXPIRED");
    // Target is exactly warnDays (30 days ahead): -> EXPIRING (inclusive)
    expect(calculateExpiryState("2026-09-03", "2026-08-04", 30)).toBe("EXPIRING");
    // Target is 31 days ahead: -> VALID
    expect(calculateExpiryState("2026-09-04", "2026-08-04", 30)).toBe("VALID");
    // Target is empty/null: -> NO_EXPIRY
    expect(calculateExpiryState("", "2026-08-04")).toBe("NO_EXPIRY");
    expect(calculateExpiryState(null, "2026-08-04")).toBe("NO_EXPIRY");
  });

  it("diffDaysDubai correctly calculates integer day difference", () => {
    expect(diffDaysDubai("2026-08-05", "2026-08-04")).toBe(1);
    expect(diffDaysDubai("2026-08-04", "2026-08-04")).toBe(0);
    expect(diffDaysDubai("2026-08-03", "2026-08-04")).toBe(-1);
  });
});

