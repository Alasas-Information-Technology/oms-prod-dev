# Runbook, 16 Dec 2026, back end (Antigravity): pages by module and action

**Spec:** `IA-CONSOLIDATION-16-DEC.md` (sections 3 to 5). **Prompt:** `IA-CONSOLIDATION-PROMPTS.md`, IB1. **Checkout:** `oms-backend`.
The UI side (IA0 to IA7) is in `RUNBOOK-16-DEC-IA-UI.md`.

## Before starting

1. Make sure `IA-CONSOLIDATION-16-DEC.md` and `IA-CONSOLIDATION-PROMPTS.md` are in `oms-backend/docs/`. Use the versions I send after IA0.
2. Copy `docs/reports/IA0-report.md` from `oms-prod-dev` into `oms-backend/docs/reports/`. IB1 reads it to know which counts exist and where the menu comes from.
3. Check `DB_NAME()` is `DIEZ-BUILD-DB`. No SQL file is needed for this series. If IB1 finds the menu registry needs rows it can't sync itself, it stops and tells me.

## Order

| # | Who | Prompt | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Codex | IA0 ✅ 16 Dec | — | The audit (UI runbook) |
| 2 | Me | — | IA0 | ✅ The updated spec and prompts |
| 3 | Antigravity | **IB1** | Steps 1 and 2 | `GET /home/needs-you`, `GET /navigation/resolve`, the menu entries. Codex runs IA1 at the same time |

## Prompt (paste into Antigravity, in oms-backend)

````
Read docs/IA-CONSOLIDATION-PROMPTS.md and docs/reports/IA0-report.md. Run IB1 exactly as written there. These blocks are in force, in this order: the BACKEND RULES and FAST TESTS blocks of docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md, then the IA block of docs/IA-CONSOLIDATION-PROMPTS.md. Print DB_NAME() first. Never change the schema; if the menu registry needs rows its sync can't add, stop and say so. One commit, report docs/reports/IB1-report.md. Never put passwords, tokens or personal data in code, reports, logs or commits.
````

**After IB1, send me** `IB1-report.md`. In it, look for:
- **Needs you:** which kinds got a count, and which were left out because no count exists yet;
- **Resolver:** that `/navigation/resolve` gives a 404 to a person who can't see the request (the same answer as for an id that doesn't exist);
- **Menu:** whether the menu comes from the registry or the front end, and the menu for each role.

Then tell Codex to carry on: IA2 needs IB1 in place.

## IB2 (18 Dec): the employee link

Run after `ia-01-self-service-permissions.sql`. Paste into Antigravity:

````
Read docs/IA-CONSOLIDATION-PROMPTS.md and docs/reports/IA8-report.md. Run IB2 exactly as written there, with BACKEND RULES and FAST TESTS of docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md and the IA block in force. Print DB_NAME() first. Never change the schema. One commit, report docs/reports/IB2-report.md.
````

**After IB2, send me** `IB2-report.md`. Look for: one employeeId (the key) after login, refresh and reload; /auth/me/context answering 200 with SELF_PROFILE_VIEW for a linked employee; and the note on whether data scope adds up across roles.

IB1a (the Needs you link fixes) is no longer needed: Needs you is off Home (D13). Its test run still matters for the `/navigation/resolve` part.