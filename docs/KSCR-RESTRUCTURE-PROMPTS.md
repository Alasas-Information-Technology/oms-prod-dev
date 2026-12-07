# KSCR restructure (whiteboard of 4 Dec 2026): spec and prompts

Decision record: `KSCR-RESTRUCTURE-4-DEC.md`. SQL: `kscr-restructure-01-masters.sql`.

This series does **only the whiteboard changes**:
- job family gets its owning department or section and its job description;
- the grade benefit row becomes the job profile (profile code and name);
- grade-to-family links;
- pillar weights per job profile;
- attributes are removed.

It does not touch the requisition flow (the next series) or the selection engine version 3 tables (later).

**Before KR0**, copy `KSCR-RESTRUCTURE-4-DEC.md` and this file into `oms-prod-dev/docs/`, and the SQL file into `oms-prod-dev/docs/sql/`.

Who runs what:
- **Back end: Antigravity**, KR0 and KR1, in `oms-backend`. Paste BACKEND RULES, then FAST TESTS (both from `REQUISITION-FLOW-REVISION-4-PROMPTS.md`), then KSCR RESTRUCTURE (below), then the prompt.
- **Front end: Codex**, KU1, in `oms-prod-dev`. Paste FRONTEND RULES, then FAST UI TESTS (same file), then KSCR RESTRUCTURE, then the prompt.

## Order

| # | Who | Prompt | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Antigravity | KR0 🛑 | | Read-only check. Send me the report |
| 2 | You | `kscr-restructure-01-masters.sql` | KR0 says "fits: yes" | Columns, tables, weights procedure |
| 3 | Antigravity | KR1 | file | API below; remove attribute code |
| 4 | Codex | KU1 🛑 | KR1 | Job families and Job profiles screens under KSCR engine settings |

---

## 1. Rules (what the screens and API enforce)

| ID | Rule |
| :--- | :--- |
| K1 | A job family has at most one owning unit. The unit must be an active **department or section** (checked by unit type in the back end). One unit can own many families. |
| K2 | The job description is plain text on the family. Empty text is saved as no description. |
| K3 | Every non-deleted grade benefit row is a job profile. `profile_code` is optional, 2–30 characters, `A–Z 0–9 _ -`, unique when set. `profile_name` is optional, at most 150 characters. |
| K4 | A job profile serves zero or more job families (`grade.tbl_Grade_Family`). Saving the list replaces it. Only active families can be linked. |
| K5 | Weights: one row per pillar in `masters.tbl_Attribute_Pillars`, 0–100 with at most one decimal, total exactly 100. Pass mark is optional, a whole number 0–100. A reason of at least 3 characters is required. Saved **only** through `masters.usp_Save_Pillar_Weights`. The table refuses direct writes (55406). |
| K6 | Weight history is read from `masters.tbl_Pillar_Weights_History`, grouped by `batch_id`, newest first; people shown as displayName. |
| K7 | Weight state of a profile: `NOT_SET` (no rows), `INCOMPLETE` (rows missing or total ≠ 100), `OK`. |
| K8 | Attributes no longer exist. Remove any attribute endpoints, services, repositories, types, pages and menu items. Pillars stay. |
| K9 | Who: read for SUPER_ADMIN, SYSTEM_ADMIN, HR, HR_SPECIALIST; write for SUPER_ADMIN, SYSTEM_ADMIN, HR. |

## 2. API (frozen contract)

All under the existing API prefix. Errors are `{ code, message }`. 401/403 as usual.

