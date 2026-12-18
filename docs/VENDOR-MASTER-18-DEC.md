# Vendors: the vendor master, documents and portal logins (18 Dec 2026)

**Status:** agreed on 18 Dec 2026 (section 0). **SQL:** `vendor-master-01.sql` (run after VM0). **Prompts:** `VENDOR-MASTER-PROMPTS.md`. **Runbook:** `RUNBOOK-18-DEC-VENDORS.md`.

**Builds on:**
- `VENDOR-PORTAL-SPEC.md` and `VENDOR-PORTAL-REDESIGN.md` (26 Nov): the vendor portal, company documents, vendor users. Its rules stay unless this spec changes them.
- `REQUISITION-FLOW-REVISION-10.md`: department vendor groups, and who can be picked in step 1 (V4).
- `IA-CONSOLIDATION-16-DEC.md`: the Vendors module and its tabs. This spec brings back the rows "Hidden until real" for `/app/vendors/new` and `/app/vendors/[vendorId]`.

---

## 0. Decisions (18 Dec 2026)

| # | Decision |
| :--- | :--- |
| M1 | **Procurement and system administrators** create and edit vendors (new permission `VENDOR_MANAGE`). Procurement, HR, Finance and administrators can view them (`VENDOR_VIEW`) |
| M2 | **Accreditation is automatic.** A vendor is accredited while every active, mandatory company document has an accepted version that hasn't expired. When one is missing, rejected without an earlier valid version, or expires, the vendor is no longer accredited. Nobody sets it by hand |
| M3 | **The trade licence number and expiry come from the accepted trade licence document.** Procurement can type them only until the first licence document is accepted; after that they are read-only and follow each newly accepted licence |
| M4 | **DIEZ creates every vendor and invites its users.** No self-registration for now (a later option). A vendor can have several users. The vendor administrator can still add, remove and promote colleagues in the portal (26 Nov decision 6) |
| M5 | DIEZ can **upload a company document for a vendor** (for example from a paper copy). It is reviewed like any upload |
| M6 | Every change to a vendor is kept: who, when, which field, old and new value, and why |
| M7 | **Two equal ways to add a vendor user** (18 Dec): DIEZ either **sends an invitation** by email (the person sets their own password), or **adds the user itself** with a temporary password that DIEZ shares; the person must change it at their first sign-in (R6a). The vendor administrator in the portal adds colleagues by invitation, as today

---

## 1. What exists and what's missing

| Part | Today | This spec |
| :--- | :--- | :--- |
| Vendor master (`vendor.tbl_Vendors`, 31 vendors) | Real; no DIEZ screen writes it; no who/when; all 31 without a licence date | Directory, New vendor, the vendor record (section 4); who/when and history (file 01) |
| Company documents (`vendor.tbl_Vendor_Document`, requirements in `masters.tbl_Vendor_Document_Requirement`) | Real: vendors upload in the portal, DIEZ reviews in Vendors › Documents to review | The same documents on each vendor's record, with upload for the vendor (M5) |
| Accreditation | A free text value, set by nobody | Automatic (M2) |
| Vendor portal: Home, Tenders, Send a CV, Company, Documents, Users, Preferences, Help | Real (IA0) | Company shows the accreditation in words and what's missing (4.4) |
| Vendor users | 4 VENDOR logins, **no VENDOR_ADMIN**, so no vendor can manage its users | Users on the vendor record; VM0 lists the 4 so Procurement can make each vendor's administrator |
| Department vendor groups | Real (revision 10) | Shown on the vendor record |
| Old directory (`/app/vendors` list, new, record) | Browser-only demo, hidden in IA5 | Replaced by real pages |

---

## 2. Data (`vendor-master-01.sql`)

