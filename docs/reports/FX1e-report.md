Backend environment database: `DIEZ-BUILD-DB`
Database explicitly selected by database commands: `DIEZ-BUILD-DB`

# FX1e report — close the back end rework

Source of truth: `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md` (revision 1). House rules 1–15 followed. This prompt changes no behaviour.

## Preconditions

- Read `docs/reports/FX1c-report.md` and `docs/reports/FX1d-report.md`.
- Readiness (house rule 13, before changes): `DB_DATABASE=DIEZ-BUILD-DB npm run check:readiness` → `DIEZ-BUILD-DB`, `51 of 51 PASS`, exit 0.
- `E2E_PERSONA_PASSWORD` set in `oms-backend/.env` (value not printed). Connected database `DIEZ-BUILD-DB`. No schema change needed or made.
- Type check before changes: backend 137 `error TS` (0 in `src/modules/requisition/request-flow`); frontend 461 (2 pre-existing in `components/request-flow/StepNeed.tsx`).

## Item 1 — commit state

Both checkouts at start:

| Checkout | Branch | HEAD at start | Uncommitted at start |
| --- | --- | --- | --- |
| `oms-backend` | `v5-requisition` | `9d7392f` | none |
| `oms-prod-dev` | `employee-detail-page-redesign-v2` | `607f55d` | `docs/REQUISITION-FLOW-V2-PROMPTS.md`, `docs/REQUISITION-FLOW-V2-SPEC.md` (user edits for this prompt; committed as `9957abf` by the editor/file-change hook while this prompt ran) |

`oms-backend` commits from `3b35a1f` to HEAD, with the files each changed under `src/modules/requisition/request-flow`:

| Commit | Subject | request-flow files changed |
| --- | --- | --- |
| `3b35a1f` | requisition-flow: FX1b3 verify draft and revision API | `request-flow.controller.ts`, `request-flow.repository.ts`, `request-flow.service.ts`, `tests/request-flow-database-rules.integration.spec.ts` |
| `1c046f9` | requisition-flow: FX1b draft writes and development fixtures | `brief/cost-estimate.ts`, `request-flow.constants.ts`, `request-flow.controller.ts`, `request-flow.dto.ts`, `request-flow.repository.ts`, `request-flow.service.ts`, `request-flow.types.ts`, `tests/designation-limit.spec.ts`, `tests/master-fixtures.integration.spec.ts`, `tests/old-design.spec.ts`, `tests/request-flow-database-rules.integration.spec.ts` |
| `2a5f2c3` | requisition-flow: FX1b2 require API persona authentication | none |
| `8777f9f` | requisition-flow: FX1 separate masters and database rules | `advice/advice.controller.ts`, `brief/master-brief.ts`, `request-flow.constants.ts`, `request-flow.controller.ts`, `request-flow.dto.ts`, `request-flow.repository.ts`, `request-flow.service.ts`, `request-flow.types.ts`, `tests/request-flow-database-rules.integration.spec.ts`, `tests/request-flow-db.integration.spec.ts` |
| `866d8f1` | refactor: refactor advice and request flow modules with improved input parsing and validation | `advice/advice.service.ts`, `advice/prompt-builder.ts`, `advice/tests/advice.integration.spec.ts`, `advice/tests/prompt-builder.spec.ts`, `brief/brief-reader.ts`, `brief/cost-estimate.ts`, `request-flow.controller.ts`, `request-flow.dto.ts`, `request-flow.repository.ts`, `request-flow.service.ts`, `request-flow.types.ts`, `tests/request-flow-db.integration.spec.ts`, `tests/request-flow-submit.integration.spec.ts`, `tests/request-flow.spec.ts` |
| `df65e16` | requisition-flow: FX1c finish advice and submit persistence | `advice/tests/advice.integration.spec.ts`, `request-flow.service.ts`, `tests/request-flow-submit.integration.spec.ts` |
| `d184d89` | refactor: structure unresolvable approval route failures and error details | `request-flow.repository.ts`, `request-flow.service.ts`, `request-flow.types.ts`, `route-unresolved.ts` |
| `32d90cd` | chore(baseline): refresh API snapshot after FX1c/FX1d route changes | `request-flow.controller.ts`, `tests/request-flow-fx1d.spec.ts` |
| `9d7392f` | requisition-flow: FX1d close draft e2e gaps and add seed idempotency check | none (e2e file and script) |
| `944c7ca` | refactor: reorganize and clean up request flow unit and integration tests | removes `tests/request-flow-fx1d.spec.ts` |
| `051d778` | test: add handler status and route unresolved tests and clean up test descriptions | adds `tests/handler-status.spec.ts`, `tests/route-unresolved.spec.ts`; retitles `advice/tests/advice.integration.spec.ts`, `tests/request-flow-db.integration.spec.ts`, `tests/request-flow-submit.integration.spec.ts`, `tests/request-flow.spec.ts` |

