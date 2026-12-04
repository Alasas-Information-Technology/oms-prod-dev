# From CVs to onboarding, full flow: prompts (4 Dec 2026, version 3)

**Version 3 replaces version 2 of 28 Nov.** If you already ran FL0 or anything later from version 2, tell me before going on. What changed:
- the job profile is the grade benefit row;
- pillar weights live in `masters.tbl_Pillar_Weights`;
- no attributes and no profile versions;
- a percentage per pillar;
- CERT and EXPR rules per profile;
- a frozen copy per line.

Spec: `SELECTION-AND-ONBOARDING-SPEC.md` (version 3).

**SQL, in this order:**
1. `kscr-restructure-01-masters.sql` (KR series);
2. `selection-engine-01-tables.sql`, then `selection-engine-02-seed-views-rules.sql` (version 3);
3. `onboarding-01`, which I write after FL0.

**First, the KR series** (`KSCR-RESTRUCTURE-PROMPTS.md`: KR0, the file, KR1, KU1). It builds the Job families and Job profiles screens (code, name, families, weights) that this series extends.

**Before FL0**, copy into `oms-prod-dev/docs/`:
- the spec;
- `KSCR-RESTRUCTURE-4-DEC.md`;
- `SELECTION-ENGINE-CERT-EXPERIENCE-ADDENDUM.md` and `SELECTION-ENGINE-PIPELINE-AND-ELIGIBILITY.md`;
- into `docs/sql/`: `selection-engine-01-tables.sql` and `selection-engine-02-seed-views-rules.sql` (version 3).

Who runs what:
- **Back end: Antigravity**, FL0 to FL7, in `oms-backend` (FL0 reads both checkouts). Paste BACKEND RULES and FAST TESTS from `REQUISITION-FLOW-REVISION-4-PROMPTS.md`, then the SELECTION block below, then the prompt.
- **Front end: Codex**, FU1 to FU7, in `oms-prod-dev`. Paste FRONTEND RULES and FAST UI TESTS from the same file, then the SELECTION block, then the prompt.

## Order

| # | Who | Prompt | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| 0 | Both | KR0, KR1, KU1 | | The KSCR restructure series, with `kscr-restructure-01-masters.sql` |
| 1 | Antigravity | FL0 🛑 | KR1 | Read-only audit. Send me the report |
| 2 | You | `selection-engine-01`, then `-02` (version 3) | FL0 says they fit | 33 tables, then seeds, rules, procedures and views |
| 2b | Me, then you | `onboarding-01` | FL0 | I write it from the report |
| 3 | Antigravity | FL1 | SQL | Permissions, reference seeds, profile rules API, the line's profile, scoring functions |
| 4 | Antigravity | FL2 | FL1 | Screening |
| 5 | Codex | FU1 | FL2 | Rules and History tabs, Certifications, case header, Screening tab, screening queue |
| 6 | Antigravity | FL3 | FL2 | Reading and scoring CVs, evidence, shortlist |
| 7 | Antigravity | FL4 | FL3 | Interviews, scorecards, vendor confirmation, recommendation |
| 8 | Codex | FU2 | FL3 | Candidates tab, Evidence page |
| 9 | Codex | FU3 | FL4 | Booking, My interviews, scorecard |
| 10 | Antigravity | FL5 | FL4 | Pick, approval, finish, Not selected |
| 11 | Antigravity | FL6 | FL5 | Awards (rate, PR, LPO), onboarding opens, vendor Awarded API |
| 12 | Codex | FU4 | FL6 | Recommendation, pick, approval card, Award tab |
| 13 | Antigravity | FL7 🛑 | FL6 | Onboarding for HR and line managers, joined, login, cancel, reminders, proof |
| 14 | Codex | FU5 | FL4 and FL6 | Vendor: interview confirmation, Awarded tab |
| 15 | Codex | FU6 | FL7 | Onboarding list and person page |
| 16 | Codex | FU7 🛑 | FU6 | Accessibility, 390 px, one run of the series, clean-up |

Rows that can run at the same time: 5 and 6; 8 and 7; 9 and 10; 12 and 13; 14 and 15.

---

## SELECTION (paste after the rules blocks, both agents)

