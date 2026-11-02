# Employee creation page: redesign (24 Oct 2026)

Inputs: `EMPLOYEE-NEW-UI-UX-SPECIFICATION.md` (the current page), your handwritten grouping, `EMPLOYEES-BACKEND-SPECIFICATION.md` and `EMPLOYEE-BACKEND-BUILD.md` (the data the page must still produce).

**Goal.** Replace the 18-tab strip with **six steps** in a **vertical rail that is also the progress tracker**, show progress **per step and per section inside it**, and make data entry for every section interactive instead of a flat grid of identical inputs. **Field keys, the `EmployeeRecord` shape and the `extras.fields / lists / reviewed` shape do not change**, so the backend work (EM0 to EM10) connects to the new page without a rewrite.

---

## 1. How I read your sketch (please confirm)

I read the page top to bottom as steps 1 to 6:

| Step | Your note | Sections it holds (old tabs) |
| :--- | :--- | :--- |
| 1 | Personal, Additional Info, Contact, Languages | personal, contact, languages, additional (+ the name and employee number from Overview) |
| 2 | Q, E, S, Awards, Disciplinary warning | qualification, experience, skills, awards, disciplinary |
| 3 | Family, Family sponsorship, Religious leave (Tenancy contract crossed out) | family, sponsorship, religiousLeave |
| 4 | Document | documents |
| 5 | Benefits & perks, Tenancy, **Asset** (circled) | benefits, tenancy, and a new **Assets** card |
| 6 | Assignment & Approval (and "Job") | assign, approval, and the employment fields of Overview |

Three things I had to decide because the sketch does not say. Each is reversible:

1. **Overview is not in any box.** Its identity fields (employee number, title, names) go to step 1; its employment fields (joining date, employment type, status, end of service, legal employer, offer letter) go to step 6, which fixes the duplication between Overview and Assign (joining date and company name are asked twice today). I read your word "Job" as that.
2. **"Asset" (circled).** The data model has no asset register. The card uses what exists: vehicle number, plate numbers 1 and 2, tag numbers 1 and 2 (RFID or asset tags) and company accommodation. A real asset register (laptop, phone, access card, issue and return) needs new tables; say so if that is what you meant.
3. **Order.** Assignment is last, as you wrote it, but it holds most of the mandatory fields. The rail lets people jump to any step, and a **"Required to create"** panel lists what is missing and where, so the order does not trap anyone. Moving Job to step 2 is a one-line change (open item 2).

## 2. The new page at a glance

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Employees › New employee                                  ● Draft saved 10:42     [Discard] [Save draft]│
├───────────────────┬────────────────────────────────────────────────────────┬───────────────────────┤
│ RAIL (280)        │ CONTENT (max 860)                                      │ SUMMARY (320, sticky) │
│                   │                                                        │                       │
│ ◉ 1 Identity &    │  Step 1 of 6 · Identity & contact          3 of 5 done │  ┌ Aisha Rahman ────┐ │
│   contact   60%   │  Who they are and how to reach them.                   │  │ EMP-2026-004      │ │
│   ✓ Identity      │                                                        │  │ Senior Specialist │ │
│   ✓ Personal      │  ┌ Identity ─────────────────────────────── ✓ Done ┐   │  │ Digital Services  │ │
│   ◐ Contact       │  │ [photo]  Title  First  Middle  Last              │   │  └───────────────────┘ │
│   ○ Languages     │  │          Employee number [EMP-2026-004] ✓ free   │   │                       │
│   – More details  │  └──────────────────────────────────────────────────┘   │  Ready to create      │
│ │                 │  ┌ Personal ─────────────────────────────── ✓ Done ┐   │  ▓▓▓▓▓▓░░░░  6 of 9   │
│ ○ 2 Career &      │  │ Gender (•Male ○Female ○Other) …  Born 12 May 1994 │   │  required items      │
│   records   0%    │  └──────────────────────────────────────────────────┘   │                       │
│ │                 │  ┌ Contact ──────────────────────────── ◐ 2 to do ┐   │  Still needed         │
│ ○ 3 Family &      │  │ Present address … ☑ Permanent is the same        │   │  ! Reporting manager →│
│   sponsorship     │  │ Emergency contacts   [+ Add]                      │   │  ! Shift          →   │
│ │                 │  └──────────────────────────────────────────────────┘   │  ! Joining date   →   │
│ ○ 4 Documents     │                                                        │                       │
│ │                 │                                                        │  Profile completeness │
│ ○ 5 Benefits,     │                                                        │  ▓▓▓░░░░░░░ 32%       │
│   housing, assets │                                                        │                       │
│ │                 │                                                        │                       │
│ ○ 6 Job &         │                                                        │                       │
│   approval  !     │                                                        │                       │
├───────────────────┴────────────────────────────────────────────────────────┴───────────────────────┤
│ [← Back]                       Skip for now (optional step)   [Continue to Career & records →]       │
└────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

