# Sourcing phase 1: invite vendors and collect CVs (spec, 21 Nov 2026)

Status: **ready to build** (revised 21 Nov after the SC0 audit; changes listed in section 11). Back end by Antigravity (prompts SC0 to SC5), front end by Codex (prompts SU1 to SU5). Both code against the **API contract in section 8**, which is frozen: a change is made here first, then in both prompt series.

Built on `PROCUREMENT-PHASE-1-PLAN.md`. Its recommendations O1 to O16 are adopted, with DIEZ's answers of 21 Nov (section 0). Design canvas: "Sourcing Phase 1 Screens" (https://claude.ai/artifact/RwKbcMoJPNwb8uNFKowgQ6). SQL: `sourcing-01-phase-1.sql`.

In the product the module is called **Sourcing**: the work of finding candidates through vendors. "Procurement" stays the name of the role and of the later commercial work (quotes, PR, LPO) in phase 2.

---

## 0. Decisions in force

| # | Decision |
| :--- | :--- |
| 1 | Phase 1 = invite vendors from the vendor master, vendors accept or decline, vendors upload CVs, the requester follows progress, a manager overview. **No** prices, budget checks, Oracle, rate contracts, interviews or selection |
| 2 | Routes X Seasonal, I Interim, L Limited Term and E Expert only |
| 3 | A sourcing case opens when the requisition gets its final approval, and the requester is notified |
| 4 | The existing role **Procurement Team** (`PROCUREMENT`, found by SC0) holds the sourcing permissions. DIEZ assigns it to requesters. The case owner is the requester; a holder of `SOURCING_REASSIGN` can reassign it to another Procurement holder |
| 5 | Invitation per **requisition line** (one role, N positions) |
| 6 | Vendor can be invited only when active, accreditation `APPROVED`, and trade licence valid on the deadline date. A warning appears when the licence expires within the warning days |
| 7 | Email and mobile of a candidate are stored **only as keyed hashes** (HMAC-SHA256), never in plain text |
| 8 | Vendor email: built but **off until configured**. Channel, sender address and on/off are settings with no value now. In-app notices always work |
| 9 | CV retention: configurable days per case (withdrawn, duplicate, closed case); empty = keep |
| 10 | Vendor brief: a configurable template with placeholders; a default is seeded, since DIEZ has none today |
| 11 | Dev data: realistic vendors and vendor users are seeded (section 10); internal people are the existing dev personas, unchanged except for roles. New names are invented, new addresses use the reserved domain `diez-dev.test`, and nothing is sent outside |

---

## 1. Who does what

| Actor | Permission(s) | Can |
| :--- | :--- | :--- |
| Requester with the Procurement role (the owner) | `SOURCING_MANAGE_OWN` | See and run their own cases: invite, extend, ask for another batch, close |
| Procurement role (anyone holding it) | `SOURCING_MANAGE_OWN`, `SOURCING_VIEW_ALL`, `SOURCING_REASSIGN` | Also see every case and the overview, and reassign. One role for now, as asked; it can be split later |
| HR | `SOURCING_CV_VIEW` | Open CV files and the candidate fields, with **no vendor shown** |
| Administrator | all of the above + `SOURCING_SETTINGS_MANAGE` | Settings; the only role that sees vendor and CV together |
| Vendor user | `VENDOR_SOURCING_RESPOND`, granted to the existing `VENDOR` role | Only invitations of **their own vendor** (the `vendor_id` of their own user record, see 8.2): read the brief, accept or decline, upload, withdraw or replace, see their own CVs |

**Masking rule M1.** No screen and no API response shows a CV (its file, name or fields) together with the vendor that sent it, except to a user holding both `SOURCING_VIEW_ALL` and `SOURCING_CV_VIEW` (administrator).
- Counts per vendor ("3 CVs from Sandstone") are allowed for case owners and Procurement.
- Candidate references (`C-0007`) are allowed for everyone internal.

**Masking rule M2.** A vendor never sees anything about other vendors, the budget, the cost estimate, the funding, the approvers, internal notes, or the requester's name.

---

## 2. Lifecycle

### 2.1 Case
| Status | When | Next |
| :--- | :--- | :--- |
| `TO_INVITE` | Opened at final approval | `COLLECTING` on the first invitation; `CANCELLED` |
| `COLLECTING` | At least one invitation is open (`INVITED` or `ACCEPTED` before its deadline) | `CVS_RECEIVED` when no invitation is open and at least one active CV exists; `CLOSED_NO_CVS` when no invitation is open and there are no active CVs; `CANCELLED` |
| `CVS_RECEIVED` | Collection over, CVs waiting for phase 2 | Back to `COLLECTING` if the owner invites more vendors or asks for another batch; phase 2 takes over |
| `CLOSED_NO_CVS` | Collection over, no CVs | Back to `COLLECTING` the same way |
| `CANCELLED` | The requisition was cancelled or withdrawn after approval, or the owner cancelled the case with a reason | End. Open invitations become `WITHDRAWN_BY_DIEZ`; vendors are told |

**Close collection** (by the owner) sets every open invitation to `CLOSED`. The case then moves to `CVS_RECEIVED` or `CLOSED_NO_CVS` as above.

### 2.2 Invitation (one vendor, one batch, one case)
| Status | Meaning |
| :--- | :--- |
| `INVITED` | Sent, no answer yet |
| `ACCEPTED` | Vendor said yes, or uploaded a first CV (an upload counts as accepting) |
| `DECLINED` | Vendor said no, with a reason |
| `CLOSED` | Deadline passed or the owner closed collection, after an answer |
| `EXPIRED` | Deadline passed with no answer and no CV |
| `WITHDRAWN_BY_DIEZ` | Case cancelled |

Open = `INVITED` or `ACCEPTED`, with `now < deadline_at`.

### 2.3 Candidate (one CV)
| Status | Meaning |
| :--- | :--- |
| `SUBMITTED` | Active, counts toward the batch limit |
| `WITHDRAWN` | Vendor withdrew it before the deadline; frees its place |
| `REPLACED` | Vendor replaced it with a new CV (the new row points back); frees nothing, the new one takes the place |

