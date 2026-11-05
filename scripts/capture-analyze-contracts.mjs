#!/usr/bin/env node
/**
 * Captures the REAL analyze response for every generated fixture.
 *
 * Usage: node scripts/capture-analyze-contracts.mjs
 * Env:   BACKEND_URL (default http://localhost:4000)
 *        E2E_ADMIN_USER / E2E_ADMIN_PASSWORD (default admin / Admin@123)
 *
 * Writes test/contracts/analyze/<name>.json with the untouched response body.
 * Component and hook tests read these files; they never hand-write an analyze
 * response. Re-run this script (never edit the JSON by hand) when the endpoint
 * or the fixtures change.
 */
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const OUT_DIR = join(ROOT, "test", "contracts", "analyze");
const FIXTURE_DIR = resolve(ROOT, "..", "oms-backend", "test", "fixtures", "documents");

const BACKEND = (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "");
const USER = process.env.E2E_ADMIN_USER || "admin";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD || "Admin@123";

/** The generated set the acceptance criteria name. */
const CASES = [
  { name: "passport-clean", file: "passport_clean.png", typeCode: "PASSPORT" },
  { name: "passport-blurred", file: "passport_blurred.png", typeCode: "PASSPORT" },
  { name: "passport-rotated", file: "passport_rotated_90.png", typeCode: "PASSPORT" },
  { name: "emirates-id-front", file: "emirates_id_front.png", typeCode: "EMIRATES_ID" },
  { name: "emirates-id-back", file: "emirates_id_back.png", typeCode: "EMIRATES_ID" },
  { name: "digital-pdf", file: "digital_text.pdf", typeCode: "PASSPORT" },
  { name: "scanned-pdf", file: "scanned.pdf", typeCode: "PASSPORT" },
  { name: "unreadable", file: "passport_unreadable.png", typeCode: "PASSPORT" },
];

function mimeFor(file) {
  if (file.endsWith(".pdf")) return "application/pdf";
  if (file.endsWith(".png")) return "image/png";
  if (file.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

async function login() {
  const res = await fetch(`${BACKEND}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: USER, password: PASSWORD, confirmRevokeOldest: true }),
  });
  const json = await res.json();
  const token = json?.data?.accessToken;
  if (!token) {
    throw new Error(`Login failed (${res.status}): ${JSON.stringify(json).slice(0, 300)}`);
  }
  return token;
}

async function stage(token, testCase) {
  const bytes = readFileSync(join(FIXTURE_DIR, testCase.file));
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: mimeFor(testCase.file) }), testCase.file);
  form.append("purpose", "DOCUMENT");
  form.append("typeCode", testCase.typeCode);

  const res = await fetch(`${BACKEND}/api/v1/workforce/employee-files/staging`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const json = await res.json();
  if (!res.ok || !json?.data?.stagingId) {
    throw new Error(`Staging failed for ${testCase.file} (${res.status}): ${JSON.stringify(json).slice(0, 300)}`);
  }
  return json.data.stagingId;
}

async function analyze(token, stagingId) {
  const res = await fetch(
    `${BACKEND}/api/v1/workforce/employee-files/staging/${encodeURIComponent(stagingId)}/analyze`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
    }
  );
  return { status: res.status, body: await res.json() };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const token = await login();
  console.log(`Capturing ${CASES.length} cases from ${BACKEND}`);

  for (const testCase of CASES) {
    const stagingId = await stage(token, testCase);
    const { status, body } = await analyze(token, stagingId);

    const record = {
      fixture: testCase.file,
      typeCode: testCase.typeCode,
      request: {
        method: "POST",
        path: "/api/v1/workforce/employee-files/staging/{stagingId}/analyze",
      },
      stagingId,
      capturedAt: new Date().toISOString(),
      status,
      body,
    };

    const target = join(OUT_DIR, `${testCase.name}.json`);
    writeFileSync(target, JSON.stringify(record, null, 2) + "\n");
    const fields = body?.data?.fields;
    console.log(
      `  ${testCase.name.padEnd(20)} status=${status} readable=${body?.data?.readable}` +
        ` number=${fields?.documentNumber?.value ?? "null"}` +
        ` issue=${fields?.issueDate?.value ?? "null"}` +
        ` expiry=${fields?.expiryDate?.value ?? "null"}`
    );
  }

  console.log(`Wrote ${CASES.length} contracts to ${OUT_DIR}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
