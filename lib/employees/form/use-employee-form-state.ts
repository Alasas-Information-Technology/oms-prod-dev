"use client";

import { useReducer, useCallback, useMemo } from "react";
import type {
  EmployeeRecord,
  HrmsExtras,
  HrmsRow,
  EmployeeFormData,
  FormUiState,
} from "./types";
import { emptyHrmsExtras } from "@/components/oms/employees/employee-hrms";

export const INITIAL_EMPLOYEE_RECORD: EmployeeRecord = {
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

export const INITIAL_UI_STATE: FormUiState = {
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

export type FormAction =
  | { type: "SET_EMPLOYEE_FIELD"; key: keyof EmployeeRecord; value: unknown }
  | { type: "SET_EXTRAS_FIELD"; key: string; value: unknown }
  | { type: "SET_EXTRAS"; extras: HrmsExtras }
  | { type: "SET_LIST"; section: string; rows: HrmsRow[] }
  | { type: "SET_DOCUMENTS"; documents: NonNullable<EmployeeFormData["documents"]> }
  | { type: "SET_MULTIPLE_EXTRAS_FIELDS"; fields: Record<string, string> }
  | { type: "ADD_REPEATING_ROW"; section: string; row: HrmsRow }
  | { type: "UPDATE_REPEATING_ROW"; section: string; rowId: string; row: Partial<HrmsRow> }
  | { type: "REMOVE_REPEATING_ROW"; section: string; rowId: string }
  | { type: "SET_ENTRY_EDITOR"; sectionId: string; draft: Record<string, string> | null }
  | { type: "CLEAR_ENTRY_EDITOR"; sectionId: string }
  | { type: "SET_NONE_FLAG"; sectionId: string; value: boolean }
  | { type: "SET_TOUCHED"; key: string }
  | { type: "SET_ACTIVE_STEP"; step: number }
  | { type: "SET_ACTIVE_SECTION"; sectionId: string }
  | { type: "SET_ATTEMPTED_CREATE"; value: boolean }
  | { type: "LOAD_DATA"; employee: EmployeeRecord; extras?: HrmsExtras }
  | { type: "RESET"; initialData?: Partial<EmployeeFormData> };

export function formReducer(
  state: FormFullState,
  action: FormAction
): FormFullState {
  switch (action.type) {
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

    case "SET_EXTRAS_FIELD": {
      const { key, value } = action;
      const updatedFields: Record<string, string> = {
        ...state.data.extras.fields,
        [key]: value == null ? "" : String(value),
      };

      // Automatic mirror of present address to permanent address if sameAsPresent === "Yes"
      if (key.startsWith("present_") && updatedFields.sameAsPresent === "Yes") {
        const permKey = `permanent_${key.slice("present_".length)}`;
        updatedFields[permKey] = value == null ? "" : String(value);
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

    case "SET_EXTRAS": {
      return {
        ...state,
        data: { ...state.data, extras: action.extras },
        ui: { ...state.ui, touched: { ...state.ui.touched, extras: true } },
      };
    }

    case "SET_LIST": {
      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            lists: { ...state.data.extras.lists, [action.section]: action.rows },
          },
        },
        ui: {
          ...state.ui,
          noneFlags: { ...state.ui.noneFlags, [action.section]: false },
          touched: { ...state.ui.touched, [action.section]: true },
          entryEditors: { ...state.ui.entryEditors, [action.section]: null },
        },
      };
    }

    case "SET_DOCUMENTS": {
      return {
        ...state,
        data: { ...state.data, documents: action.documents },
        ui: { ...state.ui, touched: { ...state.ui.touched, documents: true } },
      };
    }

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

    case "ADD_REPEATING_ROW": {
      const { section, row } = action;
      const currentList = state.data.extras.lists[section] || [];
      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            lists: {
              ...state.data.extras.lists,
              [section]: [...currentList, row],
            },
          },
        },
        ui: {
          ...state.ui,
          // Clear any active inline editor for this section on successful add
          entryEditors: {
            ...state.ui.entryEditors,
            [section]: null,
          },
          noneFlags: {
            ...state.ui.noneFlags,
            [section]: false, // Adding a row clears "None" flag
          },
          touched: {
            ...state.ui.touched,
            [section]: true,
          },
        },
      };
    }

    case "UPDATE_REPEATING_ROW": {
      const { section, rowId, row } = action;
      const currentList = state.data.extras.lists[section] || [];
      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            lists: {
              ...state.data.extras.lists,
              [section]: currentList.map((item) =>
                item.id === rowId ? ({ ...item, ...row } as HrmsRow) : item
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

    case "REMOVE_REPEATING_ROW": {
      const { section, rowId } = action;
      const currentList = state.data.extras.lists[section] || [];
      return {
        ...state,
        data: {
          ...state.data,
          extras: {
            ...state.data.extras,
            lists: {
              ...state.data.extras.lists,
              [section]: currentList.filter((item) => item.id !== rowId),
            },
          },
        },
      };
    }

    case "SET_ENTRY_EDITOR": {
      return {
        ...state,
        ui: {
          ...state.ui,
          entryEditors: {
            ...state.ui.entryEditors,
            [action.sectionId]: action.draft,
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
            [action.sectionId]: null,
          },
        },
      };
    }

    case "SET_NONE_FLAG": {
      const { sectionId, value } = action;
      return {
        ...state,
        ui: {
          ...state.ui,
          noneFlags: {
            ...state.ui.noneFlags,
            [sectionId]: value,
          },
          // If ticking "None", clear any active dirty editor in that section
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

    case "SET_TOUCHED": {
      return {
        ...state,
        ui: {
          ...state.ui,
          touched: {
            ...state.ui.touched,
            [action.key]: true,
          },
        },
      };
    }

    case "SET_ACTIVE_STEP": {
      return {
        ...state,
        ui: {
          ...state.ui,
          activeStep: action.step,
        },
      };
    }

    case "SET_ACTIVE_SECTION": {
      return {
        ...state,
        ui: {
          ...state.ui,
          activeSection: action.sectionId,
        },
      };
    }

    case "SET_ATTEMPTED_CREATE": {
      return {
        ...state,
        ui: {
          ...state.ui,
          attemptedCreate: action.value,
        },
      };
    }

    case "LOAD_DATA": {
      return {
        ...state,
        data: {
          employee: action.employee,
          extras: action.extras || emptyHrmsExtras(),
          documents: [], // documents handled separately
        },
      };
    }

    case "RESET": {
      return {
        data: {
          employee: action.initialData?.employee || INITIAL_EMPLOYEE_RECORD,
          extras: action.initialData?.extras || emptyHrmsExtras(),
          documents: action.initialData?.documents || [],
        },
        ui: INITIAL_UI_STATE,
      };
    }

    default:
      return state;
    }
  }

export function createInitialState(
  initial?: Partial<EmployeeFormData>
): FormFullState {
  return {
    data: {
      employee: initial?.employee || INITIAL_EMPLOYEE_RECORD,
      extras: initial?.extras || emptyHrmsExtras(),
      documents: initial?.documents || [],
    },
    ui: INITIAL_UI_STATE,
  };
}

/**
 * Custom hook wrapping the employee form state reducer.
 * Holds the unchanged EmployeeRecord and extras shapes plus UI-only state:
 * - entryEditors: inline editors for repeating sections
 * - noneFlags: "None" / not-applicable flags per section
 * - touched: which fields/sections have been touched
 */
export function useEmployeeFormState(
  initialData?: Partial<EmployeeFormData>
) {
  const [state, dispatch] = useReducer(
    formReducer,
    initialData,
    createInitialState
  );

  const setEmployeeField = useCallback(
    (key: keyof EmployeeRecord, value: unknown) => {
      dispatch({ type: "SET_EMPLOYEE_FIELD", key, value });
    },
    []
  );

  const setExtrasField = useCallback((key: string | HrmsExtras, value?: unknown) => {
    if (typeof key === "string") {
      dispatch({ type: "SET_EXTRAS_FIELD", key, value });
    } else {
      // Compatibility for older callers that replace the extras object at once.
      dispatch({ type: "SET_EXTRAS", extras: key });
    }
  }, []);

  const setList = useCallback((section: string, rows: HrmsRow[]) => {
    dispatch({ type: "SET_LIST", section, rows });
  }, []);

  const setDocuments = useCallback((documents: NonNullable<EmployeeFormData["documents"]>) => {
    dispatch({ type: "SET_DOCUMENTS", documents });
  }, []);

  const setMultipleExtrasFields = useCallback(
    (fields: Record<string, string>) => {
      dispatch({ type: "SET_MULTIPLE_EXTRAS_FIELDS", fields });
    },
    []
  );

  const addRepeatingRow = useCallback((section: string, row: HrmsRow) => {
    dispatch({ type: "ADD_REPEATING_ROW", section, row });
  }, []);

  const updateRepeatingRow = useCallback(
    (section: string, rowId: string, row: Partial<HrmsRow>) => {
      dispatch({ type: "UPDATE_REPEATING_ROW", section, rowId, row });
    },
    []
  );

  const removeRepeatingRow = useCallback(
    (section: string, rowId: string) => {
      dispatch({ type: "REMOVE_REPEATING_ROW", section, rowId });
    },
    []
  );

  const setEntryEditor = useCallback(
    (sectionId: string, draft: Record<string, string> | null) => {
      dispatch({ type: "SET_ENTRY_EDITOR", sectionId, draft });
    },
    []
  );

  const clearEntryEditor = useCallback((sectionId: string) => {
    dispatch({ type: "CLEAR_ENTRY_EDITOR", sectionId });
  }, []);

  const setNoneFlag = useCallback((sectionId: string, value: boolean) => {
    dispatch({ type: "SET_NONE_FLAG", sectionId, value });
  }, []);

  const toggleNoneFlag = useCallback(
    (sectionId: string) => {
      dispatch({
        type: "SET_NONE_FLAG",
        sectionId,
        value: !state.ui.noneFlags[sectionId],
      });
    },
    [state.ui.noneFlags]
  );

  const setTouched = useCallback((key: string) => {
    dispatch({ type: "SET_TOUCHED", key });
  }, []);

  const setActiveStep = useCallback((step: number) => {
    dispatch({ type: "SET_ACTIVE_STEP", step });
  }, []);

  const setActiveSection = useCallback((sectionId: string) => {
    dispatch({ type: "SET_ACTIVE_SECTION", sectionId });
  }, []);

  const setAttemptedCreate = useCallback((value: boolean) => {
    dispatch({ type: "SET_ATTEMPTED_CREATE", value });
  }, []);

  const loadData = useCallback(
    (employee: EmployeeRecord, extras?: HrmsExtras) => {
      dispatch({ type: "LOAD_DATA", employee, extras });
    },
    []
  );

  const reset = useCallback((data?: Partial<EmployeeFormData>) => {
    dispatch({ type: "RESET", initialData: data });
  }, []);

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