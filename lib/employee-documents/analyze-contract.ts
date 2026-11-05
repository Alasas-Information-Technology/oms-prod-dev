/**
 * Contract for the analyze endpoint (spec 7.3).
 *
 * The server is the source of truth: every captured response in
 * test/contracts/analyze/ must satisfy this validator, and a captured file that
 * drifts from `AnalyzeResponse` fails `__tests__/analyze-contract.test.ts`.
 * Nothing in the UI may invent an analyze response.
 */

import type { AnalyzeResponse, ExtractedField, ReadingTagState } from "./types";

export class AnalyzeContractError extends Error {
  constructor(message: string) {
    super(`Analyze response does not match AnalyzeResponse: ${message}`);
    this.name = "AnalyzeContractError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireField(record: Record<string, unknown>, key: string, path: string): unknown {
  if (!(key in record)) {
    throw new AnalyzeContractError(`missing "${path}.${key}"`);
  }
  return record[key];
}

function assertField(value: unknown, path: string): ExtractedField | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new AnalyzeContractError(`"${path}" must be an object or null`);

  const raw = requireField(value, "value", path);
  if (typeof raw !== "string") throw new AnalyzeContractError(`"${path}.value" must be a string`);

  const source = requireField(value, "source", path);
  if (source !== "MRZ" && source !== "OCR" && source !== "PDF_TEXT") {
    throw new AnalyzeContractError(`"${path}.source" is "${String(source)}"`);
  }

  const verified = requireField(value, "verified", path);
  if (typeof verified !== "boolean") {
    throw new AnalyzeContractError(`"${path}.verified" must be a boolean`);
  }

  const confidence = requireField(value, "confidence", path);
  if (typeof confidence !== "number") {
    throw new AnalyzeContractError(`"${path}.confidence" must be a number`);
  }

  return {
    value: raw,
    source,
    verified,
    confidence,
  };
}

/**
 * Unwraps the `{ success, data, meta }` envelope every API route wraps a response in.
 *
 * The DF14 defect was exactly this: the analyze call handed the envelope to the
 * review form, `analysis.fields` was undefined, and the fill effect had nothing
 * to apply. The unwrapping therefore lives here, next to the type it must
 * satisfy, so a captured envelope can be tested against it.
 */
export function unwrapAnalyzeEnvelope(body: unknown): unknown {
  if (isRecord(body) && isRecord(body.data)) return body.data;
  return body;
}

/**
 * Validates a raw endpoint payload against the TypeScript type.
 * Throws AnalyzeContractError naming the first offending path.
 */
export function assertAnalyzeResponse(value: unknown): AnalyzeResponse {
  if (!isRecord(value)) throw new AnalyzeContractError("the body is not an object");

  if (typeof requireField(value, "readable", "response") !== "boolean") {
    throw new AnalyzeContractError('"readable" must be a boolean');
  }

  const suggestion = requireField(value, "documentTypeSuggestion", "response");
  if (suggestion !== null) {
    if (!isRecord(suggestion)) {
      throw new AnalyzeContractError('"documentTypeSuggestion" must be an object or null');
    }
    if (typeof requireField(suggestion, "code", "documentTypeSuggestion") !== "string") {
      throw new AnalyzeContractError('"documentTypeSuggestion.code" must be a string');
    }
    if (
      typeof requireField(suggestion, "confidence", "documentTypeSuggestion") !== "number"
    ) {
      throw new AnalyzeContractError('"documentTypeSuggestion.confidence" must be a number');
    }
  }

  const fields = requireField(value, "fields", "response");
  if (!isRecord(fields)) throw new AnalyzeContractError('"fields" must be an object');

  for (const key of ["documentNumber", "issueDate", "expiryDate"] as const) {
    assertField(requireField(fields, key, "fields"), `fields.${key}`);
  }

  const warnings = requireField(value, "warnings", "response");
  if (!Array.isArray(warnings)) throw new AnalyzeContractError('"warnings" must be an array');
  warnings.forEach((warning, index) => {
    if (!isRecord(warning)) {
      throw new AnalyzeContractError(`"warnings[${index}]" must be an object`);
    }
    if (typeof warning.code !== "string") {
      throw new AnalyzeContractError(`"warnings[${index}].code" must be a string`);
    }
    if (typeof warning.message !== "string") {
      throw new AnalyzeContractError(`"warnings[${index}].message" must be a string`);
    }
  });

  const regions = requireField(value, "regions", "response");
  if (!Array.isArray(regions)) throw new AnalyzeContractError('"regions" must be an array');
  regions.forEach((region, index) => {
    if (!isRecord(region)) {
      throw new AnalyzeContractError(`"regions[${index}]" must be an object`);
    }
    for (const key of ["field", "page", "x", "y", "w", "h"] as const) {
      if (!(key in region)) {
        throw new AnalyzeContractError(`missing "regions[${index}].${key}"`);
      }
    }
  });

  if (typeof requireField(value, "durationMs", "response") !== "number") {
    throw new AnalyzeContractError('"durationMs" must be a number');
  }

  if (value.holder !== undefined && value.holder !== null && !isRecord(value.holder)) {
    throw new AnalyzeContractError('"holder" must be an object when present');
  }

  if (value.stagingId !== undefined && typeof value.stagingId !== "string") {
    throw new AnalyzeContractError('"stagingId" must be a string when present');
  }

  return value as unknown as AnalyzeResponse;
}

/**
 * Normalises a date returned by the API into the only format an
 * <input type="date"> accepts: YYYY-MM-DD.
 *
 * A date input silently renders an empty box for anything else, which is how a
 * read date can be present in state and invisible on screen. We therefore never
 * put an unvalidated string into the field: if it cannot be normalised to a real
 * calendar date we return null and the field stays empty on purpose.
 */
export function toIsoDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const raw = value.trim();
  if (!raw) return null;

  // Already ISO, optionally with a time component (2020-01-15T00:00:00.000Z)
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/);
  if (iso) {
    return buildIsoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  // Year first with slashes or dots: 2020/01/15
  const yearFirst = raw.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
  if (yearFirst) {
    return buildIsoDate(
      Number(yearFirst[1]),
      Number(yearFirst[2]),
      Number(yearFirst[3])
    );
  }

  // Day first, as printed on the card: 15/01/2020, 15-01-2020, 15.01.2020
  const dayFirst = raw.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);
  if (dayFirst) {
    return buildIsoDate(
      Number(dayFirst[3]),
      Number(dayFirst[2]),
      Number(dayFirst[1])
    );
  }

  return null;
}

function buildIsoDate(year: number, month: number, day: number): string | null {
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

/** Whether the reading is a checked (MRZ-verified) value rather than an unverified read. */
export function tagForField(field: ExtractedField | null | undefined): ReadingTagState {
  if (!field || !field.value) return "none";
  return field.verified ? "verified" : "read";
}

/** Reads one field of an analysis, normalising dates; null when there is nothing usable. */
export function readAnalysisField(
  analysis: AnalyzeResponse,
  key: "documentNumber" | "issueDate" | "expiryDate"
): { value: string; verified: boolean } | null {
  const field = analysis.fields?.[key];
  if (!field || !field.value) return null;

  const value =
    key === "documentNumber" ? field.value.trim() : toIsoDate(field.value);
  if (!value) return null;

  return { value, verified: field.verified };
}
