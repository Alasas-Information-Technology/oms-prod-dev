# FX2 — Wizard and advice screens on the new catalog

Spec: `docs/REQUISITION-FLOW-V2-SPEC.md` revision 1 (§4 S1–S5b, 5.2, 5.9, 9.3, §12.1 W1–W14, U1).
Checkout: `oms-prod-dev`. The back end and the database were not changed.

## What was done

**Types and API client.** `lib/request-flow/types.ts` and `lib/request-flow/api.ts` were rewritten from captured
responses of the running back end (catalog, designation search, create, draft page, autosave, validate, extract,
advice, approval preview, submit). `FactorOption`, `factorCode`, `optionCode`, `optionName` and the generic question
design are gone. `any` and non-null assertions are gone from these files; the error envelope is read with type guards
(`readApiError`). `matchedKeywords` no longer exists — the extract payload returns `matched`.

The Next proxy answers with the payload itself, not the back-end envelope (`{success,data,meta}`), so the client
accepts either shape. `use-catalog.ts` caches the catalog in a module-level promise for the page lifetime.

**Step 1.** Searchable designation combobox (`role="combobox"`, `aria-expanded`, `aria-controls`,
`aria-activedescendant`, arrows, Enter, Escape), 300 ms server search, name + summary, loading, error and the empty
text "No role matches. Ask HR to add it.". Only a picked designation is an answer; it becomes a chip with **Change**.
The need is optional, capped at the catalog `maxNeedLength` with a counter and the personal-data hint. Count cards
come from `countBands`; the last two show "How many exactly?" and a typed number moves the card. The seven routes and
**Not sure** come from the catalog. Example chips and the "Start from an example" copy, styles and tests were removed.

The live box "{advisorName} picked up from your description" calls `POST /requests/{id}/extract` 600 ms after typing
stops while a role is picked. Suggestions are browser state only. The suggested card is pre-selected with the tag
"Suggested from your description"; a suggested count pre-fills the count cards with the same tag. A suggestion is
written only when the manager clicks a card or presses **Continue** on that step, never replaces a given answer, and an
unconfirmed suggestion is not sent to the back end.

**Steps 2–7.** Driven by the catalog: Type of work, Level (short code as the name, long hint wrapped), optional Area
with "No specific area", Location (one card per deployment model), Speed, Working hours, Situation, How long is it
needed (both required), Cost. Cards are a real radio group (`role="radiogroup"`, arrows move focus, Space/Enter
selects, visible focus, 44 px, no hover-only content). Continue is disabled with the first plain missing message; Back
keeps answers. A saved answer missing from the catalog renders as a selected card with "No longer available" and
blocks Continue, Review and Get advice.

**Review.** The brief text is the server's `briefText` (no local template; `lib/request-flow/brief.ts` was deleted).
Six summary cards (Brain, Location, Speed, Working hours, Situation, Cost) each with Edit that opens its step and
returns to Review. Missing items come from `POST /validate`, each with a link to its step. Get advice is disabled
until the server validation is clean and no answer is unavailable.

**Autosave.** 800 ms after a change and immediately on a step change, `PUT /requests/{id}/draft` sends `version`,
`wizardStep`, `designationId`, `needText`, `resources`, `preferredRouteCode`, and the §9.3 `answers` object
(`categoryId`, `deploymentId`, `jobFamilyId`, the six codes). Indicator shows "Saving…", "Saved HH:MM",
"Couldn't save. Retrying" with automatic retry. `DRAFT_VERSION_CONFLICT` reloads the latest draft and says so in a
banner. Refresh resumes at the same step with the same answers. Discard uses the in-page dialog then `DELETE`.

**Advice screens.** Only what the new payloads needed: new route fact fields (`ownerTeamName`, nullable texts), advice
`runNo`/`cached`/`createdAt`, preview `unresolvableStep` as `{stepKey, stepName, orgUnitId, orgUnitName, reason}`,
plain error messages read from the error envelope, `ROUTE_UNRESOLVED` shows the message plus the step name and unit
name when present, `ADVICE_STALE` returns to Review, and submit success opens `/app/requests/{id}`.

## Files

Created:
- `lib/request-flow/answers.ts` — answer keys/screens, catalog mapping, page-answer mapping, step validation.
- `components/request-flow/CardRadioGroup.tsx` — keyboard radio group of cards.
- `docs/reports/FX2-report.md`, `docs/reports/FX2-screens/*.png` (16 screenshots).

Changed:
- `lib/request-flow/types.ts`, `lib/request-flow/api.ts`, `lib/request-flow/use-catalog.ts`
- `components/request-flow/StepNeed.tsx`, `StepCards.tsx`, `StepReview.tsx`, `Wizard.tsx`, `WizardRail.tsx`
- `components/request-flow/AdviceScreen.tsx`, `RouteExplorer.tsx`
- `e2e/request-flow-wizard.spec.ts` (old wizard suite replaced with W1–W14 and U1).

Deleted: `lib/request-flow/brief.ts`.

## Commands and results

Database readiness (FX0 step 1) was run at the start of this prompt: **51 of 51 PASS**. No schema change was made.

Back end for the UI tests (its own process, not watch mode):
```
DB_DATABASE=DIEZ-BUILD-DB NODE_ENV=test PORT=4000 node -r tsconfig-paths/register dist/src/main
OMS Backend running on http://0.0.0.0:4000/api/v1
```
Front end: `npm run dev -- -p 3000` → `Next.js 16.4.3`, ready on `http://localhost:3000`. The wizard suite was run
only after the dev server had compiled and was idle (an earlier attempt started while a hot reload was in flight and
the first navigation landed on the compiling page; that attempt is not counted).

