import assert from "node:assert/strict";
import {
  displayOrNotGiven,
  formatEmiratesIdMask,
  formatIntakeDateDubai,
  formatRelativeDaysDubai,
  getEntryStatusLabel,
  getLinkStateLabel,
  getMatchResultLabel,
  getRoundStatusLabel,
} from "./labels.ts";

// Entry statuses (HR and vendor words + tones)
const entryCases: Array<[string, boolean | undefined, string, string, string, boolean]> = [
  ["DRAFT", false, "Draft", "Draft", "neutral", false],
  ["DRAFT", true, "Draft", "Ready to submit", "success", false],
  ["SUBMITTED", false, "Submitted", "Submitted", "info", false],
  ["IN_REVIEW", false, "In review", "With DIEZ", "info", false],
  ["APPROVED", false, "Approved", "Accepted", "success", false],
  ["SENT_BACK", false, "Sent back", "Sent back", "warning", false],
  ["REJECTED", false, "Rejected", "Not accepted", "danger", false],
  ["IMPORTED", false, "Imported", "Accepted", "success", true],
  ["LINKED", false, "Linked to employee", "Accepted", "success", true],
];

for (const [code, isReady, hr, vendor, tone, solid] of entryCases) {
  const s = getEntryStatusLabel(code, isReady);
  assert.equal(s.hrLabel, hr, `${code} hrLabel`);
  assert.equal(s.vendorLabel, vendor, `${code} vendorLabel`);
  assert.equal(s.tone, tone, `${code} tone`);
  assert.equal(Boolean(s.solid), solid, `${code} solid`);
}

// Round statuses
assert.equal(getRoundStatusLabel("DRAFT").hrLabel, "Draft");
assert.equal(getRoundStatusLabel("OPEN").tone, "success");
assert.equal(getRoundStatusLabel("CLOSED").hrLabel, "Closed");

// Link states
assert.equal(getLinkStateLabel("NOT_SENT").hrLabel, "Not sent");
assert.equal(getLinkStateLabel("SENT").tone, "info");
assert.equal(getLinkStateLabel("OPENED").tone, "success");
assert.equal(getLinkStateLabel("LOCKED", "14:35").hrLabel, "Locked until 14:35");
assert.equal(getLinkStateLabel("REVOKED").tone, "danger");

// Match results
assert.equal(getMatchResultLabel("EXISTING_EMPLOYEE").hrLabel, "Already in OMS");
assert.equal(getMatchResultLabel("SAME_VENDOR_TWICE").hrLabel, "Entered twice");
assert.equal(getMatchResultLabel("OTHER_VENDOR").hrLabel, "Also sent by another vendor");
assert.equal(getMatchResultLabel("NOT_CHECKED").hrLabel, "Not checked yet");

// Masks and empty values
assert.equal(formatEmiratesIdMask("784-1992-1234567-3"), "784-••••-•••••••-3");
assert.equal(formatEmiratesIdMask(null), "Not given");
assert.equal(formatEmiratesIdMask("XXXX"), "Not given");
assert.equal(displayOrNotGiven(""), "Not given");
assert.equal(displayOrNotGiven("XXXX"), "Not given");
assert.equal(displayOrNotGiven("TARIQ"), "TARIQ");

// Dubai date helpers
assert.equal(formatIntakeDateDubai("2026-12-29T10:00:00Z"), "29 Dec 2026");
const ref = new Date("2026-12-22T12:00:00+04:00");
assert.equal(formatRelativeDaysDubai("2026-12-29T12:00:00+04:00", ref), "in 7 days");
assert.equal(formatRelativeDaysDubai("2026-12-20T12:00:00+04:00", ref), "2 days ago");
assert.equal(formatRelativeDaysDubai("2026-12-22T02:00:00+04:00", ref), "today");

console.log(`LABELS TESTS PASSED: ${entryCases.length + 19} assertions`);
