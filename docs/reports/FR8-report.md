# FR8 requisition advice and submission

## What changed

Review opens the advice screen with the saved draft revision. The screen checks the saved draft before and after analysis, calls the advice endpoint with a fresh idempotency key, and holds the analysing screen for at least 2.5 seconds. Advice and manual route selection use the server response and catalogue. Approval previews gate submission. Submit uses the saved draft revision and maps route choices to the four decisions in R21. Stale and conflicting submissions return to Review with a message.

## Files

- `app/app/requests/[id]/advice/page.tsx`
- `app/globals.css`
- `components/request-flow/AdviceScreen.tsx`
- `components/request-flow/StepReview.tsx`
- `components/request-flow/Wizard.tsx`
- `lib/request-flow/api.ts`
- `lib/request-flow/types.ts`
- `docs/reports/FR8-report.md`

## Commands and output

| Command | Output |
| --- | --- |
| `git diff --check` | Exit 0, no output |
| `./node_modules/.bin/eslint 'app/app/requests/[id]/advice/page.tsx' components/request-flow/AdviceScreen.tsx lib/request-flow/types.ts` | Exit 0, no output |
| `./node_modules/.bin/tsc --noEmit --incremental false` | Failed with 461 diagnostics across the frontend. Requisition wizard diagnostics included `StepNeed.tsx(100,31): error TS2339: Property 'optionName' does not exist on type 'FactorOption'.` and `StepNeed.tsx(243,79): error TS18048: 'sug.matchedKeywords' is possibly 'undefined'.` No diagnostics matched the new advice route or screen. |
| `./node_modules/.bin/playwright test --list e2e/request-flow-wizard.spec.ts` | `Total: 14 tests in 1 file`. Discovery only. |

## Test results

| IDs | Result | Reason |
| --- | --- | --- |
| A2, A3, A4, A15, A17, U2, U3 | NOT RUN | FR5 registers the stub through an in-process method restricted to NODE_ENV=test. The existing Playwright configuration runs against a separate backend and cannot set that instance's stub. Browser cases requiring the stub were not added. |
| A16 | NOT RUN | No browser rate-limit test was added. Deterministic coverage requires an isolated caller and controllable advice runs. |
| U4 | NOT RUN | No browser engine-preview fixture or test was added. |
| 390 px and 1440 px screenshots | NOT RUN | The requested state matrix was not exercised in a browser. |

## Differences

- Section 9.3 declares HTTP 200 for advice. The existing NestJS POST controller documents 200 but has no explicit status override. Backend status behavior was left unchanged.
- Section 9.4 requires ROUTE_UNRESOLVED to name the step and unit. Existing submit paths may return only a reason, or a reason and step key, without the unit name. The UI shows the supplied reason. Missing unit data was not inferred.
- The prompt's success destination omits the /app prefix. Section S6 and the checked-in request detail page use /app/requests/{id}. The frontend follows S6.
- FR5 exposes an in-process provider stub. It has no cross-process test control in the existing Playwright setup.

## Open questions

- Which test application should host Playwright and the test-only provider instance together?
- Which API response field should carry the unit name for every unresolved approval path?

## Commit

The commit containing this report is identified by `git log -1 --format=%H -- docs/reports/FR8-report.md` in the frontend checkout. The workspace report outside the checkout records its literal hash.
