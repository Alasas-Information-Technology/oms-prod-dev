# KSCR restructure, 4 Dec 2026

Decision record. It replaces the profile, version and attribute model of the
selection engine SQL version 2 and of SELECTION-AND-ONBOARDING-SPEC v2.

SQL, in this order (none run yet):

1. `kscr-restructure-01-masters.sql`: **the whiteboard changes only.** Job family unit and JD, profile code and name, `grade.tbl_Grade_Family`, `masters.tbl_Pillar_Weights` (with its history and save procedure), attribute tables removed. Stands on its own; run it now.
2. `selection-engine-01-tables.sql` and `selection-engine-02-seed-views-rules.sql`, **version 3**: the rest of the engine (scoring, interviews, screening, profile rules, freeze), built on file 1. Run when the selection flow is built.

## 1. What was decided

Source: the whiteboard of 4 Dec and the answers given the same day.

| # | Decision | In the database |
| :-- | :-- | :-- |
| D1 | A job family belongs to one department or section. One unit can own many families. | `masters.tbl_Job_Family.org_unit_id` (FK `masters.tbl_Org_Unit`), file 1 |
| D2 | The standard job description belongs to the job family. It replaces `masters.tbl_Job_Descriptions` and its screen. | `tbl_Job_Family.job_description` (file 1); `jd_version_no`, `jd_modified_at`, `jd_modified_by` and append-only `masters.tbl_Job_Family_History` (version 3) |
| D3 | The grade benefit row **is** the job profile. It gets a code and a name. | `grade.tbl_Grade_Benifit.profile_code` (unique when set), `profile_name`, file 1 |
| D4 | A job profile serves one or more job families. | new `grade.tbl_Grade_Family` (`salary_grade_id`, `job_family_id`), file 1 |
| D5 | Attributes are removed. The four rated pillars (KNOW, SKIL, COMP, RESP) are scored as a **percentage per pillar**, 0 to 100. CERT and EXPR stay rule-based. | `selection.tbl_Candidate_Evaluation_Pillar_Scores` holds `score_pct`, `ai_score_pct`, remarks |
| D6 | Weights, pass marks, Gate/Preferred certifications and the experience rule hang off the job profile. HR **edits them in place**; total weight 100; a reason is required; every change is logged. | file 1: `masters.tbl_Pillar_Weights`, `tbl_Pillar_Weights_History`, `masters.usp_Save_Pillar_Weights`. Version 3: `selection.tbl_Profile_Certifications`, `tbl_Profile_Experience`, `tbl_Profile_History`, `usp_Save_Profile_Rules` |
| D7 | A requisition line freezes a copy of its profile when its first CV is scored. Later HR edits do not move scores already given. | `selection.tbl_Line_Profile_Snapshot`; procedure `usp_Freeze_Line_Profile` |
| D8 | A requisition offers the families owned by the requester's section and its department. If only one, it is chosen automatically. | Query on `tbl_Job_Family.org_unit_id`; built in the requisition change that follows |

## 2. Removed

`masters.tbl_Attributes`, `masters.tbl_Attribute_Category_Map`, `masters.tbl_Attribute_Job_Family_Map` (file 1, if they exist and are empty),
`selection.tbl_Selection_Profiles`, `selection.tbl_Selection_Profile_Versions`,
`selection.tbl_Profile_Attributes`, `selection.tbl_Candidate_Evaluation_Scores`,
`selection.tbl_Profile_Experience_Rules` (replaced by `tbl_Profile_Experience`, one row per profile),
the publish procedure and the draft-only triggers.

`attribute_id` became `pillar_code` in `tbl_Candidate_Flags` and `tbl_Interview_Plan_Items`.
`tbl_Candidate_Score_Evidence` now points to a pillar score (`evaluation_id`, `pillar_code`).
`tbl_Candidate_Evaluations` lost `profile_version_id` and gained `salary_grade_id`.

Still in the database, to be retired by the requisition change:
`masters.tbl_Job_Descriptions`, `tbl_Job_Description_History`, `tbl_Org_Unit_Job_Family`.
File 1 copies `org_unit_id` from `tbl_Org_Unit_Job_Family` where a family is mapped to exactly one unit.

## 3. Scoring after the change

```
rated pillar score   = percentage typed by each panel member (or proposed by the AI), averaged over submitted scorecards
CERT                 = MIN(100, points of verified PREFERRED certifications); a missing GATE raises GATE_MISSING
EXPR                 = MIN(100, Σ years × relevance factor / target years × 100); below min years raises BELOW_MIN_EXPERIENCE
total                = Σ pillar score × frozen weight / 100
pass mark            = optional per pillar; below it raises BELOW_PILLAR_MINIMUM (advisory, people decide)
```

