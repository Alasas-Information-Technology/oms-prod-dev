# Requisition flow, revision 10: vendors are chosen in step 1 (15 Dec 2026)

**Revision 10 reopens the frozen requisition module for one change.** The section head picks the vendors while writing the request, from a group of vendors set up for their department. When the request is finally approved, those vendors are invited on their own. The separate sourcing screens go away: replies and CVs are followed on the request page.

**Replaces:**
- in `SOURCING-PHASE-1-SPEC.md`:
  - R1's "Pick vendors" notice, and the TO_INVITE stage for new requests;
  - screens S1 (My sourcing), S2 (case page) and S3 (Invite vendors dialog);
- in `KSCR-INTEGRATION-SPEC.md` (KF2): where the ranked CV list lives. The card itself is unchanged.

Everything else stays: vendor portal, CV upload rules, deadlines, reminders, duplicates, screening and selection.

**Files:**

| File | What | Who runs it |
| :--- | :--- | :--- |
| `requisition-flow-16-request-vendors.sql` | Department vendor groups, the request's vendors, the permission | You, after RV0 |
| `REQUISITION-FLOW-REVISION-10-PROMPTS.md` | RV0 to RV3 (back end, Antigravity), RU1 to RU3 (UI, Codex) | Antigravity, Codex |
| `RUNBOOK-15-DEC-BACKEND.md`, `RUNBOOK-15-DEC-UI.md` | The order | You |

---

## 0. Changes after the RV0 audit (15 Dec 2026)

Where this section differs from the rest, **this section wins**. File 16 fits (with the change in A1).

| # | Finding | Change |
| :--- | :--- | :--- |
| A1 | Two unit types were both shown as "Department", the five DIGITAL sections had no department, and DAFZA was an older copy of DAFZ | **The org chart is cleaned first** (`ORG-CLEANUP-15-DEC.md`, `org-01-cleanup.sql`). Afterwards there is one Department type, and every section has a department. A unit with no department above it (only a BU / Sector raising a request itself) uses its BU / Sector's group; the view says which with `is_fallback`. Department vendors screens list BU / Sectors too, shown as "Digital (BU / Sector)" |
| A2 | `SourcingService.createInvitations` can't be called from the approval hook as it is. It needs `SOURCING_MANAGE_OWN`, refuses the whole call if one vendor is ineligible, and writes `INVITATIONS_SENT` as a user action | RV2 splits it: a core that takes a list of vendors and a "skip ineligible" switch, used by both the dialog route ("Add vendors") and the hook. The hook uses `invited_by` = the requester, no permission check, events `INVITED` and `VENDOR_SKIPPED` |
| A3 | The single-source reason is 10 to 300 characters in sourcing today | The request's single-source reason follows the same rule: 10 to 300 characters |
| A4 | Submit validation runs before the final route is known, and its error items use `question`, not `field` | The vendor check runs after the route is resolved, in the same error shape: `{ question: "vendors", step: 1, code: "VENDORS_REQUIRED" \| "VENDOR_NOT_ELIGIBLE", message }` |
| A5 | The request-flow request page has no tabs (stacked cards). The older request page has tabs | **"Vendors and CVs" is a card section** on the request-flow page (anchor `#vendors`), and a tab on the older page. Old links go to `/app/requests/[id]#vendors` (with `?line=n`) |
| A6 | The candidate evidence page lives under `/app/sourcing/[caseId]/candidates/[candidateId]` | It moves to `/app/requests/[id]/candidates/[candidateId]`, and the old path redirects |
| A7 | All 31 dev vendors have no trade licence expiry, so none is eligible under R5 | No code change. Until someone enters licence dates on the vendor records, nobody can pick a vendor. Tests make their own ZZ_E2E vendors |
| A8 | Tab actions (extend, add vendors, new batch, close) need `SOURCING_MANAGE_OWN` today | Unchanged. RV2 reports which roles hold it. If section heads lack it, Procurement acts on the case (R3) until it is granted |
| A9 | An org unit `ZZ_E2E_W3_…` ("ZZ_E2E Dept W3") is test data left in the org chart | Not in this revision. Remove it when the test data clean-up is run |

---

## 1. Decisions (15 Dec 2026)

