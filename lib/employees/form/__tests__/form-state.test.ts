import { describe, it, expect } from "vitest";
import {
  formReducer,
  createInitialState,
} from "../use-employee-form-state";

describe("Employee Form Reducer & State Management", () => {
  it("initializes with default empty employee record and UI state", () => {
    const state = createInitialState();
    expect(state.data.employee.employeeId).toBe("");
    expect(state.data.employee.status).toBe("ACTIVE");
    expect(state.ui.activeStep).toBe(1);
    expect(state.ui.attemptedCreate).toBe(false);
  });

  it("updates core employee field and sets touched", () => {
    const state = createInitialState();
    const next = formReducer(state, {
      type: "SET_EMPLOYEE_FIELD",
      key: "employeeId",
      value: "EMP-2026-999",
    });

    expect(next.data.employee.employeeId).toBe("EMP-2026-999");
    expect(next.ui.touched.employeeId).toBe(true);
  });

  it("updates extras field and automatically mirrors present to permanent address when sameAsPresent is Yes", () => {
    const state = createInitialState();

    // Enable sameAsPresent
    const enabledSame = formReducer(state, {
      type: "SET_EXTRAS_FIELD",
      key: "sameAsPresent",
      value: "Yes",
    });

    // Type into present_flat
    const typedFlat = formReducer(enabledSame, {
      type: "SET_EXTRAS_FIELD",
      key: "present_flat",
      value: "Villa 42",
    });

    expect(typedFlat.data.extras.fields.present_flat).toBe("Villa 42");
    expect(typedFlat.data.extras.fields.permanent_flat).toBe("Villa 42");
  });

  it("adds, updates, and removes repeating rows", () => {
    const state = createInitialState();

    // Add row
    const added = formReducer(state, {
      type: "ADD_REPEATING_ROW",
      section: "qualification",
      row: {
        id: "q-1",
        level: "Bachelor",
        institute: "MIT",
        year: "2018",
      },
    });

    expect(added.data.extras.lists.qualification.length).toBe(1);
    expect(added.ui.entryEditors.qualification).toBeNull(); // Cleared editor on commit

    // Update row
    const updated = formReducer(added, {
      type: "UPDATE_REPEATING_ROW",
      section: "qualification",
      rowId: "q-1",
      row: { institute: "Stanford" },
    });
    expect(updated.data.extras.lists.qualification[0].institute).toBe("Stanford");

    // Remove row
    const removed = formReducer(updated, {
      type: "REMOVE_REPEATING_ROW",
      section: "qualification",
      rowId: "q-1",
    });
    expect(removed.data.extras.lists.qualification.length).toBe(0);
  });

  it("sets and clears inline entry editor draft", () => {
    const state = createInitialState();

    const withDraft = formReducer(state, {
      type: "SET_ENTRY_EDITOR",
      sectionId: "experience",
      draft: { company: "Google", designation: "Staff Engineer" },
    });

    expect(withDraft.ui.entryEditors.experience?.company).toBe("Google");

    const cleared = formReducer(withDraft, {
      type: "CLEAR_ENTRY_EDITOR",
      sectionId: "experience",
    });

    expect(cleared.ui.entryEditors.experience).toBeNull();
  });

  it("setting None flag clears dirty entry editor", () => {
    const state = createInitialState();
    const withDraft = formReducer(state, {
      type: "SET_ENTRY_EDITOR",
      sectionId: "languages",
      draft: { language: "French" },
    });

    const withNone = formReducer(withDraft, {
      type: "SET_NONE_FLAG",
      sectionId: "languages",
      value: true,
    });

    expect(withNone.ui.noneFlags.languages).toBe(true);
    expect(withNone.ui.entryEditors.languages).toBeNull();
  });

  it("handles step navigation and creation attempt flags", () => {
    const state = createInitialState();
    const step2 = formReducer(state, {
      type: "SET_ACTIVE_STEP",
      step: 2,
    });
    expect(step2.ui.activeStep).toBe(2);

    const attempted = formReducer(step2, {
      type: "SET_ATTEMPTED_CREATE",
      value: true,
    });
    expect(attempted.ui.attemptedCreate).toBe(true);
  });
});