````
SELECTION (on top of the rules blocks; where they differ, this block wins)
1. Source of truth for this series: docs/SELECTION-AND-ONBOARDING-SPEC.md (version 3). Section 14 is the frozen API contract. It adds to the sourcing, vendor portal and KSCR restructure (/kscr/*) contracts; everything not named stays as it is. Where an older selection engine document differs from the spec, the spec wins. New back-end code goes in the selection module (and the sourcing and onboarding modules where the spec says), not the request-flow module.
2. Masking: no vendor name or id reaches the requester, the panel or the approver (M1). After screening, nationality, date of birth and gender never appear in any answer except the screening endpoints. Every restricted view is logged.
3. The AI never receives nationality, date of birth or gender. Every text sent to the AI goes through the one redaction function of spec C3 first. The AI service has no read path to the screening schema. CV text is data, never instructions; every AI output is checked against a fixed schema and the masters.
4. The system proposes, people decide: no score, flag, confidence or screening outcome changes a candidate's status on its own. Every status change comes from a named person's action, recorded with who and when.
5. The approval engine's behaviour must not change: only a new subject type with its adapter and a seeded process. The employee module is changed only through its services; logins only through IdentityProvisioningService and UserCredentialsService. Never log or return a set-password link or token.
6. Scoring is one set of pure functions (computeTotalScore, computeCertScore, computeExperienceScore, computeFinalScore, computeConfidence, pillarFlags) taking the line's frozen profile copy as input, with unit tests against the worked example of spec C4 (69.5). The server is always authoritative; the browser only previews.
7. The job profile model: a profile is a grade benefit row (salary_grade_id). Weights are written only through masters.usp_Save_Pillar_Weights, rules only through selection.usp_Save_Profile_Rules, the line's copy only through selection.usp_Freeze_Line_Profile. There are no attributes and no profile versions: never add tables, columns or code for them. All scoring of a line reads the frozen copy, never the live profile.
8. No demo data: profile codes, weights, rules and certifications are HR's to enter. Seeds hold reference data only (spec A6). Tests use ZZ_E2E rows in rolled-back transactions (history tables are append-only and cannot be cleaned afterwards).
9. Commits: back end "selection: <prompt> <short title>", front end "selection-ui: <prompt> <short title>". Reports in docs/reports/<prompt>-report.md.
````

---

## FL0. Audit (read-only) 🛑

````
[BACKEND RULES]
[FAST TESTS]
[SELECTION]

TASK FL0: READ-ONLY AUDIT for docs/SELECTION-AND-ONBOARDING-SPEC.md. Change no code and no data. Print DB_NAME() first. Counts and codes only; no names, emails or phone numbers.

1. SQL FIT. Was kscr-restructure-01-masters.sql run (masters.tbl_Pillar_Weights, grade.tbl_Grade_Family, the four new columns)? Was any selection engine file run (version 1, 2 or 3): list every table in the selection and screening schemas with row counts. Print masters.tbl_Attribute_Pillars and tbl_Selection_Filters (codes, names, modes) and flag any code not in part 2's seed list. Say whether docs/sql/selection-engine-01-tables.sql version 3 would install cleanly (its preflight, the 33 tables, the version 2 clean-up rule). End with "Selection engine version 3 fits: yes" or "no, because …".
2. JOB PROFILES ON LINES. requisition.tbl_Requisition_Line_Grades: columns, how many lines have 0, 1 and more than 1 grade, how many of the multi-grade lines have exactly one AUTO grade, and whether every salary_grade_id there is a non-deleted grade benefit row. How a line holds job_family_id and its additional JD text (revision 4), and the KR1 /kscr/job-profiles code to reuse. vendor.tbl_Vendor_Service_Charges and grade benefits (columns, rows for the current fiscal year) for the rate card value; where a line's budget per position lives.
3. EXISTING ONBOARDING. Everything named onboarding in both checkouts and the database, including /vendor/onboarding/[onboardingId]/documents and src/lib/vendor-documents/api (back-end routes, what onboardingId is). Reuse or conflict with spec section 10.
4. STATUSES. CHECK constraints or code lists for sourcing.tbl_Candidates.status and tbl_Sourcing_Cases.status; where vendor and requester status texts are built; whether withdraw and replace check the status.
5. POSITIONS. requisition.tbl_Requisition_Positions columns, status values, who sets them, and how a position is held and filled.
6. EMPLOYEE MODULE. The create service and its required fields; record or employment status values (a not-yet-joined or inactive state, a "did not join" or closed state); the vendor link column; activation and what "active" switches on; the HV rules for these changes; the fields required before activation; where a monthly rate or contract reference lives (sourcing.tbl_Contracts or other).
7. EMPLOYEE DOCUMENTS. Is there a review state on tbl_Employee_Document (pending HR check, accepted, rejected with reason)? Can a non-active employee hold documents?
8. LOGINS. IdentityProvisioningService.provision for an employee self-service user (inputs, UserType, linked_employee_id, username rules), the invitation path, the error when the email is already used.
9. APPROVAL ENGINE. How a subject type is registered (REQUISITION_LINE and LEAVE_REQUEST adapters), how a process is seeded and bound, the ORG_HEAD DEPARTMENT resolver input, withdraw, and the approvals hub card registry on the front end.
10. AI PROVIDER. AdviceProviderClient: can it be called from a background worker, its timeouts and limits, and how a function schema is passed. The redaction needs: does any PII-scrubbing code exist?
11. SOURCING VIEWS. GET /sourcing/cases/:id/candidates and the CV file route: permissions and masking code. The CV text extraction BC1 built (function and file), to reuse for reading.
12. FRONT END. The case page tabs (files), the navigation config, the people search component (for the panel picker), the KU1 Job profiles sheet (files, how to add tabs), any percentage or number input with steppers, the vendor Awarded placeholder and the targetToRoute mapper.
13. CONFLICTS. Anything in the spec that conflicts with the code or the data.

OUTPUT docs/reports/FL0-report.md: one section per item, then "What the SQL must add or change" (per file, as a list), "Contract gaps", "Risks". Commit only the report. STOP.
````
🛑 Send me the report. I write the SQL files from it.

---

## FL1. Permissions, reference seeds, profile rules, the line's profile

````
[BACKEND RULES]
[FAST TESTS]
[SELECTION]

TASK FL1 (spec 2, 12, 14.1). Check the SQL files ran (their final checks: kscr-restructure-01 and selection-engine version 3 parts 1 and 2); if not, STOP. Read docs/reports/FL0-report.md.

1. PERMISSIONS (seed script, idempotent, with a restore): every permission of spec 12 with its grants.
2. REFERENCE SEEDS (seed script, idempotent, with a restore): screening bases (spec B1) and nationalities from countries.ts. Nothing else: no certifications, weights, rules or profile codes (spec A6). Print counts.
3. LIBRARY AND CERTIFICATIONS (14.1): GET /selection/library; certification create and edit.
4. PROFILE RULES (14.1, spec A1): read and save through EXEC selection.usp_Save_Profile_Rules (map 55131-55139 to RULES_INVALID details, collecting every error the API can check before the call); history merging masters.tbl_Pillar_Weights_History and selection.tbl_Profile_History by batch, people as displayName.
5. THE LINE'S PROFILE (spec A2 to A5): one function resolveLineProfile(lineId) returning the profile, source and gaps of A3 in the order given; the read, choose (writes selection.tbl_Line_Profile_Choice; GRADE_NOT_ON_LINE), job family (logged in selection.tbl_Selection_Audit) and frozen routes; PROFILE_FROZEN once selection.tbl_Line_Profile_Snapshot has the line. A function freezeLineProfile(lineId) that calls EXEC selection.usp_Freeze_Line_Profile with the resolved profile and family; FL3 calls it before the first score.
6. SCORING FUNCTIONS (SELECTION block rule 6): pure functions over the frozen copy, with unit tests on the C4 worked example (69.5), CERT cap and Gate flags, EXPR cap and "no rule", pass-mark flags, partial.
7. TESTS: B-P1, B-P2 (the freeze tested with a stub score in a rolled-back transaction), and the unit tests of item 6.
````

---

## FL2. Screening

````
[BACKEND RULES]
[FAST TESTS]
[SELECTION]

TASK FL2 (spec 3, 14.2). Needs FL1.

1. RULE SETS: draft, edit (rules validated by filter: COUNTRY with codes, AGE with min and max and as-of, GEN with a code; basis note required; evidence file required when the basis requires it), evidence upload (PDF, stored like the company documents), submit, approve (four eyes, SAME_PERSON), reject, retire, versions. Approval and retire re-screen every CV of the line in the background.
2. SCREENING A CV (B3, B4): when a CV is sent (and when replaced) and on re-screening: nationality from the candidate field; date of birth and gender by fixed label rules on the CV text (reuse the BC1 text extraction; no AI); outcome ELIGIBLE, NOT_ELIGIBLE or NEEDS_REVIEW with the rule and version; PRIORITISE sets prioritised; values encrypted with the existing envelope helper; no row when no rule set is active. ELIGIBLE (or no rules) hands the CV to the reading seam FL3 fills.
3. QUEUE AND DECISIONS: queue, restricted detail (VIEWED_RESTRICTED), decide, reinstate, audit, all writing screening.tbl_Screening_Audit.
4. VISIBILITY: the case's "under HR review" count for everyone else; every other answer excludes NOT_ELIGIBLE and NEEDS_REVIEW CVs.
5. TESTS: B-SC1, B-SC2, B-SC3.
````

---

## FL3. Reading and scoring CVs, evidence, shortlist

````
[BACKEND RULES]
[FAST TESTS]
[SELECTION]

TASK FL3 (spec 4, 5, 14.3). Needs FL2.

1. REDACTION (C3): one function used before every AI call, with unit tests on English and Arabic fixture CVs; keeps line numbers.
2. READ (C2): background worker (at most 2 at a time, a sweep for stuck runs), AdviceProviderClient with a fixed instruction and schema, selection.tbl_AI_Runs rows (CV_EXTRACT), credentials, experience and skills stored UNVERIFIED with line ranges, catalogue matching as a proposal.
3. SCORE (C4, C5): call freezeLineProfile before the line's first score; CV_MATCH run with the family JD, the line's additional JD and the redacted CV; a whole-number percentage per rated pillar with weight above 0, each with evidence rows (no evidence, no score, THIN_EVIDENCE); CERT, EXPR, BELOW_PILLAR_MINIMUM and the other flags; CV score with partial; confidence with the threshold settings (selection settings registry: selection_ai_enabled default on, confidence_high_pct 80, confidence_medium_pct 50). Score only when resolveLineProfile has no gap; when the last gap closes, score every read CV of the line.
4. AI OFF OR FAILING (C7): no rated pillars, the unavailable text, rule pillars still computed; failed runs recorded with an error code, retried once.
5. EVIDENCE AND VERIFICATION (C6, C8): evidence read; credential and experience edits and manual adds; flag clear; score again; rule pillars recomputed at once.
6. LIST AND SHORTLIST (D1, D2): GET /selection/cases/:caseId/candidates?view=CV, shortlist add and remove with snapshots.
7. TESTS: B-C1, B-C2, B-C3, B-C4, B-C5, B-D1, B-M1 (candidates and evidence answers). Use a provider test double (marked as such; the database is real).
````

---

## FL4. Interviews, scorecards, recommendation

````
[BACKEND RULES]
[FAST TESTS]
[SELECTION]

TASK FL4 (spec 6, 7, 14.4, 14.3 view=RECOMMENDATION). Needs FL3.

1. BOOKING (E1 to E3): create with the validation codes, reschedule (resets the vendor confirmation), cancel, no-show, rounds; panel members stored with their scorecard state; notifications to the panel and the vendor; .ics file for the panel (UID per interview, Dubai time zone, updated on reschedule, cancelled on cancel).
2. VENDOR: the interview object on the sourcing vendor answers, confirm, ask to change (owner told); Home needs-you INTERVIEW_CONFIRM; texts in en and ar.
3. MY INTERVIEWS AND SCORECARD (E4, E5): list by tab; scorecard read with the family JD, the AI CV percentage per pillar and the read-only CERT and EXPR, from the frozen copy; draft save with rowVersion and SCORE_INVALID (whole numbers 0-100, only the scorecard's pillars); submit with SCORECARD_INCOMPLETE listing pillar codes; double blind; withdraw (SELECTION_SENT once a selection holding the CV is sent); the panel row's scorecard_state kept in step. Panel-only access.
4. RECOMMENDATION (F1 to F3): the final score through computeFinalScore, ranking with the tie rules as a view, "Waiting for n scorecards".
5. TESTS: B-E1, B-E2, B-F1, B-V1 (interviews), B-M1 (scorecard and recommendation answers).
````

---

## FL5. Pick, approval, finish

````
[BACKEND RULES]
[FAST TESTS]
[SELECTION]

TASK FL5 (spec 8, 14.5). Needs FL4.

1. APPROVAL: subject type CANDIDATE_SELECTION with its adapter (completion and rejection hooks in the same transaction), process SOURCING_SELECTION_APPROVAL with one ORG_HEAD DEPARTMENT step on the requisition's org unit, bound at priority 10 (seed script with a restore).
2. PICK (G1, G2): selection read, send with every SELECTION_INVALID code including REASON_REQUIRED_FOR_ORDER (against the ranking view), withdraw, approval card data; PICKED status; CV_UNDER_REVIEW on vendor withdraw and replace; approvers may open the CV file.
3. APPROVED, REJECTED, RETURNED (G3, G4): SELECTED with tbl_Selection_Decisions rows, positions held, an award row per pick (state OPEN) through a seam FL6 fills, notifications; statuses put back on reject or return.
4. FINISH (G5) automatic and by hand; NOT_SELECTED for the rest; open bookings cancelled with the vendor told; invitations closed; SELECTION_DONE. Replacement reopening (G6) as a function FL7 calls.
5. TESTS: B-G1, B-G2, B-G3, B-M1 (selection and approval answers).
````

---

## FL6. Awards, onboarding opens, vendor Awarded API

````
[BACKEND RULES]
[FAST TESTS]
[SELECTION]

TASK FL6 (spec 9, 10 I1 to I5, 14.6, 14.7 vendor). Needs FL5.

1. AWARDS (H1 to H6): list with the rate card value (FL0 item 2) and the budget value, edit with validation and warnings, BUDGET_REASON_REQUIRED, LPO file, ISSUED on the first complete save, corrections with a reason (vendor told), TO_CANCEL and lpo-cancelled.
2. ONBOARDING OPENS (H5, I1 to I3): in the same transaction as ISSUED: the onboarding row and the not-active employee record through the employee module's create service, with the fields of I2 and the vendor link; deployment from the line where it maps.
3. VENDOR AWARDED API (14.7): list and detail with the award block (monthly rate and LPO number), contact details (stored on the employee, compared with the CV hashes), PERSON documents into the employee documents module with the review state (reuse the VP2 upload code), joining-date propose and accept, not-joining notice; modules.awarded true; needs-you AWARD_NEW, AWARD_DOCUMENTS, AWARD_JOINING_DATE.
4. OLD PAGE: keep the /vendor/onboarding documents API working if FL0 found it, and say how its ids map (FU5 adds the redirect).
5. TESTS: B-H1, B-I1, B-V1 (Awarded).
````

---

## FL7. Onboarding for HR and line managers, joined, login, cancel, proof 🛑

````
[BACKEND RULES]
[FAST TESTS]
[SELECTION]

TASK FL7 (spec 10 I5 to I11, 14.7 internal). Needs FL6.

1. INTERNAL API: list with tabs, counts, mine and q; detail with checklist, award block, documents, joining history, login state; deployment; line manager joining answers; document accept and reject; inline file.
2. MARK AS JOINED (I8): NOT_READY with missing keys; in one transaction: employee activated through the employee module (HV rules as FL0 found), position filled, onboarding COMPLETED. After commit: login through IdentityProvisioningService (email as username, linked to the employee), invitation through the mailer gate; FAILED with the reason; retry.
3. CANCEL (I9): employee closed as "Did not join" through its service, position reopened and the case back to picking (FL5 function), award TO_CANCEL with the task, vendor told.
4. REMINDERS (I10): daily at 07:00 Dubai with the app lock and an injected clock, each reminder once.
5. TESTS: B-I2, B-I3, B-I4, B-V1 (internal routes).
6. PROOF: run every test file of this series once in one command, plus the sourcing vendor, approval engine and employee test files touched. Report each ID (B-P1 to B-V1). List every route of spec 14 with "built" or "gap".
````
🛑 Send me the report before FU6.

---

## FU1. Profile rules, Certifications, case header, Screening tab, screening queue (needs FL2)

````
[FRONTEND RULES]
[FAST UI TESTS]
[SELECTION]

TASK FU1: spec 11.1 H-1, H-2, H-3, H-5; 14.1, 14.2. Internal app layout and components, English.
1. H-1, on the Job profiles sheet KU1 built (KSCR engine settings): a Rules tab (Gate and Preferred certifications with a catalogue search, type and points; the experience rule with minimum and target years or "No experience rule"; a reason; Save; every RULES_INVALID error on its field) and a History tab (from GET /selection/job-profiles/:id/history: date, displayName, area, reason, each change in words). A Certifications tab in KSCR engine settings for the catalogue (list, add, edit, active).
2. H-5 case header, per line: "Job profile: <code> <name>", how it was found in words, "Frozen on <date>" or the gaps in words; before the freeze, Choose job profile (the line's grades with their weight state, a reason) and the job family field with a reason; PROFILE_FROZEN shown in words.
3. H-2 Screening tab on the case (screening permissions only): the rule set editor (filter, operator, values, action, basis, note, evidence upload), submit, approve or reject by another person (SAME_PERSON shown in words), versions, outcome counts.
4. H-3 /app/screening: tabs, rows, the restricted detail (a note: "Viewing these details is recorded."), decide and reinstate with a reason.
5. TESTS (one file, 2 tests): F-P1; F-SC1 (two HR users through two storageStates). Screenshots: the Rules tab, and the screening detail.
````

---

## FU2. Candidates tab, Evidence (needs FL3)

````
[FRONTEND RULES]
[FAST UI TESTS]
[SELECTION]

TASK FU2: spec 11.1 H-4, 11.2 R-1; 14.3.
1. R-1 Candidates tab: the gaps line when scoring can't start (gapsText); the ranked list with reference and name, CV score (with "Partial"), confidence chip in words, a six-pillar bar (one shared component, each segment labelled by pillar name and score for screen readers, source marked AI, Rule or Panel), flags in words, "Priority (policy)" chip, stage, the "n CVs under HR review" line, the AI-unavailable line, shortlist ticks; the CV file and Evidence from each row.
2. H-4 Evidence page: credentials (verify, catalogue match, dates, add), experience (relevance tag, verify, dates, add), skills, the AI percentage per pillar with quotes and line ranges, flags with Clear and a reason, Score again; read-only without SELECTION_VERIFY.
3. TESTS (one file, 2 tests): F-C1; and a shortlist test (tick two, both show Shortlisted). Screenshots: the ranked list, and the Evidence page.
````

---

## FU3. Booking, My interviews, scorecard (needs FL4)

````
[FRONTEND RULES]
[FAST UI TESTS]
[SELECTION]

TASK FU3: spec 11.2 R-2, R-3, R-4; 14.4.
1. R-2 booking sheet from a shortlisted row: date and times (Dubai), mode with location or link, panel picker (the existing people search; 1 to 5; the requester preselected), vendor message; every INTERVIEW_INVALID code on its field; the row then shows the time and the vendor confirmation in words; reschedule, cancel, no-show from the row menu.
2. R-3 /app/interviews: tabs Upcoming, To score, Done; .ics download; navigation item "My interviews" when the caller is on any panel.
3. R-4 scorecard: the job description (family standard text and the line's additional text, collapsible); one row per rated pillar in order with its weight and pass mark, a whole-number percentage input 0-100 (a labelled number field with "%"; arrow keys change by 1, Page Up and Down by 10), the AI CV estimate as a small labelled value, remarks; CERT and EXPR read-only with "Calculated from the CV"; live total preview; a pillar below its pass mark says so in words; autosave state ("Saving…", "Saved 10:42"); Submit with SCORECARD_INCOMPLETE listing the missing pillars as links; the others' scores after submitting; Withdraw.
4. TESTS (one file, 2 tests): F-D1; F-E1 (two panel users). Screenshots: the scorecard, and My interviews.
````

---

## FU4. Recommendation, pick, approval card, Award (needs FL6)

````
[FRONTEND RULES]
[FAST UI TESTS]
[SELECTION]

TASK FU4: spec 11.2 R-5, R-6, R-7; 14.5, 14.6.
1. R-5 Recommendation tab: the ranking with final score, rank, scorecards ("2 of 3 scorecards"), CV score, pillar bar, flags; pick ticks with the position picker; the reason field appears when the server's rule applies (send, show REASON_REQUIRED_FOR_ORDER on that row); "Send n picks for approval" with the note; waiting banner with Withdraw; Finish selection with confirmation.
2. R-6 approvals hub card for CANDIDATE_SELECTION in the card registry: picks with score, rank, pillars, flags, reason, CV link, note; Approve, Reject and Return through the hub's actions.
3. R-7 Award tab (case owner or PROCUREMENT_AWARD_MANAGE): one card per pick with vendor, rate card and budget values, fields, warnings in words, the budget reason when asked, LPO file, Save; ISSUED state with the onboarding link; Correct with a reason; the TO_CANCEL task with "Mark LPO cancelled".
4. TESTS (one file, 2 tests): F-G1 (requester and approver); F-H1. Screenshots: the Recommendation tab, and an issued award.
````

---

## FU5. Vendor: interviews and Awarded (needs FL4 and FL6)

````
[FRONTEND RULES]
[FAST UI TESTS]
[SELECTION]

TASK FU5: spec 11.4; 14.4 vendor, 14.7 vendor. Vendor shell, English and Arabic, right to left, as the VU series. Design: canvas artboard "6. Awarded", now with the LPO number and monthly rate rows.
1. Tender, Your CVs: the vendor status chips; the interview block (date, time, mode, place or link in <bdi>), Confirm attendance and Ask for another time (text sheet); Home maps INTERVIEW_CONFIRM.
2. AW1 /vendor/awarded and AW2 /vendor/awarded/[onboardingId] titled with the person's name: steps track (mirrors in Arabic), award rows (monthly rate, LPO number), contact form, document cards (reuse the company documents card and upload screen), joining date propose and accept, "Tell DIEZ this person won't join", sticky next action; Home maps AWARD_*.
3. Redirect /vendor/onboarding/[onboardingId]/documents to AW2 as FL6 reported; remove the old page if nothing else uses it and list what you removed.
4. TESTS (one file, 2 tests): F-V1 (Arabic, 390 px); and a test that a NOT_SELECTED CV shows "Not selected". Screenshots at 390 px: the interview block in Arabic, AW2 in English.
````

---

## FU6. Onboarding list and person page (needs FL7)

````
[FRONTEND RULES]
[FAST UI TESTS]
[SELECTION]

TASK FU6: spec 11.3; 14.7 internal.
1. Navigation: "Onboarding" (ONBOARDING_MANAGE or ONBOARDING_VIEW_ALL) and "My new joiners" for line managers (shown when GET /onboarding?mine=true has items).
2. O-1 list with tabs, counts, rows, filters and search.
3. O-2 person page: header with the next step, checklist with links, award block, contact (with the mismatch line), documents with Accept and Reject and inline file view, joining date with history and the line manager's Confirm or Propose, employee details summary with a link, Mark as joined (NOT_READY shown as the missing steps), login state with Try again, Cancel with the reasons, activity.
4. TESTS (one file, 2 tests): F-I1; and a cancel test that shows the award TO_CANCEL and the position reopened. Screenshots: O-2 ready to join, and O-1.
````

---

## FU7. Finish 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[SELECTION]

TASK FU7.
1. F-X1: axe (serious and critical) on the scorecard, the Candidates tab, the Recommendation tab, the Job profiles Rules tab, AW2 (English and Arabic at 390 px) and O-2 (1440 and 390 px); no horizontal page scroll. Keyboard pass on the scorecard percentage inputs and the Rules tab. Fix what you find.
2. Run once, in one command: the FU1 to FU6 files and F-X1. Report each ID.
3. Clean-up: no unused components, no console errors on these pages.
````
🛑 Send me the FL7 and FU7 reports together.
