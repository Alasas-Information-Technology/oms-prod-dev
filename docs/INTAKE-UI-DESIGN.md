# Employee data collection (intake): screen design (22 Dec 2026, updated 23 Dec)

**Why:** the four screens built so far are thin and hard to follow (screenshots of 22 Dec):
- Raw codes are shown instead of words (OPEN, LINKED, NOT_CHECKED).
- A round can be created with only a name: no closing date, no instructions, no vendors.
- There's no way to add vendors to a round.
- The review list has no filters, no selection and no Import.
- Import history rows lead nowhere.
- Every vendor page after the code is missing.

This document is the screen contract for the rebuild. The data rules stay in `EMPLOYEE-INTAKE-21-DEC.md`.

**Where vendors come from:** vendors are created in **Vendors › Vendors › New vendor** (`/app/vendors/new`, built in the vendor series). Intake only *invites* existing vendors to a round. The round's vendor picker links there ("Vendor not listed? Create it in Vendors") and refuses vendors without a contact email, saying why.

---

## 0. Changes from the client's feedback of 23 Dec (these win over the sections below)

- **Names:** the menu entry is **Employee data collection**; "round" is **batch** everywhere a person reads it: tab "Batches", "New batch", "Batch page", "Send links to all not sent in this batch", the vendor pages ("Staff details for DIEZ, batch <name>"), emails, Excel and PDFs. URLs and code keep `intake` and `rounds`.
- **Import is switched off** until the two-approval step exists (spec I26). The queue's "Import…" and the import sheet are built but hidden while `INTAKE_IMPORT_ENABLED` is false; the Imports tab then says "Import opens once the approval step is ready."
- **Vendor form (replaces the eight steps of 3.5): six steps** (spec section 0b for the exact fields):
  1. **Personal:** salutation, first, middle and last name (Title case as they type), gender, date of birth with the age shown beside it ("38 years"), nationality, marital status, religion (Other → a text box).
  2. **Work at DIEZ:** **Onshore or offshore** (two large choices with one line each: "Works in the UAE, has an Emirates ID" / "Works outside the UAE"), date of joining, contract end, business unit, department, section, position, reporting line, work email, work mobile, work phone.
  3. **Contact and education:** personal email; emergency contact name, relation (list), mobile; highest qualification, university (for a degree), completion date.
  4. **IDs:** passport number, country and expiry, with the passport copy; then, by the step 2 choice, **"Emirates ID"** (onshore: number, expiry, front and back; residence visa unless UAE national) or **"National ID"** (offshore: number, expiry if any, copy; Emirates ID optional underneath).
  5. **Other documents:** the remaining checklist cards (photo, contract, education certificate(s), police clearance, marriage certificate when married, the Personal Information Form card), then "Add another document".
  6. **Check and submit.**
  Start from documents and OCR stay as designed (passport first; then Emirates ID or national ID by the choice).
- **Required marks:** every required field has an asterisk and the label "Required" for screen readers; a line at the top of each step: "Fields marked * are required."
- **No staff number, no employee number anywhere on the vendor side.** The vendor's list identifies people by name and the masked passport number (`•••••567`). Excel and zip match on the passport number: zip names `<passport number>_<document type>.<ext>`.
- **Excel template:** James's columns in his order without Employee Id, then Passport Number, Onshore/Offshore, Religion (if Other), Emergency Contact Name, Emergency Contact Relation, Emergency Contact Mobile, Education Completion Date. Required headers carry an asterisk; the instructions sheet has the legend and the lists. Age is ignored on upload (warning if it differs).
- **HR entry page (2.5):** sections follow the six vendor steps; the badge "Onshore" or "Offshore" sits beside the name in the header and in the queue.
- **Product name:** every page title, the vendor shell and emails use `APP_DISPLAY_NAME`.

## 1. Principles for every intake screen

