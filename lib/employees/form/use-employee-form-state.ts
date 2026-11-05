
"use client";

import {
  useReducer,
  useCallback,
} from "react";

import type {
  EmployeeRecord,
  HrmsExtras,
  HrmsRow,
  EmployeeFormData,
  FormUiState,
} from "./types";

import {
  emptyHrmsExtras,
} from "@/components/oms/employees/employee-hrms";

// =====================================================
// INITIAL EMPLOYEE DATA
// =====================================================

export const INITIAL_EMPLOYEE_RECORD:
  EmployeeRecord = {
    id: "",
    employeeId: "",
    fullName: "",
    position: "",
    department: "",
    shift: "",
    location: "",
    businessUnit: "",
    plantManager: "",
    plantAdmin: "",
    branchHead: "",
    dateOfJoin: "",
    dateOfBirth: "",
    phone: "",
    email: "",
    vehicleNumber: "",
    status: "ACTIVE",
    outsourced: false,
    otEligible: false,
    companyName: "",
    section: "",
    reportingManager: "",
    siteCode: "",
    costCenter: "",
    gradeNumber: "",
    gradeName: "",
    employmentType: undefined,
    workArrangement: undefined,
    contractEndDate: "",
    outsourceVendor: "",
    attendanceRequired: true,
    systemAccessEnabled: false,
  };

// =====================================================
// INITIAL UI STATE
// =====================================================

export const INITIAL_UI_STATE:
  FormUiState = {
    activeStep: 1,
    activeSection: "identity",
    attemptedCreate: false,
    entryEditors: {},
    noneFlags: {},
    touched: {},
    lockedSections: {},
  };

export interface FormFullState {
  data: EmployeeFormData;
  ui: FormUiState;
}

// =====================================================
// ACTION TYPES
// =====================================================

export type FormAction =
  | {
      type: "SET_EMPLOYEE_FIELD";
      key: keyof EmployeeRecord;
      value: unknown;
    }
  | {
      type: "SET_EXTRAS_FIELD";
      key: string;
      value: unknown;
    }
  | {
      type: "SET_EXTRAS";
      extras: HrmsExtras;
    }
  | {
      type: "SET_LIST";
      section: string;
      rows: HrmsRow[];
    }
  | {
      type: "SET_DOCUMENTS";
      documents: NonNullable<
        EmployeeFormData["documents"]
      >;
    }
  | {
      type: "SET_MULTIPLE_EXTRAS_FIELDS";
      fields: Record<string, string>;
    }
  | {
      type: "ADD_REPEATING_ROW";
      section: string;
      row: HrmsRow;
    }
  | {
      type: "UPDATE_REPEATING_ROW";
      section: string;
      rowId: string;
      row: Partial<HrmsRow>;
    }
  | {
      type: "REMOVE_REPEATING_ROW";
      section: string;
      rowId: string;
    }
  | {
      type: "SET_ENTRY_EDITOR";
      sectionId: string;
      draft: Record<
        string,
        string
      > | null;
    }
  | {
      type: "CLEAR_ENTRY_EDITOR";
      sectionId: string;
    }
  | {
      type: "SET_NONE_FLAG";
      sectionId: string;
      value: boolean;
    }
  | {
      type: "SET_TOUCHED";
      key: string;
    }
  | {
      type: "SET_ACTIVE_STEP";
      step: number;
    }
  | {
      type: "SET_ACTIVE_SECTION";
      sectionId: string;
    }
  | {
      type: "SET_ATTEMPTED_CREATE";
      value: boolean;
    }
  | {
      type: "LOAD_DATA";
      employee: EmployeeRecord;
      extras?: HrmsExtras;
    }
  | {
      type: "RESET";
      initialData?: Partial<
        EmployeeFormData
      >;
    };

// =====================================================
// EMPLOYEE FORM REDUCER
// =====================================================