- `vendor.tbl_Vendors` gets: `created_at`, `created_by`, `updated_at`, `updated_by`, `contact_person`, `address`, `licence_source` (MANUAL or DOCUMENT), `accreditation_changed_at`, `accreditation_reason` (written by the system, in words), `deactivated_reason`.
- `accreditation_status` is limited to PENDING (waiting for documents), APPROVED (accredited) and SUSPENDED (was accredited, now isn't). Other values found are listed and set to PENDING; the first recompute settles them.
- New `vendor.tbl_Vendor_History`, append-only: one row per changed field, with a `batch_id` per save.
- Permissions `VENDOR_VIEW` and `VENDOR_MANAGE`, granted as M1.

The vendor's code stays unique and can't change after creation.

---

## 3. Rules

**R1 Create (VENDOR_MANAGE).**
- Required: name; code (suggested as the next free `V` + 4 digits, editable before saving); contact email.
- Optional: contact person, phone, address, TRN (15 digits), Oracle supplier number, the DIEZ contact (an internal user), and the trade licence number and expiry (MANUAL, M3).
- A new vendor starts **PENDING**, active. One history batch records the creation.
- Optionally add the first vendor administrator in the same step, by invitation (R6) or with a temporary password (R6a).

**R2 Edit (VENDOR_MANAGE).** Every save needs a reason (3 to 400 characters) and `rowVersion` (409 `VENDOR_CHANGED` if someone saved first). Each changed field writes one history row. Code, accreditation and the licence fields under DOCUMENT are refused (422 with the field).

**R3 Licence from the document (M3).**
- The licence requirement is the company requirement VM0 names (its code goes in one constant).
- When a version of it is **accepted**: if the vendor's licence is MANUAL, or the accepted expiry is later than the stored one, the vendor's `trade_license_no` (when the document has a number) and `trade_license_expiry` take the document's values, and `licence_source` becomes DOCUMENT. A history row records it, with the reviewer as `changed_by` and the reason "Trade licence document accepted".
- A rejected or pending version changes nothing.

**R4 Accreditation (M2).**
- **Accredited (APPROVED)** when the vendor is active and, for every active mandatory COMPANY requirement, there is an ACCEPTED version whose expiry is empty or on or after today (Dubai).
- **Otherwise** it is PENDING, if the vendor was never accredited, or SUSPENDED, if it was.
- `accreditation_reason` lists what's missing, in words: "Missing: VAT certificate. Expired: trade licence (3 Jan 2027)."
- **Recomputed** when a document is uploaded, accepted or rejected, when a requirement is added, changed or switched off, when the vendor is deactivated or reactivated, and daily at 06:00 Dubai (the existing document expiry job).
- Each change of status writes a history row (`changed_by` null, the system) and `accreditation_changed_at`, and notifies the vendor's administrators and the DIEZ contact.
- **Requirement settings:** before saving a new mandatory requirement or making one mandatory, the settings screen shows "n accredited vendors would lose accreditation until they upload it", from a preview endpoint.

**R5 Upload for a vendor (M5, VENDOR_MANAGE).** The same upload as the portal's: same file checks, storage and encryption, and version numbering. `uploaded_by` is the DIEZ user, and an event `UPLOADED_BY_DIEZ` (or the existing upload event with that note) is written. It is then reviewed as usual by `VENDOR_DOCUMENT_REVIEW`; the vendor sees it in their Company documents.

**R6 Users (VENDOR_MANAGE from the vendor record; VENDOR_ADMIN for their own vendor in the portal, as today).**
- **Invite:** name, email (unique across all users: 409 `EMAIL_IN_USE`, the same answer whoever has it), administrator yes or no. It goes through the existing user creation and set-password invitation: `UserType` VENDOR, the vendor's id, roles VENDOR (and VENDOR_ADMIN). The invitation goes through VendorMailer; with no sender, `EMAIL_SKIPPED_NO_SENDER` is recorded and the existing admin activation finishes it. A set-password link is never logged, returned or shown.
- **Other actions:** resend invitation, make administrator, remove administrator, deactivate (ends sessions and open invitations), reactivate, unlock. 409 `LAST_ADMIN` while the vendor is active; 409 `CANNOT_CHANGE_SELF` in the portal.
- **Status in words:** Invited, Active, Locked, Inactive. Last sign-in.
- An active vendor with no active administrator shows a warning on its record and in the directory.

**R6a Adding a user directly, with a temporary password (M7, VENDOR_MANAGE).**
- **Where:** "Add user" on the vendor's Users tab, and the first administrator on New vendor, offer two options side by side: **Send an invitation** (R6) or **Add the user myself**.
- **Add the user myself:** name, email (unique, as R6), administrator yes or no, and a temporary password typed twice. It must meet the password policy in Security settings; the screen shows the policy and checks it as it is typed.
- **Saving:**
  - The account is created through the existing user service: VENDOR, its vendor, VENDOR and optionally VENDOR_ADMIN.
  - The password is stored only as the existing credential hash, with `must_change_password = 1`. No invitation is sent.
  - The screen confirms: "Account created. Share the temporary password with <displayName> yourself. They must change it when they first sign in."
- **First sign-in:** with the temporary password, the person goes straight to a "Choose your password" page. Every other page and API answers 403 `PASSWORD_CHANGE_REQUIRED` until they change it. After that, `must_change_password` is 0 and they use the portal as usual.
- **Expiry:** a temporary password not changed within 72 hours stops working ("Your temporary password has expired. Ask DIEZ for a new one."), measured from `password_changed_at`.
- **Set a new temporary password** (VENDOR_MANAGE): for any user of the vendor (for example someone who forgot their password and has no email access). Same rules; it ends the user's sessions and cancels open invitations.
- **Never:**
  - the temporary password is never shown again after saving;
  - never logged or returned by any route (the request body of these routes is excluded from request logging);
  - never written in history, reports, notifications or email.
- **What is recorded:** a history row "User added with a temporary password by <displayName>" (or "New temporary password set by …"), without the password. The user's status shows "Must change password" until they do.

**R7 Deactivate and reactivate (VENDOR_MANAGE, reason required).**
- **Deactivate:** the vendor can't be picked or invited, all its users' sessions end and their sign-in is refused, open sourcing invitations stay as they are (Procurement closes them on the request), and accreditation recomputes. Before confirming, the screen shows what is open: "3 open invitations, 5 CVs in review".
- **Reactivate:** users can sign in again, and accreditation recomputes.

**R8 Who can be picked in step 1** stays as revision 10 V4 (active, accreditation APPROVED, licence valid until the expected deadline). R3 and R4 now feed it.

**R9 What a vendor sees:** Company profile, read-only, with their accreditation in words: "Accredited" or "Not accredited yet: upload your VAT certificate". To change details they ask DIEZ (Help has the contact). A self-service change request is a later option.

---

## 4. Screens

### 4.1 Vendors module (`/app/vendors`)
Tabs: **Vendors** (`VENDOR_VIEW`), **Documents to review** (`VENDOR_DOCUMENT_REVIEW`), **Department groups** (as today).

**Vendors tab:**
- Search (name, code, licence number).
- Filters: accreditation, active, licence expiring within 60 days, no administrator.
- Columns: name and code, accreditation in words, licence expiry (with "Expires in 20 days"), documents (for example "5 of 6 accepted"), portal users, departments.
- "New vendor" for `VENDOR_MANAGE`.

### 4.2 New vendor (`/app/vendors/new`)
One page:
- Details (R1).
- "First vendor administrator" (optional): name and email, and two options side by side: "Send an invitation" or "Add the user myself" with a temporary password (R6a).
- "Create vendor". Then the record opens on its Documents tab, showing what the vendor must upload.

### 4.3 Vendor record (`/app/vendors/[vendorId]`)
- **Header:** name, code, accreditation in words with `accreditation_reason`, active state, and the actions for `VENDOR_MANAGE` (Edit, Deactivate or Reactivate).
- **Details:** fields; Edit opens a panel with the reason box (R2); licence fields read-only with "From the accepted trade licence" under DOCUMENT.
- **Documents:** one row per company requirement:
  - its status: Missing, Waiting for review, Accepted until …, Rejected (reason), Expired, Expires in n days;
  - versions, and Open file;
  - "Upload for the vendor" (`VENDOR_MANAGE`, R5);
  - Accept and Reject (`VENDOR_DOCUMENT_REVIEW`; the review page's component).
- **Users:** "Add user" with the two options (R6, R6a), and per user: Resend invitation, Set a new temporary password, Make or remove administrator, Deactivate, Reactivate, Unlock. Status: Invited, Must change password, Active, Locked, Inactive.
- **Departments:** the department groups the vendor is in; add or remove with a reason for holders of `DEPARTMENT_VENDORS_MANAGE`, through the group service.
- **History:** the history rows, newest first: who (displayName), when, what changed, why. Accreditation changes say "System".

### 4.4 Vendor portal
Company profile adds the accreditation line (R9). Users stays as built (VENDOR_ADMIN). Nothing else changes.

### 4.5 Administration › Users
The Vendor filter stays as a list across vendors. Adding a vendor user happens on the vendor record (one place); the list links there.

---

## 5. API (base paths as the existing vendor modules; VM0 confirms)

| Route | Who | Purpose |
| :--- | :--- | :--- |
| `GET /vendors?q=&accreditation=&active=&licenceExpiring=&noAdmin=&page=` | VENDOR_VIEW | The directory (4.1) |
| `GET /vendors/next-code` | VENDOR_MANAGE | The suggested code |
| `POST /vendors` | VENDOR_MANAGE | R1; optional `firstAdmin { displayName, email }`. 422 `VENDOR_INVALID` (`details.errors`), 409 `CODE_IN_USE` |
| `GET /vendors/:id` | VENDOR_VIEW | Header, details, `canManage`, `rowVersion` |
| `PUT /vendors/:id` | VENDOR_MANAGE | R2 |
| `POST /vendors/:id/deactivate`, `/reactivate` | VENDOR_MANAGE | R7, `{ reason }`; GET `/vendors/:id/open-work` for the confirmation |
| `GET /vendors/:id/documents` | VENDOR_VIEW | One row per company requirement, with versions |
| `POST /vendors/:id/documents/:requirementId` | VENDOR_MANAGE | R5 (multipart) |
| `GET /vendors/:id/users`, `POST /vendors/:id/users`, `PUT /vendors/:id/users/:userId`, `POST /vendors/:id/users/:userId/resend` | VENDOR_VIEW (read), VENDOR_MANAGE (write) | R6 |
| `POST /vendors/:id/users/:userId/temporary-password` | VENDOR_MANAGE | R6a: `{ password }` → 204. `POST /vendors` (first admin) and `POST /vendors/:id/users` take `method: "INVITE" \| "TEMPORARY_PASSWORD"`, and `password` with the second. 422 `PASSWORD_POLICY` (the failed rules in words) |
| Sign-in | — | With `must_change_password`: the session is limited to the change-password page; other routes 403 `PASSWORD_CHANGE_REQUIRED`; expired after 72 hours: 401 `TEMPORARY_PASSWORD_EXPIRED` |
| `GET /vendors/:id/history` | VENDOR_VIEW | M6 |
| `GET /vendor-compliance/requirements/:id/impact` | VENDOR_DOCUMENT_REQUIREMENTS_MANAGE | R4's preview |

Accept, reject and file reads reuse the existing review routes.

---

## 6. Tests

| ID | What |
| :--- | :--- |
| VM-1 | Create with and without a first admin; code clash; a reason-less edit refused; history rows per field |
| VM-2 | Licence: typed while MANUAL; a licence document accepted → number and expiry copied, DOCUMENT, typing refused; a later document with an earlier expiry changes nothing |
| VM-3 | Accreditation: all mandatory documents accepted → APPROVED with a history row and a notification; one expires (injected clock) → SUSPENDED with the reason; a new mandatory requirement → its preview count, then SUSPENDED |
| VM-4 | Upload for a vendor, then accept: same storage as a portal upload; the vendor sees it |
| VM-5 | Users: invite (no link in logs or responses), resend, make admin, LAST_ADMIN, deactivate ends sessions, unlock |
| VM-5a | Temporary password: a user added with one signs in, gets only the change page (403 PASSWORD_CHANGE_REQUIRED elsewhere), changes it and uses the portal; policy refused in words; expired after 72 hours (injected clock); a new temporary password ends sessions and cancels invitations; no password in logs, responses, history, reports or notifications (scan) |
| VM-6 | Deactivate: sign-in refused for its users, not pickable in step 1, open-work counts; reactivate |
| VM-7 | Access: a user without VENDOR_VIEW gets 403; HR can view but not edit; a vendor user can't call any `/vendors` route |
| VM-E2E | The whole path (section 7, VMX) |

---

## 7. The end-to-end proof (VMX)

All with ZZ_E2E data, removed after the run:
1. Procurement creates a vendor and invites its administrator.
2. The administrator sets a password through the real invitation, signs in to the portal and adds a colleague. A second vendor user is added by DIEZ with a temporary password, signs in, changes it and sees the portal (R6a).
3. The colleague uploads the company documents.
4. DIEZ accepts them: the vendor becomes accredited, and its licence date comes from the document.
5. A department head adds it to the department group.
6. A section head picks it in step 1 and submits; the request is approved.
7. The vendor sees the tender and sends a CV.

Each step is checked over HTTP, and in the browser for steps 1, 2, 4 and 7.

---

## 8. Later (not in this series)

- Vendor self-registration with Procurement approval (M4).
- A vendor asking to change their own details from the portal.
- Service charges per grade (`vendor.tbl_Vendor_Service_Charges`) on the vendor record.
- Four-eyes on documents DIEZ uploads (the uploader can't accept their own upload).