# Runbook, 18 Dec 2026: Vendors (the vendor master, documents and portal logins)

**Spec:** `VENDOR-MASTER-18-DEC.md`. **Prompts:** `VENDOR-MASTER-PROMPTS.md`. **SQL:** `vendor-master-01.sql`.
Back end in Antigravity (`oms-backend`), UI in Codex (`oms-prod-dev`).

## Before starting

1. Copy the spec and the prompts file into `docs/` of both repos, and the SQL file into `oms-backend/docs/sql/`.
2. The IA series should be at IA9 or later. This series brings back the vendor pages IA5 hid.
3. Take a dated copy of the database before step 3.

## Order

| # | Who | What | Send me |
| :--- | :--- | :--- | :--- |
| 1 | Antigravity | **VM0**, read-only audit | 🛑 `VM0-report.md` |
| 2 | Me | Adjust the SQL file if VM0 says it doesn't fit | |
| 3 | You | Run `vendor-master-01.sql` | Its result grids |
| 4 | Antigravity | **VMB1**: vendor master API, history, licence from the document, automatic accreditation | `VMB1-report.md` (with the dry-run counts) |
| 5 | Codex | **VMU1**: Vendors tab, New vendor, the record's header, Details and History (runs once VMB1 is in) | |
| 6 | Antigravity | **VMB2**: documents for a vendor, users from the record, deactivate | `VMB2-report.md` |
| 7 | Codex | **VMU2**: Documents, Users and Departments tabs; the portal's accreditation line; the settings preview | |
| 8 | You, on the Vendors page | For each existing vendor: make one portal user its vendor administrator (VM0 lists the 4 logins), or invite one | |
| 9 | Codex | **VMX**: the end-to-end proof, vendor creation to CV sent | 🛑 `VM-series-summary.md` |

## Prompts to paste

**Antigravity, step 1:**
````
Read docs/VENDOR-MASTER-PROMPTS.md. Run VM0 exactly as written there, with the BACKEND RULES and FAST TESTS blocks of docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md and the VENDORS block in force. Read-only: commit only docs/reports/VM0-report.md, then STOP. Never put passwords, tokens or personal data in reports or commits.
````

**Antigravity, steps 4 and 6** (after the SQL file has run):
````
Read docs/VENDOR-MASTER-PROMPTS.md. Run VMB1, then VMB2, each exactly as written there, with the BACKEND RULES and FAST TESTS blocks of docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md and the VENDORS block in force. Print DB_NAME() first. Stop after VMB1's dry run and wait for "apply" before recomputing accreditation for real. One commit and one report per task.
````

**Codex, steps 5, 7 and 9:**
````
Read docs/VENDOR-MASTER-PROMPTS.md. Run VMU1, then VMU2, then VMX, each exactly as written there, with the FRONTEND RULES and FAST UI TESTS blocks of docs/VENDOR-PORTAL-PROMPTS.md and the VENDORS block in force. Before each task, check the back-end routes it needs answer; if not, build against the spec, mark those tests DEFERRED and go on. Stop after VMU2 and wait for "go on" before VMX. One commit and one report per task. Credentials only from the environment, never printed.
````

## What to check yourself

- **After VMB1's dry run:** expect 48 vendors APPROVED → SUSPENDED and 1 PENDING → PENDING (decision M8), and 3 vendors with 12 open invitations listed. If the counts match, type "apply" to Antigravity. From then on nobody can be picked in step 1 until a vendor's 5 mandatory documents are accepted; open invitations keep working.
- **After VMU2:** open one vendor and upload its trade licence for it. Accept it with a reviewer login. The licence date on Details should fill itself and turn read-only. When every mandatory document is accepted, the header says "Accredited".
- **Step 8:** each vendor needs one vendor administrator before it can manage its own users in the portal.
- **Adding vendor users:** "Add user" offers two ways. **Send an invitation** emails the person, who sets their own password. **Add the user myself** lets you type a temporary password and share it yourself; they must change it at their first sign-in, within 72 hours. You can also set a new temporary password for anyone who's locked out.

## Good to know

- **No vendor is pickable** in step 1 of a request until it is accredited, which needs its mandatory company documents accepted. Vendors can upload them in the portal, or DIEZ can upload them for the vendor.
- **Adding a mandatory document type** takes accreditation away from vendors that don't have it. The settings screen shows how many before you save.