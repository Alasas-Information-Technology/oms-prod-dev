# From CVs to onboarding: the full flow (4 Dec 2026, version 3)

**Version 3 replaces version 2 of 28 Nov.** It rebuilds the selection engine around the KSCR restructure of 4 Dec (`KSCR-RESTRUCTURE-4-DEC.md`):
- the **job profile is the grade benefit row** (`salary_grade_id`), with a code and a name;
- **pillar weights** are `masters.tbl_Pillar_Weights`, edited in place with history;
- **no attributes and no profile versions**: each rated pillar is scored as a **percentage (0 to 100)**;
- CERT and EXPR keep their rules (Gate/Preferred certifications, minimum and target years), now per job profile;
- a requisition line **freezes a copy** of its job profile when its first CV is scored.

Screening (stage B), the pick and approval (G), the award and LPO (H) and onboarding (I) are unchanged from version 2.

**What this spec covers**, from "CVs received" to "employee active":
- the job profile of a line;
- HR eligibility screening;
- reading and scoring CVs on the six pillars;
- the shortlist;
- human interviews on the KSCR scorecard;
- the recommendation;
- the pick, approved by the head of department;
- the LPO and monthly rate;
- onboarding, ending with an employee record and a self-service login.

The AI interview in Microsoft Teams stays for later.

**Earlier designs reused, not repeated:**
- `SELECTION-ENGINE-KSCR-DESIGN.md`: the pillars and the blind scorecard. Its attribute ratings and worked example are replaced by section 4 of this spec.
- `SELECTION-ENGINE-CERT-EXPERIENCE-ADDENDUM.md`: the CERT and EXPR rules (still valid).
- `SELECTION-ENGINE-PIPELINE-AND-ELIGIBILITY.md`: screening, its legal position and the rule model.
- `SOURCING-PHASE-1-SPEC.md`, `SOURCING-BULK-CV-AND-PREFILL.md` and `VENDOR-PORTAL-SPEC.md`: cases, CVs, masking rule M1, the vendor portal and languages.
- `KSCR-RESTRUCTURE-PROMPTS.md` (KR and KU series): the Job families and Job profiles screens and their API. This spec builds on them and doesn't repeat them.

**SQL, in this order (none run yet):**
1. `kscr-restructure-01-masters.sql`: job family unit and JD, profile code and name, grade family, pillar weights. Run in the KR series.
2. `selection-engine-01-tables.sql` and `selection-engine-02-seed-views-rules.sql`, **version 3**: the rest of the engine (33 tables, rules, procedures, views).
3. `onboarding-01`: I write it from the FL0 report.

Prompts: `SELECTION-AND-ONBOARDING-PROMPTS.md` (version 3).

---

## 0. Decisions (28 Nov and 4 Dec 2026)

| # | Decision |
| :--- | :--- |
| 1 | In scope now: HR eligibility screening, six-pillar CV scoring and shortlist, human interviews on the KSCR scorecard, the LPO and monthly rate. Out: the AI interview in Teams |
| 2 | The **requester** (the case owner) shortlists, runs the interviews with a panel they choose, and picks. The **head of department** approves the pick through the approval engine |
| 3 | After approval, **the case owner records the monthly rate, the PR number and the LPO** (Oracle stays manual). Saving it opens onboarding and tells the vendor |
| 4 | Onboarding ends with an **active employee record and a self-service login** |
| 5 | Vendors see neutral statuses only: Submitted, Under review, Interview, Selected, Not selected. **"Not selected" appears when selection finishes**, with no reason. Screening results and scores are never shown to vendors |
| 6 | Blind review: the requester, panel and approver never see the vendor (M1). After screening, they never see nationality, age or gender in OMS views. The CV file itself can still contain them (open item 6) |
| 7 | The AI never receives nationality, age or gender. CV text sent to the AI is **redacted** first (rule C3) |
| 8 | **The system proposes, people decide.** Scores, flags and screening never reject anyone on their own. Every exclusion, shortlist, pick and award is a person's action, recorded |
| 9 | (4 Dec) The job profile is the grade benefit row. It holds the pillar weights and pass marks, the Gate and Preferred certifications, and the experience rule. HR edits it in place; every change is logged |
| 10 | (4 Dec) No attributes. KNOW, SKIL, COMP and RESP are scored as a percentage per pillar, by the AI (from the CV) and by each panel member |
| 11 | (4 Dec) CERT and EXPR stay rule-based (addendum 2.2 and 2.3) |
| 12 | (4 Dec) The standard job description belongs to the job family |

---

## 1. The flow

```
Requisition approved ─► case opens ─► line's job profile resolved (A)
Vendors send CVs ─► screening (B) ─► ELIGIBLE ─► CV read and scored (C) ─► ranked list
                         │ NOT_ELIGIBLE / NEEDS_REVIEW → HR queue (never auto-excluded without data)
Requester shortlists (D) ─► interviews with a panel, vendor confirms attendance (E)
Panel scorecards ─► recommendation ranking (F) ─► requester picks ─► HOD approves (G)
Case owner records rate + PR + LPO (H) ─► onboarding (I) ─► Mark as joined ─► employee active + login
Selection finished ─► other CVs "Not selected"     No-show ─► cancel, LPO cancel task, replacement pick
```

**Status the vendor sees for each CV:**

| Internal stage | Vendor sees |
| :--- | :--- |
| Sent; screening; scored; shortlisted, not yet invited | Submitted, then Under review |
| Interview booked | Interview: Thu 4 Dec, 10:00 (with the details) |
| Interviewed; picked; waiting for approval | Under review |
| Approved | Selected (opens Awarded once the LPO is saved) |
| Everything else, when selection finishes | Not selected |

---

## 2. Stage A: the job profile

**A1. What a job profile holds.** One job profile per grade benefit row (`grade.tbl_Grade_Benifit`, key `salary_grade_id`: deployment, category, designation and grade). It has:

| Part | Table | Edited with |
| :--- | :--- | :--- |
| Code and name | `grade.tbl_Grade_Benifit.profile_code`, `profile_name` | Job profiles screen (KU1) |
| Job families it serves | `grade.tbl_Grade_Family` | Job profiles screen (KU1) |
| Six pillar weights (total 100) and pass marks | `masters.tbl_Pillar_Weights` | `masters.usp_Save_Pillar_Weights` (KU1) |
| Gate and Preferred certifications (Preferred with points 1–100) | `selection.tbl_Profile_Certifications` | `selection.usp_Save_Profile_Rules` (FU1) |
| Experience rule: minimum and target years | `selection.tbl_Profile_Experience` | `selection.usp_Save_Profile_Rules` (FU1) |

Every change needs a reason and is logged:
- weights in `masters.tbl_Pillar_Weights_History`;
- the rest in `selection.tbl_Profile_History`.

There are no drafts and no publishing. A profile can be scored with once its weights are complete (`OK` state, rule K7 of `KSCR-RESTRUCTURE-PROMPTS.md`).

