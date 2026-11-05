/**
 * Review-step fill rules (DF14 task 4/5).
 *
 * Every case uses a CAPTURED analyze response from test/contracts/analyze/ —
 * no hand-written analyze payloads.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { assertAnalyzeResponse, toIsoDate } from "../analyze-contract";
import {
  applyAnalysis,
  canUseWhatWeRead,
  dateSourceFor,
  emptyReviewFill,
  markTouched,
  suggestTypeChange,
  useWhatWeRead,
} from "../review-fill";
import type { AnalyzeResponse } from "../types";

const CONTRACT_DIR = join(process.cwd(), "test", "contracts", "analyze");

function captured(name: string): AnalyzeResponse {
  const raw = JSON.parse(readFileSync(join(CONTRACT_DIR, `${name}.json`), "utf8"));
  return assertAnalyzeResponse(raw.body.data);
}

const cleanPassport = captured("passport-clean");
const idFront = captured("emirates-id-front");
const idBack = captured("emirates-id-back");
const unreadable = captured("unreadable");

describe("review fill: a reading fills every untouched field", () => {
  it("fills number and both dates from the clean passport", () => {
    const { state, filled } = applyAnalysis(emptyReviewFill(), cleanPassport);

    expect(state.values).toEqual({
      documentNumber: "P12345678",
      issueDate: "2020-01-15",
      expiryDate: "2030-01-14",
    });
    expect(filled.sort()).toEqual(["documentNumber", "expiryDate", "issueDate"]);
    expect(state.tags.documentNumber).toBe("verified");
    expect(state.tags.issueDate).toBe("read");
    expect(state.tags.expiryDate).toBe("verified");
  });

  it("leaves a field the card did not give empty, without inventing a value", () => {
    const { state } = applyAnalysis(emptyReviewFill(), idBack);

    expect(state.values.issueDate).toBe("");
    expect(state.tags.issueDate).toBe("none");
    expect(state.values.documentNumber).toBe("784198512");
  });

  it("does not fill anything from an unreadable image", () => {
    const { state, filled } = applyAnalysis(emptyReviewFill(), unreadable);

    expect(filled).toEqual([]);
    expect(state.values).toEqual({
      documentNumber: "",
      issueDate: "",
      expiryDate: "",
    });
    expect(state.tags).toEqual({
      documentNumber: "none",
      issueDate: "none",
      expiryDate: "none",
    });
  });
});

describe("review fill: a field the person typed is never overwritten", () => {
  it("keeps the typed value when the reading arrives afterwards", () => {
    const typed = markTouched(emptyReviewFill(), "expiryDate", "2031-12-31");
    const { state, skipped } = applyAnalysis(typed, cleanPassport);

    expect(state.values.expiryDate).toBe("2031-12-31");
    expect(state.tags.expiryDate).toBe("changed");
    expect(skipped).toContain("expiryDate");
    // the untouched fields are still filled
    expect(state.values.documentNumber).toBe("P12345678");
  });

  it("keeps a field the person typed and then cleared (still theirs)", () => {
    const typed = markTouched(emptyReviewFill(), "documentNumber", "");
    const { state } = applyAnalysis(typed, cleanPassport);

    expect(state.values.documentNumber).toBe("");
    expect(state.tags.documentNumber).toBe("none");
  });
});

describe("review fill: a late reading announces what it filled", () => {
  it("flags the fill as late only when the form was already on screen", () => {
    const first = applyAnalysis(emptyReviewFill(), cleanPassport);
    expect(first.state.lastFillWasLate).toBe(false);

    const second = applyAnalysis(first.state, idFront);
    expect(second.state.lastFillWasLate).toBe(true);
    expect(second.filled.length).toBeGreaterThan(0);
  });

  it("counts only the still-empty fields it filled late", () => {
    const typed = markTouched(emptyReviewFill(), "documentNumber", "X1");
    const { state, filled } = applyAnalysis(typed, cleanPassport);

    // The person had already typed, so this is a late result: it announces two.
    expect(state.lastFillWasLate).toBe(true);
    expect(filled).toEqual(["issueDate", "expiryDate"]);
    expect(state.values.documentNumber).toBe("X1");
  });
});

describe("review fill: 'Use what we read' undoes the person's edit", () => {
  it("restores the card value and its tag", () => {
    const first = applyAnalysis(emptyReviewFill(), cleanPassport).state;
    const edited = markTouched(first, "expiryDate", "2033-01-15");
    expect(canUseWhatWeRead(edited, "expiryDate")).toBe(true);

    const restored = useWhatWeRead(edited, "expiryDate");
    expect(restored.values.expiryDate).toBe("2030-01-14");
    expect(restored.tags.expiryDate).toBe("verified");
    expect(canUseWhatWeRead(restored, "expiryDate")).toBe(false);
  });

  it("offers nothing to restore for a field that was never read", () => {
    const first = applyAnalysis(emptyReviewFill(), idBack).state;
    const typed = markTouched(first, "issueDate", "2021-05-10");

    expect(canUseWhatWeRead(typed, "issueDate")).toBe(false);
    expect(useWhatWeRead(typed, "issueDate")).toBe(typed);
  });
});

describe("review fill: saved dateSource follows the tags", () => {
  it("is EXTRACTED for untouched read values", () => {
    expect(dateSourceFor(applyAnalysis(emptyReviewFill(), cleanPassport).state)).toBe(
      "EXTRACTED"
    );
  });

  it("is EXTRACTED_EDITED once the person changes a read value", () => {
    const first = applyAnalysis(emptyReviewFill(), cleanPassport).state;
    expect(dateSourceFor(markTouched(first, "issueDate", "2021-01-01"))).toBe(
      "EXTRACTED_EDITED"
    );
  });

  it("is MANUAL when nothing was read", () => {
    expect(dateSourceFor(applyAnalysis(emptyReviewFill(), unreadable).state)).toBe("MANUAL");
  });
});

describe("date normalisation protects the date input", () => {
  it("accepts the format the API returns", () => {
    expect(toIsoDate("2020-01-15")).toBe("2020-01-15");
  });

  it("normalises a printed date instead of leaving the input blank", () => {
    expect(toIsoDate("15/01/2020")).toBe("2020-01-15");
    expect(toIsoDate("15.01.2020")).toBe("2020-01-15");
    expect(toIsoDate("2020/01/15")).toBe("2020-01-15");
  });

  it("drops an impossible date rather than showing an empty box with a 'read' tag", () => {
    expect(toIsoDate("2030-13-01")).toBeNull();
    expect(toIsoDate("2030-02-30")).toBeNull();
    expect(toIsoDate("not a date")).toBeNull();
  });
});

// Regression for the second confirmed gap: a result for another document type
// used to be applied silently under the chosen type and never surfaced.
describe("a result for another document type", () => {
  const known = ["PASSPORT", "EMIRATES_ID", "VISA", "LABOUR_CARD"];

  it("is offered as a switch instead of being discarded", () => {
    expect(
      suggestTypeChange({
        suggestedCode: "EMIRATES_ID",
        selectedCode: "PASSPORT",
        dismissedCode: null,
        knownCodes: known,
      })
    ).toBe("EMIRATES_ID");
  });

  it("stops being offered once the person keeps the type they chose", () => {
    expect(
      suggestTypeChange({
        suggestedCode: "EMIRATES_ID",
        selectedCode: "PASSPORT",
        dismissedCode: "EMIRATES_ID",
        knownCodes: known,
      })
    ).toBeNull();
  });

  it("is not offered when it matches the chosen type", () => {
    expect(
      suggestTypeChange({
        suggestedCode: "PASSPORT",
        selectedCode: "PASSPORT",
        dismissedCode: null,
        knownCodes: known,
      })
    ).toBeNull();
  });

  it("never offers a type the registry does not know", () => {
    expect(
      suggestTypeChange({
        suggestedCode: "SOMETHING_ELSE",
        selectedCode: "PASSPORT",
        dismissedCode: null,
        knownCodes: known,
      })
    ).toBeNull();
  });

  it("does nothing when the reading suggested no type", () => {
    expect(
      suggestTypeChange({
        suggestedCode: null,
        selectedCode: "PASSPORT",
        dismissedCode: null,
        knownCodes: known,
      })
    ).toBeNull();
  });
});
