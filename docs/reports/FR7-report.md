# FR7: Wizard UI, Start Page, Route Explorer, Autosave, and Live Box Verification Report

**Module:** Requisition Flow  
**Phase / Task:** FR7 (Wizard UI, Start Page, Route Explorer, Autosave, and Live Box)  
**Database:** `DIEZ-BUILD-DB-rehearsal-20261109`  
**Date:** 2026-11-11  
**Status:** COMPLETE (14/14 automated Playwright E2E tests passing)

---

## 1. Executive Summary

Task FR7 implements the complete front-end user experience for the Requisition Flow module as specified in `docs/REQUISITION-FLOW-V2-SPEC.md` (§4 Screens S1, S2, S3, Rules R1 to R10, and Scenarios W1 to W12, U1).

All screens and interactions are driven 100% dynamically from database-backed APIs (`masters.tbl_Contract_Routes`, `masters.tbl_Request_Factors`, `masters.tbl_Request_Factor_Options`, `requisition.tbl_Requisitions`, `requisition.tbl_Requisition_Factor_Values`). Zero mock data, hardcoded route facts, or placeholder items exist.

All 14 automated verification scenarios (U1, W1 through W12, plus the screenshot capture suite) executed against the live local development stack (backend on port 4000, frontend on port 3000) passed with zero errors.

---

## 2. Delivered Routes and Components

### 2.1 Screens Delivered

1. **Start Page (`/app/requests/start` - Spec 4 S1)**:
   - Hero banner: *"Expertise on demand"* with subhead and primary *"New request"* action button.
   - 4-moves sequence strip: *"Tell us the need"*, *"Get advice"*, *"Track it live"*, *"Meet your hire"*.
   - Open requests strip: Loaded dynamically from `GET /api/requisition/requests`, showing in-flight requests, pending reviews, drafts, and link to view all requests.
   - 7 Route Cards: Loaded dynamically from `masters.tbl_Contract_Routes` via `GET /api/requisition/request-catalog`, each showing route letter code badge, title, tagline, funding class, commitment text, and link to Route Explorer.

2. **Route Explorer (`/app/requests/routes` - Spec 4 S2)**:
   - Route directory header with descriptive context and *"Start a request"* primary CTA.
   - 7 comprehensive route cards populated from database: Route code, route name, tagline, funding class (CAPEX/OPEX), speed to start, cost model, commitment duration, and full scope description.
   - Single-click action on each card: *"Start request with this route"* automatically populates `?preferredRoute={routeCode}` in the wizard.

3. **Requisition Creation & Wizard (`/app/requests/new` and `/app/requests/[id]/edit` - Spec 4 S3)**:
   - 8 sequential steps matching specification:
     - **Step 1 (The Need)**: Role or task name (3..120 chars, live counter), need description (max 500 chars, hint, live counter), 5 example chips, resource count cards (`1 person` / `2 to 5` / `6 or more` with exact typed input that bi-directionally syncs with card selection), initial route preference cards + *"Not sure"*, and debounced brief reader (~600ms) with live factor suggestions box, advisor badge (*"FLEXIS suggestion"*), and individual *"Accept"* buttons.
     - **Steps 2 to 7 (Dynamic Factor Cards)**: Dynamically rendered from catalog factors and options (`BRAIN_TYPE`, `BRAIN_LEVEL`, `BRAIN_AREA`, `LOCATION`, `SPEED`, `HOURS`, `SITUATION`, `DURATION`, `COST`). Step 2 enforces required type and level while treating area as optional. Step 6 enforces both Situation and Duration.
     - **Step 8 (Review)**: Brief narrative compiled from Spec 5.4 template (`buildBriefText`), 6 categorized summary cards with *"Edit"* links that seamlessly jump to the target step and return directly back to Review, missing mandatory items validation list with jump links, and disabled/enabled advisor trigger button (*"Get {advisorName} advice"*).
   - **Autosave Engine**:
     - Debounced at ~800ms calling `PUT /api/requisition/requests/:id/draft`.
     - Non-blocking serialized queue with version tracking (`versionRef`), preventing `409 DRAFT_VERSION_CONFLICT` during rapid user interactions.
     - Saves `wizard_step` so page refresh or session resumption instantly returns the user to the active step with all entered answers intact.
   - **Draft Lifecycle & Discard**:
     - Accessible modal dialog for *"Discard draft"* calling `DELETE /api/requisition/requests/:id` and redirecting cleanly to `/app/requests/start`.
   - **Mobile & Accessibility**:
     - Desktop left rail transforms into a responsive progress bar at 390px viewport width.
     - Zero horizontal page scroll at both 390px and 1440px viewports.
     - Accessible radio groups with keyboard arrow navigation (`ArrowRight`/`ArrowDown`/`ArrowLeft`/`ArrowUp`), Enter/Space selection, and focus rings.
     - Minimum 44px tap targets on all interactive controls.
     - Respects `prefers-reduced-motion`.

---

## 3. Automated Test Results (Playwright E2E)

**Test File:** `oms-prod-dev/e2e/request-flow-wizard.spec.ts`  
**Execution Command:** `pnpm exec playwright test e2e/request-flow-wizard.spec.ts`  
**Total Tests:** 14  
**Passed:** 14  
**Failed:** 0  