If a person changes an AI-proposed percentage, the AI value is kept in `ai_score_pct` and remarks are required.
An AI score for a rated pillar needs at least one evidence quote (`vw_AI_Score_Without_Evidence`).

## 4. Rules the database enforces

| Rule | How |
| :-- | :-- |
| Weights change only through `masters.usp_Save_Pillar_Weights`; certifications and experience only through `usp_Save_Profile_Rules` | triggers, 55406 / 55121 |
| One weight per pillar, total exactly 100, one decimal; pass mark whole 0–100 | `masters.usp_Save_Pillar_Weights`, 55411–55417 |
| Reason of at least 3 characters on every weight, profile or job description change | procedures, 55412 / 55132 / 55141 |
| Job description and owning unit change only through `masters.usp_Save_Job_Family_JD`, with optimistic locking on `jd_version_no` | trigger 55123, procedure 55141–55144 |
| Frozen line profile cannot change; freezing again with another profile is refused | trigger 55122, procedure 55151 |
| A line cannot be frozen with incomplete weights, or with a profile not linked to the chosen family | 55154, 55153 |
| History and audit tables are append-only | triggers, 55105 |

Not in the database: the owning unit must be a department or a section. The back end checks the unit type.

## 5. Impact on other documents

### SELECTION-AND-ONBOARDING-SPEC v2

| Section | Change needed |
| :-- | :-- |
| Stage A (profile) | No draft/publish. HR screen "Job profiles" lists grade benefit rows (`vw_Job_Profiles`), edits code, name, families, weights, pass marks, certifications, experience. Each save asks for a reason. History tab from `tbl_Profile_History`. |
| Stage C (CV scoring) | Call `usp_Freeze_Line_Profile` before the first score. AI proposes a percentage per rated pillar with quotes. |
| Stage E (interviews) | Scorecard has one percentage box per rated pillar (plus remarks), not attribute ratings 1–5. Plan items are per pillar. |
| Section 14 (API) | Remove `/selection/profiles/*/versions`, `/publish`, attribute endpoints. Add `GET/PUT /selection/job-profiles/:salaryGradeId` (weights, rules, families), `GET /selection/job-profiles/:id/history`, `PUT /masters/job-families/:id/description`. Scorecard body becomes `{ pillars: [{ code, scorePct, remarks }] }`. |
| Tests | B-P* rewrite for in-place edits and history; add tests for total ≠ 100, missing reason, freeze then edit (line keeps old weights). |

### SELECTION-AND-ONBOARDING-PROMPTS v2

| Prompt | Change needed |
| :-- | :-- |
| FL0 | Check the version 3 files ran (not version 2). |
| FL1 | Job profile service over grade benefit; no versions or attributes; use the two save procedures. |
| FL3 | CV scoring per pillar percentage; freeze first. |
| FL4 | Interview scorecards per pillar percentage. |
| FU1 | Job profiles screen (replaces the profile and version editor). |
| FU3 | Scorecard UI with percentage per pillar. |

**Done 4 Dec:** spec and prompts are now version 3 and follow this model (job profile choice for multi-grade lines: `selection.tbl_Line_Profile_Choice`, spec A2).

### Requisition revision 4

| Item | Change needed |
| :-- | :-- |
| J1–J9 job descriptions | The standard part comes from `tbl_Job_Family.job_description` (not `tbl_Job_Descriptions` by functional area and designation). |
| A1–A7 functional area | "Functional area" is the job family. Offer the families whose `org_unit_id` is the requester's section or its department; auto-select if one. `tbl_Org_Unit_Job_Family` retires. |
| Settings | Job description editing moves onto the job family screen (KSCR engine settings); the separate S&G Masters page retires. |

## 6. Open question

A requisition line can carry several grades (`requisition.tbl_Requisition_Line_Grades`, each with a `salary_grade_id`).
Which job profile does the line freeze for scoring? Options:

1. the first or automatically chosen grade of the line;
2. the requester picks one when the line has several;
3. one line per profile (a line can only hold grades of one profile).

**Interim answer (spec version 3, A2):** HR's choice if any, else the only grade, else the only AUTO grade, else HR must choose (`selection.tbl_Line_Profile_Choice`). The requisition change may still adopt option 3.