| # | Decision |
| :--- | :--- |
| V1 | **One set of vendors per request**, chosen in step 1 (The need). Every line of the request is sent to the same vendors |
| V2 | **Each department has its own group of vendors.** The section head sees only their department's group. "Department" is the nearest unit of type Department at or above the request's unit (a section's parent department). Where there is none, the BU / Sector's group is used (A1) |
| V3 | **Who maintains a department's group:** a system administrator or Procurement, for any department (new permission `DEPARTMENT_VENDORS_MANAGE`), and the department's head (HEAD or ACTING in `masters.tbl_Org_Unit_Manager`) for their own department. Every add and remove needs a reason and is kept (who, when, why) |
| V4 | **Who can be picked:** vendors in the department's group that are also eligible today: active, accreditation APPROVED, and trade licence valid at least until the expected deadline (today + the default window in working days). The others in the group show under "Can't be picked", with the reason in words (R5 of sourcing) |
| V5 | **At least one, at most the sourcing setting "Most vendors per case"** (default 10). With exactly one vendor, a single-source reason is required (as today) |
| V6 | **The route is chosen after step 1**, in Brain and FLEXIS. So step 1 can be left without vendors. At submit: a route that uses vendors (X Seasonal, I Interim, L Limited term, E Expert) needs at least one ("Pick at least one vendor in step 1"). Any other route ignores the list, and Review says "This route doesn't use vendors. The vendors you picked won't be invited." |
| V7 | **Approvers see the chosen vendors, read-only,** on the request page and the approval card. To change them, an approver sends the request back. After submit the list is locked; a send-back unlocks it |
| V8 | **At final approval** (the hook that already opens one case per line, R1), each case opens straight in **Collecting**, with one invitation per chosen vendor. Each invitation uses the sourcing defaults: window in working days, CV limit, no message, `invited_by` = the requester, and the single-source reason on the case. Eligibility is checked again at that moment. A vendor that is no longer eligible is skipped, the case keeps an event with the reason, and the requester is told ("Vendor X wasn't invited: trade licence expired 3 Jan 2027"). If no chosen vendor is eligible any more, the case stays in To invite and the requester is told to add vendors |
| V9 | **No separate sourcing screens.** My sourcing (S1), the case page (S2) and the Invite vendors dialog (S3) go. The request page gets a **Vendors and CVs** tab (section 5). Old links `/app/sourcing/[caseId]` open that tab. The manager overview (S4) stays for `SOURCING_VIEW_ALL`, and its rows open the request page |
| V10 | **Adding vendors after approval** stays possible, from the tab ("Add vendors"), from the same department group only. This covers skipped vendors, or too few replies |
| V11 | **Existing approved requests keep their cases as they are.** Their tab works the same way. Nothing is migrated |

---

## 2. The flow

```
Step 1 The need: role boxes, job family, profile ... + "Vendors for this request" (department group)
Step 2 Brain (FLEXIS route) -> Step 3 Budget -> Step 4 Review: vendors shown; X/I/L/E needs >= 1
Submit -> approval chain (vendors read-only; send back to change)
Final approval -> per line: case COLLECTING + invitations to the chosen vendors (eligibility re-checked)
Vendors answer and send CVs in the portal (unchanged)
Request page -> Vendors and CVs tab: replies, deadlines, CVs, ranked by the CV scorer; extend, add vendors, new batch, close
```

---

## 3. Department vendor groups

### 3.1 Data (`requisition-flow-16`)

**`vendor.tbl_Department_Vendors`.** One row each time a vendor joins a department's group:
- the department and the vendor;
- `added_by`, `added_at`, `add_reason`;
- `removed_by`, `removed_at`, `remove_reason`, set when the vendor leaves the group.

A vendor is in the group while `removed_at` is empty. At most one open row per department and vendor. Re-adding a vendor creates a new row, so the rows are also the history.

Changes go only through `vendor.usp_Save_Department_Vendors` (a list to add and a list to remove, plus a reason). A trigger refuses any other write, and rows are never deleted.

### 3.2 Screen: Settings → Department vendors (RU1)

**Who can open it:**
- holders of `DEPARTMENT_VENDORS_MANAGE` see every department;
- a department head sees only their own;
- others get 403.

**Layout:**
- **Left:** departments, with the number of vendors in each.
- **Right, for the chosen department:**
  - the vendors in the group (name, code, accreditation, licence date, and "Can't be picked: …" when not eligible today);
  - **Add vendors:** search active vendors not in the group;
  - **Remove;**
  - one **reason** for each save;
  - **History** (added, removed, who, when, why).

**Empty group:** "No vendors yet. Section heads in this department can't pick vendors until some are added."

---

## 4. Step 1: "Vendors for this request" (RU2)

**Where:** below the role boxes, one panel for the whole request:
- Title: "Vendors for this request". Help: "These vendors receive the request when it is approved. You can only pick vendors your department works with."
- A checklist of the department group's eligible vendors (name, code, licence date). Below it, collapsed: "Can't be picked (2)", with reasons.
- A counter: "3 of at most 10".
- With exactly one vendor picked, a required field: "Why only one vendor?"

**Saving:** with the draft, like every step 1 field (`PUT …/vendors`).

**No group:**
- If the requester's unit has no department above it: "Your unit isn't under a department, so no vendors can be picked. Ask the system administrator."
- If the department's group is empty: the empty-group text from 3.2, plus who to ask: "Ask Procurement or your department head."

**Review (step 4):** a "Vendors" row lists the names, with "Change" going back to step 1. For a route that doesn't use vendors, it shows the V6 sentence instead.

**Approvers (V7):** the request page and the approval card show "Vendors: A, B, C" (and the single-source reason).

---

## 5. Request page: "Vendors and CVs" tab (RU3)

It shows once a line has a sourcing case, to the requester, HR, approvers of the request and `SOURCING_VIEW_ALL`, with the same access rules as the case page today.

**With several lines**, a line picker sits at the top ("Line 2: Site engineer, 3 positions").

**Collection:**
- the stage (Collecting, CVs received, Closed without CVs, Cancelled) and the deadline in words and date;
- vendor rows: vendor, reply (Invited, Accepted, Declined with reason, Closed, Expired), batch, "CVs 6 of 10", last activity;
- skipped vendors from V8, with their reason.

**Actions** for the owner (same rules as S2): Extend deadline, Add vendors (V10, department group only), Ask for another batch, Close collection.

**CVs:**
- the ranked list from KF2 (cards, evidence, scores), with the switch "In order received", and the Excel and PDF download;
- the duplicates panel.

The tab shows no vendor names next to CVs, except to holders of `SOURCING_VIEW_ALL` (M1).

**Activity:** sourcing events in words.

**Removed:**
- the Sourcing menu entries "My sourcing" and the case pages;
- the Invite vendors dialog.

`/app/sourcing/[caseId]` redirects to `/app/requests/[requestId]?tab=vendors&line=[lineNo]`. The overview (S4) stays.

---

## 6. API

**Department vendor groups:**

| Route | Who | Purpose |
| :--- | :--- | :--- |
| `GET /vendor-groups/departments` | `DEPARTMENT_VENDORS_MANAGE`, or a department head | `{ items: [ { orgUnitId, code, name, vendorCount, canManage } ] }`. A head sees only their departments |
| `GET /vendor-groups/departments/:orgUnitId` | same | `{ department: { orgUnitId, name }, vendors: [ { vendorId, code, name, accreditationText, licenceText, eligible, reasonText, addedText } ], canManage, history: [ { action: "ADDED"\|"REMOVED", vendorName, by: displayName, atText, reason } ] }` |
| `GET /vendor-groups/departments/:orgUnitId/available?q=` | same | Active vendors not in the group: `{ items: [ { vendorId, code, name, eligible, reasonText } ] }` |
| `PUT /vendor-groups/departments/:orgUnitId` | same | `{ add: [vendorId], remove: [vendorId], reason }` → as GET. 422 `GROUP_INVALID` (`REASON_REQUIRED`, `VENDOR_NOT_FOUND`, `ALREADY_IN_GROUP`, `NOT_IN_GROUP`, `NOT_A_DEPARTMENT`); 403 `NOT_ALLOWED` |

**The request's vendors:**

| Route | Who | Purpose |
| :--- | :--- | :--- |
| `GET /requisition/requests/:id/vendors` | requester, and anyone who can view the request | `{ department: { orgUnitId, name } \| null, chosen: [ { vendorId, code, name, eligible, reasonText } ], available: [ … ], unavailable: [ { vendorId, name, reasonText } ], maxVendors, singleSourceReason, routeUsesVendors: true\|false\|null, editable, emptyText }`. `routeUsesVendors` is null until a route is chosen |
| `PUT /requisition/requests/:id/vendors` | requester, while DRAFT or SENT_BACK | `{ vendorIds: [ ], singleSourceReason? }` → as GET. 422 `VENDORS_INVALID` with `details.errors[ { vendorId?, code, message } ]`: `NOT_IN_GROUP`, `NOT_ELIGIBLE`, `TOO_MANY`, `SINGLE_SOURCE_REASON_REQUIRED`; 409 `NOT_EDITABLE`. An empty list is allowed (V6) |

**Changed routes:**
- **Submit:** for routes X, I, L and E, no vendors gives the existing submit error shape with field `vendors`: "Pick at least one vendor in step 1." Vendors that are no longer eligible give "Vendor X can't be picked any more: …".
- **The request detail and the approval card** add `vendors: { names: [ ], singleSourceReason, ignoredText }`.
- **`POST /sourcing/cases/:id/invitations`** (now used by "Add vendors") accepts only vendors in the request's department group: 422 `NOT_IN_GROUP`.
- **New `GET /requisition/requests/:id/sourcing`:**
  ```
  { lines: [ { lineId, lineNo, designation, positions, caseId, stage, stageText, deadlineText,
               vendors: [ { invitationId, vendorName, replyText, batchNo, cvText, lastActivityText } ],
               skipped: [ { vendorName, reasonText } ], cvCount,
               actions: { canExtend, canAddVendors, canNewBatch, canClose } } ] }
  ```
  The other tab actions reuse the existing sourcing case routes by `caseId`.

---

## 7. Rules for the approval hook (V8)

In the same transaction as today (positions and cases):
1. Read the request's vendors.
2. For each line:
   - Insert the case with status `COLLECTING`, `first_invited_at = now` and `single_source_reason`.
   - For each vendor that is eligible now (V4), insert an invitation:
     - `batch_no` 1, `status` INVITED;
     - `invited_by` = the requester;
     - `window_days` and `cv_limit` from the sourcing settings;
     - the deadline by the existing working-day maths.
   - Insert one `INVITED` event per vendor, and a `VENDOR_SKIPPED` event per skipped vendor, with the reason.
   - If no vendor is eligible: status `TO_INVITE`, and the requester is told: "No vendor could be invited for {requestNo}: {reasons}. Add vendors on the request."
3. Notify:
   - each invited vendor's users, as the invite action does today (in-app, and email when configured);
   - the requester: "{requestNo} was sent to 3 vendors." (instead of "Pick vendors").
4. A route that doesn't use vendors opens no case (as today), whatever the list.

A failure rolls the approval back, as any hook failure does.

---

## 8. Tests

**Back end:**

| ID | What |
| :--- | :--- |
| R10-1 | Group: an admin adds 3 vendors to a department with a reason, then removes 1; history shows both. A department head manages their own department and gets 403 on another. A section head gets 403. A direct write to the table is refused |
| R10-2 | Step 1: a section head under that department sees the group; a not-eligible vendor (licence expired) is in `unavailable` with its reason; picking it gives `NOT_ELIGIBLE`; a vendor outside the group gives `NOT_IN_GROUP`; 11 vendors give `TOO_MANY`; one vendor without a reason gives `SINGLE_SOURCE_REASON_REQUIRED`; editing after submit gives `NOT_EDITABLE`, and after a send-back it works |
| R10-3 | Submit: route X with no vendors is refused with field `vendors`; route F with vendors is accepted, and the detail shows `ignoredText` |
| R10-4 | Final approval of a two-line route X request with 3 vendors (1 whose licence expired since step 1): 2 cases COLLECTING, 2 invitations each, 1 VENDOR_SKIPPED event per case, vendor users notified, requester told "sent to 2 vendors" and about the skip. With all vendors expired: cases TO_INVITE and the requester told. The approval rolls back if an insert fails |
| R10-5 | Add vendors from the tab: a vendor from the group is invited in batch 1 with the case's deadline rules; a vendor outside the group gives `NOT_IN_GROUP` |
| R10-6 | `GET …/sourcing` for a two-line request: both lines, reply texts, skipped vendors, actions per role; no vendor name next to CVs for the requester |

**UI:**
- **F10-1:** Department vendors screen: add with a reason, remove, history.
- **F10-2:** Step 1 panel: pick 2 vendors, the counter, the "Can't be picked" list, the single-source field.
- **F10-3:** Review shows the vendors; route F shows the ignored sentence; the approver sees the vendors read-only.
- **F10-4:** Request page tab: the line picker, vendor rows, extend, add vendors, the ranked CV list; the old sourcing link redirects; the Sourcing menu entries are gone.
- **F10-X:** axe and 390 px on the three screens.

---

## 9. Open items

1. ~~Department type code~~: settled by A1.
2. ~~Procurement role code~~: `PROCUREMENT` (RV0).
3. **Message to vendors.** No custom message at step 1. The brief template still goes with every invitation. Say if section heads should be able to add a note.
4. **Window and CV limit per request.** These use the sourcing defaults. Say if section heads should change them in step 1.