- **FX1c work:** `df65e16` (with the supporting refactor `866d8f1`).
- **FX1d work:** `d184d89` (route error details), `32d90cd` (controller status codes, spec), `9d7392f` (draft e2e gaps, seed re-run script). The FX1d report's “prior branch commits” are `d184d89` and `32d90cd`.
- `944c7ca` and `051d778` are this prompt's rename work. The editor/file-change hook committed them automatically with generated messages while the prompt ran; no history was rewritten or amended.

## Item 2 — names (house rule 3)

| Before | After | Content |
| --- | --- | --- |
| `src/modules/requisition/request-flow/tests/request-flow-fx1d.spec.ts` | `tests/route-unresolved.spec.ts` | route-unresolved builder tests (2) |
| (same file) | `tests/handler-status.spec.ts` | HTTP status handler metadata tests (2) |
| `describe('Requisition Request Flow (FR3)')` | `describe('Requisition request flow')` | `tests/request-flow.spec.ts` |
| `describe('Request flow submission persistence (FX1c)')` | `describe('Request flow submission persistence')` | `tests/request-flow-submit.integration.spec.ts` |
| `describe('Request Flow DB & Catalog Integration (FR3 & FR4)')` | `describe('Request flow database and catalog integration')` | `tests/request-flow-db.integration.spec.ts` |
| `describe('Advisor Integration (FR5: Spec Section 6, 9.1, 9.4, 9.5; Tests A1 to A20)')` | `describe('Advisor integration')` | `advice/tests/advice.integration.spec.ts` |

Search after renaming: `find src/modules/requisition test -name '*.spec.ts' | grep -Ei "fx[0-9]|fr[0-9]|v2"` and `grep -rn "describe(\|it(" ... | grep -Ei "FX[0-9]|FR[0-9]|v2"` → no matches. No remaining prompt/phase identifiers in test file names or titles.

Lint: `npx eslint "src/modules/requisition/**/*.ts" "test/**/*.ts"` (same repository rules, without `--fix`) → `✖ 1988 problems (1851 errors, 137 warnings)`; all reported problems are `prettier/prettier` formatting or existing `@typescript-eslint` warnings/errors in files this prompt did not otherwise change. No `structure/no-version-prompt-filenames` and no `structure/no-deep-relative-imports` findings.

## Item 3 — E5 provider proof: NOT RUN

Reason: the described capture mechanism does not exist in this repository.

