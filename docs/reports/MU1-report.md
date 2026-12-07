# MU1 report: "Build your request" on the advice screen

Build-only run of 6 Dec 2026. Tests are deferred: no Playwright run, no fixtures, no database suites.

## What was built

**"Build your request" table (spec X1, X2, X3, X4, X6, X9 UI side).** Under the route list on the advice screen:

- the seven rows the server sends (Route, Speed, Working hours, Situation, How long, People, Cost basis) with the requester's answer, FLEXIS's advice, a "Why" disclosure for the reason, and the final pick;
- one radio group per row (Yours / FLEXIS) built with the existing `components/ui/radio-group.tsx`; rows where FLEXIS proposed nothing show "Same" and are not a choice;
- the route row adds **Pick another route**: a list of every open route, disabled ones shown with "Not available here" and `aria-disabled` (X2);
- **Use all FLEXIS advice** and **Keep all my answers** call the bulk save (`pickAll`);
- every pick goes to `PUT /requisition/requests/:id/advice/mix` and the screen renders the answer; no client state decides a value (X4);
- the live summary under the table is the server's `summary`: fit for the final route, cost before → after, the budget sentence (covered / Finance shortfall / filled in again automatically) and who will approve, inside an `aria-live` region (X5);
- the note box appears when the server says `noteShown` (X6), 500 characters;
- at 390 px each row becomes a card with the two values and the radio group underneath; no horizontal page scroll;
- stale advice (409 `ADVICE_STALE`) shows "Your answers changed. Get new advice." with the button that re-runs the analysis.

**Budget step (item 0).** Already built by RU2: the "Selected automatically" tag on the grade, each line and the funding type, the G3 header sentence, the Unbudgeted sentence with the reason box, and "Select automatically again" with its confirmation (`components/request-flow/StepBudget.tsx`). Nothing was missing.

**Submit button.** Not added here: MU2 adds the single primary "Submit request" and wires it (as the prompt says).

## Files

- `components/request-flow/BuildYourRequest.tsx` (new): the table, the 390 px cards, the summary and the note box.
- `components/request-flow/AdviceScreen.tsx`: loads the mix, saves a pick or a bulk pick, shows the stale message and the "Get new advice" button, renders the table under the ranking list.
- `lib/request-flow/api.ts`: `getAdviceMix`, `saveAdviceMix`.
- `lib/request-flow/types.ts`: `AdviceMixRow`, `AdviceMixSummary`, `AdviceMix`, `AdviceMixSaveInput`, `MixParamCode`, `MixPick`.
- `e2e/mu1-advice-mix.spec.ts` (new, not run): R6-F1 without the final submit, and R4-F3.

**Components reused:** `components/ui/button`, `components/ui/radio-group`, `formatFilsToAed` from `lib/request-flow/budget-cost`. No new shared component.

## Contract gap handled

The frozen API says the mix read returns `rows` with `yourText`, `adviceText`, `finalText`, `choosable` and a `pick`. MX1 shipped `proposals` and the raw `mix` rows only. The back end now also returns `rows`, `adviceDecision` and `noteShown` from the same builder the submit uses, so the browser never composes a sentence or a value. The old fields are still returned, so nothing else breaks. Recorded here rather than in the API as a change: the paths, field names and status codes of section 5 are unchanged.

## Build checks

| Check | Result |
| --- | --- |
| `npm run build` (front end, `NEXT_DIST_DIR=.next-build`) | PASS, exit 0, compiled successfully |
| `npx tsc --noEmit` | 199 errors before and after; 0 in the changed files |
| `npx eslint` on the changed files | 3 errors, all pre-existing (two `no-explicit-any`, one `set-state-in-effect`); 0 added |

The project's own dev server holds `.next`, so the production build was run into `.next-build` and that folder was removed afterwards.

## Test table

| ID | Status | Needs |
| --- | --- | --- |
| R6-F1 | DEFERRED | Running back end + advice stub, ZZ_E2E request fixtures, and the F0 UI fixture (profile/family). The spec is written and selectors follow the data-testids above. |
| R4-F3 | DEFERRED | Same: running back end, an automatic budget (BG1) and the ZZ_E2E draft fixtures. |

## Open questions (from the spec, still open)

1. Default picks: FLEXIS is preselected (X3), as the spec settles it.
2. The fit shown is FLEXIS's score for the final route, not of the mixed combination. The summary says "Fit from FLEXIS advice for this route".

## Commit

`request-flow-ui: MU1 build your request on the advice screen`