**A2. Resolving a line's job profile.** A requisition line holds one or more grades (`requisition.tbl_Requisition_Line_Grades`, each with a `salary_grade_id`). The line's job profile is, in this order:
1. HR's choice for the line (`selection.tbl_Line_Profile_Choice`), if any;
2. the line's only grade;
3. the line's only grade with source AUTO (requisition revision 4 picks it automatically);
4. otherwise **none**: the line shows "Choose the job profile for this role" to HR and the requester (gap `CHOOSE_PROFILE`).

**A3. Gaps** that stop scoring (each shown in words on the case header, H-5):

| Gap | When |
| :--- | :--- |
| `NO_GRADE` | The line has no grade |
| `CHOOSE_PROFILE` | Several grades and no choice (A2.4) |
| `WEIGHTS_INCOMPLETE` | The profile's weights are not set or not 100 (K7) |
| `NO_JOB_FAMILY` | The line has no job family (A5) |
| `NOT_LINKED_TO_FAMILY` | The profile is not linked to the line's job family in `grade.tbl_Grade_Family` |

While a gap is open, CVs are still collected, screened and read, but not scored. When the last gap closes, every CV already read is scored.

**A4. Freeze.** Before the first CV of a line is scored, the back end calls `selection.usp_Freeze_Line_Profile`. That stores a copy of the profile in `selection.tbl_Line_Profile_Snapshot`:
- code and name;
- weights and pass marks;
- certifications;
- experience rule;
- relevance factors;
- the family's JD version.

**All scoring of that line uses the copy.** Later edits by HR don't change running lines. After the freeze, the line's profile choice and job family can't change (`PROFILE_FROZEN`).

**A5. Job family on the line.** The requisition line's `job_family_id` is set by the requisition flow (the families of the requester's section and department). If it is empty, HR sets it on the case before the freeze (one field, with a reason, logged).

**A6. No dev library seed.** Profiles, weights and rules are HR decisions, entered on the screens. The seed scripts only add reference data:
- permissions;
- screening bases;
- nationalities;
- the subject type and approval process.

Part 2 of the selection engine SQL seeds relevance factors, confidence levels and flag types. Tests make their own ZZ_E2E rows inside rolled-back transactions.

---

## 3. Stage B: HR eligibility screening

The rules are those of the pipeline document, section 2.

**B1. A rule set per line.**
- Every rule carries a lawful basis and an evidence file. Bases: EMIRATISATION, CLIENT_CONTRACT, WORK_PERMIT_ELIGIBILITY, STATUTORY_ROLE_RESTRICTION, OTHER (with text).
- **Four eyes:** an HR screening officer creates the set and submits it; a different HR person approves it (R15). Only then is it ACTIVE.
- A change makes a new version.
- Templates per job family come later (open item 2).

**B2. No active rule set** means every CV is eligible. No screening row is written, and nothing about screening is shown to anyone.

**B3. Attributes are read without the AI:**
- nationality from the field the vendor entered (high confidence);
- date of birth and gender only from labelled lines in the CV text ("Date of birth", "DOB", "تاريخ الميلاد", "Gender", "Sex", "الجنس"), by fixed rules.

Nothing is inferred from a name, a photo or a language. The values are stored encrypted in `screening.tbl_Candidate_Screening` and nowhere else.

**B4. The outcome per CV** is computed when the CV is sent, and again for every CV when a new rule set becomes active:

| Outcome | When | Where it goes |
| :--- | :--- | :--- |
| ELIGIBLE | Passes every EXCLUDE rule | Stage C |
| NOT_ELIGIBLE | Fails a rule, with high-confidence data | Recorded with the rule and version. HR can reinstate it, with a reason |
| NEEDS_REVIEW | A value a rule needs is missing or low-confidence | The HR queue. **Never excluded without data** |

**B5. PRIORITISE rules** mark the CV `prioritised`. The requester's ranked list shows a "Priority (policy)" chip, without saying why. Scores are never changed.

**B6. Visibility:**
- Screening officers and approvers see rules, outcomes and values (every view of a restricted value is logged).
- `SCREENING_AUDIT` holders see a read-only audit.
- Everyone else sees only "n CVs under HR review" on the case.
- The AI never sees any of it (R14).

**B7. Audit.** Every rule set change, approval, outcome, reinstatement and restricted view goes to `screening.tbl_Screening_Audit` (append-only). The adverse-impact report comes later (open item 3).

---

## 4. Stage C: reading and scoring CVs

**C1. When.**
- **Read:** once a CV is ELIGIBLE (or no rules apply), it is read in the background.
- **Score:** after reading, it is scored if the line's job profile has no gap (A3); the first score freezes the profile (A4).
- **Replaced CVs:** read and scored again.
- **Withdrawn CVs:** drop out of the list.

**C2. Read** (`selection.tbl_AI_Runs` run type CV_EXTRACT). The AI provider (`AdviceProviderClient`) gets the redacted CV text and returns, by a fixed schema:
- **credentials:** raw name, issuer, issue and expiry dates;
- **experience:** employer, title, start and end, proposed relevance;
- **skills:** name, years.

Each item has the CV line range it came from. Rows are stored as `source_code = AI_CV` and `UNVERIFIED`. Credentials are matched to the certification catalogue by name; a match is a proposal.

**C3. Redaction before any AI call.** These are removed from the text:
- lines with the labels of B3, plus nationality, marital status, religion, passport and visa numbers, and photo captions;
- email addresses and phone numbers.

Line numbers are kept, so evidence still points at the original lines. A test checks the redacted text against fixture CVs (B-C3).

**C4. Score** (run type CV_MATCH). One AI evaluation per CV, with `stage_code = CV`, `source_code = AI`, `salary_grade_id` = the frozen profile. Everything is computed against the line's frozen copy (A4):
- **Rated pillars (KNOW, SKIL, COMP, RESP):** the AI proposes a **whole-number percentage, 0 to 100,** for each rated pillar whose weight is above 0.
  - Input: the job family's job description, the line's additional JD text, the pillar names and the redacted CV.
  - Each score needs at least one evidence row (quote plus line range).
  - A pillar with no evidence gets no score, and `THIN_EVIDENCE` is raised for it.
  - Scores are stored in `selection.tbl_Candidate_Evaluation_Pillar_Scores` (`score_pct` and `ai_score_pct`).
- **CERT** (addendum 2.2): the points of VERIFIED Preferred certifications of the profile, at most 100. A missing Gate certification raises `GATE_MISSING`; an expired one raises `CREDENTIAL_EXPIRED`.
- **EXPR** (addendum 2.3): Σ (years × relevance factor) ÷ target years × 100, at most 100.
  - Relevance is HR's tag where given; otherwise the AI proposal, marked "not confirmed".
  - Below the minimum years raises `BELOW_MIN_EXPERIENCE`. Roles with no relevance raise `UNTAGGED_EXPERIENCE`.
  - A profile with no experience rule gives EXPR = 0 and marks it "no rule".