1. **Words, never codes.** Every status is a coloured badge with a word, using one mapping everywhere (section 7). An Emirates ID shows as `784-••••-•••••••-3` (the last digit only). A missing value shows as "Not given", never "XXXX".
2. **Every page has the same top:** breadcrumb, title, one line saying what the page is for, and the primary action at the top right. Secondary actions sit in a "More" menu.
3. **The next step is always visible.** Empty states say what to do and offer the button. Disabled buttons say why in a line under them ("Approve needs: org unit, photo check").
4. **Progress is shown, not counted by the reader:** progress bars and "8 of 12" on rounds, vendors and entries.
5. **Dates in words:** "29 Dec 2026", with "closes in 7 days" or "closed 2 days ago" beside it. Times in Dubai.
6. **One question per screen region.** Long forms become steps or sections, never one long scroll of 60 fields.
7. **Reuse the app's own kit:** the shared PageHeader, Tabs, Table, Badge, Button, Drawer/Sheet, EmptyState, FileDropzone, Stepper and form inputs of `oms-prod-dev`. No one-off styles. Same spacing, type and colours as the rest of OMS. 390 px first.
8. **Feedback for every action:** a toast in the past tense ("Link sent to a•••@vendor.ae", "3 entries approved"). Destructive actions confirm in the page, never with `alert` or `confirm`.

---

## 2. HR side: the module home `/app/workforce/intake`

Tabs (`?tab=`): **Rounds** · **Review queue (n)** · **Imports**. The count is entries waiting for HR.

**When there are no rounds,** the page shows a short "How intake works" strip (1 Create a round and invite vendors → 2 Vendors fill in their staff → 3 You review and approve → 4 Import as employees) and a **New round** button.

### 2.1 Rounds tab
```
Employee intake                                                    [ New round ]
Collect current outsourced staff from vendors, review them, import them as employees.
[Rounds] [Review queue 14] [Imports]
┌───────────────────────────────────────────────────────────────────────────────┐
│ Q1 2027 outsourced staff        ● Open   Closes 29 Dec 2026 · in 7 days        │
│ 6 vendors invited · 5 opened the link                                          │
│ Entries 48  ▓▓▓▓▓▓▓░░░░  12 imported · 20 approved · 9 to review · 7 drafts    │
│                                                     [ Open round ]  More ▾     │
└───────────────────────────────────────────────────────────────────────────────┘
```
- One card per round, newest first, with filter chips: All · Draft · Open · Closed.
- **More ▾** holds Edit, Close, Export Excel, and Delete (only for a round with no entries).

### 2.2 New round `/app/workforce/intake/rounds/new`
One page with three steps (a stepper), with Back and Next:
1. **Details:**
   - Name.
   - Closing date: a date picker, default 14 days from today.
   - Message to vendors: a textarea prefilled with a short default the vendor will see on their page. It says what to send, by when, and who to call.
   - Retention days: under "Advanced", default 90.
2. **Vendors:**
   - A searchable table of active vendors, with columns: tick, name and code, contact email (masked), accreditation, and whether they're already in an open round.
   - Vendors with no contact email can't be ticked: "Add a contact email in Vendors first", with a link.
   - Above the table: "Vendor not listed? Create it in Vendors" (opens `/app/vendors/new` in a new tab; the list refreshes on return).
3. **Check and create:**
   - A summary of the name, closing date, vendors and the message.
   - Buttons: **Create and send links** (primary) or **Save as draft**.
   - After creating, the round page opens. If links were sent, a panel there shows each link once (section 2.3).