- `grep -rn "E2E_CAPTURE_DIR\|CAPTURE_DIR" oms-backend` → only `test/e2e/request-draft.e2e-spec.ts` (the FX1d fallback that reads `ADVICE_STUB_CAPTURE_DIR`); no reader or writer named `E2E_CAPTURE_DIR`.
- `git log --all -S "E2E_CAPTURE_DIR"` → no commits; `git log --all -S "writeFileSync" -- src/modules/requisition` → no commits.
- `advice/provider-client.ts` performs no file capture. In test mode a stub handler set in-process fills `lastCapturedPayload` in memory; `advice.integration.spec.ts` A20 reads `providerClient.getLastCapturedPayload()`, not a folder. `ADVICE_PROVIDER` is read only on the live-provider path.
- The backend was started for this item as instructed (`NODE_ENV=test ADVICE_PROVIDER=stub E2E_CAPTURE_DIR=/tmp/fx1e-advice-captures PORT=4000 node -r tsconfig-paths/register dist/src/main`); no capture directory was created by the server, and there is no code that would create or write it. A POST advice on a saved draft in that process would therefore take the live-provider path, which is not a stub proof.
- The E5 fallback in `test/e2e/request-draft.e2e-spec.ts` (logging that the extract path is deterministic and performs no write) was left in place because there is no capture folder to assert against. No behaviour was invented.

What was retained: E5 still asserts the extract endpoint leaves the draft unchanged (needText, version, answers), and the pure reader test (`E5 reads a 500-character need deterministically in under 50 ms`) is unchanged in `tests/request-flow.spec.ts`.

## Item 4 — whole folder run

### (i) Every request-flow suite, request-flow Jest config

Command: `DB_DATABASE=DIEZ-BUILD-DB npm run test:request-flow` (config `test/jest-request-flow.config.cjs`, `--runInBand`).

| Suite | Result line |
| --- | --- |
| `tests/request-flow.spec.ts` | `PASS` |
| `tests/request-flow-db.integration.spec.ts` | `PASS` (25.915 s) |
| `advice/tests/normaliser.spec.ts` | `PASS` |
| `advice/tests/prompt-builder.spec.ts` | `PASS` |
| `tests/master-fixtures.integration.spec.ts` | `PASS` (8.698 s) |
| `tests/route-unresolved.spec.ts` | `PASS` |
| `tests/handler-status.spec.ts` | `PASS` |
| `tests/designation-limit.spec.ts` | `PASS` |
| `advice/tests/advice.integration.spec.ts` | `PASS` (505.091 s), all 20 A-series tests (20 `it(` cases) |
| `tests/request-flow-database-rules.integration.spec.ts` | `PASS` (96.306 s) |
| `tests/request-flow-submit.integration.spec.ts` | `PASS` (55.15 s) |
| `tests/old-design.spec.ts` | `PASS` |

Summary line: `Test Suites: 12 passed, 12 total` / `Tests: 119 passed, 119 total` / exit 0.

### (i-b) Remaining suites under `src/modules/requisition` (default Jest config), one command each

| Suite | Summary line |
| --- | --- |
| `adapters/tests/requisition-engine.integration.spec.ts` | `Test Suites: 1 failed, 1 total` / `Tests: 8 failed, 8 total` |
| `catalog/tests/requisition-catalog.spec.ts` | `Test Suites: 1 passed, 1 total` / `Tests: 14 passed, 14 total` |
| `drafts/tests/requisition-drafts.spec.ts` | `Test Suites: 1 passed, 1 total` / `Tests: 14 passed, 14 total` |
| `drafts/tests/requisition-load.spec.ts` | `Test Suites: 1 failed, 1 total` / `Tests: 2 failed, 2 passed, 4 total` |
| `drafts/tests/requisition-submit.spec.ts` | `Test Suites: 1 passed, 1 total` / `Tests: 15 passed, 15 total` |
| `list/tests/next-action.spec.ts` | `Test Suites: 1 passed, 1 total` / `Tests: 21 passed, 21 total` |
| `preview/tests/cost.spec.ts` | `Test Suites: 1 passed, 1 total` / `Tests: 13 passed, 13 total` |
| `preview/tests/money.spec.ts` | `Test Suites: 1 passed, 1 total` / `Tests: 10 passed, 10 total` |
| `preview/tests/requisition-preview-validation-route.spec.ts` | `Test Suites: 1 failed, 1 total` / `Tests: 1 failed, 13 passed, 14 total` |
| `preview/tests/rollup.spec.ts` | `Test Suites: 1 passed, 1 total` / `Tests: 5 passed, 5 total` |