export function formReducer(
  state: FormFullState,
  action: FormAction,
): FormFullState {
  switch (action.type) {
    // -------------------------------------------------
    // UPDATE EMPLOYEE FIELD
    // -------------------------------------------------

    case "SET_EMPLOYEE_FIELD": {
      const { key, value } = action;

      return {
        ...state,
        data: {
          ...state.data,
          employee: {
            ...state.data.employee,
            [key]: value,
          },
        },
        ui: {
          ...state.ui,
          touched: {
            ...state.ui.touched,
            [String(key)]: true,
          },
        },
      };
    }

    // -------------------------------------------------
    // UPDATE EXTRAS FIELD
    // -------------------------------------------------

    case "SET_EXTRAS_FIELD": {
      const { key, value } = action;

      const normalized =
        value == null
          ? ""
          : String(value);

      const updatedFields:
        Record<string, string> = {
          ...state.data.extras.fields,
          [key]: normalized,
        };

      // Mirror present address into permanent
      // address when sameAsPresent is enabled.
      if (
        key.startsWith("present_") &&
        updatedFields.sameAsPresent === "Yes"
      ) {
        const permanentKey =
          "permanent_" +
          key.slice(
            "present_".length,
          );

        updatedFields[
          permanentKey
        ] = normalized;
      }

      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            fields: updatedFields,
          },
        },
        ui: {
          ...state.ui,
          touched: {
            ...state.ui.touched,
            [key]: true,
          },
        },
      };
    }

    // -------------------------------------------------
    // REPLACE EXTRAS OBJECT
    // -------------------------------------------------

    case "SET_EXTRAS": {
      return {
        ...state,
        data: {
          ...state.data,
          extras: action.extras,
        },
        ui: {
          ...state.ui,
          touched: {
            ...state.ui.touched,
            extras: true,
          },
        },
      };
    }

    // -------------------------------------------------
    // REPLACE A REPEATING LIST
    // -------------------------------------------------

    case "SET_LIST": {
      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            lists: {
              ...state.data.extras.lists,
              [action.section]:
                action.rows,
            },
          },
        },
        ui: {
          ...state.ui,
          noneFlags: {
            ...state.ui.noneFlags,
            [action.section]: false,
          },
          touched: {
            ...state.ui.touched,
            [action.section]: true,
          },
          entryEditors: {
            ...state.ui.entryEditors,
            [action.section]: null,
          },
        },
      };
    }

    // -------------------------------------------------
    // UPDATE DOCUMENTS
    // -------------------------------------------------

    case "SET_DOCUMENTS": {
      return {
        ...state,
        data: {
          ...state.data,
          documents:
            action.documents,
        },
        ui: {
          ...state.ui,
          touched: {
            ...state.ui.touched,
            documents: true,
          },
        },
      };
    }

    // -------------------------------------------------
    // UPDATE MULTIPLE EXTRAS FIELDS
    // -------------------------------------------------

    case "SET_MULTIPLE_EXTRAS_FIELDS": {
      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            fields: {
              ...state.data.extras.fields,
              ...action.fields,
            },
          },
        },
      };
    }

    // -------------------------------------------------
    // ADD REPEATING ROW
    // -------------------------------------------------

    case "ADD_REPEATING_ROW": {
      const {
        section,
        row,
      } = action;

      const currentList =
        state.data.extras.lists[
          section
        ] || [];

      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            lists: {
              ...state.data.extras.lists,
              [section]: [
                ...currentList,
                row,
              ],
            },
          },
        },
        ui: {
          ...state.ui,
          entryEditors: {
            ...state.ui.entryEditors,
            [section]: null,
          },
          noneFlags: {
            ...state.ui.noneFlags,
            [section]: false,
          },
          touched: {
            ...state.ui.touched,
            [section]: true,
          },
        },
      };
    }

    // -------------------------------------------------
    // UPDATE REPEATING ROW
    // -------------------------------------------------

    case "UPDATE_REPEATING_ROW": {
      const {
        section,
        rowId,
        row,
      } = action;

      const currentList =
        state.data.extras.lists[
          section
        ] || [];

      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            lists: {
              ...state.data.extras.lists,
              [section]:
                currentList.map(
                  (item) =>
                    item.id === rowId
                      ? {
                          ...item,
                          ...row,
                        } as HrmsRow
                      : item,
                ),
            },
          },
        },
        ui: {
          ...state.ui,
          entryEditors: {
            ...state.ui.entryEditors,
            [section]: null,
          },
        },
      };
    }

    // -------------------------------------------------
    // REMOVE REPEATING ROW
    // -------------------------------------------------

    case "REMOVE_REPEATING_ROW": {
      const {
        section,
        rowId,
      } = action;

      const currentList =
        state.data.extras.lists[
          section
        ] || [];

      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            lists: {
              ...state.data.extras.lists,
              [section]:
                currentList.filter(
                  (item) =>
                    item.id !== rowId,
                ),
            },
          },
        },
      };
    }

    // -------------------------------------------------
    // INLINE EDITOR
    // -------------------------------------------------

    case "SET_ENTRY_EDITOR": {
      return {
        ...state,
        ui: {
          ...state.ui,
          entryEditors: {
            ...state.ui.entryEditors,
            [action.sectionId]:
              action.draft,
          },
        },
      };
    }

    case "CLEAR_ENTRY_EDITOR": {
      return {
        ...state,
        ui: {
          ...state.ui,
          entryEditors: {
            ...state.ui.entryEditors,
            [action.sectionId]:
              null,
          },
        },
      };
    }

    // -------------------------------------------------
    // NONE FLAGS
    // -------------------------------------------------

    case "SET_NONE_FLAG": {
      const {
        sectionId,
        value,
      } = action;

      return {
        ...state,
        ui: {
          ...state.ui,
          noneFlags: {
            ...state.ui.noneFlags,
            [sectionId]:
              value,
          },
          entryEditors: value
            ? {
                ...state.ui.entryEditors,
                [sectionId]: null,
              }
            : state.ui.entryEditors,
          touched: {
            ...state.ui.touched,
            [sectionId]: true,
          },
        },
      };
    }

    // -------------------------------------------------
    // TRACK TOUCHED FIELDS
    // -------------------------------------------------

    case "SET_TOUCHED": {
      return {
        ...state,
        ui: {
          ...state.ui,
          touched: {
            ...state.ui.touched,
            [action.key]:
              true,
          },
        },
      };
    }

    // -------------------------------------------------
    // ACTIVE STEP
    // -------------------------------------------------

    case "SET_ACTIVE_STEP": {
      return {
        ...state,
        ui: {
          ...state.ui,
          activeStep:
            action.step,
        },
      };
    }

    // -------------------------------------------------
    // ACTIVE SECTION
    // -------------------------------------------------

    case "SET_ACTIVE_SECTION": {
      return {
        ...state,
        ui: {
          ...state.ui,
          activeSection:
            action.sectionId,
        },
      };
    }

    // -------------------------------------------------
    // ATTEMPTED CREATE
    // -------------------------------------------------

    case "SET_ATTEMPTED_CREATE": {
      return {
        ...state,
        ui: {
          ...state.ui,
          attemptedCreate:
            action.value,
        },
      };
    }

    // -------------------------------------------------
    // LOAD EXISTING EMPLOYEE
    // -------------------------------------------------

    case "LOAD_DATA": {
      return {
        ...state,
        data: {
          employee:
            action.employee,
          extras:
            action.extras ||
            emptyHrmsExtras(),
          documents: [],
        },
      };
    }

    // -------------------------------------------------
    // RESET THE ENTIRE FORM
    // -------------------------------------------------

    case "RESET": {
      return {
        data: {
          employee:
            action.initialData
              ?.employee ||
            INITIAL_EMPLOYEE_RECORD,
          extras:
            action.initialData
              ?.extras ||
            emptyHrmsExtras(),
          documents:
            action.initialData
              ?.documents ||
            [],
        },
        ui: {
          ...INITIAL_UI_STATE,
          entryEditors: {},
          noneFlags: {},
          touched: {},
          lockedSections: {},
        },
      };
    }

    default:
      return state;
  }
}