| Method and path | Body | Answer |
| :--- | :--- | :--- |
| `GET /kscr/owner-units` | | `[{ orgUnitId, orgName, unitType: "DEPARTMENT"\|"SECTION", parentName }]`, active only, sorted by name |
| `GET /kscr/job-families` | | `[{ jobFamilyId, familyCode, familyName, isActive, ownerUnit: { orgUnitId, orgName, unitType } \| null, hasJobDescription, profileCount }]` |
| `GET /kscr/job-families/:jobFamilyId` | | the list item + `jobDescription` (string or null) |
| `PUT /kscr/job-families/:jobFamilyId/ownership` | `{ ownerUnitId: string\|null, jobDescription: string\|null }` | 200 the detail. 404 `JOB_FAMILY_NOT_FOUND`; 422 `OWNER_UNIT_INVALID` (unknown, inactive, or not a department or section) |
| `GET /kscr/job-profiles?jobFamilyId=&q=` | | `[{ salaryGradeId, profileCode, profileName, gradeCode, designationName, categoryCode, deploymentName, families: [{ jobFamilyId, familyCode }], weightsState }]`. `q` matches profile code or name, grade code or designation name |
| `GET /kscr/job-profiles/:salaryGradeId` | | the list item + `minSalary`, `maxSalary`, `weights: [{ pillarCode, pillarName, scoringMode, weightPct, minPassingScore }]` (every pillar, in display order; `weightPct` null when not set), `weightTotal` |
| `PATCH /kscr/job-profiles/:salaryGradeId` | `{ profileCode?: string\|null, profileName?: string\|null }` | 200 the detail. 404 `JOB_PROFILE_NOT_FOUND`; 409 `PROFILE_CODE_TAKEN`; 422 `PROFILE_CODE_INVALID`, `PROFILE_NAME_TOO_LONG` |
| `PUT /kscr/job-profiles/:salaryGradeId/families` | `{ jobFamilyIds: string[] }` | 200 the detail. 422 `JOB_FAMILY_INVALID` |
| `PUT /kscr/job-profiles/:salaryGradeId/weights` | `{ weights: [{ pillarCode, weightPct, minPassingScore }], reason }` | 200 the detail + `batchId`. 422 `REASON_REQUIRED` (55412), `PILLAR_UNKNOWN` (55415), `WEIGHT_INVALID` (55416), `WEIGHTS_NOT_100` (55417, message gives the total). 404 (55411) |
| `GET /kscr/job-profiles/:salaryGradeId/weights/history` | | `[{ batchId, changedAt, changedBy: displayName, reason, changes: [{ pillarCode, field: "weight_pct"\|"min_passing_score", oldValue, newValue }] }]` |

## 3. Tests

| ID | Test |
| :--- | :--- |
| B-K1 | Ownership: a section and a department are accepted; another unit type, an inactive unit and an unknown id give 422 `OWNER_UNIT_INVALID`; empty description is saved as null. |
| B-K2 | Profile code: valid save; duplicate gives 409; `ab c` gives 422; null clears it. |
| B-K3 | Families: replace with two, then one; an inactive family gives 422. |
| B-K4 | Weights: six rows totalling 100 save and return `OK`; total 99 gives `WEIGHTS_NOT_100`; a missing pillar gives 422; no reason gives `REASON_REQUIRED`; a direct `UPDATE` on the table is refused (55406). |
| B-K5 | History: two saves give two batches, newest first, only changed fields, displayName and no email. |
| B-K6 | No route, provider or file containing "attribute" remains except pillars (`grep` in the report). |
| F-K1 | Job families screen: set a section and a description, reload, both shown; the 422 message is shown in the form. |
| F-K2 | Job profiles screen: set code and name and link a family, then restore both. Weights tab: with a total of 90 Save stays disabled and the total shows "90 of 100"; at 100 with a reason Save is enabled. The test does **not** press Save on weights (history is append-only; saving is covered by B-K4 and B-K5 in a rolled-back transaction). |

B-K tests run inside a rolled-back transaction, so no profile code, link, weight or history row remains (history is append-only and cannot be deleted afterwards). F-K tests use a ZZ_E2E job family and restore every field they change. No test saves weights outside a rolled-back transaction.

---

## KSCR RESTRUCTURE (paste after the rules blocks, both agents)

````
KSCR RESTRUCTURE (on top of the rules blocks; where they differ, this block wins)
1. Source of truth: docs/KSCR-RESTRUCTURE-PROMPTS.md sections 1 to 3 (rules K1-K9, the API, the tests) and docs/KSCR-RESTRUCTURE-4-DEC.md. The API table is the frozen contract.
2. Schema: docs/sql/kscr-restructure-01-masters.sql. Pillar weights are written ONLY by EXEC masters.usp_Save_Pillar_Weights; map its error numbers to the codes in the API table.
3. Not in this series: the requisition flow, masters.tbl_Job_Descriptions and masters.tbl_Org_Unit_Job_Family (they stay until the next series), the selection engine tables.
4. Settings placement: both screens under "KSCR engine settings" (where Functional areas is today).
5. Commits: back end "kscr: <prompt> <short title>", front end "kscr-ui: <prompt> <short title>". Reports in docs/reports/<prompt>-report.md.
````