### 2.3 Round page `/app/workforce/intake/rounds/[roundId]`: the hub for one round
```
Intake › Q1 2027 outsourced staff
Q1 2027 outsourced staff   ● Open · closes 29 Dec 2026 (in 7 days)        [ Send links to all not sent ]  More ▾
Message to vendors: "Please add every person you have working at DIEZ…"   Edit
┌ Invited 6 ┐┌ Opened 5 ┐┌ Submitted 31 ┐┌ To review 9 ┐┌ Approved 20 ┐┌ Imported 12 ┐   (each opens the queue filtered)
Vendors                                                                       [ Add vendors ]
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ Al Noor Services (V0012)   a•••@alnoor.ae   ● Opened · 2h ago   12 entries ▓▓▓▓░   [Send again] ⋯ │
│ EFS (V0031)                e•••@efs.ae      ○ Not sent           —                 [Send link]  ⋯ │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Vendors table:** columns are vendor (name and code), contact (masked), link state badge with time, entries (count with a mini status bar), and actions.
  - The ⋯ menu holds: Revoke link, View entries (the queue filtered to this vendor), and Remove from round (only with no entries).
- **Add vendors:** a side sheet with the same picker as New round, step 2.
- **Sending a link:** opens a panel:
  - "Link sent to a•••@alnoor.ae. You can also copy it now; it won't be shown again." with **Copy link**.
  - "Send again" warns that it stops the old link from working.
- **Header actions by state:**
  - Draft: **Open round**.
  - Open: **Send links to all not sent**.
  - **More ▾** holds Close round, Export Excel and Edit.
  - Closed: a banner "Closed on …. Vendors can't change entries; you can still review and import."

### 2.4 Review queue tab
```
[ Needs review 9 ] [ Sent back 3 ] [ Approved 20 ] [ Imported 12 ] [ All ]        Search name or staff no.
Round ▾  Vendor ▾  Match ▾  ☐ Has warnings
┌───┬──────────────────────────┬──────────────┬──────────────┬───────────┬──────────┬──────────┬────────────┐
│ ☐ │ Name / staff no.         │ Vendor       │ Status       │ Documents │ Warnings │ Match    │ Submitted  │
│ ☐ │ TARIQ MANSOOR · A1023    │ Al Noor      │ ● Submitted  │ 9 of 9    │ 1        │          │ 20 Dec     │
│ ☐ │ SARA KHAN · A1044        │ Al Noor      │ ● Approved   │ 8 of 9    │ —        │ In OMS   │ 19 Dec     │
└───┴──────────────────────────┴──────────────┴──────────────┴───────────┴──────────┴──────────┴────────────┘
When rows are ticked, a bar appears:  3 selected   [ Approve ] [ Send back… ] [ Import… ]   Clear
```
- **Status chips** with counts; the default is **Needs review** (Submitted and In review).
- **A row** opens the entry page. The URL keeps the filters, so Back returns to the same list.
- **Bulk Approve** skips entries that can't be approved and says which and why. **Send back…** asks for one note for all of them.
- **Import…** works on Approved entries only and opens the import flow (2.6).

### 2.5 Entry page `/app/workforce/intake/submissions/[submissionId]`
```
Intake › Review queue › TARIQ MANSOOR
TARIQ MANSOOR   ● Submitted · Al Noor Services · staff no. A1023            ‹ Previous  Next ›
⚠ Possibly already in OMS: Tariq Mansoor (EMP-1101). [Open employee] [Link to this employee instead]
┌──────────────── vendor's data (left, 2/3) ────────────────┐┌──────── HR (right, 1/3, sticky) ────────┐
│ Personal ............................................ Edit ││ Complete for DIEZ                       │
│   Mr. TARIQ MANSOOR · Male · 12 Mar 1988 (38) · Indian     ││ Org unit   [Finance / Accounts ▾]       │
│   ⚠ Age on the sheet (37) differs from date of birth       ││   Suggested from "Finance, Accounts" ✓  │
│ Contact and emergency ................................ Edit ││ Designation [Accountant ▾]  (suggested) │
│ Family and relative in DIEZ .......................... Edit ││ Manager    [search…]                    │
│ Education ............................................ Edit ││ Location · Shift · Arrangement · OT ·   │
│ Work at DIEZ (vendor's words) ........................ Edit ││ Attendance · Employee no. · Work email  │
│ IDs   Emirates ID 784-••••-•••••••-3 · exp 2027 ... Edit   ││ Checks                                  │
│ Documents (9 of 9)                                          ││ ☐ Photo meets the criteria  [photo]     │
│  [Photo] [Passport] [Visa] [Contract] [EID front/back]      ││ ☐ Attested original seen: Degree        │
│  [Degree ✓ attested] [Police] [Personal info form]          ││ Decision                                │
│  (each card opens a preview drawer)                         ││ [ Approve ]  needs: manager, photo check│
│ History: submitted 20 Dec by vendor · opened by you today   ││ [ Send back… ]  [ Reject… ]             │
└─────────────────────────────────────────────────────────────┘└─────────────────────────────────────────┘
```
- **Sections** are collapsible. Each field's warnings show under the field, including OCR differences ("The passport shows a different date of birth").
- **Edit** on a section opens it inline. HR corrections need no reason, and each one writes a history line.
- **Document preview:** a drawer with zoom for images and a PDF viewer, plus the number and dates beside the file.
- **HR completion:** saves on change ("Saved" indicator). Suggestions are chips with **Use**.
- **Approve:** disabled until everything is complete. The line under it names what's missing.
- **Send back and Reject:** each opens a small panel with a note. For Send back, the note is shown to the vendor.

### 2.6 Import flow (from the queue)
A full-height sheet:
1. **Checking:** the dry run runs, with a progress bar.
2. **Results:** a table with one row per person.
   - Each row shows: Will be created, Will be linked to EMP-1101, or Can't be imported: "Missing manager" with **Open entry**.
   - Rows that can't be imported are left out automatically.
3. The button reads **Import 18 employees**. The results then show per person, with **Open employee** links and the batch link.

### 2.7 Imports tab
- **Columns:** a list of imports with date and time, by (displayName), round, and created, linked and failed counts.
- **Dry runs** are hidden behind "Show checks too".
- **A row** opens `/app/workforce/intake/imports/[batchId]`: per person, the result in words, the reason, and links to the entry and the employee.

---

## 3. Vendor side: the link pages (no OMS login)

**Shell:** the DIEZ logo, then "Staff details for DIEZ" with the round name, "for <Vendor name>", and "Closes 29 Dec 2026 (in 7 days)". A **Help** link shows DIEZ's contact, and there's a **Sign out** button. Mobile-first, with large touch targets. No OMS menu.

### 3.1 Sign in `/intake/[token]`
"We'll email a 6-digit code to a•••@alnoor.ae." Then **Send code**, a code field with 6 boxes, and "Resend in 0:45".
- **Locked:** "Too many tries. Try again at 14:35."
- **Invalid or revoked link:** "This link no longer works. Ask DIEZ for a new one" (the same message for every cause).

### 3.2 Home `/intake/[token]/employees`
```
Message from DIEZ: "Please add every person you have working at DIEZ…"
Your staff: 12   ✓ 8 ready to submit   ⚠ 3 missing something   ↩ 1 sent back by DIEZ
[ Add one employee ]   [ Upload Excel (many at once) ]   [ Upload documents (zip) ]
Download: Excel template · Personal Information Form (blank)
┌──────────────────────────────────────────────────────────────────────────────┐
│ TARIQ MANSOOR · A1023      ● Ready to submit      Details 100% · Documents 9/9 │
│ SARA KHAN · A1044          ↩ Sent back: "Passport copy is unreadable"   [Fix] │
│ RAVI KUMAR · A1051         ⚠ Missing: police clearance, education cert   [Finish]│
└──────────────────────────────────────────────────────────────────────────────┘
[ Submit 8 ready entries ]
```
- **Statuses to the vendor:** Draft, Ready to submit, Submitted, With DIEZ, Sent back, Accepted, Not accepted.
- **Submit:** after submitting, a confirmation says what happens next: "DIEZ will review them. You'll see any questions here."

### 3.3 Upload Excel `/intake/[token]/employees/upload`
- **Choose the file:** a dropzone for `.xls` or `.xlsx`, saying that the client's sheet or the downloaded template both work.
- **Results, shown in words:** "18 added, 3 updated, 2 skipped". Per row: "Row 7: date of birth is missing". The "Xxxx" example row is skipped with a note.
- **Next step:** **Finish details**, which goes to the list filtered to entries that still need something.

### 3.4 Upload documents (zip) `/intake/[token]/employees/documents`
- **Naming rule:** explained with examples (`A1023_PASSPORT.pdf`) and the list of type codes.
- **Results, shown in words:** per file "Saved for TARIQ MANSOOR: Passport", "Not saved: no staff number A9999", "Not saved: unknown type PASSPRT".
- **OCR warnings** appear beside the employees they belong to.

### 3.5 Employee form `/intake/[token]/employees/new` and `/[submissionId]`
**Starting a new entry:** two choices.
- **Start from documents (faster):** upload the passport and Emirates ID, then the form opens with suggestions.
- **Type everything.**

**Steps** (a stepper at the top; each step saves as a draft, "Saved 10:42"):
1. **Personal:** salutation, names in capitals, gender, date of birth, nationality, marital status, marriage date (when married), religion, place and country of birth, father and mother.
2. **Contact and emergency:** mobile (971), personal email, work mobile, work phone, work email, the UAE emergency contact, the home-country emergency contact.
3. **Relative in DIEZ:** yes or no, then name and relation.
4. **Education:** highest qualification, university and country (for a degree).
5. **Work at DIEZ:** DIEZ employee ID if any, date of joining, contract end, business unit, department, section, position, reporting line.
6. **IDs:** Emirates ID number and expiry, passport number, country and expiry, visa (unless UAE), labour card.
7. **Documents:** cards from the client's checklist, each with its note.
   - **Required:** a dropzone, a preview, number and dates where the type needs them, two dropzones for the Emirates ID, the photo criteria shown beside the photo.
   - **"Add another document"** offers the other types.
   - **The Personal Information Form card** offers **Download to sign** (filled in), then the signed upload and "The employee signed it on [date]".
8. **Check and submit:** a list of anything missing, with links to the step. **Submit to DIEZ**, or **Save and finish later**.

**OCR suggestions:** a chip under the field, "From passport: 12 MAR 1988 [Use] [Ignore]". They're never filled in silently, and low confidence shows "Couldn't read this clearly: type it in".

**Locked entries** (submitted, accepted) show read-only with a banner explaining why. **Sent-back entries** show HR's note at the top of the step it concerns.

---

## 4. States every screen has

| State | Shown as |
| :--- | :--- |
| Loading | Skeletons at final height, no jumping |
| Empty | What to do next and the button |
| Error | The message in words from the API code, and a Retry where it makes sense |
| Saving | An inline "Saving…" then "Saved 10:42", never a blocking spinner |
| Offline | A banner "You're offline. Changes will save when you're back." Form drafts are kept in page state |
| No permission | The tab or page isn't in the menu; a direct URL gets the app's normal 403 page |

## 5. Accessibility and layout

- **Keyboard:** everything reachable by keyboard, with a visible focus ring.
- **Labels:** every field labelled, with errors tied to their fields. Badges carry their word, not colour alone.
- **Contrast:** AA.
- **Phone width:** at 390 px there's no sideways scroll. Tables become stacked cards, and the HR side panel moves under the data with a sticky decision bar at the bottom.

## 6. API the screens need (add in `oms-backend` where missing)

- **Round summaries:** counts per round and per vendor by status, link state and last opened, for the cards and the hub.
- **Queue counts** per status chip.
- **Vendor home summary:** counts, and per entry the percentage of details done and documents done, with what's missing.
- **Import batch detail:** per-person rows with the employee id and the reason.
- **Rounds:** create with name, closing date, message, retention and vendorIds; add or remove vendors; delete an empty round.
- **Vendor picker:** active vendors with whether they have a contact email and whether they're in an open round.

## 7. Words and colours (one mapping, used everywhere)

| Code | Word (HR) | Word (vendor) | Colour |
| :--- | :--- | :--- | :--- |
| DRAFT | Draft | Draft / Ready to submit (when complete) | Grey |
| SUBMITTED | Submitted | Submitted | Blue |
| IN_REVIEW | In review | With DIEZ | Blue |
| APPROVED | Approved | Accepted | Green |
| SENT_BACK | Sent back | Sent back | Amber |
| REJECTED | Rejected | Not accepted | Red |
| IMPORTED | Imported | Accepted | Green (solid) |
| LINKED | Linked to employee | Accepted | Green (solid) |
| Round DRAFT / OPEN / CLOSED | Draft / Open / Closed | — | Grey / Green / Grey |
| Link: not sent / sent / opened / locked / revoked | Not sent / Sent / Opened / Locked until … / Revoked | — | Grey / Blue / Green / Amber / Red |
| Match: NONE / EXISTING_EMPLOYEE / SAME_VENDOR_TWICE / OTHER_VENDOR / NOT_CHECKED | — / Already in OMS / Entered twice / Also sent by another vendor / Not checked yet | — | — / Amber / Amber / Amber / Grey |