Below 1280 px the summary becomes a sticky bar under the header. Below 1024 px the rail becomes a single "Step 2 of 6: Career & records ▾" control with a progress bar that opens the full list, and the summary becomes a bottom sheet opened from a "Ready 6 of 9" pill.

## 3. The vertical rail (navigation and progress in one)

**Each step item** shows: a **ring** around the step number (fills with the step's progress; becomes a check when complete, an alert mark when it has a blocker), the step title, a one-line status ("3 of 5 sections", "Optional", "2 required missing"), and a vertical connector to the next step (solid when complete, dotted when not).

**The active step expands** to list its sections, each with a small state icon, as links that scroll to the section card. This is the "progress for each step" you asked for: step level on the ring, section level in the list.

| State | Icon (never colour alone) | Meaning |
| :--- | :--- | :--- |
| Not started | empty circle | nothing entered |
| In progress | half circle | some fields filled |
| Complete | check | rule in section 4 satisfied |
| Not applicable | dash | the person ticked "None" (for example no dependants) |
| Needs attention | alert triangle | required field missing after the user tried to create, or an unsaved entry |
| Optional | dotted circle + "Optional" | never blocks anything |
| Locked | padlock | hidden or restricted by permission |

Rules:
- **Free navigation.** Any step can be opened at any time; Back and Continue are shortcuts, never gates.
- Progress updates **live as the user types** (debounced 200 ms) and is announced politely to screen readers ("Contact: 2 of 3 items done").
- The ring percentage is `(complete + not applicable sections) / total sections` of that step; optional sections count only once touched, so a step with only optional sections never looks stuck at 0%.
- The **step status** is Complete when every required section is Complete or Not applicable.
- The header meter ("Ready to create, 6 of 9") counts **only items required to save** (section 4, column "Required to create"). A separate "Profile completeness" bar counts all 18 sections. Two numbers, two meanings, never mixed.

## 4. Section rules (what "done" means)

"Required to create" is the minimum the backend accepts (overview, personal, assign). "Complete" is the profile-completeness rule from the current page. **"None" lets the user finish a list section with nothing in it** (replaces the old "Mark this optional section complete" button, which confused people when every field was filled but the tab stayed grey).

| Section | Step | Required to create | Complete when | "None" option |
| :--- | :--- | :--- | :--- | :--- |
| Identity (employee number, title, names, photo) | 1 | employee number, first name, last name | the three required fields | no |
| Personal | 1 | nationality, gender, date of birth | the three required fields; birth date not future, before joining date | no |
| Contact (addresses, work email, emergency) | 1 | work email | present address (flat, building, postal, country, city, mobile) **and** one emergency contact | no |
| Languages | 1 | no | one language | yes ("Not recorded") |
| More details (additional info) | 1 | no | optional; complete once touched or marked reviewed | yes |
| Qualification | 2 | no | one entry | yes ("No formal qualifications") |
| Experience | 2 | no | one entry | yes ("First job") |
| Skills | 2 | no | one entry | yes |
| Awards | 2 | no | optional | yes (default state) |
| Disciplinary | 2 | no | optional; restricted | yes (default state) |
| Family | 3 | no | one family member | yes ("No dependants") |
| Sponsorship | 3 | no | optional; lives inside each family member | yes |
| Religious leave | 3 | no | details text | yes ("Not applicable") |
| Documents | 4 | no | one document | yes ("Add later") |
| Benefits | 5 | no | one benefit | yes |
| Tenancy | 5 | no | all lease fields | yes ("Company-provided or not applicable") |
| Assets | 5 | no | optional | yes |
| Employment (joining date, type, status, legal employer, offer letter, end of service) | 6 | all but end of service | required fields; contract end date when fixed term or temporary | no |
| Placement (organisation unit, designation, grade, reporting manager) | 6 | unit, designation, reporting manager; grade unless outsourced or not permanent/fixed term | required fields | no |
| Work setup (location, shift, arrangement, OT, attendance, outsourced, vendor, portal access, machine code) | 6 | location, shift, arrangement, OT, attendance, outsourced; vendor when outsourced | required fields | no |
| Contract and probation | 6 | no (conditional dates) | dates consistent; probation months when on probation | no |
| Approval rights | 6 | no | one right | yes |

Cross-field rules (unchanged, checked as the user types and again on create): birth date `<=` today and `<` joining date; contract end `>=` joining date; offer date `<=` joining date; confirmation date `>=` joining date; probation months `> 0`; probation end `>=` joining date; benefit, experience, tenancy and visa end `>=` start; document expiry `>=` issue date; air ticket needs sector and amount.

## 5. Step by step: what is on each page and how data entry works

**Pattern for every step:** one scrolling page of **section cards**, each with a title, a one-line purpose, a status badge on the right, and the card's own fields. Cards are collapsible; completed cards collapse to a one-line summary ("Born 12 May 1994 · Indian · Male") with an Edit button. Optional or rarely used fields hide behind "More details" so the first view shows only what matters.

### 5.1 Step 1: Identity & contact
- **Identity card:** profile photo drop zone (round, with crop preview), title as chips (Mr, Mrs, Ms, Dr), first, middle, last name side by side, a live **full name preview**, employee number with an **availability check** ("EMP-2026-004 is free") that appears after the user stops typing.
- **Personal card:** gender as a segmented control; date of birth with a live **age** badge ("32 years") and a warning if under the minimum working age; nationality and country of birth as **searchable country boxes** (UAE first, type to filter, keyboard friendly); marital status chips; blood group as eight chips; height and weight numeric with unit suffix; religion, mother tongue, place of birth under "More details".
- **Contact card:** three parts. (a) **Work email** and personal email. (b) **Present address**, with the **"Permanent address is the same" switch**: on, the permanent block collapses to a read-only summary and stays synchronised; off, it opens empty. (c) **Emergency contacts** as a list of cards with relation chips and a "Copy from a family member" shortcut (appears after step 3 has people).
- **Languages card:** quick-pick chips for the ten listed languages; tapping a chip adds a row with three toggles (Read, Write, Speak) and an Active switch. Anything else uses "Other".
- **More details card (collapsed, optional):** previous nationality, region of birth, first point of entry, date of death (restricted), notes.

### 5.2 Step 2: Career & records
The five sections share one **repeating-entry pattern** (section 6). One card per section, in this order: Qualification, Experience, Skills, Awards, Disciplinary (restricted, collapsed, marked with a padlock when the user lacks the permission).
- **Qualification:** level as chips (10th, 12th, Diploma, Bachelor, Master, PhD, Certification, Other); institution; country and city boxes; month and year as one **month-year picker**; attested switch that reveals the attestation detail; certificate drop zone with preview. Entry summary line: "Master Degree · Heriot-Watt University · 2018 ✓ Attested".
- **Experience:** employer, designation, country and city, a **start to end date range** picker with a live duration ("3 years 2 months") and overlap warning with other jobs; contact details and responsibilities under "More details"; letter upload.
- **Skills:** category chips, a 1 to 5 **rating control** (five dots, keyboard arrows), remarks. Suggested categories are shown as one-tap chips.
- **Awards** and **Disciplinary:** a short entry (type chips, year, remarks). Both start in the "None recorded" state.

### 5.3 Step 3: Family & sponsorship
- **Family card:** each person is one **card** with a photo, name, relation chips, and four **eligibility toggles** (working, air ticket, insurance, other with a text box). Details (phones, email, place of birth) under "More details". Shortcut buttons on a card: **Add as emergency contact**, **Add document for this person**.
- **Sponsorship is a panel inside each family card**, switched on by "Sponsored by the company". It reveals visa start and end, passport number, place of origin and passport expiry, and **reuses the name, relation, mobile and email already entered**, so nothing is typed twice. Passport number is masked after leaving the field.
- **Religious leave card:** one text box with two example prompts and a "Not applicable" option (restricted).
- Empty state: "No dependants" button sets the section to Not applicable.

### 5.4 Step 4: Documents
- One large **drop zone** that accepts several files at once (PDF, JPG, PNG, 10 MB each). Each dropped file becomes a **row in a "To classify" list** with a thumbnail, and an inline mini-form (document type, linked person, code, number, status, issue and expiry dates). A row is saved when its required fields are filled; the file name is only a hint, the type must be chosen.
- **Recommended documents checklist** beside the list (Passport, Emirates ID, Visa, Labour card, Employee data declaration, Health insurance card) as chips that fill in when a matching document is added. Recommendations only; nothing is enforced.
- **Grouped by person:** Employee, then each family member. **Expiry chips** with an icon and words: Expired, Expires in 12 days, Valid. Filter by status and by expiry.
- Download and delete on each row; a deleted row can be undone for 8 seconds.
- Create mode note: "Files are uploaded when you create the employee."

### 5.5 Step 5: Benefits, housing & assets
- **Benefits:** quick-add chips (Accommodation allowance, Air ticket, Medical, Insurance, Transport, Bonus) that open the entry already typed. **Beneficiary** is a picker (Employee, then each family member from step 3). **Air ticket** reveals sector and amount (sector as a route input such as DXB to LHR). The date pair is one range picker with presets "1 year", "2 years", "Contract length".
- **Tenancy card:** lease type chips, name in contract, contract dates as a range, address, active switch. "Not applicable" option.
- **Assets card:** vehicle number, plate number 1 and 2, tag number 1 and 2, company accommodation switch with a details box. Asset register is not built (section 1, decision 2).

### 5.6 Step 6: Job & approval
Five cards, numbered 1 to 5 inside the step:
1. **Employment:** joining date (with relative hint "in 12 days"), employment type chips, status chips (Active, On leave, Inactive), legal employer, organisation type, offer letter reference, end of service.
2. **Placement:** **organisation unit picker** (a tree with search that shows the path "DIEZ › Digital Services › Software"); picking a unit fills business unit, department, section and cost centre as read-only chips; **designation** and **grade** pickers; **reporting manager** picker that suggests the head of the chosen unit ("Suggested: Layla Hassan"); plant admin, plant manager and branch head under "More".
3. **Work setup:** work location, site code, work arrangement chips (On-site, Hybrid, Remote), shift, machine code, vehicle, and Yes/No **switches** for overtime eligible (reveals overtime rate), attendance tracking, outsourced (reveals a required **vendor** picker), full-time availability, portal access requested.
4. **Contract and probation:** contract end date (required for fixed term and temporary, with +6 months, +1 year, +2 years shortcuts), offer and confirmation dates, probation switch that reveals months and end date; the end date is computed from months and joining date and can be overridden.
5. **Approval rights:** repeating entries (application type, approver role chips, priority 1 to 10 slider) with a short note that these are reference data and do not run live workflows, plus the legacy default approval role.
- HR record keeping (date of change, reason for change, last date verified, AD path, organisation, location and area references) sits in a collapsed "HR record" card shown in edit mode only.

## 6. The repeating-entry pattern (replaces "form on top, table below")

The current page makes people fill a form, press a separate Add button and then see a table; many click Next first and lose the entry. New pattern, used by every list section:

1. **Section card** with a count ("2 entries") and a primary button **+ Add qualification**. Empty state shows one sentence, the button, and the "None" option.
2. **Add** opens an **inline editor card** at the top of the list (no drawer, no page jump) with only the required fields visible and the rest under "More details". Buttons: **Save entry** (Enter), **Save and add another**, **Cancel** (Esc).
3. Saved entries are **compact cards**: a one-line summary built from the key fields, status chips (Attested, Expired, Primary), and actions **Edit**, **Duplicate**, **Remove** (with 8-second undo). Clicking Edit expands the same editor in place.
4. **No lost work:** if an editor has content and the user leaves the section, changes step, or presses Create, a prompt appears: "Add this qualification? [Add and continue] [Discard] [Keep editing]". The section shows an amber **Unsaved entry** state until resolved, and Create refuses to run while one exists.
5. Entries drag to reorder where order matters (emergency contacts, languages).
6. Keyboard: Tab through fields, Enter saves, Esc cancels, Delete on a focused card asks to remove.

## 7. Input affordances (replace plain text boxes)

| Data | Control |
| :--- | :--- |
| Country, nationality, language of birth | Searchable combobox, UAE and common countries first, flag, type-ahead, arrow keys |
| Any list of 2 to 6 options (gender, status, employment type, work arrangement, approver role) | Segmented control or chips |
| Eight blood groups | Chip grid |
| Yes/No fields | Switch with the words "Yes" and "No" beside it |
| Dates | Date field with typed entry and calendar, relative hint, shortcuts where useful |
| Date pairs (benefit, tenancy, experience, visa) | One range picker with presets and a duration readout |
| Phone | Country-code selector (UAE default), formatting as typed, validation |
| Email | Format check on blur, with the domain suggested for work email |
| Organisation, designation, grade, vendor, manager | Searchable pickers with context line (path, code, department) |
| Photos and files | Drop zone with preview, size and type checks before upload, progress, replace and remove |
| Rating | Five-dot control |
| Money and numbers | Right-aligned, thousands separators, unit suffix, no spinner arrows |
| Long text | Auto-growing textarea with a character count when limited |

Every control: label above, required marker, helper text below only when needed, error text replaces helper text, minimum height 44 px, visible focus ring, and `aria-describedby` for hints and errors.

## 8. Saving, drafts and creating

- **Autosave draft** every few seconds and on step change to a `DraftStore`. Today it stores in the browser (per user and per draft id); the interface is one small module so the server-side draft from the backend can replace it later. Header shows "Draft saved 10:42" or "Couldn't save, retrying". Files are not stored in the draft; the documents step says so.
- **Resume:** opening New employee with an existing draft shows "Continue the draft for Aisha Rahman (saved 2 days ago) or start a new one".
- **Create employee** is always clickable. If anything required is missing it opens the **"Before you create" panel** (not a disabled button) listing each item with a link that jumps to the field and focuses it. Unsaved entries are listed the same way.
- **On success:** a confirmation screen with the new employee number, a checklist of what is still empty ("Documents, Benefits"), buttons **Open profile**, **Add another employee**, **Create portal user** (when portal access was requested and the backend step exists).
- **Errors from the server** (duplicate employee number, version conflict, validation list) map to the field and its step, with the same jump links.
- **Leaving the page** with unsaved changes asks once; Discard asks for confirmation and deletes the draft.
- Edit and view modes reuse the same rail and cards: view is read-only summaries with **Edit** on each step; edit opens the same editors with changes tracked.

## 9. Visual and accessibility rules

- Theme only from `globals.css` tokens (navy `#252d55` primary, accent blue `#344e96`, tints `#f6f9ff` and `#edf3ff`, emerald, amber and rose for states); no new colours, no decorative gradients behind form content (the old banner stays only as a slim header).
- Cards: radius 16 px, border `slate-200`, 24 px padding, 16 px gaps; section title 16 px semibold, helper 13 px. Rail item height 64 px; all controls at least 44 px.
- Colour is never the only signal: every state has an icon and a word.
- Semantics: the rail is a `nav` with an ordered list and `aria-current="step"`; the active step heading receives focus on change; sections are `section` elements with headings; status changes use `aria-live="polite"`; the entry editors use `role="group"`; drop zones are buttons that also open the file dialog.
- Keyboard-only path through the whole page; Ctrl+S saves the draft; no keyboard trap in pickers.
- Motion: 150 ms reveals; respect `prefers-reduced-motion`.
- Mobile 390 px: single column, no horizontal scroll, sticky footer with Back and Continue, bottom sheet for the summary.

## 10. What stays the same (so nothing breaks)

Field keys, validation rules, dropdown values, `EmployeeRecord`, `extras.fields`, `extras.lists`, `extras.reviewed`, the 18 section codes (they still exist as cards and as keys of the progress map), and every endpoint in `EMPLOYEE-BACKEND-BUILD.md`. Changes that need the backend later, none of them blocking:
1. **"None" options** need a section status `NOT_APPLICABLE` in `employee.tbl_Employee_Section_Progress.completion_status` (a value in an existing text column) and a body on `PUT /:id/sections/:code/complete`.
2. **Separate Work email** is written to `employee.tbl_Employee_Contact.work_email` (this answers open item 3 of the backend document: yes, a separate field).
3. **Profile photo** uses the attachments endpoint (`profilePhoto`).
4. **Sponsorship inside family cards** keeps `tbl_Employee_Family_Sponsorship.family_member_id` set for every sponsored family member.

## 11. Prompts (for Antigravity)

Put this file, `EMPLOYEE-NEW-UI-UX-SPECIFICATION.md` and the Design reference (the artboards) in `docs/`. House rules for all prompts: theme from `globals.css` only, controls at least 44 px, no new libraries unless one is already in the project (report before adding), existing field keys and data shapes unchanged, no mock data added, existing tests keep passing, commit once per prompt.

### UX0 — Discovery (read-only) 🛑
```
Read docs/EMPLOYEE-CREATE-REDESIGN.md and docs/EMPLOYEE-NEW-UI-UX-SPECIFICATION.md. Change nothing.
Report: (1) every file of the employee form and its imports; the exact EmployeeRecord, extras.fields/lists/reviewed and validation functions; how completion is computed today;
(2) existing shared components I can reuse for: stepper (c-stepper-42 or similar), combobox/select, date picker, modal, switch, chips/segmented control, file upload, toast, tooltip, sheet;
the country list source; any phone input; (3) the tokens in globals.css (colours, radii, spacing, focus ring) and the breakpoints used elsewhere; (4) how the form is used in create, edit and view modes and
by which routes; (5) existing unit and component tests for the form; (6) available admin APIs I can use for pickers today (organisation units, designations, grades, vendors) and their response shapes,
versus what needs an adapter; (7) risks. Table "needs | exists? | path | reuse or build".
```
🛑 Send me the report.

### UX1 — Foundation: steps, state, progress engine
```
Read sections 3, 4, 8 and 10. Without changing the visible page yet: create lib/employees/form/steps.ts (six steps, their sections, titles, descriptions, which of the 18 section codes each card
owns), a single form state hook (reducer) holding the unchanged EmployeeRecord and extras shapes plus UI-only state (entry editors, "None" flags, touched), and a pure progress engine:
sectionStatus(section, data, ui), stepStatus(step, ...), requiredToCreate(data) -> list of { sectionId, stepId, fieldKey, label, message }, completeness(data). Implement every row of the table in section 4,
including conditional rules and cross-field date rules, with unit tests for each row and each rule (including "None" and unsaved entry states). Add DraftStore (browser implementation behind an interface:
load, save, clear, list) with tests. Nothing in the UI uses them yet.
```
✅ `feat(employee-form): step model and progress engine`

### UX2 — Shell: vertical rail, summary panel, footer
```
Read sections 2, 3, 8, 9 and the Design reference. Build the new shell for /app/employees/new (and reuse for edit/view): page header with draft status, the vertical rail (rings, connectors, status text, active step expands
to section links that scroll and focus), the summary panel (identity card, "Ready to create n of m", "Still needed" list with jump links, profile completeness), the sticky footer (Back, Skip for now, Continue,
Create), responsive behaviour at 1280 / 1024 / 390 px (summary bar, collapsed rail control with progress, bottom sheet). Free navigation. Live progress from the engine. Focus moves to the step heading on change;
aria-current, aria-live; keyboard path. Steps render placeholders that list their section cards (empty). Screenshots at three widths.
```
✅ `feat(employee-form): rail and shell`

### UX3 — Input kit
```
Read section 7. Build (or wrap existing) reusable controls in components/oms/employees/form-kit: SegmentedChoice, ChipGroup (single/multi), YesNoSwitch, SearchableCombobox (+ CountryBox with UAE first),
PhoneField, DateField (typed + calendar + relative hint), DateRangeField (presets, duration), MonthYearField, RatingDots, MoneyNumberField, AutoGrowTextarea, FileDropZone (preview, validation 10 MB PDF/JPG/PNG, progress state),
OrgUnitPicker (tree with search, shows path), EntityPicker (designation, grade, vendor, manager with context line). Each has label, required marker, helper/error slots, 44px height, focus ring, aria wiring,
disabled and read-only states. Add a Storybook-style demo page at /dev/form-kit (not linked in navigation, removed from production builds) and component tests for keyboard behaviour.
```
✅ `feat(employee-form): input kit`

### UX4 — Repeating-entry kit and steps 2 and 3
```
Read sections 5.2, 5.3, 6. Build EntryList / EntryCard / InlineEntryEditor with: add, save, save-and-add-another, edit in place, duplicate, remove with 8-second undo, "None" option, unsaved-entry guard
(prompt on step change, section collapse and Create; amber Unsaved entry state), reorder where needed, keyboard map. Then build Step 2 (qualification, experience, skills, awards, disciplinary with padlock for restricted)
and Step 3 (family cards with eligibility toggles, sponsorship panel inside each family card reusing name/relation/mobile/email, religious leave, "Add as emergency contact" and "Add document for this person"
shortcuts). Data goes to the unchanged extras.lists keys. Tests for the guard, undo, duplicate, and sponsorship reuse.
```
✅ `feat(employee-form): steps 2 and 3`

### UX5 — Steps 1 and 6
```
Read sections 5.1 and 5.6. Build Step 1 (identity with photo, name preview and employee number availability check; personal with age badge and country boxes; contact with work email, present/permanent with the same-as-present
switch and live sync, emergency contact entries; languages chips with R/W/S toggles; collapsed More details) and Step 6 (employment; placement with OrgUnitPicker, designation, grade, reporting manager suggested from the unit head;
work setup with conditional reveals for overtime rate and vendor; contract and probation with computed end date and shortcuts; approval rights entries; HR record card in edit mode only). Fields keep their keys; the organisation unit
picker writes the existing text fields until the backend org_unit_id is live (adapter in one file). Tests for every conditional reveal and date rule.
```
✅ `feat(employee-form): steps 1 and 6`

### UX6 — Documents and step 5
```
Read sections 5.4 and 5.5. Build the documents step (multi-file drop zone, "to classify" rows with inline mini-forms, linked person, grouping by person, expiry chips with icon and words, status and expiry filters, recommended
documents checklist, undo on delete, in-memory files held until create with the explanatory note) and step 5 (benefits with quick-add chips, beneficiary picker from family, air ticket reveal, range picker with presets; tenancy card
with None option; assets card with vehicle, plates, tags, accommodation). Tests for classification, expiry states, beneficiary list following step 3, and air ticket validation.
```
✅ `feat(employee-form): documents and step 5`

### UX7 — Create flow, drafts, validation, success
```
Read section 8. Connect everything: autosave to DraftStore with status text and resume prompt, Ctrl+S, leave-page guard, Discard confirmation; "Before you create" panel (required items and unsaved entries with jump-and-focus
links); mapping of server errors (duplicate employee number, validation list, version conflict) to field and step; success screen with the checklist of empty sections and the buttons; keep calling the existing create path
(no new API). View and edit modes on the same shell (read-only summaries with Edit per step). Remove the old 18-tab strip and now-unused components. Playwright tests: complete create with minimum data; create with blockers
and jump links; draft resume; unsaved entry guard; duplicate number error.
```
✅ `feat(employee-form): create flow`

### UX8 — Polish, accessibility, QA 🛑
```
Run a full pass: keyboard-only completion of the whole form; screen reader labels and live regions; contrast and focus visibility; 1440 / 1024 / 768 / 390 widths with no horizontal scroll; prefers-reduced-motion; performance
(typing never janks with 10 lists of 20 entries; progress engine recompute under 5 ms); empty, loading, error and restricted states for every section; console clean; screenshots of every step in empty, partly filled,
complete, and error states in docs/evidence/employee-form/. Report defects found and fixed.
```
🛑 ✅ `test(employee-form): accessibility and visual QA`

## 12. Decisions (27 Oct 2026)

| # | Question | Decision |
| :--- | :--- | :--- |
| 1 | Reading of the sketch (Overview, Asset) | Confirmed. Prompts UX0 to UX8 have been run. |
| 2 | Job & approval position | **Last**, as sketched. The "Before you create" panel covers the required fields. |
| 3 | Disciplinary without the sensitive permission | **Shown locked** (padlock, explanation, no data), not hidden. Same for Religious leave and date of death. |
| 4 | Sponsored persons | Must be **family members**; one set of names. |
| 5 | Minimum working age at joining | **18**. Warning shown when the age at joining is under 18. |
| 6 | Drafts | **Browser-only** for now; `DraftStore` interface stays so a server version can replace it. |
| 7 | Portal | Create offers two actions when portal access is requested: **Create without portal access** and **Create and invite to portal**. If portal access is not requested, only Create. |

Follow-ups from these decisions:
- Locked sections (3) show the lock state in the rail and in the "Before you create" panel as "Restricted", never as a missing item, and never block Create.
- Under-18 (5) is a warning with an explicit "Continue anyway" acknowledgement, not a block, unless you say otherwise.
- "Create and invite to portal" (7) calls the existing create path, then the user link/create step from `EMPLOYEE-BACKEND-BUILD.md` (`POST /:id/user/create` or the equivalent you built). If the invite fails, the employee still exists; the success screen shows "Employee created, invitation failed" with a Retry button.

## 13. Review of the built page (27 Oct 2026, from screenshots of steps 1 to 5)

**Verdict.** The shell (rail, summary, footer, draft status, jump links, locked Disciplinary) is in place. **The actual data entry is not built:** steps 1, 4 and 5 still show the text "Card controls and input fields for X will render here in upcoming UX sprints (UX3-UX6)" and a stub "+ Add / Quick configure" button; steps 2 and 3 show empty entry lists with an Add Entry button and no editor. Step 6 was not shown. So UX3 to UX6 have not been delivered, only scaffolded.

| # | Defect | Fix |
| :--- | :--- | :--- |
| 1 | Placeholder text and stub buttons in place of controls (steps 1, 4, 5) | UX3 to UX6 must be re-run; acceptance below |
| 2 | Steps 2 and 3: three narrow cards per row, so editors will not fit; section title repeated as its own subtitle ("Skills / Skills") | Single column, full width, description line |
| 3 | "STEP n OF 6 · x of y done" appears twice; step 3 renders a row of empty ghost cards below | Remove the repeat and the ghosts |
| 4 | "0%" shown twice in the step header | One percentage |
| 5 | Warning triangles and "7 required missing" shown on an untouched form | Neutral until touched or Create is pressed |
| 6 | "Draft saved 16:54" on a form nothing was typed in | "No changes yet" |
| 7 | Step 3 still shows the old Sponsorship (Name, Visa, Active) and Religious leave (Leave Type, Duration) fragments in yellow and green; the Duration select overflows onto the summary panel | Replace per 5.3: sponsorship inside each family card (decision 4), religious leave as text + "Not applicable" |
| 8 | Rail has number circles but no progress ring; step 5 shows the "Family & sponsorship" item clipped under the header; "1 sections" | Rings, sticky rail with own scroll, singular |
| 9 | "Still needed" is one flat list of 17 and is clipped at the bottom | Group by step, internal scroll |
| 10 | Locked Disciplinary has a lock but no reason | One line saying which permission is needed; never counted as missing |
| 11 | Duplicate breadcrumb ("Employees / New" in the top bar and again in the page) | Keep one |
| 12 | "Ready to create 1 of 18" with nothing entered: one item counts as done | Find out which and explain or fix |
| 13 | Create is a single button; the two-button portal choice is not there | Expected until step 6 exists; checked in UX7 |

### UXF1: fix the shell (run first)
```
Read docs/EMPLOYEE-CREATE-REDESIGN.md sections 3, 5, 6, 12 and 13. Fix the shell defects in section 13 (items 2 to 12). Do not change field keys or data shapes.
- Section cards: one column, full width up to 860px, in spec order; card title once, description under it; remove the 3-column grid.
- Show "STEP n OF 6 · x of y done" once; delete the ghost empty cards in step 3; show one percentage in the step header.
- Pristine form: no warning triangles or "n required missing"; show "n required" in neutral colour; switch to the alert state for a step after it was touched or after Create was pressed. Draft status reads "No changes yet" until the first edit.
- Rail: progress ring per step (fills with %, check when complete), sticky below the header with its own scroll and no clipped item, singular "1 section".
- Summary: "Still needed" grouped by step with counts, internal scroll with a max height; explain or fix the one item that is already counted as done.
- Step 3: delete the legacy Sponsorship and Religious leave fragments; render religious leave as a textarea plus "Not applicable"; do not render a standalone sponsorship card (it lives in family cards).
- Locked Disciplinary: keep the lock, add "Restricted. You need <permission name> to view or add entries.", exclude from Still needed.
- One breadcrumb only.
Screenshots at 1440 and 390 px of steps 1 to 6 in docs/evidence/employee-form/.
```
✅ `fix(employee-form): shell defects`

### Acceptance for UX3 to UX6 (add to each of those prompts)
```
Done means: (1) no step shows placeholder text or stub buttons; a test greps the codebase and fails on "will render here" and "Quick configure"; (2) every section in section 4's table has its real controls and its status changes as the user types; (3) a Playwright test completes the required items using only the UI and reaches "Ready to create n of n"; (4) screenshots of each step in empty, partly filled and complete states.
```