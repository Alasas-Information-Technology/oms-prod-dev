/**
 * Requisition Mock Service - Integration & Unit Tests
 *
 * Verifies end-to-end async operations and lifecycle progression:
 * - listRequisitions, getRequisition
 * - saveDraft
 * - submitForDeptApproval
 * - deptDecision (APPROVE, RETURN, REJECT)
 * - savePosition
 * - submitForHrApproval
 * - hrDecision (APPROVE, RETURN, REJECT)
 * - resetRequisitions
 */

import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  listRequisitions,
  getRequisition,
  saveDraft,
  submitForDeptApproval,
  deptDecision,
  savePosition,
  submitForHrApproval,
  hrDecision,
  resetRequisitions,
  generateRequisitionNo,
} from "./requisitions.mock";
import { Position } from "./requisitions.types";

describe("Requisitions Mock Service", () => {
  beforeEach(async () => {
    await resetRequisitions();
  });

  it("lists seeded sample requisitions", async () => {
    const list = await listRequisitions();
    assert.equal(list.length >= 4, true);
    assert.ok(list.some((r) => r.status === "DRAFT"));
    assert.ok(list.some((r) => r.status === "PENDING_DEPT_APPROVAL"));
    assert.ok(list.some((r) => r.status === "RETURNED_BY_DEPT"));
    assert.ok(list.some((r) => r.status === "HR_APPROVED"));
  });

  it("retrieves a requisition by ID or requisitionNo", async () => {
    const byId = await getRequisition("req-draft-001");
    assert.ok(byId);
    assert.equal(byId.requisitionNo, "REQ-2026-0186");

    const byNo = await getRequisition("REQ-2026-0186");
    assert.ok(byNo);
    assert.equal(byNo.id, "req-draft-001");

    const missing = await getRequisition("non-existent-id");
    assert.equal(missing, null);
  });

  it("creates a new draft and generates REQ-YYYY-#### number", async () => {
    const created = await saveDraft({
      requestorName: "Mariam Al Mansoori",
      orgUnitName: "Digital Security",
      jobTitle: "Principal Cyber Defense Engineer",
      deploymentModel: "Onsite",
      estimatedBudget: 350000,
    });

    assert.ok(created.id);
    assert.match(created.requisitionNo, /^REQ-\d{4}-\d{4}$/);
    assert.equal(created.status, "DRAFT");
    assert.equal(created.requestorName, "Mariam Al Mansoori");

    const fetched = await getRequisition(created.id);
    assert.ok(fetched);
    assert.equal(fetched.id, created.id);
  });

  it("executes full 2-stage approval lifecycle: Draft -> Dept -> HR -> Approved", async () => {
    // 1. Create draft
    const draft = await saveDraft({
      requestorName: "Ahmed Al Zaabi",
      orgUnitName: "IT Infrastructure",
      jobTitle: "Senior Cloud Solutions Architect",
      deploymentModel: "Hybrid",
      estimatedBudget: 450000,
    });
    assert.equal(draft.status, "DRAFT");

    // 2. Submit for Department Approval
    const pendingDept = await submitForDeptApproval(draft.id);
    assert.equal(pendingDept.status, "PENDING_DEPT_APPROVAL");

    // 3. Department Approver approves
    const deptApproved = await deptDecision(
      draft.id,
      "APPROVE",
      "Mona Al Marri",
      "Headcount verified and approved"
    );
    assert.equal(deptApproved.status, "DEPT_APPROVED");
    const deptStep = deptApproved.approvals.find((a) => a.stage === "DEPARTMENT");
    assert.equal(deptStep?.decision, "APPROVED");
    assert.equal(deptStep?.approverName, "Mona Al Marri");

    // 4. Submit for HR Approval
    const pendingHr = await submitForHrApproval(draft.id);
    assert.equal(pendingHr.status, "PENDING_HR_APPROVAL");

    // 5. HR approves
    const hrApproved = await hrDecision(
      draft.id,
      "APPROVE",
      "Aisha Al Nuaimi",
      "Salary grading endorsed and talent requisition opened"
    );
    assert.equal(hrApproved.status, "HR_APPROVED");
    const hrStep = hrApproved.approvals.find((a) => a.stage === "HR");
    assert.equal(hrStep?.decision, "APPROVED");
    assert.equal(hrStep?.approverName, "Aisha Al Nuaimi");
  });

  it("executes Department return and resubmission loop", async () => {
    const draft = await saveDraft({
      requestorName: "Rashid Al Falasi",
      orgUnitName: "Strategic PMO",
      jobTitle: "Lead IT PMO Project Manager",
    });

    await submitForDeptApproval(draft.id);

    // HOD returns for correction
    const returned = await deptDecision(
      draft.id,
      "RETURN",
      "Youssef Bin Ghalita",
      "Please revise the job description"
    );
    assert.equal(returned.status, "RETURNED_BY_DEPT");

    // Requestor resubmits to Department
    const resubmitted = await submitForDeptApproval(draft.id);
    assert.equal(resubmitted.status, "PENDING_DEPT_APPROVAL");
  });

  it("executes HR return and resubmission loop", async () => {
    // Start with a dept approved req
    const draft = await saveDraft({
      requestorName: "Hessa Al Qassimi",
      orgUnitName: "Finance",
      jobTitle: "Senior SAP Financials Specialist",
    });
    await submitForDeptApproval(draft.id);
    await deptDecision(draft.id, "APPROVE", "Dept Head");
    await submitForHrApproval(draft.id);

    // HR returns for candidate documents
    const returned = await hrDecision(
      draft.id,
      "RETURN",
      "Aisha Al Nuaimi",
      "Missing Emirates ID copy"
    );
    assert.equal(returned.status, "RETURNED_BY_HR");

    // Requestor resubmits to HR
    const resubmitted = await submitForHrApproval(draft.id);
    assert.equal(resubmitted.status, "PENDING_HR_APPROVAL");
  });

  it("saves positions and updates employee count & budget calculation", async () => {
    const draft = await saveDraft({
      requestorName: "Ahmed Al Zaabi",
      orgUnitName: "IT Infrastructure",
    });

    const position1: Position = {
      positionNo: 1,
      isComplete: true,
      details: {
        workLocation: "DIEZ HQ",
        engagementStart: "2026-05-01",
        engagementEnd: "2027-04-30",
        salaryMin: 25000,
        salaryMax: 30000,
        jobDescription: "Systems engineer",
      },
      roleFunding: {
        roleTitle: "Systems Engineer",
        reportingTo: "Ahmed Al Zaabi",
        fundingSource: "IT Infrastructure",
        allocatedAmount: 320000,
        costCentre: "CC-8810",
      },
      attachments: [],
    };

    const updated = await savePosition(draft.id, position1);
    assert.equal(updated.positions.length, 1);
    assert.equal(updated.numberOfEmployees, 1);
    assert.equal(updated.estimatedBudget, 320000);
  });

  it("throws descriptive error when attempting illegal transition", async () => {
    const draft = await saveDraft({
      requestorName: "Mariam Al Mansoori",
    });

    // Cannot jump straight to HR approval from DRAFT
    // Cannot make HOD decision while in DRAFT
    await assert.rejects(async () => {
      await deptDecision(draft.id, "APPROVE", "Khalid");
    }, /Cannot execute department APPROVE from status: DRAFT/);
  });

  it("satisfies Steps 1 & 2 user journey: create draft, persist across refresh, submit for dept approval, and resubmit on return", async () => {
    // 1. Create a draft with the 4 fields
    const draft = await saveDraft({
      numberOfEmployees: 2,
      jobTitle: "Senior Cloud Solutions Architect",
      deploymentModel: "Hybrid",
      estimatedBudget: 860000,
      requestorName: "Mariam Al Mansoori",
      orgUnitName: "Digital Security",
      status: "DRAFT",
    });

    assert.ok(draft.id);
    assert.equal(draft.status, "DRAFT");
    assert.equal(draft.numberOfEmployees, 2);
    assert.equal(draft.jobTitle, "Senior Cloud Solutions Architect");
    assert.equal(draft.deploymentModel, "Hybrid");
    assert.equal(draft.estimatedBudget, 860000);

    // 2. Refresh simulation: read back from store using ID
    const refreshed = await getRequisition(draft.id);
    assert.ok(refreshed);
    assert.equal(refreshed.id, draft.id);
    assert.equal(refreshed.status, "DRAFT");
    assert.equal(refreshed.numberOfEmployees, 2);
    assert.equal(refreshed.jobTitle, "Senior Cloud Solutions Architect");
    assert.equal(refreshed.deploymentModel, "Hybrid");
    assert.equal(refreshed.estimatedBudget, 860000);

    // 3. Submit for department approval
    const submitted = await submitForDeptApproval(draft.id, {
      numberOfEmployees: 2,
      jobTitle: "Senior Cloud Solutions Architect",
      deploymentModel: "Hybrid",
      estimatedBudget: 860000,
    });
    assert.equal(submitted.status, "PENDING_DEPT_APPROVAL");

    // 4. Verify persisted state is PENDING_DEPT_APPROVAL
    const inStore = await getRequisition(draft.id);
    assert.ok(inStore);
    assert.equal(inStore.status, "PENDING_DEPT_APPROVAL");

    // 5. Simulate HOD return with comment
    const returned = await deptDecision(
      draft.id,
      "RETURN",
      "Khalid Al Mansoori",
      "Please adjust allocated budget line"
    );
    assert.equal(returned.status, "RETURNED_BY_DEPT");
    const deptStep = returned.approvals.find((a) => a.stage === "DEPARTMENT");
    assert.equal(deptStep?.comment, "Please adjust allocated budget line");

    // 6. Requestor updates budget and resubmits to department
    const resubmitted = await submitForDeptApproval(draft.id, {
      estimatedBudget: 820000,
    });
    assert.equal(resubmitted.status, "PENDING_DEPT_APPROVAL");
    assert.equal(resubmitted.estimatedBudget, 820000);
  });
});