### (ii) Draft end-to-end file, non-watch backend

Command: `DB_DATABASE=DIEZ-BUILD-DB API_BASE_URL=http://localhost:4000/api/v1 npx jest --config ./test/jest-e2e.json --runInBand request-draft.e2e-spec.ts`, against `PORT=4000 DB_DATABASE=DIEZ-BUILD-DB NODE_ENV=test node -r tsconfig-paths/register dist/src/main` (no watch mode).

Summary line: `Test Suites: 1 passed, 1 total` / `Tests: 27 passed, 27 total` / `Time: 451.993 s` (freshly restarted non-watch backend; exit 0).

One earlier attempt was corrupted by this machine going offline mid-run (token expired, cascading HTTP 401 and timeouts; 22 failed). Two further full attempts on a backend process that had already served the whole 119-test request-flow run both hit a transient `HTTP 500 INTERNAL_SERVER_ERROR` inside the W14 nine-master test (once on the draft read at iteration 2, once on draft creation at iteration 4). The W14 test passes in isolation on that same server (`-t "keeps a saved choice"` → `Tests: 26 skipped, 1 passed, 27 total`, all nine masters logged), and after restarting the backend the full file passed 27/27. The failure was not reproducible as a code defect; no test assertion was weakened and no fallback added.

### (iii) Other specs under `test/e2e` or `src` that touch requisition tables

Listed (grep for `tbl_Requisitions`, `tbl_Requisition_Lines`, `tbl_Route_`, `requisition.tbl_`):

- `src/modules/requisition/adapters/tests/requisition-engine.integration.spec.ts`
- `src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts`
- `src/modules/requisition/request-flow/tests/request-flow-database-rules.integration.spec.ts`
- `src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts`
- `test/e2e/approval-a1-a14.e2e-spec.ts`
- `test/e2e/drafts-d1-d20.e2e-spec.ts`
- `test/e2e/request-draft.e2e-spec.ts`
- `test/e2e/submit-s1-s14.e2e-spec.ts`
- helpers/seed/cleanup: `test/e2e/e2e-helpers.ts`, `test/e2e/e2e-seed.ts`, `test/e2e/e2e-cleanup.ts`

Earlier pack end-to-end suites (run with the e2e config against the same backend):

| Suite | Command | Summary line | One-line reason (not fixed) |
| --- | --- | --- | --- |
| `approval-a1-a14.e2e-spec.ts` | `npx jest --config ./test/jest-e2e.json --runInBand approval-a1-a14.e2e-spec.ts` | `Tests: 15 failed, 15 total`, exit 1 | Persona login returned HTTP 401 (`e2e-helpers.ts:131`): the earlier pack's personas are not valid in this database session. |
| `drafts-d1-d20.e2e-spec.ts` | `... drafts-d1-d20.e2e-spec.ts` | `Tests: 20 failed, 20 total`, exit 1 | `beforeAll` hook exceeded 60 s: earlier pack setup/seed login does not complete. |
| `submit-s1-s14.e2e-spec.ts` | `... submit-s1-s14.e2e-spec.ts` | `Tests: 14 failed, 14 total`, exit 1 | Persona login returned HTTP 401 (`e2e-helpers.ts:131`). |

These are the earlier end-to-end pack's older create-flow suites; per the prompt they are listed, not fixed.

## Item 5 — type check, one method

Both commands were run once, counting lines containing `error TS`:

| Command | `error TS` lines | In `src/modules/requisition/request-flow` |
| --- | ---: | ---: |
| `./node_modules/.bin/tsc --noEmit` | 137 | 0 |
| `./node_modules/.bin/tsc --noEmit --incremental false` | 137 | 0 |