Type check (front end):
```
npx tsc --noEmit --incremental false
before: 461 errors (2 in components/request-flow/StepNeed.tsx — FX1e baseline)
after:  459 errors, 0 under components/request-flow, lib/request-flow and app/app/requests
```
Type check (back end, unchanged):
```
npx tsc --noEmit --incremental false
before: 137 errors      after: 137 errors
```

Playwright, same file run once in full at the end (real back end, real database, `ZZ_E2E` fixtures, advisor not
called):
```
npx playwright test e2e/request-flow-wizard.spec.ts --project=chromium --reporter=list
  15 passed (8.0m)
```

| ID | Result | Run |
| :--- | :--- | :--- |
| W1 one draft, step 1, one empty line, no advice | PASS | full file run, 15 passed |
| W2 step 1 limits and plain message | PASS | full file run |
| W3 no example chips | PASS | full file run |
| W4 count cards and typed number moves the card | PASS | full file run |
| W5 steps 2–7 gating, Back, optional Area, Situation + Duration | PASS | full file run |
| W6 autosave, resume, header and line columns | PASS | full file run |
| W7 answer replaced | PASS | full file run |
| W8 deactivated speed marked, listed in Review, advice blocked | PASS | full file run |
| W9 server brief and every Edit returns to Review | PASS | full file run |
| W10 suggestions pre-selected/tagged, unconfirmed not stored, confirmed stored | PASS | full file run |
| W11 keyboard, 44 px, no hover-only content | PASS | full file run |
| W12 390 px progress bar and no sideways scroll | PASS | full file run |
| W13 role list filters, no free text, job_title copied | PASS | full file run |
| W14 inactive masters not offered, `OPTION_NOT_AVAILABLE` when sent | PASS | full file run |
| U1 route facts equal the database, rename followed after reload | PASS | full file run |

### Screenshots

`docs/reports/FX2-screens/390-step-{1..8}.png` and `1440-step-{1..8}.png`, captured with the `ZZ_E2E` persona and the
`ZZ_E2E Business Developer` designation. They are viewport screenshots; the wizard scrolls inside the app shell, so a
full-page capture would have shown only the visible part of the inner scroller.

## Database writes

Each test created its own draft through `POST /requisition/requests` and discarded it through `DELETE
/requisition/requests/{id}` in `afterEach`. After the final run the count of `DRAFT` requisitions for the two
`ZZ_E2E` personas is **0**.

| Write | Before | After | Restore |
| :--- | :--- | :--- | :--- |
| `UPDATE masters.tbl_Request_Speed SET is_active = 0 WHERE speed_code = 'ZZ_E2E_ON'` (W8) | active | inactive | `SET is_active = 1` in `finally`; re-read active |
| `UPDATE masters.tbl_Contract_Routes SET route_name = 'ZZ_E2E Renamed Route' WHERE route_code = 'X'` (U1) | `Seasonal` | `ZZ_E2E Renamed Route` | `SET route_name = 'Seasonal'` in `finally`; re-read `Seasonal` |

No other master or request row was written. No table, column, constraint, view or trigger was created, altered or
dropped.

## Differences and observations

- **Need over 500 characters cannot be typed.** The textarea has `maxLength` from the catalog, so the browser stops at
  500 and the counter reads `500 / 500`. The "over 500" part of W2 is therefore verified as a cap, not as an error
  message; the server still enforces the limit. No code was changed to allow invalid text.
- **The Next proxy strips the envelope.** `GET /api/requisition/request-catalog` answers with the payload, while the
  back end answers `{success,data,meta}`. The client accepts both so it works through the proxy and directly.
- **Suggested count.** It pre-fills the count cards (browser state only) and shows the same "Suggested from your
  description" tag; it is stored only on Continue or a card click, like the other suggestions.
- **Advice screens are not exercised by this prompt's tests.** The task keeps the advisor out of the tests, so the
  changed advice screen was type-checked (`0` errors) but no live advice call was made. The GET advice endpoint
  returned `404` when a draft had no advice during payload capture; the screen uses the POST result only.
- **Console output from the app shell.** On `/app/requests` the shared list component logs React "two children with
  the same key" warnings and the header requests an employee photo that answers `404`. Both are outside
  `components/request-flow` / `lib/request-flow`; the wizard, review and route explorer themselves emitted no console
  errors or warnings across both screenshot runs. Requirement 8 is met for this flow, not for the whole shell.
- **Older end-to-end pack.** `e2e/drafts-ui.spec.ts` and the earlier create-flow tests still target the retired create
  screen (old ids, absolute screenshot path). They are outside FX2 and were not run or changed.
- **Earlier NOT RUN items.** FX1e's item 3 (E5 file capture) remains NOT RUN: `E2E_CAPTURE_DIR` still does not exist
  in code, so FX2 did not make that test possible. The earlier pack's approval/drafts/submit suites still fail at
  login/setup as recorded in FX1e and were not re-run here.

## Open questions

- Should a saved suggestion keep the "Suggested from your description" tag after a reload? The page payload does not
  carry the source, so the tag is session-only by design; the question is whether the payload should expose it.
- Is the suggested count meant to be a fourth confirmable card rather than a pre-filled band + tag? The current
  implementation follows "a suggested count works the same way" (pre-selected, saved on click/Continue).
- Should the shell's duplicate-key warnings and the missing employee photo be fixed in a separate housekeeping prompt?
  They are visible on every page and hide real console noise in test evidence.

## Commit

`oms-prod-dev`: one commit, message `requisition-flow: FX2 wizard and advice screens on the new catalog`. Its hash
cannot be written inside itself without changing that hash; the final response of this prompt states it. No commit was
made in `oms-backend` because nothing changed there.
