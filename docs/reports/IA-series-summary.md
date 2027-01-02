# IA consolidation · IA0 through IA9

**IA9 is partially verified.** [IA8 audit](IA8-report.md) was committed as 9dab5fd. The [approved decisions](IA8-approved.md), IA9 implementation and masked evidence are in 5375894. Commit 7f9129d contains the remaining accessibility fixes and [IA9 report](IA9-report.md).

Home no longer loads or displays Needs you. The linked administrator opened My space and saw 14 menu entries, up from 13 at IA7. The sidebar, search and fallback module cards share navigation decisions. The dashboard follows D12 priority.

| IA9 proof | Result |
| --- | --- |
| Administrator | PASS · [Desktop Home and menu](../evidence/vendor-portal/ia9/ADMIN-1440-home-menu.png), [mobile Home](../evidence/vendor-portal/ia9/ADMIN-390-home.png), [mobile menu](../evidence/vendor-portal/ia9/ADMIN-390-menu.png) |
| Hidden routes | PASS nine direct 404s. Vendor onboarding DEFERRED |
| Other roles | DEFERRED · no persona counts or screenshots. User deletion returns 405 and no rollback API was found. No disposable accounts created |
| Crawl | SLOW · 24 of 38 internal templates reached, 227 URLs queued. Employee detail timed out. Full reachability unverified |
| Accessibility | FAIL · 11 combined passes and 13 templates with findings. Final fixes await browser verification |
| Engineering | PASS scoped lint and compiler checks. FAIL project type check with 203 diagnostics before the scoped fix, 202 outside changed files |

## Historical baseline through IA7

 IA7 used section 4 labels because no tree-test.md was present. The administrator menu fell from 44 leaf entries to 13. Internal page templates fell from 93 to 38, vendor templates from 14 to 13 and public candidate templates from one to zero. Counts compare IA0 with IA7 using tracked page files. Route inventory is shared by each portal. Individual access and reachability require authenticated checks.

| Stage | Commit | Outcome |
| --- | --- | --- |
| [IA0 inventory](IA0-report.md) | 00e3e95 | Read-only audit |
| [IA1 redirects](IA1-report.md) | 75d6945 | PASS 22 redirects and two public 404s |
| [IA2 Home and My space](IA2-report.md) | 50d8b37 | PASS nine redirect checks, persona tests DEFERRED |
| [IA3 request hub](IA3-report.md) | 420cb37 | PASS 11 redirects, persona coverage partial |
| [IA4 approvals](IA4-report.md) | 86691f1 | PASS filter and task links, persona coverage partial |
| [IA5 module tabs](IA5-report.md) | 012aa40 | PASS eight redirects, restricted tab coverage partial |
| [IA6 settings and administration](IA6-report.md) | c337cde | PASS 16 redirects, persona coverage partial |
| [IA7 menu and proof](IA7-report.md) | e9ff0cf | PASS administrator Home and menu, SLOW crawl, DEFERRED other logins, FAIL project type check |

## Link crawl and counts

Portal totals are shown separately from authenticated destinations reached. A dash means unmeasured. The administrator baseline used the IA0 menu filter against the signed-in role context, counting clickable leaves. The final count came from the rendered menu. No other persona's permissions were inferred from administrator access.

| Persona | Portal routes before → after | Menu before → after | Live outcome |
| --- | --- | --- | --- |
| Section head | 93 → 38 | — | DEFERRED login 401 |
| Department head | 93 → 38 | — | DEFERRED login 401 |
| Interview panel member | 93 → 38 | — | DEFERRED username unavailable |
| HR | 93 → 38 | — | DEFERRED login 401 |
| Procurement | 93 → 38 | — | DEFERRED login 401 |
| Finance | 93 → 38 | — | DEFERRED login 401 |
| Administrator | 93 → 38 | 44 → 13 | PASS Home and menu. SLOW after one route reached with 14 URLs in the queue |
| Outsourced employee | 93 → 38 | — | DEFERRED username unavailable |
| Vendor coordinator | 14 → 13 | — | DEFERRED login 401 |
| Candidate | 1 → 0 | No menu | PASS public 404. No Home by design |