- **Pass marks:** a pillar below its pass mark raises `BELOW_PILLAR_MINIMUM` (advice only).
- **CV score** = Σ (pillar score × frozen weight) ÷ 100. A pillar with weight above 0 and no score counts as 0, and the CV score is marked "partial".

**Worked example** (the unit test of `computeTotalScore`):

| Pillar | Weight | Score | Points |
| :--- | ---: | ---: | ---: |
| KNOW | 25 | 80 | 20.0 |
| SKIL | 25 | 70 | 17.5 |
| COMP | 15 | 60 | 9.0 |
| RESP | 10 | 90 | 9.0 |
| CERT | 15 | 40 (Preferred 25 + 15 verified; a 30-point one not verified) | 6.0 |
| EXPR | 10 | 80 (3 y × 100% + 2 y × 50% = 4 y; target 5 y) | 8.0 |
| **Total** | **100** | | **69.5** |

**C5. Confidence** (`masters.tbl_Confidence_Level`), counting only rated pillars with weight above 0:
- **HIGH:** at least 80% of them have evidence, and every Gate certification is verified.
- **MEDIUM:** at least 50% have evidence.
- **LOW:** otherwise.

The thresholds are settings (open item 4). Confidence never moves a CV anywhere by itself.

**C6. HR verification** (`SELECTION_VERIFY`):
- confirm or reject each credential and match it to the catalogue;
- tag each experience role's relevance;
- add missing items by hand.

Each change recomputes CERT and EXPR at once (rule pillars only; no new AI call).

**C7. If the AI is unavailable or switched off** (setting `selection_ai_enabled`, default **on**):
- CVs are listed without rated pillars, with "AI estimate unavailable".
- CERT and EXPR still work from the credentials and roles HR enters.
- The requester can still shortlist.

**C8. Re-scoring** happens only for rule pillars, on HR verification, against the frozen copy. An AI score is never re-run silently. HR can ask for "Score again" (a new run, kept with the old one in the audit).

---

## 5. Stage D: the ranked list and the shortlist

**D1. The Candidates tab** of the case (requester, HR, `SOURCING_VIEW_ALL`) lists ELIGIBLE CVs ranked by CV score. Each row shows:
- the reference and name, the CV score with "partial" when it applies, the confidence;
- a six-pillar bar;
- flags in words;
- the "Priority (policy)" chip;
- the stage.

The CV file and the evidence open from the row (C2 to C4). CVs under HR review appear only as a count.

**D2. Shortlist.**
- The requester ticks CVs to shortlist (no approval).
- Each shortlist entry stores a snapshot of rank, score and confidence (`selection.tbl_Shortlist`).
- A CV can be removed from the shortlist before an interview is booked.

---

## 6. Stage E: interviews

**E1. Booking** (requester, for a shortlisted CV):
- date, start and end time (Dubai);
- mode: In person (with location), Online (with the meeting link, typed in) or Phone;
- the panel: 1 to 5 internal users, the requester included by default;
- a message to the vendor.

Each booking is a `selection.tbl_Interviews` row with `mode_code = HUMAN`, one per candidate and round.

**E2. Who is told:**
- **The panel:** in-app notification, an "Add to calendar" file (.ics) and a "My interviews" list.
- **The vendor:** the CV shows "Interview: Thu 4 Dec, 10:00" with the mode and the location or link. The vendor **confirms the candidate will attend** or asks for another time (with text).
- **The candidate** is told by the vendor. OMS has no candidate login.

**E3. Changes:**
- **Reschedule:** the vendor and the panel are told again, and the confirmation resets.
- **Cancel:** with a reason.
- **No-show:** recorded by the requester; the CV can be booked again in round 2.

**E4. The scorecard** (each panel member):
- **Content:** each rated pillar with weight above 0, in display order, with:
  - its name, weight and pass mark;
  - a **percentage field (whole number, 0 to 100)**;
  - optional remarks.
- **Reference shown with it:**
  - the job family's job description and the line's additional text;
  - the CV evidence summary (C4);
  - the AI's CV-stage percentage, labelled "AI estimate from the CV".
- **Not shown:** any screening attribute.
- **Saving:** autosaved as DRAFT. Submit needs a percentage for every pillar shown.
- **Double blind:** a member sees the others' scores only after submitting their own (on by default).
- **Withdraw:** a submitted scorecard can be withdrawn before the pick is sent.

Each scorecard is one `selection.tbl_Candidate_Evaluations` row (`stage_code = INTERVIEW`, `source_code = HUMAN`) with its pillar rows. The panel row's `scorecard_state` follows it.

**E5. Interview score.** For each rated pillar, the simple average of the submitted scorecards (`vw_Final_Pillar_Scores`).

---

## 7. Stage F: the recommendation

**F1. Final score** for an interviewed CV: the six-pillar total, with these sources:
- **Rated pillars:** the panel's average from E5.
- **CERT and EXPR:** the rule values from C4 (against the frozen copy), at the time of ranking.

The CV-stage AI estimate doesn't count in the final score; it only helped the shortlist. This follows the pipeline document's "CV score combined with the human evaluators' ratings for the four rated pillars". The weights are the frozen ones. A weighted blend instead is open item 5.

**F2. Recommendation list.** Interviewed CVs are ranked by final score, showing:
- the number of scorecards submitted out of the panel size;
- the CV score;
- the six-pillar bar;
- flags.

CVs with scorecards still outstanding show "Waiting for 1 scorecard", ranked below the complete ones.

**F3. Ranking rules:**
- Ties are broken by more submitted scorecards first, then the earlier send time.
- The ranking is a view (`vw_Candidate_Ranking`), never stored.

---

## 8. Stage G: the pick and its approval

**G1. Picking** (the case owner) from the recommendation list:
- Only CVs with at least one submitted scorecard can be picked.
- At most one pick per open position. Hard duplicates can't both be picked; possible duplicates need a tick.
- **A pick that isn't the top-ranked candidate still available needs a reason** (R12). That means picking rank 3 while rank 1 or 2 is free, not picked, and not in the same selection.

**G2. Send for approval.** This creates one approval request, subject `CANDIDATE_SELECTION`, process `SOURCING_SELECTION_APPROVAL`, with one step: ORG_HEAD DEPARTMENT of the requisition's org unit.
- **While it waits:** the CVs have status PICKED; the vendor sees "Under review"; vendor withdraw and replace give `409 CV_UNDER_REVIEW`.
- **The approval card** shows each pick's reference, name, final score with rank, scorecards submitted, pillar bar, flags, the reason (if any) and the note. No vendor, no screening data.

**G3. Approved:**
- Each pick becomes SELECTED, and its position is held.
- One `selection.tbl_Selection_Decisions` row is written per pick.
- An **award** opens per pick (stage H).
- The requester is told.
- The vendor sees "Selected".

**G4. Rejected or returned** (reason required): the picks go back to their earlier status, and the requester can pick again.