// =====================================================
// INITIAL STATE FACTORY
// =====================================================

export function createInitialState(
  initial?: Partial<EmployeeFormData>,
): FormFullState {
  return {
    data: {
      employee:
        initial?.employee ||
        INITIAL_EMPLOYEE_RECORD,
      extras:
        initial?.extras ||
        emptyHrmsExtras(),
      documents:
        initial?.documents ||
        [],
    },
    ui: {
      ...INITIAL_UI_STATE,
      entryEditors: {},
      noneFlags: {},
      touched: {},
      lockedSections: {},
    },
  };
}

// =====================================================
// EMPLOYEE FORM STATE HOOK
// =====================================================

export function useEmployeeFormState(
  initialData?: Partial<EmployeeFormData>,
) {
  const [state, dispatch] =
    useReducer(
      formReducer,
      initialData,
      createInitialState,
    );

  // ---------------------------------------------------
  // EMPLOYEE FIELDS
  // ---------------------------------------------------

  const setEmployeeField =
    useCallback(
      (
        key: keyof EmployeeRecord,
        value: unknown,
      ) => {
        dispatch({
          type: "SET_EMPLOYEE_FIELD",
          key,
          value,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // EXTRAS FIELDS
  // ---------------------------------------------------

  const setExtrasField =
    useCallback(
      (
        key: string | HrmsExtras,
        value?: unknown,
      ) => {
        if (
          typeof key === "string"
        ) {
          dispatch({
            type: "SET_EXTRAS_FIELD",
            key,
            value,
          });
        } else {
          dispatch({
            type: "SET_EXTRAS",
            extras: key,
          });
        }
      },
      [],
    );

  // ---------------------------------------------------
  // LISTS
  // ---------------------------------------------------

  const setList =
    useCallback(
      (
        section: string,
        rows: HrmsRow[],
      ) => {
        dispatch({
          type: "SET_LIST",
          section,
          rows,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // DOCUMENTS
  // ---------------------------------------------------

  const setDocuments =
    useCallback(
      (
        documents: NonNullable<
          EmployeeFormData["documents"]
        >,
      ) => {
        dispatch({
          type: "SET_DOCUMENTS",
          documents,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // MULTIPLE EXTRAS
  // ---------------------------------------------------

  const setMultipleExtrasFields =
    useCallback(
      (
        fields: Record<
          string,
          string
        >,
      ) => {
        dispatch({
          type:
            "SET_MULTIPLE_EXTRAS_FIELDS",
          fields,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // REPEATING ROWS
  // ---------------------------------------------------

  const addRepeatingRow =
    useCallback(
      (
        section: string,
        row: HrmsRow,
      ) => {
        dispatch({
          type: "ADD_REPEATING_ROW",
          section,
          row,
        });
      },
      [],
    );

  const updateRepeatingRow =
    useCallback(
      (
        section: string,
        rowId: string,
        row: Partial<HrmsRow>,
      ) => {
        dispatch({
          type:
            "UPDATE_REPEATING_ROW",
          section,
          rowId,
          row,
        });
      },
      [],
    );

  const removeRepeatingRow =
    useCallback(
      (
        section: string,
        rowId: string,
      ) => {
        dispatch({
          type:
            "REMOVE_REPEATING_ROW",
          section,
          rowId,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // ENTRY EDITORS
  // ---------------------------------------------------

  const setEntryEditor =
    useCallback(
      (
        sectionId: string,
        draft: Record<
          string,
          string
        > | null,
      ) => {
        dispatch({
          type: "SET_ENTRY_EDITOR",
          sectionId,
          draft,
        });
      },
      [],
    );

  const clearEntryEditor =
    useCallback(
      (
        sectionId: string,
      ) => {
        dispatch({
          type:
            "CLEAR_ENTRY_EDITOR",
          sectionId,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // NONE FLAGS
  // ---------------------------------------------------

  const setNoneFlag =
    useCallback(
      (
        sectionId: string,
        value: boolean,
      ) => {
        dispatch({
          type: "SET_NONE_FLAG",
          sectionId,
          value,
        });
      },
      [],
    );

  const toggleNoneFlag =
    useCallback(
      (sectionId: string) => {
        dispatch({
          type: "SET_NONE_FLAG",
          sectionId,
          value:
            !state.ui.noneFlags[
              sectionId
            ],
        });
      },
      [state.ui.noneFlags],
    );

  // ---------------------------------------------------
  // TOUCH TRACKING
  // ---------------------------------------------------

  const setTouched =
    useCallback(
      (key: string) => {
        dispatch({
          type: "SET_TOUCHED",
          key,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // STEP AND SECTION
  // ---------------------------------------------------

  const setActiveStep =
    useCallback(
      (step: number) => {
        dispatch({
          type: "SET_ACTIVE_STEP",
          step,
        });
      },
      [],
    );

  const setActiveSection =
    useCallback(
      (sectionId: string) => {
        dispatch({
          type: "SET_ACTIVE_SECTION",
          sectionId,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // ATTEMPTED CREATE
  // ---------------------------------------------------

  const setAttemptedCreate =
    useCallback(
      (value: boolean) => {
        dispatch({
          type:
            "SET_ATTEMPTED_CREATE",
          value,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // LOAD DATA
  // ---------------------------------------------------

  const loadData =
    useCallback(
      (
        employee:
          EmployeeRecord,
        extras?: HrmsExtras,
      ) => {
        dispatch({
          type: "LOAD_DATA",
          employee,
          extras,
        });
      },
      [],
    );

  // ---------------------------------------------------
  // RESET
  // ---------------------------------------------------

  const reset =
    useCallback(
      (
        data?: Partial<
          EmployeeFormData
        >,
      ) => {
        dispatch({
          type: "RESET",
          initialData: data,
        });
      },
      [],
    );

  // ===================================================
  // PUBLIC HOOK API
  // ===================================================

  return {
    state,
    dispatch,
    setEmployeeField,
    setExtrasField,
    setList,
    setDocuments,
    setMultipleExtrasFields,
    addRepeatingRow,
    updateRepeatingRow,
    removeRepeatingRow,
    setEntryEditor,
    clearEntryEditor,
    setNoneFlag,
    toggleNoneFlag,
    setTouched,
    setActiveStep,
    setActiveSection,
    setAttemptedCreate,
    loadData,
    reset,
  };
}