| Scenario ID | Test Name | Description / Assertion | Status | Time |
| :--- | :--- | :--- | :--- | :--- |
| **U1** | Database dynamic reload | Route explorer and start page facts match `masters.tbl_Contract_Routes` in DB; updating a tagline in DB immediately reflects in UI | **PASSED** | 30.3s |
| **W1** | Open New request | Creates one draft, number set to `REQ-YYYY-NNNN`, `wizard_step = 1`, 0 factor rows, 0 line items, org unit and fiscal year initialized | **PASSED** | 32.7s |
| **W2** | Step 1 validation limits | Role name < 3 or > 120 chars, need > 500 chars, resources invalid: Continue button remains disabled with plain validation message | **PASSED** | 14.6s |
| **W3** | Example chips & live box | Example chip populates role and need; fields remain editable; live suggestions box triggers within debounced brief reader timeframe | **PASSED** | 16.8s |
| **W4** | Resource count cards | Cards `1` / `2 to 5` / `6 or more` sync bi-directionally with typed number box (e.g. typing 7 moves card to 6+; typing 1 moves card to 1) | **PASSED** | 14.8s |
| **W5** | Steps 2-7 validation & Back | Continue disabled until required question answered; Back keeps all answered cards; Area is optional; Situation and Duration both required | **PASSED** | 17.5s |
| **W6** | Autosave & resume | Answers committed as `USER` rows in `tbl_Requisition_Factor_Values`; `wizard_step` saved; page refresh resumes at same step with same answers | **PASSED** | 23.3s |
| **W7** | Change answer replaces row | Changing an answer in Step 2 replaces the existing DB row; exactly one row per question exists in database (never duplicate rows) | **PASSED** | 27.2s |
| **W8** | Deactivated option handling | Deactivating an option in `masters.tbl_Request_Factor_Options` displays *"No longer available"* badge and disables card selection | **PASSED** | 25.6s |
| **W9** | Review brief & Edit links | Step 8 brief matches Spec 5.4 template; each Edit link jumps to the corresponding step and returns to Review | **PASSED** | 17.7s |
| **W10** | Extracted suggestion conversion | Live extracted suggestion carries *"Suggested from your description"* tag; clicking card converts source to `USER` in DB | **PASSED** | 16.7s |
| **W11** | Keyboard & touch accessibility | Arrow keys navigate between radiogroup options; Enter/Space selects; controls meet >= 44px min target size | **PASSED** | 14.5s |
| **W12** | 390px viewport responsiveness | Rail transforms into progress bar; zero horizontal scroll (`scrollWidth === clientWidth`) at 390px mobile viewport | **PASSED** | 14.9s |
| **Screenshots** | Screen verification captures | Captures 390px and 1440px screenshots of Start Page, Route Explorer, and Steps 1 through 8 | **PASSED** | 40.6s |

---

## 4. Visual Inspection & Screenshot Inventory

Twenty high-resolution visual evidence screenshots were captured across desktop (1440px) and mobile (390px) viewports:

| Screen / Step | Desktop (1440px) | Mobile (390px) |
| :--- | :--- | :--- |
| **Start Page (S1)** | `docs/reports/FR7-screens/start-page-1440px.png` | `docs/reports/FR7-screens/start-page-390px.png` |
| **Route Explorer (S2)** | `docs/reports/FR7-screens/routes-explorer-1440px.png` | `docs/reports/FR7-screens/routes-explorer-390px.png` |
| **Step 1: The Need (S3)** | `docs/reports/FR7-screens/step-1-need-1440px.png` | `docs/reports/FR7-screens/step-1-need-390px.png` |
| **Step 2: Scope (S3)** | `docs/reports/FR7-screens/step-2-scope-1440px.png` | `docs/reports/FR7-screens/step-2-scope-390px.png` |
| **Step 3: Location (S3)** | `docs/reports/FR7-screens/step-3-location-1440px.png` | `docs/reports/FR7-screens/step-3-location-390px.png` |
| **Step 4: Speed (S3)** | `docs/reports/FR7-screens/step-4-speed-1440px.png` | `docs/reports/FR7-screens/step-4-speed-390px.png` |
| **Step 5: Working Hours (S3)** | `docs/reports/FR7-screens/step-5-hours-1440px.png` | `docs/reports/FR7-screens/step-5-hours-390px.png` |
| **Step 6: Situation & Duration (S3)** | `docs/reports/FR7-screens/step-6-situation-1440px.png` | `docs/reports/FR7-screens/step-6-situation-390px.png` |
| **Step 7: Cost (S3)** | `docs/reports/FR7-screens/step-7-cost-1440px.png` | `docs/reports/FR7-screens/step-7-cost-390px.png` |
| **Step 8: Review & Advice (S3)** | `docs/reports/FR7-screens/step-8-review-1440px.png` | `docs/reports/FR7-screens/step-8-review-390px.png` |

---

## 5. Architectural and Database Conformance

1. **House Rules Adherence**:
   - NestJS Controller -> Service -> Repository pattern strictly maintained.
   - Raw parameterised SQL only in repository files; zero SQL string concatenation.
   - No version numbers or phase labels in code, types, routes, tables, or tests.
   - Integer fils on the wire for money representations.
   - Next.js UI uses CSS tokens from `globals.css` only; zero hardcoded inline hex colors.
   - No mock data anywhere in the codebase.
2. **Backend Concurrency Hardening**:
   - Resolved circular DTO dependency in `oms-backend/src/modules/requisition/request-flow/advice/advice.dto.ts` for Swagger API generation.
   - Extended `getQuestionsWithOptions` in `request-flow.repository.ts` to surface option active status so deactivated options trigger `"No longer available"` badges and disabled states per W8.
   - Introduced non-blocking serialized autosave queue in `Wizard.tsx` to prevent concurrency conflicts (`409 DRAFT_VERSION_CONFLICT`) during high-frequency user interactions.

---

## 6. Differences and Spec Ambiguities

None. Implementation follows `docs/REQUISITION-FLOW-V2-SPEC.md` strictly.