---

## KR0. Check (read-only) 🛑

````
[BACKEND RULES]
[FAST TESTS]
[KSCR RESTRUCTURE]

TASK KR0: READ-ONLY CHECK. Change no code and no data. Print DB_NAME() first. Counts and codes only.

1. FILE FIT. Read docs/sql/kscr-restructure-01-masters.sql. Print the columns and types of masters.tbl_Job_Family, grade.tbl_Grade_Benifit, masters.tbl_Attribute_Pillars, masters.tbl_Org_Unit; any existing column or table with the names it adds (org_unit_id, job_description, profile_code, profile_name, grade.tbl_Grade_Family, masters.tbl_Pillar_Weights, masters.tbl_Pillar_Weights_History). Which of these exist and their row counts: masters.tbl_Attributes, tbl_Attribute_Category_Map, tbl_Attribute_Job_Family_Map, selection.tbl_Profile_Attributes, selection.tbl_Candidate_Evaluation_Scores. How many grade benefit rows have is_deleted = 0. End with "File kscr-restructure-01 fits: yes" or "no, because …".
2. UNIT TYPES. The org_unit_code values that mean department and section; counts of active ones.
3. MAP. How many families in masters.tbl_Org_Unit_Job_Family map to exactly one unit, and how many to more than one (those stay empty and HR sets them).
4. CODE. Where job family, grade benefit and pillar code lives (back end and front end); every attribute endpoint, service, repository, type, page and menu item (paths).
5. ROUTES. Does anything already answer under /kscr/? The roles guard used by the requisition settings.

OUTPUT docs/reports/KR0-report.md: one section per item, then "File kscr-restructure-01 fits", "Contract gaps", "Risks". Commit only the report. STOP.
````
🛑 Send me the report. If it says "fits: yes", run `kscr-restructure-01-masters.sql`.

---

## KR1. API and attribute removal

````
[BACKEND RULES]
[FAST TESTS]
[KSCR RESTRUCTURE]

TASK KR1. Needs kscr-restructure-01-masters.sql to have run (check masters.tbl_Pillar_Weights exists; if not, STOP).

1. Build every endpoint of the API table in the module that owns the KSCR engine settings. Unit type check (K1) uses the codes KR0 found, read from masters.tbl_Org_Unit_Types, not typed into the code.
2. Weights: call EXEC masters.usp_Save_Pillar_Weights with the JSON array and the reason, changed_by = the logged-in user. Never write masters.tbl_Pillar_Weights directly. Map 55411-55417 as the API table says.
3. weightsState and weightTotal computed in SQL (K7).
4. Remove the attribute code listed in KR0 item 4 (K8). Pillars stay.
5. Tests B-K1 to B-K6.

OUTPUT docs/reports/KR1-report.md. Commit "kscr: KR1 job families, job profiles, pillar weights".
````

---

## KU1. Job families and Job profiles screens 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[KSCR RESTRUCTURE]

TASK KU1. Needs KR1. Read docs/reports/KR1-report.md first.

1. KSCR engine settings > Job families. A table: code, name, owning unit (name and "Department" or "Section"), job description (yes or no), profiles. Edit in a sheet: owning unit picker from GET /kscr/owner-units (searchable, grouped by department with its sections), job description textarea (character count), Save. Show the API message on 422.
2. KSCR engine settings > Job profiles. A table with search and a family filter: profile code, profile name, grade, designation, category, deployment, families (chips), weights (badge: Not set, Incomplete, Complete; text, not colour alone).
   Detail sheet with three tabs:
   - Profile: code and name fields (code upper-cased as typed), Save.
   - Families: multi-select of active job families, Save.
   - Weights: one row per pillar (name, "Rated" or "Rule-based", weight input with one decimal, pass mark input), a running total "N of 100", a reason field, Save disabled until the total is 100 and the reason has 3 characters. Under it, the history (from the history endpoint): date, displayName, reason, and each change as "KNOW weight 20 → 25".
3. Remove the attribute pages and menu items KR0 listed. Functional areas stays until the requisition series.
4. Tests F-K1, F-K2. 390 px and 1440 px.

OUTPUT docs/reports/KU1-report.md. Commit "kscr-ui: KU1 job families and job profiles".
````
🛑 Send me the report.