Duplicate flags are separate from status: `duplicate_of_candidate_id` and `duplicate_basis` (`FILE`, `EMAIL`, `MOBILE`, `NAME_NATIONALITY`). Phase 2 statuses (screening, shortlist) are added by the selection engine later.

---

## 3. Rules

### 3.1 Opening a case
- **R1** In the requisition adapter's completion hook (final approval), **in the same transaction** that creates the positions: for each line of a requisition whose route is X, I, L or E, insert one case. The owner is the requester. Insert a `CASE_OPENED` event and an in-app notification to the owner: title "Pick vendors for {requestNo}", body "{designation}, {n} positions. Invite vendors to start collecting CVs.", link `/app/sourcing/{caseId}`. A failure rolls back the approval, as with any adapter hook.
- **R2** Idempotent: a line with a case gets no second case (unique key on line).
- **R3** If the owner does not hold `SOURCING_MANAGE_OWN`, the case still opens. It carries `ownerCanAct: false`; the overview shows "Owner doesn't have the Procurement role"; every Procurement holder gets one in-app notice.
- **R4** When the requisition is later cancelled or withdrawn after approval, the case is cancelled (2.1). **No such path exists today** (SC0: the engine refuses to withdraw a completed instance). Phase 1 builds the service method `cancelForRequisition(requisitionId, reason)` and the owner's own Cancel action; the requisition side calls the method when a post-approval cancel is built.

### 3.2 Eligible vendors
- **R5** Eligible = `is_active = 1`, `accreditation_status = 'APPROVED'`, `trade_license_expiry` not null and ≥ the deadline date, and not already invited in the current batch.
- Every other active vendor is returned in "Can't be invited" with one reason in words: "Not accredited (status Pending)", "Trade licence expired 3 Oct 2026", "No trade licence expiry on record", "Already invited".
- Inactive vendors are not returned.
- **R6** Warning when the licence expires within `licence_warning_days` of the deadline: "Trade licence expires 12 Dec 2026".
- **R7** Information only, never a rule: "Has 2026 rates" when `vendor.tbl_Vendor_Service_Charges` has active rows for the current fiscal year; past invitations count and answered share.

### 3.3 Inviting
- **R8** Between 1 and `max_vendors_per_case` vendors per case in total across batches. Counted as distinct vendors with any invitation not `WITHDRAWN_BY_DIEZ`.
- **R9** If the case will have exactly one invited vendor after this call, `singleSourceReason` (10 to 300 characters) is required: `422 SINGLE_SOURCE_REASON_REQUIRED`.
- **R10** Window in working days: `windowDays` between `window_min_days` and `window_max_days`, default `window_default_days`. Working days are Monday to Friday. Holidays come in phase 2.
  - The deadline is 23:59:59 Asia/Dubai on the N-th working day after the invite day. The invite day itself is not counted.
  - It is stored in UTC.
  - Example: invited Thursday 20 Nov, 5 days → Thursday 27 Nov 23:59:59 Dubai.
