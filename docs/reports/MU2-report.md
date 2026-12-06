# MU2 report: submit, the approver's advice view, decision words

Build-only run of 6 Dec 2026. Tests are deferred: no fixtures, no Playwright, no database suites. `R6-F1`, `R6-F2` and `R6-F3` are written and not run.

## What was built

**1. Submit with the mix (S1.9, S5.1).** The advice screen's existing submit button is unchanged in shape; it now sends `note` (500 characters, trimmed, null when empty) next to the `adviceId` and the version it already sent, under the same `Idempotency-Key` the screen already mints per body. The server applies the saved mix and returns the request; the screen moves to `/app/requests/:id`.

**2. Refused final values next to their row (S1.6).** `422 MIX_FINAL_INVALID` maps its `details.code` to the row it belongs to — `ROUTE_DISABLED` → the route row, `DURATION_NOT_A_STOP` → the duration row, `PEOPLE_OUT_OF_RANGE` → the people row — and the message renders as an alert beside that row (`mix-row-error-<param>`) while the general message stays. Moving a row clears its error.

**3. The FLEXIS advice section (V1, V2).** `components/request-flow/FlexisAdviceSection.tsx` renders on the request page from `adviceMix`:

- desktop: a table with Row, Requester, FLEXIS advice, Final and Source; overruled rows carry a warning icon beside "Kept requester's";
- 390 px: one card per row with the same four values and the same mark;
- under it: the decision in words, how many FLEXIS rows were taken ("3 of 5"), the fit for the final route, the requester's note and FLEXIS's reasons;
- it is a `<details>` open by default whenever the request is no longer a draft (an approver's view) and closed on drafts.

**4. Decision words (V3).** `adviceDecisionText` from the server appears on each request list row; the request page carries the same words in the section header. The approval card already shows "Advice overruled" from the approval attributes and keeps it.

## Files

| File | Change |
| --- | --- |
| `components/request-flow/FlexisAdviceSection.tsx` | new; three columns, phone cards, decision, note, fit, reasons |
| `components/request-flow/RequestDetailPage.tsx` | renders the section from `page.adviceMix`, open for non-drafts |
| `components/request-flow/BuildYourRequest.tsx` | `rowErrors` per row, rendered beside the row in both layouts |
| `components/request-flow/AdviceScreen.tsx` | sends `note`; maps `MIX_FINAL_INVALID` to its row; clears row errors on a pick |
| `lib/request-flow/types.ts` | `RequestAdviceMix`, `RequestAdviceMixRow`; `adviceMix` and `adviceDecisionText` on `RequestPage`; `note` on `RouteSubmission` |
| `lib/requisition/requests-api.ts` | `adviceDecisionText` on the summary row |
| `components/oms/requests/ui/RequestsList.tsx` | the decision words under the status chip |
| `e2e/mu2-advice-submit.spec.ts` | new; `R6-F1`, `R6-F2`, `R6-F3` (not run) |

## Differences

1. **The note is sent on every submit, not only on a mix.** A request with no advice still stores its note on the route choice; the approvers read it in the same place.
2. **The section is open by default by status, not by role.** The request page does not know the viewer's approval role before the subject approval loads, so any request that has left draft opens it; a draft keeps it closed.
3. **The approval card's words come from the approval attributes**, which already say "Advice overruled" for an overruled request. "Mixed with FLEXIS" appears in the section on the same page rather than a second badge on the card.

## Build checks

| Check | Result |
| --- | --- |
| `npm run build` (front end, `NEXT_DIST_DIR=.next-build` because the dev server holds `.next`) | PASS, exit 0 |
| `npx tsc --noEmit` | 199 errors before and after; 0 in the changed files |
| `npx eslint` on the changed files | 3 pre-existing errors (AdviceScreen 92 and 116, types 492), 0 added |

## Test table

| ID | Status | Needs |
| --- | --- | --- |
| R6-F1 | DEFERRED | F0 UI fixture, ZZ_E2E request fixtures, the advice stub and a Chromium run of `mu2-advice-submit.spec.ts` |
| R6-F2 | DEFERRED | The same, plus the section-head user `zz_e2e_section_head` as the first approver |
| R6-F3 | DEFERRED | axe-core wired into the Playwright project; the test is marked `fixme` |

## Commit

`request-flow-ui: MU2 submit, approver view, finish`