[Administrator Home and menu at 1440 px](../evidence/vendor-portal/ia7/ADMIN-1440-home-menu.png) · [Home at 390 px](../evidence/vendor-portal/ia7/ADMIN-390-home.png) · [Menu at 390 px](../evidence/vendor-portal/ia7/ADMIN-390-menu.png). Dynamic text and images were masked before capture. The phone menu scrolls. No other persona screenshots were obtained.

| Hidden route | Direct result |
| --- | --- |
| /app/workforce/onboarding | PASS 404 |
| /app/onboarding | PASS 404 |
| /app/budget | PASS 404 |
| /app/budget/dashboard | PASS 404 |
| /app/budget/dept-budget | PASS 404 |
| /app/budget/transactions | PASS 404 |
| /app/vendors/new | PASS 404 |
| /app/vendors/[vendorId] | PASS 404 |
| /c/[token] | PASS 404 |
| /vendor/onboarding/[onboardingId]/documents | DEFERRED authentication |

## Source review and outstanding proof

| Check | Finding |
| --- | --- |
| R9 | 35 internal route patterns had direct source references. The other three were the budget Settings card, request candidate evidence builder and legacy links through the resolver. Static references cannot establish runtime access. |
| Deleted clients | Import traversal of 703 files from internal, vendor and API entry points found zero reachable demo-data imports, USE_FIXTURES flags or fixtures specific to deleted pages. |
| D6 | 20 dashboard fixture references remain across the four explicitly retained sample views. |
| Links | Updated old destinations and isolated the security KPI import from unused budget views. No further matches in the literal link scan. Dynamic and button-driven navigation still need live verification. |
| Browser | One PASS and one SLOW. Runner reported 90 seconds despite the 60-second rule. Added a spec-level cap. No complete H1, keyboard, axe or 390 px overflow audit. Link and tab changes after the run remain browser-unverified. |
| Tooling | PASS ESLint and scoped compiler diagnostics on 27 files. FAIL project type check with 203 errors. Regenerating Next types cleared one stale import after that run. The other 202 were outside the changed files. |

Outstanding work requires working persona sessions and a completed crawl. Per-persona accessible route totals, intended redirects, orphan freedom and serious or critical axe results remain unverified.

## 18 December rerun

The Chromium proof failed both assertions requiring authenticated coverage. Admin login returned HTTP 409. The other twelve roles lacked distinct environment logins. Persona checks are DEFERRED. No active session was forcibly replaced. The setup now attempts logout in reverse order and removes local state even after failure. Cleanup ran and removed temporary state. Zero users and zero vendors were created or removed because permanent user deletion is unavailable. Disposable provisioning and the full crawl remain outstanding. Scoped ESLint passed. Project tsc reported 202 errors outside the changed setup. See the frontend build log for the follow-up commit and retry.

## 19 December · IA9a

[Accessibility follow-up](IA9a-report.md) changed focus, labels, contrast, row controls and grade filters. The crawler now distinguishes its overall deadline from a page timeout. Live timing and the persona proof remain DEFERRED. Admin sign-in required session revocation and unsigned IB4 REPORT returned 404. No purge DELETE or fixture writes ran. Scoped lint passed and the project type check still reports 202 unrelated errors.

## 21 December · IA9a live gate

Updated `e2e/ia-proof.setup.ts` with the purge-backed start/teardown lifecycle (`REPORT` → `DELETE` only if `Ready`; asserted teardown `DELETE` when activated). Live admin login succeeded (**200**), and `POST /api/v1/test-support/e2e/purge` (`REPORT`) returned **200** with `Blocked` (604 rows, 21 tables, 2 blocking links: `FK_Grade_Family_Family` 2, `FK_SrcFile_By` 133). Steps 2–3 remain **DEFERRED** until the purge returns `Ready`. `DELETE` was not run; no test users or vendors were created. Scoped ESLint and `git diff --check` passed.
