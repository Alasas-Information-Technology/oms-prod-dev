# IA consolidation · IA0 through IA7

**All eight stages committed. Live acceptance remains partial.** IA7 used section 4 labels because no tree-test.md was present. The administrator menu fell from 44 leaf entries to 13. Internal page templates fell from 93 to 38, vendor templates from 14 to 13 and public candidate templates from one to zero. Counts compare IA0 with IA7 using tracked page files. Route inventory is shared by each portal. Individual access and reachability require authenticated checks.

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
