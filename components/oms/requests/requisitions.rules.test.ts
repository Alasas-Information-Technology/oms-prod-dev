/**
 * Requisition Status Transition Rule Module - Unit Tests
 *
 * Verifies all permitted and forbidden transitions across the 9 exact statuses:
 * DRAFT -> PENDING_DEPT_APPROVAL -> (RETURNED_BY_DEPT | REJECTED_BY_DEPT | DEPT_APPROVED)
 *       -> PENDING_HR_APPROVAL -> (RETURNED_BY_HR | REJECTED_BY_HR | HR_APPROVED)
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canTransition,
  nextActions,
  normalizeRole,
  isTerminalStatus,
  isReturnedStatus,
  isPendingStatus,
  getStatusLabel,
} from "./requisitions.rules";
import { RequisitionRole, RequisitionStatus } from "./requisitions.types";

const ALL_STATUSES: RequisitionStatus[] = [
  "DRAFT",
  "PENDING_DEPT_APPROVAL",
  "RETURNED_BY_DEPT",
  "REJECTED_BY_DEPT",
  "DEPT_APPROVED",
  "PENDING_HR_APPROVAL",
  "RETURNED_BY_HR",
  "REJECTED_BY_HR",
  "HR_APPROVED",
];

const ALL_ROLES: RequisitionRole[] = ["Requestor", "HOD", "HR"];

describe("Role Normalization", () => {
  it("normalizes canonical and enterprise role strings", () => {
    assert.equal(normalizeRole("Requestor"), "Requestor");
    assert.equal(normalizeRole("DEPARTMENT_REQUESTOR"), "Requestor");
    assert.equal(normalizeRole("requestor"), "Requestor");

    assert.equal(normalizeRole("HOD"), "HOD");
    assert.equal(normalizeRole("HEAD_OF_DEPARTMENT"), "HOD");
    assert.equal(normalizeRole("LINE_MANAGER"), "HOD");
    assert.equal(normalizeRole("SECTION_HEAD"), "HOD");

    assert.equal(normalizeRole("HR"), "HR");
    assert.equal(normalizeRole("HR_SPECIALIST"), "HR");
    assert.equal(normalizeRole("HR_REVIEWER"), "HR");
    assert.equal(normalizeRole("HUMAN_RESOURCES"), "HR");

    assert.equal(normalizeRole("RANDOM_USER"), null);
    assert.equal(normalizeRole(""), null);
  });
});

describe("Status Classification Helpers", () => {
  it("correctly identifies terminal statuses", () => {
    assert.equal(isTerminalStatus("HR_APPROVED"), true);
    assert.equal(isTerminalStatus("REJECTED_BY_DEPT"), true);
    assert.equal(isTerminalStatus("REJECTED_BY_HR"), true);

    assert.equal(isTerminalStatus("DRAFT"), false);
    assert.equal(isTerminalStatus("PENDING_DEPT_APPROVAL"), false);
    assert.equal(isTerminalStatus("DEPT_APPROVED"), false);
    assert.equal(isTerminalStatus("PENDING_HR_APPROVAL"), false);
    assert.equal(isTerminalStatus("RETURNED_BY_DEPT"), false);
    assert.equal(isTerminalStatus("RETURNED_BY_HR"), false);
  });

  it("correctly identifies returned statuses", () => {
    assert.equal(isReturnedStatus("RETURNED_BY_DEPT"), true);
    assert.equal(isReturnedStatus("RETURNED_BY_HR"), true);
    assert.equal(isReturnedStatus("DRAFT"), false);
    assert.equal(isReturnedStatus("PENDING_DEPT_APPROVAL"), false);
  });

  it("correctly identifies pending statuses", () => {
    assert.equal(isPendingStatus("PENDING_DEPT_APPROVAL"), true);
    assert.equal(isPendingStatus("PENDING_HR_APPROVAL"), true);
    assert.equal(isPendingStatus("DEPT_APPROVED"), false);
  });

  it("returns human readable status labels", () => {
    assert.equal(getStatusLabel("DRAFT"), "Draft");
    assert.equal(getStatusLabel("PENDING_DEPT_APPROVAL"), "Pending Dept Approval");
    assert.equal(getStatusLabel("RETURNED_BY_DEPT"), "Returned by Dept");
    assert.equal(getStatusLabel("REJECTED_BY_DEPT"), "Rejected by Dept");
    assert.equal(getStatusLabel("DEPT_APPROVED"), "Dept Approved");
    assert.equal(getStatusLabel("PENDING_HR_APPROVAL"), "Pending HR Approval");
    assert.equal(getStatusLabel("RETURNED_BY_HR"), "Returned by HR");
    assert.equal(getStatusLabel("REJECTED_BY_HR"), "Rejected by HR");
    assert.equal(getStatusLabel("HR_APPROVED"), "HR Approved");
  });
});

describe("canTransition - Allowed Transitions", () => {
  describe("Requestor Role", () => {
    it("can submit DRAFT -> PENDING_DEPT_APPROVAL", () => {
      assert.equal(canTransition("DRAFT", "PENDING_DEPT_APPROVAL", "Requestor"), true);
    });

    it("can save updates while in DRAFT -> DRAFT", () => {
      assert.equal(canTransition("DRAFT", "DRAFT", "Requestor"), true);
    });

    it("can resubmit RETURNED_BY_DEPT -> PENDING_DEPT_APPROVAL", () => {
      assert.equal(canTransition("RETURNED_BY_DEPT", "PENDING_DEPT_APPROVAL", "Requestor"), true);
    });

    it("can save updates while in RETURNED_BY_DEPT", () => {
      assert.equal(canTransition("RETURNED_BY_DEPT", "RETURNED_BY_DEPT", "Requestor"), true);
      assert.equal(canTransition("RETURNED_BY_DEPT", "DRAFT", "Requestor"), true);
    });

    it("can submit DEPT_APPROVED -> PENDING_HR_APPROVAL", () => {
      assert.equal(canTransition("DEPT_APPROVED", "PENDING_HR_APPROVAL", "Requestor"), true);
    });

    it("can resubmit RETURNED_BY_HR -> PENDING_HR_APPROVAL", () => {
      assert.equal(canTransition("RETURNED_BY_HR", "PENDING_HR_APPROVAL", "Requestor"), true);
    });

    it("can save updates while in RETURNED_BY_HR", () => {
      assert.equal(canTransition("RETURNED_BY_HR", "RETURNED_BY_HR", "Requestor"), true);
    });
  });

  describe("HOD Role", () => {
    it("can approve PENDING_DEPT_APPROVAL -> DEPT_APPROVED", () => {
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "DEPT_APPROVED", "HOD"), true);
    });

    it("can return PENDING_DEPT_APPROVAL -> RETURNED_BY_DEPT", () => {
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "RETURNED_BY_DEPT", "HOD"), true);
    });

    it("can reject PENDING_DEPT_APPROVAL -> REJECTED_BY_DEPT", () => {
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "REJECTED_BY_DEPT", "HOD"), true);
    });

    it("can forward DEPT_APPROVED -> PENDING_HR_APPROVAL", () => {
      assert.equal(canTransition("DEPT_APPROVED", "PENDING_HR_APPROVAL", "HOD"), true);
    });
  });

  describe("HR Role", () => {
    it("can approve PENDING_HR_APPROVAL -> HR_APPROVED", () => {
      assert.equal(canTransition("PENDING_HR_APPROVAL", "HR_APPROVED", "HR"), true);
    });

    it("can return PENDING_HR_APPROVAL -> RETURNED_BY_HR", () => {
      assert.equal(canTransition("PENDING_HR_APPROVAL", "RETURNED_BY_HR", "HR"), true);
    });

    it("can reject PENDING_HR_APPROVAL -> REJECTED_BY_HR", () => {
      assert.equal(canTransition("PENDING_HR_APPROVAL", "REJECTED_BY_HR", "HR"), true);
    });
  });
});

describe("canTransition - Blocked Transitions", () => {
  describe("Role Mismatches (Privilege Violations)", () => {
    it("Requestor cannot make department decisions", () => {
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "DEPT_APPROVED", "Requestor"), false);
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "RETURNED_BY_DEPT", "Requestor"), false);
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "REJECTED_BY_DEPT", "Requestor"), false);
    });

    it("Requestor cannot make HR decisions", () => {
      assert.equal(canTransition("PENDING_HR_APPROVAL", "HR_APPROVED", "Requestor"), false);
      assert.equal(canTransition("PENDING_HR_APPROVAL", "RETURNED_BY_HR", "Requestor"), false);
      assert.equal(canTransition("PENDING_HR_APPROVAL", "REJECTED_BY_HR", "Requestor"), false);
    });

    it("HOD cannot act on DRAFT", () => {
      assert.equal(canTransition("DRAFT", "PENDING_DEPT_APPROVAL", "HOD"), false);
      assert.equal(canTransition("DRAFT", "DEPT_APPROVED", "HOD"), false);
    });

    it("HOD cannot make HR decisions", () => {
      assert.equal(canTransition("PENDING_HR_APPROVAL", "HR_APPROVED", "HOD"), false);
      assert.equal(canTransition("PENDING_HR_APPROVAL", "RETURNED_BY_HR", "HOD"), false);
      assert.equal(canTransition("PENDING_HR_APPROVAL", "REJECTED_BY_HR", "HOD"), false);
    });

    it("HR cannot act on DRAFT", () => {
      assert.equal(canTransition("DRAFT", "PENDING_DEPT_APPROVAL", "HR"), false);
      assert.equal(canTransition("DRAFT", "HR_APPROVED", "HR"), false);
    });

    it("HR cannot make Department decisions", () => {
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "DEPT_APPROVED", "HR"), false);
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "RETURNED_BY_DEPT", "HR"), false);
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "REJECTED_BY_DEPT", "HR"), false);
    });
  });

  describe("Invalid State Jumps (Workflow Sequence Violations)", () => {
    it("cannot jump from DRAFT straight to HR states", () => {
      assert.equal(canTransition("DRAFT", "PENDING_HR_APPROVAL", "Requestor"), false);
      assert.equal(canTransition("DRAFT", "HR_APPROVED", "Requestor"), false);
      assert.equal(canTransition("DRAFT", "DEPT_APPROVED", "Requestor"), false);
    });

    it("cannot jump from PENDING_DEPT_APPROVAL straight to HR_APPROVED", () => {
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "HR_APPROVED", "HOD"), false);
      assert.equal(canTransition("PENDING_DEPT_APPROVAL", "HR_APPROVED", "HR"), false);
    });

    it("cannot jump from DEPT_APPROVED directly to HR_APPROVED without HR review", () => {
      assert.equal(canTransition("DEPT_APPROVED", "HR_APPROVED", "HR"), false);
      assert.equal(canTransition("DEPT_APPROVED", "HR_APPROVED", "Requestor"), false);
    });

    it("cannot jump from RETURNED_BY_DEPT directly to HR states", () => {
      assert.equal(canTransition("RETURNED_BY_DEPT", "DEPT_APPROVED", "Requestor"), false);
      assert.equal(canTransition("RETURNED_BY_DEPT", "PENDING_HR_APPROVAL", "Requestor"), false);
      assert.equal(canTransition("RETURNED_BY_DEPT", "HR_APPROVED", "Requestor"), false);
    });

    it("cannot jump from RETURNED_BY_HR back to DEPT stages", () => {
      assert.equal(canTransition("RETURNED_BY_HR", "PENDING_DEPT_APPROVAL", "Requestor"), false);
      assert.equal(canTransition("RETURNED_BY_HR", "DEPT_APPROVED", "Requestor"), false);
    });
  });

  describe("Terminal States are Completely Immutable", () => {
    const terminalStatuses: RequisitionStatus[] = [
      "REJECTED_BY_DEPT",
      "REJECTED_BY_HR",
      "HR_APPROVED",
    ];

    terminalStatuses.forEach((termStatus) => {
      ALL_ROLES.forEach((role) => {
        ALL_STATUSES.forEach((targetStatus) => {
          it(`${role} cannot transition from terminal ${termStatus} to ${targetStatus}`, () => {
            assert.equal(canTransition(termStatus, targetStatus, role), false);
          });
        });
      });
    });
  });
});

describe("nextActions - Role-Based Available Actions", () => {
  it("returns submit and save draft actions for Requestor in DRAFT", () => {
    const actions = nextActions({ status: "DRAFT" }, "Requestor");
    assert.equal(actions.length, 2);
    assert.equal(actions[0].targetStatus, "PENDING_DEPT_APPROVAL");
    assert.equal(actions[1].targetStatus, "DRAFT");
  });

  it("returns empty actions for HOD and HR in DRAFT", () => {
    assert.deepEqual(nextActions({ status: "DRAFT" }, "HOD"), []);
    assert.deepEqual(nextActions({ status: "DRAFT" }, "HR"), []);
  });

  it("returns Approve, Return, Reject actions for HOD in PENDING_DEPT_APPROVAL", () => {
    const actions = nextActions({ status: "PENDING_DEPT_APPROVAL" }, "HOD");
    assert.equal(actions.length, 3);
    assert.equal(actions[0].targetStatus, "DEPT_APPROVED");
    assert.equal(actions[1].targetStatus, "RETURNED_BY_DEPT");
    assert.equal(actions[1].commentRequired, true);
    assert.equal(actions[2].targetStatus, "REJECTED_BY_DEPT");
    assert.equal(actions[2].commentRequired, true);
  });

  it("returns empty actions for Requestor and HR in PENDING_DEPT_APPROVAL", () => {
    assert.deepEqual(nextActions({ status: "PENDING_DEPT_APPROVAL" }, "Requestor"), []);
    assert.deepEqual(nextActions({ status: "PENDING_DEPT_APPROVAL" }, "HR"), []);
  });

  it("returns resubmit actions for Requestor in RETURNED_BY_DEPT", () => {
    const actions = nextActions({ status: "RETURNED_BY_DEPT" }, "Requestor");
    assert.equal(actions.length, 2);
    assert.equal(actions[0].targetStatus, "PENDING_DEPT_APPROVAL");
  });

  it("returns Submit to HR action in DEPT_APPROVED for Requestor and HOD", () => {
    const reqActions = nextActions({ status: "DEPT_APPROVED" }, "Requestor");
    assert.equal(reqActions.length, 1);
    assert.equal(reqActions[0].targetStatus, "PENDING_HR_APPROVAL");

    const hodActions = nextActions({ status: "DEPT_APPROVED" }, "HOD");
    assert.equal(hodActions.length, 1);
    assert.equal(hodActions[0].targetStatus, "PENDING_HR_APPROVAL");

    assert.deepEqual(nextActions({ status: "DEPT_APPROVED" }, "HR"), []);
  });

  it("returns Approve, Return, Reject actions for HR in PENDING_HR_APPROVAL", () => {
    const actions = nextActions({ status: "PENDING_HR_APPROVAL" }, "HR");
    assert.equal(actions.length, 3);
    assert.equal(actions[0].targetStatus, "HR_APPROVED");
    assert.equal(actions[1].targetStatus, "RETURNED_BY_HR");
    assert.equal(actions[1].commentRequired, true);
    assert.equal(actions[2].targetStatus, "REJECTED_BY_HR");
    assert.equal(actions[2].commentRequired, true);
  });

  it("returns resubmit action for Requestor in RETURNED_BY_HR", () => {
    const actions = nextActions({ status: "RETURNED_BY_HR" }, "Requestor");
    assert.equal(actions.length, 2);
    assert.equal(actions[0].targetStatus, "PENDING_HR_APPROVAL");
  });

  it("returns empty array for all roles in terminal statuses", () => {
    const terminals: RequisitionStatus[] = [
      "REJECTED_BY_DEPT",
      "REJECTED_BY_HR",
      "HR_APPROVED",
    ];

    terminals.forEach((term) => {
      ALL_ROLES.forEach((role) => {
        const actions = nextActions({ status: term }, role);
        assert.deepEqual(actions, []);
      });
    });
  });
});
