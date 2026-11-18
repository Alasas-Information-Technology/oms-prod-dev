# BG4 Report: Review, Advice, and Request Page Redesign

**Date:** 17 November 2026  
**Status:** Completed  
**Spec Reference:** `docs/REQUISITION-FLOW-V2-SPEC.md` (Section 15.7; tests R-1 to R-3)  
**Test Suite:** `e2e/request-flow-screens.spec.ts` (All 4 tests passing)  

---

## 1. Overview & Screen Implementations

Task BG4 delivers the redesigned layouts for the three core screens per Spec 15.7, following the design system tokens and accessibility standards:

### 1. Review (Step 4) — `StepReview.tsx`
- **Brief Card (Top):** Displays role name, positions, preferred route in mind, synthesized server brief summary, and manager's words, with an "Edit need" direct jump.
- **Three Core Sections with Edit Actions:**
  1. *The Work:* Work type, grade level, job family area with direct step jump.
  2. *Where and When:* Deployment location, speed, hours, situation, and duration with direct step jump.
  3. *Budget:* Funding classification (`Budgeted`, `Unallocated`, `Unbudgeted`), designated grades (e.g. `G1 × 2`), cost basis, allocated budget lines with owner and amounts, requested allocation figure, and coverage indicator.
- **Side Column:**
  - "Ready for advice" checklist driven by `/validate`.
  - Single requested amount display formatted from integer fils to AED.
  - "Get advice" action button, Back to Step 3, and Discard draft.

### 2. Advice Screen — `AdviceScreen.tsx`
- **Verdict Header:** Requisition number badge and single requested amount display across all routes (eliminating misleading per-route costs).
- **Selected Route Panel:**
  - SVG percentage fit ring with accessible ARIA label and color token contrast.
  - Reason bullet points and four operational facts (Starts in, Commitment, Cost model, Handled by).
- **Asked-vs-Advised Comparison Table:**
  - Rows for Starts in, Commitment, and "Your budget lines".
  - B17 Rule check: displays budget line codes, funding class match confirmation, or advisory warning if expense type differs from route.
- **Routes Ranking:**
  - Clean ranked list of seven contract routes with fit percentages and visual progress bars.
- **Who Will Approve Row:**
  - Previews approval stages with budget line codes and approver names.
- **Action Bar:**
  - Edit request (reopens Review), Keep asked route anyway, and Go with advised route.

### 3. Request Page — `RequestDetailPage.tsx`
- **Header Chips (Spec 15.7):**
  - Status chip with step count (e.g. `In approval · Step 1 of 3`, `Live`, `Sent back`).
  - Route chip with chosen route name and code.
  - Advice followed/overruled chip with fit percentage.
  - Funding type chip (`Funding: Budgeted`, `Unallocated`, `Unbudgeted`).
  - Action button: Withdraw request (accessible modal requiring 3–500 character reason).
- **Row of Approval Stages:**
  - Horizontal stage row displaying step name, caption, approver/waiting on, and status (`Reviewing` current marked, `Approved`, `Waiting`, `Not needed`, plus final `Live in Market`).
- **Left Column:**
  - *Request Brief Card:* Synthesized brief and manager's words.
  - *Budget & Coverage Card:* Funding classification, requested amount, designated grades headcount table, and selected budget lines table showing line owner, allocated amount, reservation status in words (`Reserved`, `Locked after approval`, `Released`), and owner decision (`Approved`, `Pending`, `Rejected`). Includes unbudgeted operational justification when applicable.
  - *Operational Details Card:* Work type, location, level, speed, hours, duration.
- **Right Column:**
  - *Dedicated Support Contact Card:* Assigned handler and team (`Flexible Workforce`).
  - *Activity Audit List:* Chronological event stream including ledger entries (`Reserved AED x on {line}`, `Released`, `Locked`) and engine approval steps.
- **Lifecycle Pipeline:**
  - Collapsible tracking stepper collapsed cleanly at bottom.

---

## 2. Playwright Test Results (`e2e/request-flow-screens.spec.ts`)

Executed against live Next.js front end (port 3100) and NestJS/SQL Server backend (port 4100):

| Test ID | Test Scenario | Spec Reference | Result |
| :--- | :--- | :--- | :--- |
| **R-1** | **Review:** Every figure equals the request API (requested amount, side amount, funding type, role, budget lines) | Spec 15.7 / R-1 | **PASSED** |
| **R-2** | **Advice:** Ring fit %, routes ranking, requisition number badge, single cost, and budget-lines row equal APIs | Spec 15.7 / R-2 | **PASSED** |
| **R-3** | **Request page in approval:** Header chips, stages row, budget lines with reserved amounts, reservation status words, and owner decisions equal API | Spec 15.7 / R-3 | **PASSED** |
| **Mobile** | **390px responsive check:** Request page at 390px viewport width has no horizontal window overflow (`scrollWidth <= 392`) | Spec 15.7 / R-1 to R-3 | **PASSED** |

**Summary:** 4 passed out of 4 tests (100% pass rate).

---

## 3. Visual Artifacts (Screenshots)

Captured during test execution and saved to `docs/reports/BG4-screens/`:
1. `review-1440.png`: Review screen (Step 4) desktop layout at 1440px viewport.
2. `advice-1440.png`: Advice screen desktop layout at 1440px viewport showing fit ring, ranking, and budget lines row.
3. `request-1440.png`: Request detail page desktop layout at 1440px in approval status with stages and budget lines table.
4. `request-390.png`: Request detail page mobile layout at 390px viewport width confirming responsive fit.

---

## 4. Differences & House Rules Verification

- **Differences:** None. All three screens adhere strictly to Spec Section 15.7.
- **Single Cost Display:** The per-route differing cost was eliminated on Review and Advice screens; requested amount is shown once using integer fils formatted to AED.
- **B17 Rule:** Advice screen explicitly presents budget line codes and checks expense type vs funding class.
- **Reservation State in Words:** Request page table displays textual states (`Reserved`, `Locked after approval`, `Released`).
- **Money Arithmetic:** Pure integer fils on wire and in state, no floating-point math, formatted to AED with two decimal places.
- **Controls & Accessibility:** All interactive elements maintain min-h-[44px], semantic headings, ARIA live/current attributes, and high-contrast color tokens from `globals.css`.
- **Naming Rule:** Zero version numbers, phase names, prompt numbers (FR, FX) or "v2" in code, routes, or tests.