The two counts do not differ: a file-level diff of the two outputs is empty. FX1b3's 179 and FX1c/FX1d's 137 are not a method difference; they are the same `--incremental false`/plain checks over different source states (FX1b3 ran before the FX1c and FX1d code changes).

The method that matches the saved baseline is `tsc --noEmit --incremental false`: `docs/reports/FX0-report.md` records that the baseline files were produced with that command, and `docs/reports/tsc-baseline-backend.txt` contains 138 `error TS` lines. Current output is 137 (one baseline error has since been fixed). Only `--incremental false` is used as the reference method from here.

- Backend: 137 total, **0** errors in `src/modules/requisition/request-flow` (tests included), and 0 in the test/e2e files touched. Before/after: 137 → 137.
- Front end: `cd oms-prod-dev && ./node_modules/.bin/tsc --noEmit` → 461 total; the two errors are `components/request-flow/StepNeed.tsx(100,31): TS2339 'optionName' does not exist on type 'FactorOption'` and `(243,79): TS18048 'sug.matchedKeywords' is possibly 'undefined'`. Not fixed; FX2 replaces that component. Before/after: 461 → 461.

## Differences

- **Item 3 (E5 provider proof) is NOT RUN.** The prompt states the advisor stub writes each captured request to `E2E_CAPTURE_DIR` under `NODE_ENV=test` and `ADVICE_PROVIDER=stub`, and that A20 reads it. In this checkout only in-memory capture exists (`AdviceProviderClient.getLastCapturedPayload()`), A20 reads that, and `E2E_CAPTURE_DIR` appears in no file and in no commit in the repository history. Implementing a file capture would be new behaviour, which this prompt forbids. The E5 fallback remains; no capture files were created or removed because none exist.
- **Draft end-to-end full run:** Two earlier full attempts on a long-running backend hit a transient 500 in W14 (draft read/draft creation) and the file passed 27/27 on a freshly restarted backend and W14 passes in isolation (9/9 masters). Recorded as an intermittent server-state effect, not a green-washed failure: the passing run is the one quoted and the two failing runs remain described here.
- **Earlier pack suites:** approval, drafts and submit end-to-end suites fail at login/setup (401 / 60 s hook timeout), so their scenarios did not execute. They are the earlier pack's older create-flow tests and were not fixed.
- **Auto-commit:** the editor/file-change hook created commits in both checkouts during this prompt with generated messages (`944c7ca`, `051d778`; `9957abf` for the docs). Content is committed; no commit was amended or rewritten.
- **Lint:** the repository lint reports 1988 pre-existing formatting/typing problems across the scanned files. They were not auto-fixed, because `npm run lint` uses `--fix` and would reformat unrelated files; the check was run without `--fix` and no naming/structure violations were found.

## Open questions

- Who owns the advisor stub capture described in the prompt? If it belongs in FX3's harness, that prompt should add `E2E_CAPTURE_DIR` reading/writing and then replace E5's fallback with the extract-then-advice file-count assertion.
- Why does `requisition-engine.integration.spec.ts` insert a `requestor_user_id` absent from `auth.tbl_Users`, and why does its preview return zero route stages? Both are approval-engine fixture issues outside the request-flow module.
- Should the earlier pack's persona seed be re-run before FX3, or are those personas retired in favour of the `ZZ_E2E` request-flow personas?

## Commit hashes

- `oms-backend` (`v5-requisition`): `944c7ca` and `051d778` hold the rename work (created by the editor/file-change hook during this prompt); `206a6c9` is this prompt's `requisition-flow: FX1e rename request-flow tests by subject` marker commit (empty, because the content was already committed by the hook and amending earlier commits is forbidden).
- `oms-prod-dev` (`employee-detail-page-redesign-v2`): `9957abf` (prompts/spec edits, hook) and the HEAD commit of this branch, message `requisition-flow: FX1e close back end rework and record the single source of truth` (this report and the FX1d pointer line). Its hash cannot be written inside itself without changing that hash; the final response of this prompt states it.