**G5. Finishing selection:**
- **Automatic:** when every position has a selected person.
- **By the requester:** "Finish selection", with a confirmation.
- **Then:**
  - every other active CV becomes NOT_SELECTED, and the vendor sees "Not selected";
  - bookings not yet held are cancelled, and their vendors are told;
  - open invitations are closed;
  - the case is SELECTION_DONE.

**G6. Replacement.** When an award or onboarding is cancelled, the position reopens and the case returns to picking. Any interviewed CV of the case can be picked again, including NOT_SELECTED ones, with approval again. A NOT_SELECTED CV shows "Under review" again to its vendor.

---

## 9. Stage H: rate and LPO

**H1. The award** (per approved pick) belongs to the case owner. Anyone with `PROCUREMENT_AWARD_MANAGE` can also act on it.

**H2. The screen shows, for reference:**
- the vendor (Procurement sees it);
- the rate card value for the line's grade and deployment from `vendor.tbl_Vendor_Service_Charges` and grade benefits, when found (otherwise "No rate card value");
- the line's monthly budget per position, when the requisition holds one.

**H3. Fields:**
- **Monthly rate (AED):** required, more than 0.
- **PR number:** required, 3 to 30 characters.
- **LPO number:** required, 3 to 30 characters.
- **LPO date:** required, not in the future.
- **LPO amount (AED):** optional.
- **LPO file:** optional, a PDF stored like the company documents.
- **Note.**

**H4. Warnings:**
- **Above the rate card:** "AED 1,200 above the rate card". A warning only.
- **Above the budget:** "AED 800 above the budget". A **reason is required**. The budget amendment flow comes later (open item 7).

**H5. Saving a complete award** sets it to ISSUED. In one transaction it:
- opens the onboarding (stage I);
- creates the employee record (I2);
- tells the vendor: "Awarded: <name> for <role>. LPO 4501234".

The vendor sees the monthly rate and the LPO number on the Awarded page.

**H6. Corrections.**
- After ISSUED, the rate and LPO can be corrected with a reason, logged, and the vendor is told.
- When the onboarding is cancelled (I9), the award becomes TO_CANCEL with the task "Cancel LPO 4501234 in Oracle". The owner marks it CANCELLED with a note.

---

## 10. Stage I: onboarding

These are the rules of version 1, now opening at H5 instead of at approval.

**I1. Owner.** An onboarding opens per issued award, owned by HR (`ONBOARDING_MANAGE`).

**I2. The employee record is created at once, not active** (no headcount, no login), through the employee module's own service. It takes:

| Source | Fields |
| :--- | :--- |
| The CV | Name, nationality, residence |
| The requisition line | Designation, org unit, grade, deployment model |
| The case | The vendor, and the line manager: the requester, unless the line names a reporting manager |
| The award | The monthly rate and the LPO reference, where the employee or contract model holds them (FL0) |

**I3. Onshore or offshore.** Taken from the line's deployment model, or set by HR. It decides which PERSON document requirements apply (vendor portal section 5).

**I4. The vendor provides** the person's email and mobile (compared with the CV's hashes; a mismatch is shown to HR and doesn't block). They upload the PERSON documents into the employee documents module as Waiting for HR check, and propose a joining date (next working day to 90 days ahead).

**I5. Joining date.** The line manager confirms the date or proposes another, and the vendor accepts or proposes again. A confirmed date is locked.

**I6. HR's part.** HR accepts or rejects each document (a reason is required to reject; the vendor sees it) and completes the employee details.

**I7. Checklist:**
- contact details given;
- every mandatory document Accepted and valid on the joining date;
- joining date confirmed;
- the employee module's activation fields complete.

**I8. Mark as joined** (HR, on or after the confirmed date, at most 30 days after):
- the employee becomes active from the actual first day, and the position becomes filled;
- the onboarding is COMPLETED;
- the self-service login is created through identity provisioning and invited through the mailer gate;
- if the login fails, the person still joins; the onboarding shows the login state, and HR can try again.

**I9. Cancel** (HR), with a reason: did not join, vendor withdrew, or other.
- The employee record is closed as "Did not join". It is kept, not deleted.
- The position reopens (G6), and the award becomes TO_CANCEL (H6).
- The vendor is told.
- The vendor's "won't join" notice only notifies HR.

**I10. Reminders** (daily, injected clock):
- **Vendor:** documents missing 3 working days after opening; no date proposed after 2 working days.
- **Line manager:** a proposal not answered after 2 working days.
- **HR:** a confirmed date passed without Mark as joined.
- **Procurement:** TO_CANCEL awards older than 2 working days.

**I11. Statuses:** WAITING_FOR_VENDOR, WAITING_FOR_DIEZ, READY_TO_JOIN, DUE_TO_JOIN, COMPLETED, CANCELLED.

---

## 11. Screens

### 11.1 HR (internal app, English)