- **R11** `cvLimit` between 1 and `cv_limit_max`, default `cv_limit_default`.
- **R12** The optional message is at most 1,000 characters and is shown to the vendor under the brief.
- **R13** One transaction:
  - Insert the invitations (batch 1, or the vendor's next batch number when it is a new batch).
  - Set the case to `COLLECTING`.
  - Record the events.
  - Send an in-app notification to every active user of each vendor: "New requirement from DIEZ: {designation}, CVs by {deadline date}".
  - Email goes through a small `VendorMailer` interface. **No mail sender exists in OMS today** (SC0), so phase 1 ships only the `none` implementation: every email is recorded as `EMAIL_SKIPPED_NOT_CONFIGURED` (settings off or empty) or `EMAIL_SKIPPED_NO_SENDER` (settings on, but no sender for that channel). A real sender (SMTP or Microsoft Graph) is added behind the same interface when the channel is decided; nothing else changes then.
  - Emails carry no candidate data and no budget: only the requisition number, the role, the deadline and a link to the portal.
- **R14** Inviting more vendors to a case in `COLLECTING`, `CVS_RECEIVED` or `CLOSED_NO_CVS` is allowed. Each new invitation has its own deadline from its own invite day.

### 3.4 Another batch
- **R15** The owner asks chosen vendors (who were invited before, not `DECLINED` in their last batch unless chosen explicitly, never `WITHDRAWN_BY_DIEZ`) for another batch.
  - Each gets a new invitation row with `batch_no + 1`, its own window and limit, and status `INVITED`.
  - Their earlier invitation, if still open, is closed first.
  - The case moves to `COLLECTING`.

### 3.5 Extending
- **R16** The owner extends one invitation or all open ones.
  - The new deadline is a working-day count from the current deadline.
  - The total from the invitation's invite day must stay ≤ `extension_max_days` working days (`422 EXTENSION_TOO_LONG` with the latest allowed date).
  - Extending an `EXPIRED` or `CLOSED` invitation of the current batch reopens it (`INVITED` or `ACCEPTED` as before).
  - A reason is required (3 to 300). The vendor is notified.

### 3.6 Deadlines and reminders (one scheduled job, every 15 minutes, idempotent)
- **R17** For each open invitation past its deadline:
  - `INVITED` with no CVs becomes `EXPIRED`.
  - Otherwise it becomes `CLOSED`.
  - Then the case status is recomputed (2.1) and the owner is notified once per case per run: "Collection ended for {requestNo}: {n} CVs from {m} vendors".
- **R18** Reminders, for each hours value in `reminder_hours` (default 48 and 24):
  - Who gets one: an open invitation whose deadline is within that many hours, whose batch has 0 active CVs from that vendor, and where no reminder for that value was sent yet.
  - What is sent: an in-app notice (and an email when enabled) "Reminder: CVs for {designation} are due {deadline}", plus an event `REMINDER_SENT` with the hours value.
- **R19** The job takes an application lock so two instances never run together, and logs counts only.

### 3.7 Vendor answers and uploads
- **R20** Accept: `INVITED` → `ACCEPTED`. Decline needs a reason code (`NO_SUITABLE_CANDIDATES`, `RATE_NOT_VIABLE`, `NO_CAPACITY`, `OTHER`) and text (required for OTHER, 3 to 300). Decline only while open and with 0 active CVs in that batch; `409 CANNOT_DECLINE_WITH_CVS`.
- **R21** Upload is allowed only while the invitation is open (`409 WINDOW_CLOSED`) and while active CVs in the batch < `cv_limit` (`409 CV_LIMIT_REACHED`). The first upload sets `ACCEPTED`.
- **R22** Upload fields:
  - Required: file, full name (2 to 200), nationality (ISO 3166-1 alpha-3; no country master exists, so the sourcing module carries a static list of codes and English names, `countries.ts`, from the ISO standard), email, mobile (E.164 after normalising; UAE local numbers "05x…" become +9715x…).
  - Optional: country of residence (alpha-3), years of experience (0 to 60), notice period in days (0 to 365), earliest start date (today or later).
  - File: types in `cv_file_types` (default PDF, DOCX), size ≤ `cv_max_size_mb`. Content type and magic bytes are both checked (PDF starts `%PDF-`; DOCX is a zip holding `word/document.xml`; the existing employee check covers PDF only, so DOCX detection is new); macros or encryption are refused (`422 FILE_REJECTED` with the reason).
  - Storage: through the entity-agnostic `FileStorage` layer with the same AES-256-GCM envelope encryption as employee documents (key id, algorithm and plain size go in the file row). Provider names are stored in upper case (`LOCAL`, `SFTP`, `FTPS`).
- **R23** Hashes: email lower-cased and trimmed; mobile in E.164. Each is HMAC-SHA256 with the key from environment variable `SOURCING_HASH_KEY` (64 hex characters; the service refuses to start without it). File hash: SHA-256 of the bytes. Plain email and mobile are never stored or logged.
- **R24** Duplicates, checked inside the upload transaction against active CVs (`SUBMITTED`) of the **same case**:
  - The same vendor, with the file, email or mobile matching → `409 DUPLICATE_IN_YOUR_SUBMISSIONS` ("This candidate is already in your submissions for this role."). Nothing is stored.
  - Another vendor, with the file, email or mobile matching → stored, with `duplicate_of_candidate_id` = the earliest match and its basis.
  - The same normalised name and the same nationality, from any vendor, with no hard match → stored with basis `NAME_NATIONALITY` (a possible duplicate).
  - Name normalising: lower case, accents removed, every character other than a–z or Arabic letters removed, tokens sorted, joined with one space.
  - The vendor is never told about a cross-vendor match.
- **R25** Withdraw, before the deadline only: `SUBMITTED` → `WITHDRAWN`. The place in the batch is freed, and any duplicate pointers to it move to the next earliest match.
- **R26** Replace, before the deadline only: insert a new candidate with the new file and fields (same checks, excluding the one being replaced) and set the old one to `REPLACED` with `replaced_by_candidate_id`. One transaction.
- **R27** A candidate reference `C-0001` … is assigned per case at insert (sequence per case), and kept across replace (the new row gets a new reference; the old shows "replaced by C-0009").

### 3.8 Retention (scheduled job, daily)
- **R28** If `retention_days_withdrawn` is set, delete the file and blank the name of withdrawn and replaced CVs older than that. The same applies to `retention_days_duplicate` for CVs flagged with a hard duplicate, and to `retention_days_closed_case` for every CV of a case that has been in `CLOSED_NO_CVS` or `CANCELLED` for that many days.
- Each run logs counts. The rows stay, with `purged_at`, for the event history. Empty settings mean keep.
- The first run on any setting change is a dry run that writes counts only, until `retention_enabled` is true.

### 3.9 Reassign
- **R29** Reassign to an active user holding `SOURCING_MANAGE_OWN`; reason 3 to 300; both old and new owner are notified; event `OWNER_CHANGED`.

---

## 4. Settings (sourcing registry, same pattern as requisition settings)

| Group | Key | Label | Type | Default | Allowed |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Window | window_default_days | Working days vendors get, by default | integer, days | 5 | 1 to 15 |
| Window | window_min_days | Shortest window | integer, days | 1 | 1 to 15 |
| Window | window_max_days | Longest window | integer, days | 15 | 1 to 30 |
| Window | extension_max_days | Latest deadline, counted from the invite day | integer, days | 15 | 1 to 30 |
| CVs | cv_limit_default | CVs per vendor in one batch, by default | integer | 10 | 1 to 50 |
| CVs | cv_limit_max | Most CVs per vendor in one batch | integer | 10 | 1 to 50 |
| CVs | cv_file_types | File types vendors can upload | enum list | PDF, DOCX | PDF, DOCX, DOC |
| CVs | cv_max_size_mb | Largest CV file | integer, MB | 5 | 1 to 20 |
| Vendors | max_vendors_per_case | Most vendors per case | integer | 10 | 1 to 50 |
| Vendors | licence_warning_days | Warn when a trade licence ends within | integer, days | 30 | 0 to 180 |
| Reminders | reminder_hours | Remind vendors this many hours before the deadline | integer list | 48, 24 | each 1 to 168, at most 3 |
| Email | vendor_email_enabled | Email vendors | boolean | false | |
| Email | email_channel | How email is sent | text (open) | empty | free text until configured; the sender reads it, and anything not supported means "not configured" |
| Email | email_sender_address | Sender address | text (open) | empty | an email address when set |
| Retention | retention_enabled | Delete old CV files | boolean | false | |
| Retention | retention_days_withdrawn | Delete withdrawn and replaced CVs after | integer, days, empty = keep | empty | 1 to 3650 |
| Retention | retention_days_duplicate | Delete duplicate CVs after | integer, days, empty = keep | empty | 1 to 3650 |
| Retention | retention_days_closed_case | Delete CVs of closed and cancelled cases after | integer, days, empty = keep | empty | 1 to 3650 |
| Brief | vendor_brief_template | What vendors see about a requirement | long text (template) | section 4.1 | 50 to 4,000 characters; placeholders checked |

Cross rules: window_min_days ≤ window_default_days ≤ window_max_days ≤ extension_max_days; cv_limit_default ≤ cv_limit_max; vendor_email_enabled true needs email_channel and email_sender_address.

### 4.1 Brief template (default, seeded; DIEZ replaces it)

Placeholders: `{requestNo}`, `{designation}`, `{level}`, `{positions}`, `{deploymentModel}`, `{location}`, `{durationMonths}`, `{expectedStart}`, `{brief}`, `{skills}`, `{deadline}`, `{cvLimit}`, `{batchNo}`, `{message}`. An unknown placeholder is a validation error. A placeholder with no value prints "Not specified".

```
DIEZ needs {positions} {designation} ({level}) for {durationMonths} months.

Where: {deploymentModel}, {location}
Expected start: {expectedStart}

About the work
{brief}

Skills and certifications
{skills}

Send up to {cvLimit} CVs by {deadline} (Dubai time). This is batch {batchNo}.
Only send candidates who have agreed to be put forward for this role.

{message}
```

---

## 5. Data (file `sourcing-01-phase-1.sql`)

New tables:
- `sourcing.tbl_Sourcing_Cases`: case_id, requisition_id, line_id (unique), owner_user_id, status, opened_at, first_invited_at, collection_ended_at, closed_at, single_source_reason, cancel_reason, candidate_seq, row_ver.
- `sourcing.tbl_Invitations`: invitation_id, case_id, vendor_id, batch_no, status, invited_at, invited_by, deadline_at, original_deadline_at, cv_limit, window_days, message, responded_at, responded_by, decline_reason_code, decline_reason_text, extended_count, last_extend_reason, closed_at, row_ver. Unique (case_id, vendor_id, batch_no).
- `sourcing.tbl_Candidate_Files`: file_id plus the storage columns of the employee file table (provider, container, key, content type, size, sha256, encryption key id, algorithm, plain size, original name, uploaded_at, uploaded_by_user_id, purged_at).
- `sourcing.tbl_Sourcing_Events`: append-only (trigger), event_id BIGINT, case_id, invitation_id, candidate_id, event_code, actor_type (USER, VENDOR_USER, SYSTEM), actor_user_id, detail_json, at_utc.
- `sourcing.tbl_Reminders_Sent`: invitation_id + hours_before (unique), sent_at.
- `sourcing.tbl_Sourcing_Settings` and `sourcing.tbl_Sourcing_Settings_History`: the same shape as the requisition settings pair, with value NVARCHAR(4000).
- `masters.tbl_Sourcing_Decline_Reasons`: code, name, sort_order, is_active (seeded by the file).

Changed: `sourcing.tbl_Candidates`
- Added: invitation_id, case_id, candidate_ref, cv_file_id, email_hash, mobile_hash, file_hash, name_key, earliest_start_date, duplicate_of_candidate_id, duplicate_basis, withdrawn_at, replaced_by_candidate_id, purged_at, submitted_by_user_id.
- `position_vendor_id` becomes NULL-able.
- The status check allows SUBMITTED, WITHDRAWN and REPLACED alongside the existing values; SC0 prints the existing check and rows first.
- Indexes for the duplicate checks: (case_id, email_hash), (case_id, mobile_hash), (case_id, file_hash), (case_id, name_key, nationality_code), all filtered on status SUBMITTED.

Not changed in phase 1: `tbl_Position_Vendors`, `tbl_Contracts`, `vendor.*`.

---

## 6. Screens

Design canvas "Sourcing Phase 1 Screens". Theme from `globals.css` only; controls ≥ 44 px; colour never the only signal; works at 390 and 1440 px. Words in sentence case.

### 6.1 Design plan (frontend-design)

**The one memorable element: the collection board.** Each invited vendor gets one row. A fill bar of CV slots shows the batch (10 squares, filled ones solid, empty ones outlined). Beside it sit a deadline countdown in words ("2 working days left") and the vendor's answer as a word chip. One look tells the owner who is sending, who is silent and when it ends. Everything else stays quiet and tabular.

Palette: house tokens.
- **Accent teal:** primary actions and filled CV slots.
- **Warning amber:** "No answer yet", "Licence ends 12 Dec".
- **Error red:** "Can't be invited", "Expired".
- **Muted:** closed rows.

Type: the app's Inter, scale 12 / 13 / 14 / 16 / 20 / 28.

Avoided defaults:
- KPI cards with big numbers: replaced by the board itself plus one sentence summary ("14 CVs from 3 of 4 vendors. Collection ends Thursday 27 Nov.").
- Card grids for vendors: replaced by a table with reasons.
- Uppercase labels: none.

### 6.2 Internal screens

**S1. My sourcing** (`/app/sourcing`): tabs To invite (n), Collecting (n), CVs received (n), Closed. Each row shows:
- the request number and role;
- positions;
- the route chip;
- the stage sentence ("3 of 4 vendors answered");
- the deadline in words;
- CVs so far;
- one next-action button: "Invite vendors", "Follow up", "Review", or nothing.

The empty state for To invite reads: "Nothing to invite. When HR approves a Seasonal, Interim, Limited Term or Expert request of yours, it appears here."

**S2. Sourcing case** (`/app/sourcing/[caseId]`):
- **Header:** request number and role, positions, route, deployment, duration, expected start, owner (with Reassign when allowed), and a stage line "Invite · Collect · CVs received".
- **Summary sentence**, as above.
- **Collection board:** vendor, batch, answer chip, CV slots "6 of 10", deadline in words and date, last activity, and a row menu (Extend, Ask for another batch, View invitation).
- **Board actions:** Invite vendors, Extend deadlines, Ask for another batch, Close collection (confirm: "Close collection? Vendors can no longer upload. 14 CVs stay for review.").
- **Duplicates panel:** "2 possible duplicates", listing pairs of candidate references with the basis in words, e.g. "C-0003 and C-0011: same email". No vendor is shown (M1).
- **Activity:** events in plain words.

**S3. Invite vendors** (large dialog, full screen at 390 px):
- **Search** the vendor master by name or code.
- **"Can be invited" list:** checkboxes, with the licence date, any warning, "Has 2026 rates" and the past response share.
- **"Can't be invited" list,** collapsed: each vendor with its reason.
- **Settings for this invitation:** window (working days; shows the deadline date live, e.g. "Deadline Thursday 27 Nov, 23:59 Dubai time"), CV limit, an optional message (with a counter), and a single-source reason that appears only when one vendor is selected.
- **"What vendors will see"** preview, rendered by the server.
- **Primary button:** "Invite n vendors". Toast "Invited 3 vendors."

**S4. Sourcing overview** (`/app/sourcing/overview`, `SOURCING_VIEW_ALL`):
- **Cases table:** request, role, owner (with the warning chip "No Procurement role" when R3 applies), stage, days open, invited, answered, declined, CVs, next deadline, and a Reassign action.
- **Filters:** stage, department, route, owner.
- **Vendor response table:** vendor, invited, answered, the share answered, declined with the top reason, CVs sent, average days to the first CV, duplicates flagged.

**S5. CVs** (tab on S2, `SOURCING_CV_VIEW` only): candidate reference, the fields, the file (download), duplicate flags. No vendor column unless the user holds `SOURCING_VIEW_ALL` as well (M1).

**S6. Sourcing settings** (`/app/settings/sourcing`, `SOURCING_SETTINGS_MANAGE`): the requisition settings page pattern (groups, save bar, a reason, history). The brief template has a live preview with sample values.

### 6.3 Vendor portal (made real)

**V1. Requirements** (`/vendor/requisitions`): tabs Open, Answered, Closed. Each row shows the request number and role, positions, the deadline in words and date, "n of 10 CVs sent", the answer chip, and the button "Open".

**V2. Requirement** (`/vendor/requisitions/[id]`, where id = invitation id):
- **Brief:** the brief rendered from the template.
- **Status line:** deadline, batch, limit.
- **Accept or Decline:** Decline opens a reason dialog.
- **Upload panel:** a form with the R22 fields. The file is dropped or chosen. Email and mobile have the help text "Used only to spot duplicates. Stored in a form nobody can read back."
- **My CVs:** a table with reference, name, uploaded date, and Withdraw or Replace (both disabled after the deadline, with the reason as text).
- **Counter:** "6 of 10 sent. 4 left."
- **Errors** in words, e.g. "This candidate is already in your submissions for this role."
- After the deadline: "Collection ended on 27 Nov. You can still see what you sent."

**V3. Submissions** (`/vendor/submissions`, `/history`): my CVs across invitations, with the status Submitted, Withdrawn or Replaced, and "Under review" when the case is `CVS_RECEIVED`.

Vendor portal styling keeps the existing portal layout (`VendorHeader`, `VendorSidebar`).

---

## 7. Notifications (in-app; email only when enabled)

| Event | To | Title |
| :--- | :--- | :--- |
| Case opened | Owner | Pick vendors for {requestNo} |
| Owner can't act (R3) | Procurement holders | {requestNo} needs a Procurement owner |
| Invited / new batch | Vendor users | New requirement from DIEZ: {designation} |
| Extended | Vendor users | More time for {designation}: CVs by {deadline} |
| Reminder | Vendor users | Reminder: CVs for {designation} are due {deadline} |
| Vendor declined | Owner | {vendorName} declined {requestNo}: {reason} |
| Collection ended | Owner | Collection ended for {requestNo}: {n} CVs from {m} vendors |
| Case cancelled | Owner, vendor users with open invitations | {requestNo} is no longer needed |
| Reassigned | Old and new owner | You now own sourcing for {requestNo} / … was moved to {name} |

---

## 8. API contract (frozen)

Prefix `/api/v1`. The project's envelope and error filter; the shapes below are `data`. Errors `{ code, message, details? }`. Dates ISO 8601 UTC; date-only fields `YYYY-MM-DD`. Users `{ userId, displayName }`; vendors `{ vendorId, code, name }`. Never email, mobile, employee number or hashes in any response.

### 8.1 Internal

**GET /sourcing/cases?tab=TO_INVITE|COLLECTING|CVS_RECEIVED|CLOSED&scope=mine|all&q=&page=1&pageSize=20** (`SOURCING_MANAGE_OWN`; scope all needs `SOURCING_VIEW_ALL`)
```json
{ "items": [ { "caseId": "…", "requestNo": "REQ-2026-0612", "requisitionId": "…", "lineId": "…",
    "designation": "Event coordinator", "level": "Officer", "positions": 4,
    "route": { "code": "X", "name": "Seasonal" }, "department": "Events",
    "status": "COLLECTING", "owner": { "userId": "…", "displayName": "…" }, "ownerCanAct": true,
    "stageText": "3 of 4 vendors answered", "nextDeadlineAt": "2026-11-27T19:59:59Z", "nextDeadlineText": "2 working days left",
    "cvCount": 14, "vendorCount": 4, "nextAction": { "code": "FOLLOW_UP", "label": "Follow up" } | null,
    "openedAt": "…", "daysOpen": 3 } ],
  "counts": { "TO_INVITE": 1, "COLLECTING": 2, "CVS_RECEIVED": 0, "CLOSED": 3 },
  "total": 2, "page": 1, "pageSize": 20 }
```
CLOSED tab = CLOSED_NO_CVS + CANCELLED. nextAction codes: INVITE, FOLLOW_UP, REVIEW (phase 2 placeholder: label "CVs ready", no link yet).

**GET /sourcing/cases/:caseId** (owner, or `SOURCING_VIEW_ALL`)
```json
{ "case": { "caseId", "requestNo", "requisitionId", "lineId", "designation", "level", "positions", "route", "department",
            "deploymentModel": "DIEZA premises", "location": "Dubai", "durationMonths": 3, "expectedStart": "2026-12-15",
            "status", "owner", "ownerCanAct", "openedAt", "singleSourceReason": null },
  "summaryText": "14 CVs from 3 of 4 vendors. Collection ends Thursday 27 Nov.",
  "board": [ { "invitationId", "vendor": { "vendorId", "code", "name" }, "batchNo": 1, "status": "ACCEPTED",
               "statusText": "Accepted", "cvLimit": 10, "cvActive": 6, "invitedAt", "deadlineAt", "deadlineText": "2 working days left",
               "isOpen": true, "respondedAt", "declineReason": null, "extendedCount": 0, "lastActivityAt" } ],
  "duplicates": [ { "candidateRef": "C-0011", "duplicateOfRef": "C-0003", "basis": "EMAIL", "basisText": "same email" } ],
  "permissions": { "canInvite": true, "canExtend": true, "canNewBatch": true, "canClose": true, "canReassign": true, "canViewCvs": false },
  "settings": { "windowDefaultDays": 5, "windowMinDays": 1, "windowMaxDays": 15, "cvLimitDefault": 10, "cvLimitMax": 10, "maxVendorsPerCase": 10, "extensionMaxDays": 15 } }
```
`board` sorted by vendor name, then batch descending. `duplicates` never carries vendor data.

**GET /sourcing/cases/:caseId/events?page=&pageSize=** → `{ items: [ { "at", "actor": { "type": "USER|VENDOR_USER|SYSTEM", "displayName" }, "code", "text" } ], total }`. The text is made by the server; for M1 no candidate name is in any text.

**GET /sourcing/cases/:caseId/eligible-vendors?q=&windowDays=5** (owner)
```json
{ "deadlineAt": "2026-11-27T19:59:59Z", "deadlineText": "Thursday 27 Nov, 23:59 Dubai time",
  "eligible": [ { "vendor": { … }, "licenceExpiry": "2027-05-01", "warning": null | "Trade licence ends 12 Dec 2026",
                  "hasRatesThisYear": true, "pastInvitations": 6, "answeredShare": 0.83 } ],
  "notEligible": [ { "vendor": { … }, "reason": "Trade licence expired 3 Oct 2026" } ] }
```

**POST /sourcing/cases/:caseId/brief-preview** `{ "message": "…", "windowDays": 5, "cvLimit": 10 }` → `{ "text": "…" }` (the rendered template; writes nothing).

**POST /sourcing/cases/:caseId/invitations** `{ "vendorIds": ["…"], "windowDays": 5, "cvLimit": 10, "message": null, "singleSourceReason": null }` → 201 the GET case payload.
Errors: 422 `VENDOR_NOT_ELIGIBLE` (`details.vendors: [{ vendorId, reason }]`), 422 `SINGLE_SOURCE_REASON_REQUIRED`, 422 `TOO_MANY_VENDORS`, 422 `WINDOW_OUT_OF_RANGE`, 422 `CV_LIMIT_OUT_OF_RANGE`, 409 `CASE_NOT_OPEN` (cancelled), 403.

**POST /sourcing/cases/:caseId/batches** `{ "vendorIds": [...], "windowDays", "cvLimit", "message" }` → 201 case payload. 422 `VENDOR_NOT_IN_CASE`, the others as above.

**POST /sourcing/cases/:caseId/extend** `{ "invitationIds": ["…"] | null (= all open in current batches), "workingDays": 2, "reason": "…" }` → 200 case payload. 422 `EXTENSION_TOO_LONG` (`details: [{ invitationId, latestAllowedAt }]`), 400 `REASON_REQUIRED`.

**POST /sourcing/cases/:caseId/close** `{ "reason": null | "…" }` → 200 case payload. 409 `NOTHING_OPEN`.

**POST /sourcing/cases/:caseId/cancel** `{ "reason": "…" }` (owner or VIEW_ALL) → 200. 400 `REASON_REQUIRED`.

**POST /sourcing/cases/:caseId/reassign** `{ "ownerUserId": "…", "reason": "…" }` (`SOURCING_REASSIGN`) → 200. 422 `OWNER_NOT_PROCUREMENT`.

**GET /sourcing/lookup/procurement-users?q=** (`SOURCING_REASSIGN`) → `[ { userId, displayName, unitName } ]`.

**GET /sourcing/cases/:caseId/candidates** (`SOURCING_CV_VIEW`)
```json
[ { "candidateId", "candidateRef": "C-0003", "fullName": "…", "nationality": { "code": "IND", "name": "India" },
    "residence": { … } | null, "yearsExperience": 6, "noticePeriodDays": 30, "earliestStartDate": "2026-12-10",
    "status": "SUBMITTED", "submittedAt", "duplicateOfRef": null, "duplicateBasisText": null,
    "file": { "name": "cv.pdf", "sizeKb": 220, "purged": false },
    "vendor": { … } | null } ]
```
`vendor` is filled only when the caller also holds `SOURCING_VIEW_ALL` (M1).

**GET /sourcing/candidates/:candidateId/file** (`SOURCING_CV_VIEW`) → the file stream with `Content-Disposition: attachment`; 410 `FILE_PURGED`. Every download records an event `CV_DOWNLOADED`.

**GET /sourcing/overview?status=&departmentId=&route=&ownerUserId=&page=** (`SOURCING_VIEW_ALL`) → `{ cases: { items: [case list item + "invited", "answered", "declined"], total }, vendors: [ { vendor, invited, answered, answeredShare, declined, topDeclineReason, cvs, avgDaysToFirstCv, duplicatesFlagged } ] }`.

**GET /sourcing/settings**, **PUT /sourcing/settings**, **GET /sourcing/settings/history**: the same shapes and errors as `APPROVAL-CONFIG-AND-SETTINGS.md` section 6.1 (requisition settings). The extra type `TEMPLATE` has `placeholders: [{ name, label, sample }]`. The extra type `INTEGER_LIST` has `maxItems`. Values can be `null` when empty is allowed.

### 8.2 Vendor portal (vendor users only; the vendor is never taken from the request)

The token does not carry a vendor id (SC0). On every vendor request a guard loads `vendor_id` from `auth.tbl_Users` for the token's `userId` with `UserType = 'VENDOR'` and `is_active = 1` (cached per user for 60 seconds, cleared on deactivation). No vendor id found → 403 `NOT_A_VENDOR_USER`. The vendor's own `is_active = 0` → 403 `VENDOR_INACTIVE`.

**GET /vendor/sourcing/invitations?tab=OPEN|ANSWERED|CLOSED&page=** → `{ items: [ { "invitationId", "requestNo", "designation", "level", "positions", "deadlineAt", "deadlineText", "batchNo", "status", "statusText", "cvLimit", "cvActive", "isOpen" } ], counts, total }`. OPEN = INVITED and open; ANSWERED = ACCEPTED or DECLINED and open; CLOSED = everything else.

**GET /vendor/sourcing/invitations/:invitationId**
```json
{ "invitation": { …list fields…, "invitedAt", "respondedAt", "declineReason": null },
  "brief": { "text": "…rendered template…" },
  "candidates": [ { "candidateId", "candidateRef", "fullName", "submittedAt", "status", "statusText", "replacedByRef": null } ],
  "canAccept": true, "canDecline": true, "canUpload": true, "canWithdraw": true,
  "limits": { "cvRemaining": 4, "fileTypes": ["PDF","DOCX"], "maxSizeMb": 5 },
  "declineReasons": [ { "code": "NO_SUITABLE_CANDIDATES", "label": "No suitable candidates" } ],
  "nationalities": [ { "code": "ARE", "name": "United Arab Emirates" } ] }
```
Another vendor's invitation id → **404** (never 403, so ids cannot be probed).

**POST /vendor/sourcing/invitations/:id/accept** → 200 detail. 409 `WINDOW_CLOSED`, 409 `ALREADY_ANSWERED`.
**POST /vendor/sourcing/invitations/:id/decline** `{ "reasonCode", "reasonText" }` → 200 detail. 409 `CANNOT_DECLINE_WITH_CVS`, 409 `WINDOW_CLOSED`, 422 `REASON_REQUIRED`.
**POST /vendor/sourcing/invitations/:id/candidates** (multipart: `file`, and `data` as JSON `{ fullName, nationalityCode, email, mobile, residenceCode?, yearsExperience?, noticePeriodDays?, earliestStartDate? }`) → 201 `{ candidateId, candidateRef }`. Errors: 409 `WINDOW_CLOSED`, 409 `CV_LIMIT_REACHED`, 409 `DUPLICATE_IN_YOUR_SUBMISSIONS`, 422 `FILE_REJECTED` (`details.reason`: TYPE, SIZE, CONTENT, ENCRYPTED, MACRO), 422 `CANDIDATE_INVALID` (`details.errors: [{ field, code, message }]`).
**POST /vendor/sourcing/candidates/:candidateId/withdraw** → 200 detail. 409 `WINDOW_CLOSED`.
**POST /vendor/sourcing/candidates/:candidateId/replace** (multipart as upload) → 201 `{ candidateId, candidateRef }`. Same errors.
**GET /vendor/sourcing/candidates?status=&page=** → submissions across invitations: `{ items: [ { candidateId, candidateRef, fullName, requestNo, designation, submittedAt, status, statusText } ], total }`. statusText "Under review" when the case is CVS_RECEIVED and the CV is SUBMITTED.
**GET /vendor/sourcing/candidates/:candidateId/file** → own files only (404 otherwise); 410 `FILE_PURGED`.

Rate limit on vendor upload: 30 uploads per vendor user per 10 minutes (`429 TOO_MANY_UPLOADS`).

---

## 9. Tests (IDs used by the prompts)

Back end:
| ID | What |
| :--- | :--- |
| B-1 | Final approval of a route X request opens one case per line in the approval transaction; route F opens none; a second completion run opens no second case |
| B-2 | Owner without the Procurement role: case opens with ownerCanAct false; Procurement holders notified |
| B-3 | Eligible vendors: the 9 dev vendors split as section 10 says (6 eligible, 1 with a warning among them, 3 not eligible with the right reasons) |
| B-4 | Deadline maths: Thursday + 5 → next Thursday 23:59:59 Dubai; Friday + 1 → Monday; stored UTC 19:59:59Z |
| B-5 | Invite 3 vendors → 3 invitations, case COLLECTING, in-app notices to their users, events, EMAIL_SKIPPED_NOT_CONFIGURED; 1 vendor without a reason → 422 SINGLE_SOURCE_REASON_REQUIRED; an ineligible vendor → 422 with its reason |
| B-6 | Vendor isolation: vendor A's user gets 404 for vendor B's invitation, candidate and file (every vendor route); an internal user on a vendor route gets 403 NOT_A_VENDOR_USER; a user of an inactive vendor gets 403 VENDOR_INACTIVE |
| B-7 | Upload: valid CV stored with hashes only (query the row: no plain email or mobile anywhere, not in events); first upload sets ACCEPTED |
| B-8 | Limit: the 11th CV in a batch of 10 → 409 CV_LIMIT_REACHED; after a withdraw the 11th succeeds |
| B-9 | Same vendor duplicate (email) → 409 and nothing stored; other vendor same mobile → stored with duplicate_of and basis MOBILE; same name and nationality → NAME_NATIONALITY |
| B-10 | File checks: a renamed .exe as .pdf → FILE_REJECTED CONTENT; 6 MB → SIZE |
| B-11 | Deadline job: past-deadline INVITED with no CV → EXPIRED; ACCEPTED → CLOSED; case → CVS_RECEIVED or CLOSED_NO_CVS; uploads then 409 WINDOW_CLOSED; job run twice changes nothing more |
| B-12 | Reminders: one per hours value per invitation, none for vendors that already sent a CV |
| B-13 | Extend within limit reopens an expired invitation; beyond extension_max_days → 422 with latest date |
| B-14 | New batch: batch_no 2, own limit and deadline; batch 1 closed |
| B-15 | M1: HR user (CV_VIEW only) gets candidates with vendor null; admin gets vendor; owner without CV_VIEW gets 403 on candidates and files; no event text contains a candidate name |
| B-16 | Decline with reason; decline with CVs → 409 |
| B-17 | `cancelForRequisition` and the owner's Cancel → case CANCELLED, invitations WITHDRAWN_BY_DIEZ, vendors notified |
| B-18 | Retention dry run reports counts and deletes nothing; with retention_enabled and days set, files purged, rows kept with purged_at, file download → 410 |
| B-19 | Settings: cross rules; email enabled without channel → 422; template with an unknown placeholder → 422 |
| B-20 | Reassign to a non-Procurement user → 422; to a holder → owner changed, both notified |

Front end:
| ID | What |
| :--- | :--- |
| F-1 | My sourcing shows the dev cases in the right tabs with counts and next actions |
| F-2 | Invite dialog: eligible and not-eligible lists with reasons; the deadline sentence updates with the window; single-source reason appears with one vendor; brief preview; invite 2 vendors; toast; the board shows both |
| F-3 | Board: slots, countdown words, answer chips; extend one vendor; ask for another batch; close collection with confirm |
| F-4 | Vendor portal: open the invitation, accept, upload 2 CVs, see "2 of 10 sent", withdraw one, replace one; the duplicate error message for the same email |
| F-5 | Vendor portal after the deadline: upload, withdraw and replace disabled with the reason as text |
| F-6 | Overview: cases and vendor response tables, filter by stage, reassign |
| F-7 | HR sees the CVs tab without a vendor column and downloads a file; the owner does not see the CVs tab |
| F-8 | Settings page: change the window default and the brief template, the preview updates, save with a reason, history shows it |
| F-9 | Keyboard and 390 px: the invite dialog, the board and the vendor upload form, with no sideways scroll |

---

## 10. Dev seed (realistic, invented)

All names below are invented for development; any likeness to a real company or person is unintended, and DIEZ replaces them with real vendors before go-live. Email addresses use the reserved `.test` domain (`@diez-dev.test` for internal users, `@<vendor-slug>.diez-dev.test` for vendor users), so nothing can be delivered. Passwords come from `E2E_PERSONA_PASSWORD`. All rows carry `DEV` in a code or an attribute so a restore script can remove them.

**Vendors** (9; `vendor.tbl_Vendors`, codes `DEV-V01` to `DEV-V09`):
| Code | Name | Accreditation | Licence expiry | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| DEV-V01 | Sandstone Staffing Services LLC | APPROVED | +14 months | eligible, has rates |
| DEV-V02 | Corniche Workforce Solutions | APPROVED | +10 months | eligible, has rates |
| DEV-V03 | Falcon Crest Manpower | APPROVED | +8 months | eligible, no rates |
| DEV-V04 | Pearl Coast Talent FZ-LLC | APPROVED | +20 days | eligible with a warning |
| DEV-V05 | Oasis Bridge Resourcing | APPROVED | +2 years | eligible |
| DEV-V06 | Tidewater Technical Recruitment | APPROVED | +1 year | eligible |
| DEV-V07 | Dune Line Contracting | APPROVED | 30 days ago | not eligible: licence expired |
| DEV-V08 | Harbour Gate Personnel | PENDING | +1 year | not eligible: not accredited |
| DEV-V09 | Mirage Field Services | APPROVED | empty | not eligible: no licence date |

Trade licence numbers, TRN and phone: plausible formats with the prefix `DEV`. Contact emails are on `.test` domains.

**Vendor users** (one or two per vendor; UserType VENDOR, vendor_id set): e.g. "Rania Haddad" (V01), "Joseph Mathew" (V01), "Farah Siddiqui" (V02), "Omar Khalil" (V03), "Priya Nair" (V04), "Daniel Okafor" (V05), "Mei Lin Tan" (V06), "Yousef Darwish" (V07), "Sara Lindqvist" (V08), "Hamad Al Mansoori" (V09). They get the vendor sourcing permission.

**Internal people**: the 16 existing dev personas of `scripts/setup-df-personas.ts` already have real-looking names, so nobody is renamed and no internal user is created. SC1 picks from them and prints its choice (username only):
- **Two requesters** get the `PROCUREMENT` role.
- **A third requester** stays without it, for R3.
- **The HR persona's role** gets `SOURCING_CV_VIEW`.
- **The administrator** has every sourcing permission, for M1.

The names in the canvas (Aisha Rahman and others) are illustrations only.

**Cases**: three approved requisitions on routes X, I and E (through the existing fixture helpers), giving cases in TO_INVITE, COLLECTING (3 vendors, 7 CVs incl. one cross-vendor duplicate, one declined vendor) and CVS_RECEIVED. Candidate names are invented; their CV files are generated one-page PDFs saying "Development CV – not a real person".

---

## 11. Changes after the SC0 audit (21 Nov 2026)

| SC0 finding | Change |
| :--- | :--- |
| Role `PROCUREMENT` ("Procurement Team") already exists | Reused; only permissions are added (decision 4) |
| `VENDOR` role exists with no permissions | `VENDOR_SOURCING_RESPOND` is created and granted to it |
| The token has no vendor id | A vendor guard reads it from the user record (8.2), with two new errors |
| No post-approval cancel exists | R4 becomes a service method plus the owner's Cancel; the requisition side calls it later |
| No mail sender exists | `VendorMailer` interface with a `none` sender; new event `EMAIL_SKIPPED_NO_SENDER` (R13) |
| No country master | Static ISO alpha-3 list in the module (R22) |
| Employee file store encrypts files; its type check covers PDF only | CV files use the same encryption (file `sourcing-01` gets three columns); DOCX detection added (R22) |
| Vendor tables are empty; `/app/vendors` runs on browser storage with demo data | The dev seed fills `vendor.tbl_Vendors`. The vendor master screen is still not real: open item 1 |
| Personas are the 16 users of `setup-df-personas.ts` | No renaming; roles added to chosen personas (section 10) |
| The persona script falls back to a fixed password when `E2E_PERSONA_PASSWORD` is unset | SC1 removes the fallback: the script stops if the variable is missing (house rule: no passwords in code) |
| `--primary` (#4AB7B6) is light | Text and filled CV slots use the dark tonal token; see the front-end rules |

**Open items**

1. **Vendor master.** The phase 1 rule "vendors come from the vendor master" needs a real master. Today `/app/vendors` writes to browser storage, and the back end has no vendor create or edit API.
   - Default: a small pack after SC5/SU3 makes `/app/vendors` real: list, view, add and edit (accreditation, licence number and expiry, TRN, contacts, active), plus adding vendor users.
   - Until then, vendors come only from the seed.
2. Post-approval cancel of a requisition (R4): who may do it and how, in the requisition flow.