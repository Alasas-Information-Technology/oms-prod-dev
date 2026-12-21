# Runbook, 16 Dec 2026, UI (Codex): pages by module and action

**Spec:** `IA-CONSOLIDATION-16-DEC.md` (section 6 is the page-by-page map). **Prompts:** `IA-CONSOLIDATION-PROMPTS.md`, IA0 to IA7. **Checkout:** `oms-prod-dev` (IA0 also reads `../oms-backend`). **Sitemap board:** "DIEZ OMS new sitemap" (Whiteboard).
The back-end side (IB1) is in `RUNBOOK-16-DEC-IA-BACKEND.md`.

## Before starting

1. Copy `IA-CONSOLIDATION-16-DEC.md` and `IA-CONSOLIDATION-PROMPTS.md` into `docs/` in **both** `oms-prod-dev` and `oms-backend`.
2. Check that RU3 is committed (`git log --oneline | grep RU3`). The 16 Dec sitemap shows it is in place.
3. Commit or stash any open work in `oms-prod-dev`. Each IA task is one commit, so each can be undone on its own.
4. Start the back end before IA2, because the tests from IA2 onward need it. IA0 and IA1 don't.

## Order

| # | Who | Prompt | Needs | What | Stop? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Codex | **IA0** ✅ 16 Dec | — | Read-only audit of all 116 routes | Done |
| 2 | Me | — | IA0 | ✅ Spec corrected (section 0a, D6 to D10) and prompts updated. Copy both files into `docs/` again in both repos | |
| 3 | Antigravity | **IB1** | IA0, step 2 | Home counts, the `/app/go` lookup, menu entries (back-end runbook) | |
| 4 | Codex | **IA1** | Step 2 (runs alongside IB1) | One redirect table, the org links fixed, the design kit made developer-only. Its `/app/go` page is tested once IB1 is in | |
| 5 | Codex | **IA2** | IA1, IB1 | Home ("Needs you" and the role dashboard), My space | Check it yourself (below) |
| 6 | Codex | **IA3** | IA2 | The request page as the hub | Check it yourself (below) |
| 7 | Codex | **IA4** | IA3 | One Approvals inbox (leave and attendance included) | |
| 8 | Codex | **IA5** | IA4 | Modules with tabs: Budget, Vendors, Selection, Sourcing, Workforce | |
| 9 | Codex | **IA6** | IA5 | The Settings home, Administration | |
| 10 | You (optional) | Tree test | Any time during steps 4 to 9 | Check the menu names with real people (spec 1.3); put the results in `docs/reports/tree-test.md` | |
| 11 | Codex | **IA7** ✅ 18 Dec | IA6 (and step 10 if run) | The final menu, a crawl of every link for each role, accessibility checks. Live checks partial: persona logins failed | Done |
| 12 | Codex | **IA8** ✅ 18 Dec | IA7 | Read-only audit | Done |
| 13 | You | — | IA8 | ✅ Decisions made (D11a, D13). Copy `IA8-approved.md` into `oms-prod-dev/docs/reports/` | |
| 14 | You | SQL | Step 13 | Run `ia-01-self-service-permissions.sql`. Send me its result grids | |
| 15 | Antigravity | **IB2** | Step 14 | The employee link in sign-in, refresh and /auth/me/context (back-end runbook) | Send me `IB2-report.md` |
| 16 | Codex | **IA9** | IB2 | Auth context, permissions-only menu (approved rows), Home without Needs you, persona logins, the full crawl | 🛑 Send me the summary |


## Prompt 1: IA0 (paste into Codex, in oms-prod-dev)

````
Read docs/IA-CONSOLIDATION-PROMPTS.md. Run IA0 exactly as written there. These blocks are in force, in this order: the FRONTEND RULES and FAST UI TESTS blocks of docs/VENDOR-PORTAL-PROMPTS.md, then the IA block of docs/IA-CONSOLIDATION-PROMPTS.md. IA0 is read-only: change no code, commit only docs/reports/IA0-report.md, then STOP. Never put passwords, tokens or personal data in reports or commits.
````

**After IA0, send me** `docs/reports/IA0-report.md`. Don't start anything else until I've sent the updated spec.

## Prompt 2: IA1 to IA6 (paste into Codex after I send the updated spec)

