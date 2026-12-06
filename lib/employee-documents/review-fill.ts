/**
 * Review-step fill rules (DF14 task 4).
 *
 * - Every field the person has not typed in is filled from what was read.
 * - A checked (MRZ-verified) value is tagged `verified`; a read-only value is
 *   tagged `read` and shown in amber.
 * - A field the person has typed in is never overwritten by a later reading.
 * - A reading that arrives after the person started is merged into the fields
 *   that are still empty and reports how many it filled, so the UI can say
 *   "We filled in 2 details from the card".
 * - Every field keeps the value that was read so "Use what we read" can undo
 *   the person's own edit.
 */

import type { AnalyzeResponse, ReadingTagState } from "./types";
import { readAnalysisField } from "./analyze-contract";

export type ReviewFieldKey = "documentNumber" | "issueDate" | "expiryDate";

export const REVIEW_FIELDS: ReviewFieldKey[] = [
  "documentNumber",
  "issueDate",
  "expiryDate",
];

export interface ReviewFillState {
  values: Record<ReviewFieldKey, string>;
  tags: Record<ReviewFieldKey, ReadingTagState>;
  /** True once the person has typed in the field. */
  touched: Record<ReviewFieldKey, boolean>;
  /** The raw value the card gave us, kept for "Use what we read". */
  read: Record<ReviewFieldKey, string | null>;
  /** Whether the card value for this field was check-digit verified. */
  verified: Record<ReviewFieldKey, boolean>;
  /** Fields filled by the most recent merge (drives the announcement). */
  lastFilled: ReviewFieldKey[];
  /** True when that merge landed after the person could already see the form. */
  lastFillWasLate: boolean;
}

export function emptyReviewFill(): ReviewFillState {
  return {
    values: { documentNumber: "", issueDate: "", expiryDate: "" },
    tags: { documentNumber: "none", issueDate: "none", expiryDate: "none" },
    touched: { documentNumber: false, issueDate: false, expiryDate: false },
    read: { documentNumber: null, issueDate: null, expiryDate: null },
    verified: { documentNumber: false, issueDate: false, expiryDate: false },
    lastFilled: [],
    lastFillWasLate: false,
  };
}

function tagFor(verified: boolean): ReadingTagState {
  return verified ? "verified" : "read";
}

/**
 * Merges a reading into the form.
 *
 * Untouched fields always follow the newest reading (so a corrected or late
 * reading updates them). A field the person typed in is left exactly as it is.
 */
export function applyAnalysis(
  state: ReviewFillState,
  analysis: AnalyzeResponse | null | undefined
): { state: ReviewFillState; filled: ReviewFieldKey[]; skipped: ReviewFieldKey[] } {
  if (!analysis) {
    return { state, filled: [], skipped: [] };
  }

  const next: ReviewFillState = {
    values: { ...state.values },
    tags: { ...state.tags },
    touched: { ...state.touched },
    read: { ...state.read },
    verified: { ...state.verified },
    lastFilled: [],
    lastFillWasLate: false,
  };

  const filled: ReviewFieldKey[] = [];
  const skipped: ReviewFieldKey[] = [];

  const wasVisible =
    Object.values(state.values).some((value) => value !== "") ||
    Object.values(state.touched).some(Boolean);

  for (const key of REVIEW_FIELDS) {
    const reading = readAnalysisField(analysis, key);
    if (!reading) continue;

    next.read[key] = reading.value;
    next.verified[key] = reading.verified;

    if (state.touched[key]) {
      skipped.push(key);
      continue;
    }

    if (next.values[key] !== reading.value) {
      filled.push(key);
    }
    next.values[key] = reading.value;
    next.tags[key] = tagFor(reading.verified);
  }

  next.lastFilled = filled;
  next.lastFillWasLate = filled.length > 0 && wasVisible;

  return { state: next, filled, skipped };
}

/** Records what the person typed and tags the field as changed. */
export function markTouched(
  state: ReviewFillState,
  key: ReviewFieldKey,
  value: string
): ReviewFillState {
  const readValue = state.read[key];
  const isUnchanged =
    readValue !== null && value.trim() === readValue.trim();

  return {
    ...state,
    values: { ...state.values, [key]: value },
    touched: { ...state.touched, [key]: true },
    tags: {
      ...state.tags,
      [key]: isUnchanged ? tagFor(state.verified[key]) : value ? "changed" : "none",
    },
    lastFilled: [],
    lastFillWasLate: false,
  };
}

/** "Use what we read": puts the card value back and clears the person's edit. */
export function useWhatWeRead(
  state: ReviewFillState,
  key: ReviewFieldKey
): ReviewFillState {
  const readValue = state.read[key];
  if (readValue === null) return state;

  return {
    ...state,
    values: { ...state.values, [key]: readValue },
    touched: { ...state.touched, [key]: false },
    tags: { ...state.tags, [key]: tagFor(state.verified[key]) },
    lastFilled: [],
    lastFillWasLate: false,
  };
}

/** True when the field can offer "Use what we read" (it was read, then edited). */
export function canUseWhatWeRead(state: ReviewFillState, key: ReviewFieldKey): boolean {
  return (
    state.read[key] !== null &&
    state.tags[key] === "changed"
  );
}

/**
 * The type the sheet should OFFER when the reading names a different one.
 *
 * A result for another document type is never applied silently under the chosen
 * type and never thrown away: this returns the suggested code so the sheet can
 * ask "This looks like an Emirates ID. Switch?". Undismissed, known codes only.
 */
export function suggestTypeChange(input: {
  suggestedCode: string | null | undefined;
  selectedCode: string | null | undefined;
  dismissedCode: string | null;
  knownCodes: string[];
}): string | null {
  const suggested = input.suggestedCode ?? null;
  if (!suggested) return null;
  if (suggested === input.selectedCode) return null;
  if (suggested === input.dismissedCode) return null;
  return input.knownCodes.includes(suggested) ? suggested : null;
}

/** How the sheet derives the saved `dateSource` from the tags (spec 6.3). */
export function dateSourceFor(state: ReviewFillState): "MANUAL" | "EXTRACTED" | "EXTRACTED_EDITED" {
  const tags = REVIEW_FIELDS.map((key) => state.tags[key]);
  if (tags.includes("changed")) return "EXTRACTED_EDITED";
  if (tags.includes("verified") || tags.includes("read")) return "EXTRACTED";
  return "MANUAL";
}