| # | Route | What |
| :--- | :--- | :--- |
| H-1 | KSCR engine settings → Job profiles (built in KU1) | FU1 adds two tabs to the profile sheet. **Rules:** Gate and Preferred certifications (search the catalogue, type, points) and the experience rule (minimum and target years), with a reason and Save. **History:** weight and rule changes together, newest first. Also a **Certifications** tab on the KSCR engine settings for the catalogue |
| H-2 | `/app/sourcing/[caseId]` → "Screening" tab (screening roles only) | The line's rule set: rules with attribute, operator, values, action, basis, note and evidence file. Submit, then approve or reject (by another person). Versions; counts by outcome |
| H-3 | `/app/screening` | Queue: tabs Needs review, Not eligible, Reinstated. The detail shows the restricted values (the view is logged), the rule that failed, and Decide or Reinstate with a reason |
| H-4 | Case → "Candidates" → a CV → "Evidence" | Credentials (verify, match to the catalogue, add), experience roles (relevance tag, verify, add), skills, the AI percentage per pillar with quotes and line ranges, flags with Clear (reason), "Score again" |
| H-5 | Case header, per line | "Job profile: <code> <name>" (or the gap in words, A3), how it was found (A2), Frozen on <date>; before the freeze, Choose job profile (from the line's grades, with a reason) and the job family field (A5) |

### 11.2 Requester, panel and approver

| # | Route | What |
| :--- | :--- | :--- |
| R-1 | Case → "Candidates" | The ranked list of D1, the shortlist ticks and the "n under HR review" line. Shortlisted rows get "Book interview" |
| R-2 | Booking sheet | E1 fields, the panel picker (people search), the vendor message; Reschedule, Cancel and No-show from the row menu |
| R-3 | `/app/interviews` ("My interviews") | Upcoming, To score and Done. Each row: candidate, role, time, mode, location or link, and an .ics download |
| R-4 | `/app/interviews/[interviewId]/scorecard` | The E4 scorecard: one percentage field per rated pillar with weight and pass mark, the AI estimate, remarks, live total (the server is authoritative), autosave state, Submit. Others' scores after submitting |
| R-5 | Case → "Recommendation" | The F2 ranking, the pick ticks with the position picker, the reason field when G1 asks for it, and "Send n picks for approval" |
| R-6 | Approvals hub card `CANDIDATE_SELECTION` | G2 card; Approve, Reject or Return |
| R-7 | Case → "Award" (case owner) | One card per approved pick: the H2 reference values, the H3 fields, the H4 warnings, Save. Then the ISSUED state, Correct, and the TO_CANCEL task |

### 11.3 HR and line manager onboarding

| # | Route | What |
| :--- | :--- | :--- |
| O-1 | `/app/onboarding` | Tabs: Waiting for vendor, Waiting for DIEZ, Joining soon, Due to join, Joined, Cancelled. Line managers see "My new joiners" |
| O-2 | `/app/onboarding/[onboardingId]` | Checklist, contact details, documents (Accept and Reject), joining date (Confirm or Propose for the line manager), employee details, login state, Mark as joined, Cancel, activity |

### 11.4 Vendor portal (English and Arabic, as the VU series)

- **Tender, Your CVs:** each CV shows its vendor status (section 1). With an interview: date, time, mode and place or link, plus **Confirm attendance** and **Ask for another time** (text). A Home needs-you item: `INTERVIEW_CONFIRM`.
- **Awarded tab** (canvas artboard "6. Awarded"), now with the **LPO number and monthly rate** rows:
  - steps: contact details, documents, joining date, joined;
  - the contact form, document cards, joining-date propose and accept, and "won't join".
  - Home needs-you items: `AWARD_NEW`, `AWARD_DOCUMENTS`, `AWARD_JOINING_DATE`.
- **Redirect:** `/vendor/onboarding/[onboardingId]/documents` goes to the Awarded page (FL0 maps the ids).

---

## 12. Permissions

| Permission | Granted to | For |
| :--- | :--- | :--- |
| `SELECTION_DESIGN_MANAGE` (new) | HR, SUPER_ADMIN, SYSTEM_ADMIN | Job profile rules and the certification catalogue (H-1), the line's job profile choice and job family (H-5) |
| `SELECTION_VERIFY` (new) | HR, HR_SPECIALIST | Evidence (H-4), Score again |
| `SCREENING_MANAGE` (new) | HR_SPECIALIST, HR | Rule sets: create and submit; the queue |
| `SCREENING_APPROVE` (new) | HR | Approve rule sets (never your own) |
| `SCREENING_AUDIT` (new) | SUPER_ADMIN, SYSTEM_ADMIN (a Compliance role later) | Read-only audit |
| `PROCUREMENT_AWARD_MANAGE` (new) | PROCUREMENT | Awards on any case |
| `ONBOARDING_MANAGE` (new) | HR, HR_SPECIALIST, SUPER_ADMIN, SYSTEM_ADMIN | Onboarding |
| `ONBOARDING_VIEW_ALL` (new) | The same, plus PROCUREMENT | Read |
| `VENDOR_ONBOARDING_RESPOND` (new) | VENDOR | Awarded |

**Rights that come from a role in the case**, not from a permission:
- The case owner shortlists, books, picks and awards.
- Panel members score their own interviews.
- The approver acts through the engine.
- The line manager acts on their own onboardings.

Interview answers on the vendor side use the existing `VENDOR_SOURCING_RESPOND`.

---

## 13. Data (after FL0)

- **KSCR restructure (`kscr-restructure-01-masters.sql`):** `org_unit_id` and `job_description` on `masters.tbl_Job_Family`; `profile_code` and `profile_name` on `grade.tbl_Grade_Benifit`; `grade.tbl_Grade_Family`; `masters.tbl_Pillar_Weights` with `tbl_Pillar_Weights_History` and `masters.usp_Save_Pillar_Weights`.
- **Selection engine version 3 (`selection-engine-01`, `-02`):** 33 tables.
  - Profile rules: `tbl_Profile_Certifications`, `tbl_Profile_Experience`, `tbl_Profile_History`.
  - The line's profile: `tbl_Line_Profile_Choice`, `tbl_Line_Profile_Snapshot`.
  - The masters: relevance, confidence, flag types, certifications, job family history.
  - The 7 screening tables.
  - CV evidence, the scorecards (`tbl_Candidate_Evaluations` and `tbl_Candidate_Evaluation_Pillar_Scores` with `score_pct` and `ai_score_pct`), evidence, flags, final scores, shortlist, interviews and panel, decisions, AI runs and audit.
  - Procedures: `usp_Save_Profile_Rules`, `masters.usp_Save_Job_Family_JD`, `usp_Freeze_Line_Profile`.
  - Views: `vw_Job_Profiles`, `vw_Profile_Weight_Check`, `vw_Candidate_Ranking`, `vw_Final_Pillar_Scores`, `vw_Interview_Pillar_Summary`, `vw_AI_Score_Without_Evidence`.
- **Sourcing:** selections and picks (with the reason for G1), awards (rate, PR, LPO fields, state), and the candidate and case statuses (PICKED, SELECTED, NOT_SELECTED, SELECTION_DONE).
- **Onboarding:** onboarding cases, joining-date proposals and events. On the employee side, only what FL0 finds missing (the not-yet-joined state, "Did not join", the review state on employee documents).
- **Seeded by script:** permissions, screening bases, nationalities, the approval subject type and process. No profile content (A6).

---

## 14. API (frozen after FL0; shapes, errors, paging and texts as the sourcing and vendor portal contracts)

### 14.1 Job profile rules and the line's profile (`SELECTION_DESIGN_MANAGE`; reads also allowed with `SELECTION_VERIFY`)

Code, name, families and weights use the KR1 API (`/kscr/job-profiles/*`, `KSCR-RESTRUCTURE-PROMPTS.md` section 2). This adds:

| Route | Purpose |
| :--- | :--- |
| `GET /selection/library` | `{ pillars[{ pillarCode, name, scoringMode, displayOrder }], certifications[{ certificationId, certCode, certName, issuer, validityMonths, jobFamilyId, isActive }], relevance[{ code, name, factorPct }], confidenceLevels[], flagTypes[] }` |
| `POST /selection/certifications`, `PUT /selection/certifications/:id` | `{ certCode, certName, issuer?, validityMonths?, jobFamilyId?, isActive }`. Code immutable after create. 409 `CERT_CODE_TAKEN` |
| `GET /selection/job-profiles/:salaryGradeId/rules` | `{ certifications: [ { certificationId, certCode, certName, requirementType: "GATE"\|"PREFERRED", points } ], experience: { minYears, targetYears } \| null }` |
| `PUT /selection/job-profiles/:salaryGradeId/rules` | `{ certifications: [...as above without names], experience: { minYears, targetYears } \| null, reason }` through `selection.usp_Save_Profile_Rules`. 422 `RULES_INVALID` with `details.errors` (`REASON_REQUIRED`, `EXPERIENCE_INVALID`, `CERT_DUPLICATE`, `CERT_UNKNOWN`, `POINTS_INVALID`); 404 `JOB_PROFILE_NOT_FOUND` |
| `GET /selection/job-profiles/:salaryGradeId/history` | Weight and rule changes merged, newest first: `[ { batchId, changedAt, changedBy: displayName, reason, area: "WEIGHTS"\|"RULES"\|"PROFILE", changes: [ { itemText, field, oldValue, newValue } ] } ]` |
| `GET /selection/lines/:lineId/profile` | `{ profile: { salaryGradeId, profileCode, profileName, gradeCode, designationName } \| null, source: "CHOSEN"\|"SINGLE_GRADE"\|"AUTO_GRADE"\|null, lineGrades: [ { salaryGradeId, gradeCode, profileCode, profileName, weightsState } ], jobFamily: { jobFamilyId, familyCode, familyName } \| null, gaps: [ { code, text } ], frozen: false, frozenAt: null, canChange }` |
| `PUT /selection/lines/:lineId/profile` | `{ salaryGradeId, reason }` → the line profile. 422 `GRADE_NOT_ON_LINE`, `REASON_REQUIRED`; 409 `PROFILE_FROZEN` |
| `PUT /selection/lines/:lineId/job-family` | `{ jobFamilyId, reason }` → the line profile. 409 `PROFILE_FROZEN` |
| `GET /selection/lines/:lineId/profile/frozen` | The frozen copy as stored (`profile_json` parsed), 404 `NOT_FROZEN` |

### 14.2 Screening (`SCREENING_*`; vendors, requesters and panels get 403)

| Route | Purpose |
| :--- | :--- |
| `GET /screening/lines/:lineId/rule-sets` | `{ active, draft, pending, history[], counts: { ELIGIBLE, NOT_ELIGIBLE, NEEDS_REVIEW } }` |
| `POST /screening/lines/:lineId/rule-sets` | A new draft (copying the active one, if any). 409 `DRAFT_EXISTS` |
| `PUT /screening/rule-sets/:id` | `{ setName, rules: [ { filterCode: "COUNTRY"|"AGE"|"GEN", operator: "IN"|"NOT_IN"|"BETWEEN"|"EQUALS", nationalityCodes?, ageMin?, ageMax?, ageAsOf?: "SCREENING_DATE"|"START_DATE", genderCode?, action: "EXCLUDE"|"PRIORITISE", basisCode, basisNote, evidenceFileId } ], rowVersion }`. 422 `RULES_INVALID` |
| `POST /screening/rule-sets/:id/evidence` | multipart PDF → `{ fileId }` |
| `POST /screening/rule-sets/:id/submit` | → PENDING_APPROVAL |
| `POST /screening/rule-sets/:id/approve` | 409 `SAME_PERSON` (R15). Activates the set, retires the old one, screens every CV again |
| `POST /screening/rule-sets/:id/reject` `{ reason }` | Back to DRAFT |
| `POST /screening/rule-sets/:id/retire` `{ reason }` | Every CV becomes eligible again |
| `GET /screening/queue?tab=NEEDS_REVIEW|NOT_ELIGIBLE|REINSTATED&lineId=&page=` | `{ items: [ { screeningId, candidateRef, requestNo, designation, outcomeText, reasonText, atText } ], counts }` |
| `GET /screening/candidates/:screeningId` | Restricted detail: `values { nationalityName, birthDate, genderText, confidence }`, `failedRule`, `history`. Writes VIEWED_RESTRICTED |
| `POST /screening/candidates/:screeningId/decide` `{ outcome: "ELIGIBLE"|"NOT_ELIGIBLE", values?: { birthDate?, genderCode? }, reason }` | For NEEDS_REVIEW |
| `POST /screening/candidates/:screeningId/reinstate` `{ reason }` | For NOT_ELIGIBLE |
| `GET /screening/audit?lineId=&from=&to=&page=` | `SCREENING_AUDIT` only |

### 14.3 Candidates, evidence, shortlist (owner, HR, `SOURCING_VIEW_ALL`; edits as noted)

**GET /selection/cases/:caseId/candidates?view=CV|RECOMMENDATION**
```json
{ "profile": { "profileCode", "profileName", "frozen" }, "gapsText": null,
  "underReviewText": "3 CVs under HR review",
  "items": [ { "candidateId", "candidateRef", "fullName", "stage", "stageText",
               "cvScore", "cvScoreText", "partial", "confidence", "confidenceText",
               "finalScore", "rank", "scorecardsText",
               "pillars": [ { "pillarCode", "name", "scorePct", "source": "AI"|"RULE"|"PANEL" } ],
               "flags": [ { "flagId", "code", "text", "severity" } ],
               "priority": false, "shortlisted": false,
               "interview": { "interviewId", "startText", "statusText", "vendorConfirmText" },
               "canShortlist", "canBook", "canPick" } ],
  "aiUnavailableText": null }
```
- `view=CV` ranks by CV score.
- `view=RECOMMENDATION` lists interviewed CVs ranked by final score (F2); there `finalScore`, `rank` and `scorecardsText` are filled.
- `interview` is null when none is booked; `aiUnavailableText` carries C7 when it applies; `gapsText` carries the A3 gaps in words when scoring can't start.
- No vendor, nationality, age or gender ever appears in this answer.

**GET /selection/candidates/:id/evidence** → `{ credentials: [ { credentialId, rawName, certification: { certificationId, name }, issuedDate, expiryDate, source, verificationStatus, lines } ], experience: [ { experienceId, employer, title, startDate, endDate, years, relevanceCode, relevanceText, confirmed, source, verificationStatus, lines } ], skills: [ { name, years } ], cvScores: [ { pillarCode, pillarName, scorePct, evidence: [ { quote, lineFrom, lineTo } ] } ], flags: [...], runs: [ { runId, type, statusText, atText } ], canEdit }`

**HR edits (`SELECTION_VERIFY`):**
- `PUT /selection/credentials/:id` `{ certificationId?, issuedDate?, expiryDate?, verificationStatus }`
- `POST /selection/candidates/:id/credentials` (manual)
- `PUT /selection/experience/:id` `{ relevanceCode?, startDate?, endDate?, verificationStatus }`
- `POST /selection/candidates/:id/experience` (manual)
- `POST /selection/flags/:id/clear` `{ reason }`
- `POST /selection/candidates/:id/score-again`

Each answers with the evidence and recomputes CERT and EXPR.

**POST /selection/cases/:caseId/shortlist** `{ add: [candidateId], remove: [candidateId] }` (owner) → the candidates view. 409 `HAS_INTERVIEW` on removing a booked CV.

### 14.4 Interviews

| Route | Who | Purpose |
| :--- | :--- | :--- |
| `POST /selection/cases/:caseId/interviews` | owner | `{ candidateId, start, end, mode: "IN_PERSON"|"ONLINE"|"PHONE", locationOrLink, panelUserIds: [..1-5], message? }` → interview. 422 `INTERVIEW_INVALID` (`NOT_SHORTLISTED`, `END_BEFORE_START`, `IN_PAST`, `PANEL_SIZE`, `LOCATION_REQUIRED`), 409 `ROUND_OPEN` |
| `PUT /selection/interviews/:id` | owner | The same fields; resets the vendor confirmation |
| `POST /selection/interviews/:id/cancel` `{ reason }` | owner | |
| `POST /selection/interviews/:id/no-show` | owner | |
| `GET /selection/interviews?scope=MINE&tab=UPCOMING|TO_SCORE|DONE&page=` | panel | `{ items: [ { interviewId, candidateRef, fullName, designation, requestNo, startText, modeText, locationOrLink, statusText, scorecardStateText } ] }` |
| `GET /selection/interviews/:id/calendar` | panel, owner | .ics file |
| `GET /selection/interviews/:id/scorecard` | panel member | `{ interview, candidate: { candidateRef, fullName }, jobDescription: { standardText, additionalText }, pillars: [ { pillarCode, name, weightPct, passMark, aiCvScorePct, scorePct, remarks } ], ruleScores: [ { pillarCode, name, weightPct, scorePct } ], liveTotal, status: "DRAFT"\|"SUBMITTED", others: [ { evaluatorName, total, pillars: [ { pillarCode, scorePct } ] } ], rowVersion }`. `pillars` are the rated pillars with frozen weight above 0; `ruleScores` are CERT and EXPR, read-only; `others` is empty until the caller has submitted |
| `PUT /selection/interviews/:id/scorecard` | panel member | `{ scores: [ { pillarCode, scorePct, remarks? } ], rowVersion }`. 422 `SCORE_INVALID` (not a whole number 0 to 100, or not a pillar of this scorecard); 409 `VERSION_CHANGED` |
| `POST /selection/interviews/:id/scorecard/submit` | panel member | 422 `SCORECARD_INCOMPLETE` with the missing pillar codes |
| `POST /selection/interviews/:id/scorecard/withdraw` | panel member | 409 `SELECTION_SENT` |

**Vendor (vendor guard, L2):**
- `GET /vendor/sourcing/candidates` and the invitation detail add `interview: { interviewId, startText, endText, modeText, locationOrLink, confirmState: "WAITING"|"CONFIRMED"|"ASKED_TO_CHANGE", canConfirm }`, null when no interview is booked.
- `POST /vendor/sourcing/interviews/:id/confirm` → 200.
- `POST /vendor/sourcing/interviews/:id/ask-to-change` `{ text }` → 200; tells the owner.

### 14.5 Pick and approval (base `/sourcing`, as version 1, with the reason)

| Route | Purpose |
| :--- | :--- |
| `GET /sourcing/cases/:id/selection` | `{ positions[], openPositions, current, history[], canPick, canWithdraw, canFinish, finished }` |
| `POST /sourcing/cases/:id/selection` `{ picks: [ { candidateId, positionId, reason? } ], note?, acknowledgedPossibleDuplicates? }` | 422 `SELECTION_INVALID` (`POSITION_TAKEN`, `CV_NOT_AVAILABLE`, `NOT_INTERVIEWED`, `TOO_MANY_PICKS`, `DUPLICATE_PAIR`, `POSSIBLE_DUPLICATE_NOT_ACKNOWLEDGED`, `REASON_REQUIRED_FOR_ORDER`), 409 `SELECTION_OPEN`, 409 `SELECTION_FINISHED`, 403 `NOT_OWNER` |
| `POST /sourcing/selections/:id/withdraw` | While PENDING_APPROVAL |
| `POST /sourcing/cases/:id/selection/finish` | 409 `SELECTION_OPEN` |
| `GET /sourcing/selections/:id` | Approval card data: `picks[{ candidateRef, fullName, finalScore, rank, scorecardsText, pillars, flags, reason, positionNo, fileUrl }]`, `note` |

Approvers may open the CV file of a CV in a request they hold.

### 14.6 Awards (case owner or `PROCUREMENT_AWARD_MANAGE`)

| Route | Purpose |
| :--- | :--- |
| `GET /sourcing/cases/:id/awards` | `{ items: [ { awardId, candidateRef, fullName, positionNo, vendorName, state: "OPEN"|"ISSUED"|"TO_CANCEL"|"CANCELLED", stateText, rateCardText, budgetText, monthlyRate, prNumber, lpoNumber, lpoDate, lpoAmount, lpoFile, note, warnings: [ { code: "ABOVE_RATE_CARD"|"ABOVE_BUDGET", text } ], canEdit, onboardingId } ] }` |
| `PUT /sourcing/awards/:id` | `{ monthlyRate, prNumber, lpoNumber, lpoDate, lpoAmount?, note?, budgetReason?, correctionReason? }`. 422 `AWARD_INVALID` (with `BUDGET_REASON_REQUIRED`), 409 `AWARD_CANCELLED`. The first complete save sets ISSUED and opens onboarding (H5); later saves need `correctionReason` |
| `POST /sourcing/awards/:id/lpo-file` | multipart PDF |
| `POST /sourcing/awards/:id/lpo-cancelled` `{ note }` | For TO_CANCEL only |

### 14.7 Onboarding (internal) and Awarded (vendor)

Exactly version 1 section 7.2 and 7.3 (kept below for reference), plus two changes:
- The vendor Awarded detail adds `award: { monthlyRateText, lpoNumber }`.
- The internal detail adds `award: { awardId, stateText }`.

**Internal (base `/onboarding`):**

| Route | Purpose |
| :--- | :--- |
| `GET /onboarding?tab=VENDOR|DIEZ|SOON|DUE|JOINED|CANCELLED&mine=&q=&page=` | List |
| `GET /onboarding/:id` | The detail (onboarding, person, position, vendor for `ONBOARDING_MANAGE`, joining, documents, checklist, login, actions, events) |
| `PUT /onboarding/:id/deployment` | Set onshore or offshore |
| `POST /onboarding/:id/joining` | Line manager: `CONFIRM`, or `PROPOSE` with a date |
| `POST /onboarding/:id/documents/:documentId/accept` and `/reject` | HR |
| `GET /onboarding/:id/documents/:documentId/file` | Inline file |
| `POST /onboarding/:id/joined` | Mark as joined; `NOT_READY` with `details.missing` |
| `POST /onboarding/:id/login/retry` | |
| `POST /onboarding/:id/cancel` | `DID_NOT_JOIN`, `VENDOR_WITHDREW` or `OTHER` with text |

**Vendor (base `/vendor/awarded`):**

| Route | Purpose |
| :--- | :--- |
| `GET /vendor/awarded?tab=IN_PROGRESS|JOINED|CANCELLED` | List |
| `GET /vendor/awarded/:id` | Person, steps, contact, documents, joining, award, next action |
| `PUT /vendor/awarded/:id/contact` | Email and mobile |
| `POST /vendor/awarded/:id/documents/:requirementId` | Upload |
| `GET /vendor/awarded/:id/documents/files/:documentId` | Own files |
| `POST /vendor/awarded/:id/joining` | `PROPOSE` or `ACCEPT` |
| `POST /vendor/awarded/:id/not-joining` | Tell DIEZ the person won't join |

**Portal:** `modules.awarded` is true. New needs-you kinds: `INTERVIEW_CONFIRM`, `AWARD_NEW`, `AWARD_DOCUMENTS`, `AWARD_JOINING_DATE`.

---

## 15. Tests

Back end:

| ID | What |
| :--- | :--- |
| B-P1 | Profile rules: Gate without points and Preferred with 1–100 points save; Preferred without points, a duplicate certification, target below minimum and a missing reason give `RULES_INVALID` with every error; a direct write to the rule tables is refused (55121); history merges weights and rules newest first |
| B-P2 | Line profile: single grade, AUTO grade, HR choice (`GRADE_NOT_ON_LINE` for another grade), each gap of A3 in words; the first score freezes the copy; after the freeze, choice and family give `PROFILE_FROZEN`; an HR weight change after the freeze leaves the line's scores and copy unchanged |
| B-SC1 | Rule set four eyes: approving your own gives `SAME_PERSON`; approval screens every CV again |
| B-SC2 | Outcomes: nationality IN rule → NOT_ELIGIBLE with the rule version; missing date of birth for an AGE rule → NEEDS_REVIEW; PRIORITISE marks priority without changing scores; no rule set → no screening rows |
| B-SC3 | Restricted values are encrypted at rest, every detail view writes VIEWED_RESTRICTED, and requester, panel and vendor calls get 403 or see only the count |
| B-C1 | Read: AI test double returns credentials, roles and skills; rows stored UNVERIFIED with line ranges |
| B-C2 | Score: a percentage per rated pillar with evidence; THIN_EVIDENCE on a pillar without; CERT from verified points only; EXPR with relevance; BELOW_PILLAR_MINIMUM; total equals the C4 worked example (69.5); confidence as C5 |
| B-C3 | Redaction: fixture CVs (English, Arabic) contain none of the B3 labels' values, emails or phones in the text sent to the provider (captured by the double) |
| B-C4 | HR verification recomputes CERT and EXPR without a new AI call; Score again writes a new run |
| B-C5 | AI off: list without rated pillars and with the unavailable text; rule pillars still computed |
| B-D1 | Ranking by CV score, priority chip, under-review count; shortlist snapshot; removing a booked CV gives `HAS_INTERVIEW` |
| B-E1 | Booking validation codes; vendor sees the interview and confirms; reschedule resets the confirmation; ask-to-change tells the owner |
| B-E2 | Scorecard: whole-number 0–100 validation, a pillar with weight 0 not accepted, incomplete submit lists the pillar codes, double blind (others empty until own submit), withdraw refused after the selection is sent |
| B-F1 | Final score = panel average for rated pillars + rule CERT and EXPR with the frozen weights (two panel members, worked by hand in the test); ranking ties as F3 |
| B-G1 | Pick rules: not interviewed, more than positions, duplicate pair, `REASON_REQUIRED_FOR_ORDER` |
| B-G2 | Approval: SELECTED, decisions written, award opened, vendor "Selected"; return puts statuses back |
| B-G3 | Finish: NOT_SELECTED for the rest, open bookings cancelled with the vendor told, invitations closed |
| B-M1 | Masking: the candidates, evidence, scorecard, recommendation, selection and approval answers for requester, panel and approver contain no vendor, nationality, birth date or gender |
| B-H1 | Award: validation, rate card and budget warnings, budget reason, ISSUED opens onboarding and the not-active employee in one transaction, vendor sees rate and LPO; correction needs a reason |
| B-I1 | Onboarding: deployment and PERSON requirements, vendor contact (mismatch line), documents into employee documents as Waiting for HR check, joining-date exchange |
| B-I2 | Mark as joined: `NOT_READY` lists missing steps; then active employee, position filled, login invited with no link in the response, logs or events; login failure and retry |
| B-I3 | Cancel: employee "Did not join", position reopened, award TO_CANCEL with the task, replacement pick of a NOT_SELECTED CV works |
| B-I4 | Reminder job with an injected clock: each reminder once |
| B-V1 | Vendor isolation on interviews and Awarded: another vendor's ids give 404; vendor users get 403 on internal routes |

Front end:

| ID | What |
| :--- | :--- |
| F-P1 | HR sets a profile's rules (one Gate, two Preferred with points, experience 3 to 5 years) with a reason; the History tab shows the change; on a case, HR chooses the job profile of a two-grade line and the header shows it |
| F-SC1 | Screening officer drafts a rule with basis and evidence; a second HR user approves; the queue decides a NEEDS_REVIEW CV |
| F-C1 | HR verifies a credential and tags a role on the Evidence page; the CV score changes |
| F-D1 | Requester shortlists from the ranked list and books an interview with a panel of 2 |
| F-E1 | A panel member fills the scorecard, sees the live total, submits, then sees the other member's score |
| F-G1 | Requester picks rank 2 over rank 1 with a reason; the approver approves on the card |
| F-H1 | Case owner records rate, PR and LPO with a budget reason; the award shows ISSUED and the onboarding link |
| F-V1 | Vendor (Arabic, 390 px) confirms an interview; later adds contact details, uploads a document and proposes a date on Awarded |
| F-I1 | Line manager confirms the date; HR accepts documents and marks as joined; login state Invited |
| F-X1 | axe and 390 px on the scorecard, Candidates tab, Awarded (English and Arabic) and onboarding person page (finishing prompt) |

---

## 16. Open items

1. **Profile content:** HR enters weights, pass marks, certifications and experience targets for each job profile before go-live. Nothing is seeded (A6).
2. **Screening templates per job family:** later. For now, rule sets are made per line.
3. **Adverse-impact report** (pass rates by group, for HR Head and Compliance): later. The audit data for it is collected from day one.
4. **Confidence thresholds:** 80% and 50% evidence coverage by default; to confirm with HR.
5. **Final score blend:** the panel only for rated pillars (proposed), or a weighted blend with the CV-stage AI estimate (FLEXIS draft: 40/60).
6. **CV files show protected data.** Evaluators open the vendor's CV file, which may contain a photo, age or nationality. The OMS views hide them, but the file can't be redacted. Options: accept it (the FLEXIS rule revealed names at the interview stage anyway), show evaluators the extracted summary only, or have vendors send CVs without those details.
7. **Over-budget awards:** a reason only for now. The budget amendment flow (Finance and HR) comes later.
8. **Shortlist approval:** none now (the requester decides). The ER model names HR as the shortlist checkpoint; say if HR should approve the shortlist.
9. **Legal sign-off** on screening bases (pipeline document open item 1), before screening is used on real CVs.
10. **AI interview in Teams:** later, as decided.
11. **Several grades on one line** (A2): HR chooses the profile. The requisition change may instead allow only grades of one profile per line; then A2.4 never happens.
12. **One profile for one line only:** with no line profiles, a role that needs different weights from its grade needs its own grade benefit row. Say if a per-line override is wanted.
