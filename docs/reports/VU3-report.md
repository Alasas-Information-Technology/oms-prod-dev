# VU3 — Vendor account

**Built.** Company profile shows available facts, the API’s change sentence, and the help contact. Company documents shows the API summary, states, expiry, rejection and version notes. The upload page uses the requirement’s fields and limits, focuses linked errors, and uses the response to update the card before refreshing the summary. Users is visible to all vendors. The API’s `canManage` gates invitations, admin changes and confirmed status changes. The UI displays mutation messages from the API.

**Files.** `app/vendor/account/{company,documents,users}`, `components/vendor-portal/{AccountUi,VendorShell}.tsx`, `lib/vendor-portal/{types,account-api,use-account-documents}.ts`, `messages/vendor/{en,ar}.json`. The existing API proxy now forwards multipart bytes and preserves vendor success codes. Test files are `e2e/vendor-portal-account.spec.ts`, its global setup and the Playwright config.

**Reused.** Vendor shell and language provider, Axios, React Query, Button, Badge and existing vendor status pairs, Input, Label, Checkbox, Skeleton, Sheet, AlertDialog and Sonner.

**Removed.** None. The replaced fixture routes had already been removed or redirected before VU3. The separate onboarding documents route is API-backed.

## Verification

| ID | Result | Evidence |
| --- | --- | --- |
| F-V4 | FAIL | Disposable requirement setup was blocked by HR login. The final retry also timed out waiting 15 seconds for the Arabic root direction. Upload and A3 screenshot were not reached. |
| F-V5 | SLOW | The initial run reached its inherited 90-second timeout while waiting for the Users flow. Stopped without rerunning it. The spec now sets a 60-second test timeout explicitly. A4 screenshot was not captured. |

- `npx playwright test e2e/vendor-portal-account.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line`, then filtered retries with `-g "F-V4"`.
- `npx eslint <changed TypeScript files>` and `npx tsc --noEmit` — ESLint 0 errors and 0 warnings. TypeScript 0 errors in changed files and 509 diagnostics elsewhere, including generated route types.
- `git diff --check` — passed.

**Contract gaps.** Live A2–A4 reads returned HTTP 200 with the expected top-level keys. The Users response returned `canManage: true` for the administrator and `false` for the member. DEV `POST /api/v1/auth/login` for the documented HR personas returned `401 UNAUTHORIZED`; the configured internal admin returned `409 CONFIRM_REVOKE_OLDEST`. Existing sessions were not revoked. No upload or user mutation was observed during the tests.

**Differences and open questions.** The referenced `docs/design/vendor-portal/` directory was absent. The screens use the existing vendor shell and redesign sections 6–8. Messages include field labels, client validation and recovery copy that section 4.3 does not enumerate. The API supports deactivation as test cleanup and retains immutable history. No backend code changed.

**Commit.** Resolve the containing commit hash with `git log -1 --format=%H -- docs/reports/VU3-report.md`.
