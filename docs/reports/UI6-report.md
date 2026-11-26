# UI6 · Approval configuration verification

Added the Playwright axe, viewport and reduced-motion audit using the installed `@axe-core/playwright` dependency. Added keyboard, mobile and read-only coverage. Approval settings and their portaled overlays now disable CSS animations and transitions under reduced motion. The shared segmented control exposes radio-group semantics. Removed unused type exports and confirmed the old viewer components and their callers were already removed. This commit also includes the preceding uncommitted settings layout and process-list controls.

| ID | Status | Result |
| --- | --- | --- |
| F-1 | NOT RUN | Administrator login blocked suite setup. |
| F-2 | NOT RUN | Administrator login blocked suite setup. |
| F-3 | NOT RUN | Administrator login blocked suite setup. |
| F-4 | NOT RUN | Administrator login blocked suite setup. |
| F-5 | NOT RUN | Administrator login blocked suite setup. |
| F-6 | NOT RUN | Administrator login blocked both route-edit and preview specs. |
| F-7 | NOT RUN | Administrator login blocked suite setup. |
| F-8 | NOT RUN | Administrator login blocked suite setup. |
| F-9 | NOT RUN | Keyboard flow authored. Administrator login blocked suite setup. |
| F-10 | NOT RUN | 390 px flow authored. Administrator login blocked suite setup. |
| F-11 | FAIL | Viewer login succeeded, but the pages did not finish loading during the run and two targeted retries. |

**Playwright summary lines**

```text
requisition-settings.spec.ts    NOT RUN · administrator setup HTTP 409
approval-processes.spec.ts      NOT RUN · administrator setup HTTP 409
approval-draft.spec.ts          NOT RUN · administrator setup HTTP 409
approval-preview.spec.ts        NOT RUN · administrator setup HTTP 409
approval-publish.spec.ts        NOT RUN · administrator setup HTTP 409
approval-audit.spec.ts          NOT RUN · administrator setup HTTP 409
approval-audit.spec.ts (F-11)    1 failed · viewer-only run and both targeted retries
sourcing-su4.spec.ts            NOT RUN · legacy administrator setup HTTP 409
sourcing-su5.spec.ts            NOT RUN · legacy administrator setup HTTP 409
employee-documents.spec.ts      NOT RUN · legacy administrator setup HTTP 409
request-flow-advice.spec.ts      NOT RUN · legacy administrator setup HTTP 409
request-flow-approval.spec.ts   NOT RUN · legacy administrator setup HTTP 409
```

The series ran once in a single scoped Chromium command. The two legacy batches used the same runner flags and suppressed session-revocation consent in their login requests. No test bodies ran in either legacy batch. Lint reported 0 issues across surviving series files before and after. The project’s single `tsc --noEmit` run reported 0 series source diagnostics and 527 elsewhere. A focused compiler check found 0 diagnostics across the six series specs. `git diff --check` passed.

**Accessibility, layout and screenshots** — No completed axe scan on requisition settings, process list, draft editor, publish dialog, or History. Serious, critical, and other violations remain unverified. The 390/1440 px document-width and reduced-motion checks also did not reach loaded screens. No screenshots were saved. Pending UI6 captures are `approval-rules.png` and `route-test-mobile.png`.

## Contract gaps

- Administrator `POST /api/v1/auth/login` returned HTTP 409 `CONFIRM_REVOKE_OLDEST` while health returned 200.
- Viewer `GET /api/v1/requisition/settings` and `GET /api/v1/approval/config/processes` returned 200 directly and via their frontend proxy equivalents. Settings returned five groups and `canManage: false`. The process list returned 14 entries. Playwright still saw the pages loading and its final proxy probes timed out. The separate diagnostic session’s logout request timed out.
- UI3 observed `GET /api/v1/approval/config/processes/:id/draft/changes` return HTTP 404 `NOT_FOUND`. This is unverified on the current deployment. The AC5 report lists the endpoint as built and notes that list draft change counts are zero. Frontend publish, comparison and restore remain unverified against the running service.

**Open question** — Which administrator session can be signed out for the full audit?

**Commit** — `approval-config-ui: UI6 Audit and finish approval settings`. Resolve the hash with `git log -1 --format=%H -- docs/reports/UI6-report.md`.

## Follow-up run

Administrator and viewer login succeeded without session revocation. Chromium discovered 10 tests, reported 8 failures and no passes. F-5 hit a 15-second API timeout. The two F-6 tests and the combined F-9/F-10 audit hit the 60-second limit. F-11 stalled while loading. F-4, F-7 and the combined F-1/F-2 test failed in API setup after the backend stopped accepting connections. F-3 and F-8 did not complete.

Mid-run, the two authenticated frontend read probes returned HTTP 500 and their direct backend equivalents timed out. After the run, health checks to both localhost and 127.0.0.1 on port 4000 failed and there was no listener. The audit did not complete an axe scan or produce a screenshot. Legacy reruns and verification of sandbox cleanup require the backend to be available.