````
Read docs/IA-CONSOLIDATION-PROMPTS.md and docs/IA-CONSOLIDATION-16-DEC.md (updated after IA0). Run IA1, IA2, IA3, IA4, IA5 and IA6 in that order, each exactly as written there. For every task, these blocks are in force, in this order: the FRONTEND RULES and FAST UI TESTS blocks of docs/VENDOR-PORTAL-PROMPTS.md, then the IA block of docs/IA-CONSOLIDATION-PROMPTS.md. Before each task, check that the back-end routes it needs answer (GET /home/needs-you and GET /navigation/resolve from IB1). If they don't, build against the contract in the prompt, mark those tests DEFERRED with the reason, and go on. One commit and one report per task. Stop after IA2 and after IA3 and wait for "go on". At the end, write docs/reports/RUNBOOK-16-DEC-IA-UI-log.md with each task's status, commit and test results (PASS, FAIL, SLOW, DEFERRED). Never put passwords, tokens or personal data in code, screenshots, reports or commits.
````

It stops twice so that you can look at the result before the next task builds on it:

**After IA2, check in the browser:**
- Sign in as a section head. Home shows "Needs you" (approvals waiting, requests sent back), then the Section head dashboard (still sample data until it's wired). The switcher lists only the views your roles allow.
- Sign in as an outsourced employee. Home shows "Needs you" and the Outsource team view. My space has Profile, Leave, Attendance, Work reports and Security, and a day's report opens in a side panel.
- Signing in lands on `/app`. The old addresses `/app/dashboard`, `/app/user-dashboard`, `/app/my-profile`, `/app/my-docs`, `/app/profile`, `/app/leave` and `/app/work-management` land on the new places.

Then type "go on".

**After IA3, check in the browser:**
- Open a request you raised, then the same request as an approver. Each of you sees a different "next action" in the header.
- The section menu jumps to Vendors and CVs. No Documents, Amendment or Clarification links show (they were demo data), and their old addresses land on the request.
- As the requester, open a CV's evidence from Vendors and CVs.
- "New request" opens the wizard directly, and "How the 7 routes work" opens as a side panel.

Then type "go on".

## Prompt 3: IA7 (paste into Codex after IA6, and after the tree test if you ran it)

````
Read docs/IA-CONSOLIDATION-PROMPTS.md. Run IA7 exactly as written there, with the same blocks in force (FRONTEND RULES and FAST UI TESTS of docs/VENDOR-PORTAL-PROMPTS.md, then the IA block). If docs/reports/tree-test.md exists, apply its label changes. Persona logins come from the environment (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, E2E_PERSONA_PASSWORD and the persona usernames the earlier test suites use); never print them. Commit, write docs/reports/IA-series-summary.md, then STOP. Never put passwords, tokens or personal data in code, screenshots, reports or commits.
````

**After IA7, send me:**
- `IA-series-summary.md`;
- the link-crawl table;
- the menu screenshots for each role.

## The tree test (optional, step 10)

1. Use any online tree-testing tool, or a clickable menu. Load the menu from spec section 4.
2. Give about 20 people the 10 tasks in spec section 1.3: 4 each of section heads, HR, Procurement and Finance, plus 4 outsourced employees on a phone.
3. Note for each task whether the person succeeded, their first click, and the time it took.
4. Write the results in `docs/reports/tree-test.md`: one row per task, plus any label people looked for and didn't find.

IA7 applies the label changes. Labels are the only thing it changes from the test.

## If something goes wrong

- **A task breaks something:** revert that task's commit (`git revert <commit>`). Its redirects go with it, so the old pages come back as they were.
- **A test fails on old data, not on the change:** the agent reports it and goes on. Send me the report line.
- **An old link lands in the wrong place:** it's one row in the redirect table (IA1). Send me the old address and where it landed.

## Prompt 4: IA9 (paste into Codex after IB2)

````
Read docs/IA-CONSOLIDATION-PROMPTS.md, docs/IA-CONSOLIDATION-16-DEC.md (D11a, D12, D13) and docs/reports/IA8-approved.md. Run IA9 exactly as written there, with the FRONTEND RULES and FAST UI TESTS blocks of docs/VENDOR-PORTAL-PROMPTS.md and the IA block in force. Credentials only from the environment, never printed. Commit, update docs/reports/IA-series-summary.md, then STOP. Never put passwords, tokens or personal data in code, screenshots, reports or commits.
````

**After IA9, check in the browser:** sign in as an outsourced employee and as a section head. Each sees My space; the section head's Home opens on the Section head view; neither Home shows Needs you.