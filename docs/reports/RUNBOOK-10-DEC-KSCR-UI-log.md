# KSCR UI runbook log

## 15 December retest

| Task | Status | Original commit | Live tests | Synthetic browser tests |
| --- | --- | --- | --- | --- |
| KF1 · [Scoring criteria](KF1-report.md) | Verified with fixture | `9670637` | F-K1 DEFERRED | F-K1 PASS |
| KF2 · [Candidate cards](KF2-report.md) | Fixed and verified with fixture | `1943472` | F-K2 DEFERRED | F-K2 PASS |
| KF3 · [Evidence and rated pillars](KF3-report.md) | Fixed and verified with fixture | `4668c6a` | F-K3 DEFERRED | F-K3 PASS |
| KF4 · [Meaning search](KF4-report.md) | Fixed and verified with fixture | `3572414` | F-K4 DEFERRED | F-K4 PASS |
| KF5 · [Fairness report and checks](KF5-report.md) | Fixed and verified with fixture | `34e0655` | F-K5 DEFERRED, F-KX DEFERRED | F-K5 PASS, F-KX PASS |

### Backend

`GET http://localhost:4000/api/v1/kscr/job-families` returned HTTP 401. Unauthenticated criteria, rankings, similar CVs, export, evidence, meaning search, fairness and sourcing list probes also returned HTTP 401. This confirms the service answers. Authenticated acceptance and payload parity remain unverified. No isolated live fixture IDs were configured, and the existing fixture command points to a missing script. No writes or logins were attempted against the live backend.

### Browser verification

The six existing Playwright tests ran in Chrome against the actual UI and a temporary local API serving only synthetic contract data. All six passed in 24.1 seconds. At 390 × 844, axe found zero violations in the five tested sections, each fit the viewport and the fairness table scrolled with the keyboard. The fixture verified the browser download path with a synthetic response. Live file generation and the live meaning model remain unverified. Scoped ESLint and git diff checks passed. The project type check reported 202 diagnostics, all outside the changed files.

The frontend fixes and retest reports are in the working tree. No backend code or live data was changed. No screenshots were saved.

## Initial implementation

The configured backend refused connection during the original KF1–KF5 implementation. The original work followed the written section 6.4 contract from the sibling OMS backend checkout. See the individual reports for the source-level differences and the [series summary](KF-series-summary.md).
