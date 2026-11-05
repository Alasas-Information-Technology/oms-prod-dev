/**
 * The analyze contract: every captured response must satisfy `AnalyzeResponse`.
 *
 * The JSON in test/contracts/analyze/ is written by
 * `scripts/capture-analyze-contracts.mjs`, which calls the REAL endpoint for each
 * generated fixture. Nothing here is hand-written; if the server changes shape,
 * re-capture, and this test fails until the type and the UI agree again.
 */

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  assertAnalyzeResponse,
  toIsoDate,
  unwrapAnalyzeEnvelope,
} from "../analyze-contract";
import type { AnalyzeResponse } from "../types";

const CONTRACT_DIR = join(process.cwd(), "test", "contracts", "analyze");

interface CapturedCase {
  name: string;
  fixture: string;
  status: number;
  body: { success?: boolean; data?: unknown };
}

function loadCases(): CapturedCase[] {
  return readdirSync(CONTRACT_DIR)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => {
      const raw = JSON.parse(readFileSync(join(CONTRACT_DIR, file), "utf8"));
      return { name: file.replace(/\.json$/, ""), ...raw };
    });
}

const cases = loadCases();

describe("analyze contract (captured from the real endpoint)", () => {
  it("has a capture for every generated fixture the acceptance criteria name", () => {
    expect(cases.map((c) => c.name)).toEqual([
      "digital-pdf",
      "emirates-id-back",
      "emirates-id-front",
      "passport-blurred",
      "passport-clean",
      "passport-rotated",
      "scanned-pdf",
      "unreadable",
    ]);
  });

  for (const captured of cases) {
    describe(captured.name, () => {
      it("was answered by the endpoint with a success envelope", () => {
        expect(captured.status).toBe(200);
        expect(captured.body.success).toBe(true);
        expect(captured.body.data).toBeTypeOf("object");
      });

      it("matches the AnalyzeResponse type", () => {
        // Throws AnalyzeContractError naming the offending path on any drift.
        const analysis: AnalyzeResponse = assertAnalyzeResponse(captured.body.data);
        expect(analysis.fields).toBeTypeOf("object");
        expect(typeof analysis.readable).toBe("boolean");
        expect(Array.isArray(analysis.warnings)).toBe(true);
        expect(Array.isArray(analysis.regions)).toBe(true);
      });

      it("returns dates the review form can show (YYYY-MM-DD or null)", () => {
        const analysis = assertAnalyzeResponse(captured.body.data);
        for (const key of ["issueDate", "expiryDate"] as const) {
          const field = analysis.fields[key];
          if (field === null) continue;
          expect(toIsoDate(field.value), `${captured.name}.${key}`).not.toBeNull();
          expect(toIsoDate(field.value)).toBe(field.value);
        }
      });
    });
  }

  // Regression for the DF14 root cause: the analyze call returned the
  // `{ success, data, meta }` envelope as if it were the analysis, so
  // `analysis.fields` was undefined and the review stayed empty.
  describe("the success envelope (regression for the empty review)", () => {
    for (const captured of cases) {
      it(`${captured.name}: unwrapping yields the analysis the type describes`, () => {
        expect(unwrapAnalyzeEnvelope(captured.body)).toEqual(captured.body.data);
      });

      it(`${captured.name}: the envelope itself is not an analysis`, () => {
        expect(captured.body).not.toHaveProperty("fields");
        expect(() => assertAnalyzeResponse(captured.body)).toThrow(/readable/);
      });
    }

    it("leaves an already unwrapped body alone", () => {
      const analysis = cases[0].body.data;
      expect(unwrapAnalyzeEnvelope(analysis)).toBe(analysis);
    });
  });

  it("rejects an invented shape, so a hand-written mock cannot pass", () => {
    // The old documents-section test used `status`/`source: "VERIFIED"` and no
    // `readable`: exactly what this validator refuses.
    const invented = {
      stagingId: "stg-test-123",
      status: "SUCCESS",
      fields: {
        documentNumber: { value: "A12345678", source: "VERIFIED", confidence: 0.99 },
      },
      warnings: [],
    };
    expect(() => assertAnalyzeResponse(invented)).toThrow(/readable/);
    expect(() =>
      assertAnalyzeResponse({ ...invented, readable: true, documentTypeSuggestion: null })
    ).toThrow(/fields\.documentNumber\.source/);
  });
});
