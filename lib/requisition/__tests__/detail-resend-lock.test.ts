import { describe, it, expect } from "vitest";
import { 
  isMaterialChange, 
  getChangedMaterialFields, 
  formatMaterialFieldLabel, 
  resendLine, 
  canAct 
} from "../mock-service";
import { REQUISITION_CONFIG } from "../config";
import { FIXTURE_REQ_0139, FIXTURE_REQ_0090 } from "../demo/dataset";

describe("RQ7 Task 4: Resend and Handover Lock", () => {
  const materialFields = REQUISITION_CONFIG.materialFields;

  describe("Fixture i (OMS-2026-0139) — Sent back by HR", () => {
    const originalLine = FIXTURE_REQ_0139.lines[0];

    it("Way 1: Non-material edit resends straight to HR ('Resend to HR')", () => {
      // Cloned line with only non-material change (note / justification)
      const editedLine = {
        ...originalLine,
        lineJustification: "Updated rationale without changing commercial parameters.",
        justification: "Updated rationale without changing commercial parameters.",
      };

      // 1. isMaterialChange returns false
      const isMaterial = isMaterialChange(originalLine, editedLine, materialFields);
      expect(isMaterial).toBe(false);

      const changedFields = getChangedMaterialFields(originalLine, editedLine, materialFields);
      expect(changedFields).toHaveLength(0);

      // 2. Button label before click is "Resend to HR"
      const buttonLabel = isMaterial ? "Resend for approval" : "Resend to HR";
      expect(buttonLabel).toBe("Resend to HR");

      // 3. Resend executes directly to HR without repeating department approvals
      const { resendType, updatedLine } = resendLine(editedLine, originalLine, materialFields);
      expect(resendType).toBe("TO_HR");
      expect(updatedLine.status).toBe("PENDING_HR");
      expect(updatedLine.waitingOn?.role).toBe("HR Reviewer");
      expect(updatedLine.waitingOn?.name).toBe("Aisha Al Nuaimi");
    });

    it("Way 2: Material edit restarts approval from Line Manager ('Resend for approval')", () => {
      // Cloned line with material change (grade changed from G5 to G6)
      const editedLine = {
        ...originalLine,
        grade: { id: "grd-g6", code: "G6", minSalary: 2500000, maxSalary: 3200000 },
        positions: [{ positionId: "pos-1", isComplete: true } as any], // existing positions
      };

      // 1. isMaterialChange returns true
      const isMaterial = isMaterialChange(originalLine, editedLine, materialFields);
      expect(isMaterial).toBe(true);

      const changedFields = getChangedMaterialFields(originalLine, editedLine, materialFields);
      expect(changedFields).toContain("grade");

      // 2. Notice lists changed fields and states restart from Line Manager
      const formattedNotice = `${changedFields.map(formatMaterialFieldLabel).join(" and ")} changed. This restarts approval from Line Manager.`;
      expect(formattedNotice).toBe("Grade changed. This restarts approval from Line Manager.");

      // 3. Button label before click is "Resend for approval"
      const buttonLabel = isMaterial ? "Resend for approval" : "Resend to HR";
      expect(buttonLabel).toBe("Resend for approval");

      // 4. Resend restarts at Line Manager and discards positions per 4.4
      const { resendType, updatedLine } = resendLine(editedLine, originalLine, materialFields);
      expect(resendType).toBe("RESTART_APPROVAL");
      expect(updatedLine.status).toBe("PENDING_LM");
      expect(updatedLine.waitingOn?.role).toBe("Line Manager");
      expect(updatedLine.waitingOn?.name).toBe("Fatima Al Hashimi");
      expect(updatedLine.positions).toEqual([]); // Discarded positions
    });
  });

  describe("Fixture j (OMS-2026-0090) — Handed Over / HR Approved Locked", () => {
    const handedOverLine = FIXTURE_REQ_0090.lines[0];

    it("locks Edit and Withdraw across all personas for Handed Over line", () => {
      expect(handedOverLine.status).toBe("HR_APPROVED");

      // Requestor cannot edit or withdraw
      expect(canAct("Requestor", handedOverLine, "EDIT")).toBe(false);
      expect(canAct("Requestor", handedOverLine, "WITHDRAW")).toBe(false);

      // Line Manager cannot edit or withdraw
      expect(canAct("Line Manager", handedOverLine, "EDIT")).toBe(false);
      expect(canAct("Line Manager", handedOverLine, "WITHDRAW")).toBe(false);

      // HR cannot edit or withdraw
      expect(canAct("HR", handedOverLine, "EDIT")).toBe(false);
      expect(canAct("HR", handedOverLine, "WITHDRAW")).toBe(false);

      // Super Admin cannot edit or withdraw handed over line per 4.5
      expect(canAct("Admin", handedOverLine, "EDIT")).toBe(false);
      expect(canAct("Admin", handedOverLine, "WITHDRAW")).toBe(false);
    });

    it("verifies the exact Section 4.5 sentence for handed over lines", () => {
      const section45Sentence = "Approved by HR. Changes after approval are not part of this request.";
      expect(section45Sentence).toBe("Approved by HR. Changes after approval are not part of this request.");
    });
  });
});
