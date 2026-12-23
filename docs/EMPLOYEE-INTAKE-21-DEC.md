# Employee intake: vendors send data of their outsourced staff already at DIEZ (21 Dec 2026)

**Status:** agreed 21 Dec 2026 (section 0); **client feedback of 23 Dec in section 0b wins where it differs**; I10 to I12 (supporting documents, their folder, OCR) added 16:50; **hardened with the client's own forms 17:10 (I13 to I16, section 2a)**: `Outsourced_Employee_Data_Template.xls`, `DIEZ - Outsourced Employees Required Documents Check List.docx`, `DIEZ - Outsource Personal Information Form.docx` (copies in `docs/client/`). **SQL:** `intake-01-tables.sql`, then `qa-03-e2e-purge-v3.sql`. **Prompts:** `EMPLOYEE-INTAKE-PROMPTS.md`.

**Why:** the outsourced people already working at DIEZ aren't in OMS yet. Each vendor fills in its own staff, HR checks and completes each entry, and HR imports the approved ones as employees. This is one-off onboarding of the current workforce. New hires keep going through requisition, sourcing and selection.

---

## 0. Decisions (21 Dec 2026)

| # | Decision |
| :--- | :--- |
| I1 | **Separate tables** in their own schema, `intake`. Nothing else in the app reads them |
| I2 | **One menu entry, "Employee intake"**, under Workforce, for HR and Super admin (permissions `INTAKE_MANAGE` and `INTAKE_IMPORT`) |
| I3 | **Review, select, import.** HR reviews each entry, completes the DIEZ fields, approves, ticks the approved entries and imports them. **The import goes through the real employee-create service**, never an SQL copy, so imported people get the same checks, history, encrypted documents and who/when as anyone created by hand |
| I4 | **Vendors reach the form through a secure link**, one per vendor per round, sent to the vendor's registered contact email. Opening it needs a one-time code sent to that same email. No OMS login |
| I5 | **Vendors enter people with an Excel template** (many at once) **or the web form** (one at a time, and for corrections and documents). Documents can also come as one zip file |
| I6 | **Vendors enter only what they know.** HR completes the DIEZ fields during review: employee number, work email, org unit, designation, grade, reporting manager, work location, shift, arrangement, overtime, attendance |
| I7 | **Production runs in the UAE** with in-country storage (confirmed 21 Dec). Intake files use the file-storage layer like everything else, container `employee-intake`. The dev bucket (London) gets test data only (S1) |
| I8 | **Everything ships today:** collection, review, HR completion and import |
| I10 | **Supporting documents per person**, as many as needed, typed by the **employee document types** (`masters.tbl_Employee_Document_Type`). Each one has its number, issue and expiry date as that type's rules ask, so it imports as a proper employee document. "Other supporting document" with a title covers anything else |
| I11 | **A folder of its own in the bucket:** `DIEZ/employee-intake/<round>/<entry>/<file>.bin`, encrypted and id-named like every other file. **Once the entry is approved and imported, its documents appear in the main software** on the employee's Documents tab, copied through file storage into the employee's folder and marked as reviewed by the approving HR user. Until then they're seen only in intake |
| I12 | **OCR while entering data.** When a vendor uploads a passport, Emirates ID or visa, the system reads it on the DIEZ server (the existing employee-document extractors: passport machine-readable zone, Emirates ID front and back, visa), and **suggests** the fields: name, nationality, date of birth, gender, number, expiry. The vendor checks and accepts each one; nothing is filled in silently. For Excel and zip uploads, the system compares what the documents say with what the rows say, and flags differences for the vendor and HR. Nothing is sent outside OMS for reading |
| I13 | **The client's data template is the Excel format.** The upload accepts the client's own file as it is (`.xls` or `.xlsx`, sheet "Master Data", the 25 columns found by their header names, in any order). The template OMS hands out is the same 25 columns in the same order, followed by the Personal Information Form fields and the ID numbers. A vendor that already filled in the client's sheet uploads it unchanged and completes the rest in the form |
| I14 | **The client's Personal Information Form is the field set.** Every field on it is captured (section 2a). Names are stored in capital letters, as the form asks |
| I15 | **The client's checklist is the required documents** (section 2a, `intake.tbl_Required_Document`). The signed Personal Information Form is one of them: OMS fills it in from the entry as a PDF for the employee to sign, and the vendor uploads the signed copy |
| I16 | **HR checks what a file can't prove.** Before approving: the photo meets the client's criteria (latest, white background, formal attire for expats), and for the attested marriage and educational certificates, HR records that the attested original was seen. Approve stays disabled until both are ticked |
| I17 | **Work email is optional for outsourced employees** (21 Dec, 17:55). Employee create (and edit) accepts no work email when the employee is outsourced; when one is given it must still be unique. Internal employees keep the rule. At intake, HR's work email field is optional, prefilled from the template's Email ID |
| I9 | **Personal data is kept only as long as needed.** Emirates ID, passport and visa numbers are encrypted, with a keyed hash used for duplicate checks. After a round closes plus its retention days (default 90), the personal columns are blanked and the files deleted. The row skeleton, events and import results stay |

---

## 0b. Client feedback of 23 Dec 2026 (this section wins over anything below that it contradicts)

| # | Decision |
| :--- | :--- |
| I18 | **Names:** the menu and every screen, email, Excel and PDF say **"Employee data collection"**, and a round is a **"batch"**. Code, routes and tables keep "intake" and "round" |
| I19 | **Field set = James's data template.** Vendors fill in the template's columns (except Employee Id and Age, see I20 and I23), plus only what the client asked for on 23 Dec: onshore or offshore (I21), religion "Other" text, one emergency contact (name, relation from a list, mobile), and the education completion date. **Dropped from the vendor form:** father and mother name, place and country of birth, the home-country emergency contact, relative in DIEZ, address, marriage date. (Columns stay in the database, unused.) The signed Personal Information Form is still a required document; its PDF is filled in with what we have, and the rest is filled in by hand before signing |
| I20 | **No employee number from vendors.** DIEZ is deciding a number series; the Employee Id column is not in the vendor's Excel or form. The employee number is set when the person is imported (Phase 2): from DIEZ's series once decided (a setting), or typed by HR until then. **Vendor staff number is removed** from the form and Excel |
| I21 | **Onshore or offshore, chosen per person.** Onshore: Emirates ID required (number, expiry, front and back), residence visa required unless UAE national. Offshore: **national ID required** (number, expiry if any, copy), Emirates ID optional, **no visa and no labour card**. All other checklist documents are required for both. The ID section is titled "Emirates ID" for onshore and "National ID" for offshore |
| I22 | **Excel rows are matched on the passport number** (everyone has one): a row whose passport number is already in this vendor's batch updates that entry. The Excel template adds one column, Passport Number, to James's columns; ID numbers and expiry dates for the other documents are entered with each document. Zip file names use the passport number: `<passport number>_<document type>.<pdf|jpg|png>` |
| I23 | **Age is never typed:** worked out from the date of birth and shown beside it. A sheet's Age column is ignored (with a warning if it differs) |
| I24 | **Names in Title case** ("Tariq Mansoor"), replacing I14's capitals. Stored and shown that way; the vendor may type in any case |
| I25 | **Required fields are marked** in the form (an asterisk and "Required" for screen readers) and in the Excel template (header note and a legend on the instructions sheet) |
| I26 | **Two approvals before import** (Phase 2): after HR approves, the entry goes through two more approvals on the existing approval engine; import only after the second. Until that exists, **import is switched off** by a setting (`INTAKE_IMPORT_ENABLED=false`); vendors fill in and HR reviews |
| I27 | **Production in the UAE** (confirmed 23 Dec) takes the vendors' real data from **Monday 28 Dec**. The vendor list comes from DIEZ; each vendor is created in Vendors with a contact email before its link is sent |
| I28 | **The product name is one setting** (`APP_DISPLAY_NAME`, front and back end), used in the title bar, login, emails, PDFs and the vendor pages; DIEZ will choose the name |

**Vendor form fields after I19 (R = required):** Salutation R · First, Middle, Last name (R, O, R; Title case) · Email ID (work email, O) · Gender R · Date of birth R (age shown) · Date of joining R · Marital status R · Religion R (Other → text R) · Highest qualification R · University C (degree) · Education completion date R · Nationality R · Onshore or offshore R · Reporting line O · Business unit R · Department R · Section O · Position R · Contract end date O · Work mobile O · Work phone O · Personal email R · Emergency contact: name R, relation R (Father, Mother, Spouse, Brother, Sister, Son, Daughter, Friend, Other), mobile R · Passport number R (the row key).

**Documents after I21:** photo, passport, employment contract, educational certificate(s) (attested), police clearance, signed Personal Information Form: always. Emirates ID (two sides): onshore required, offshore optional. National ID: offshore required. Residence visa: onshore, not UAE national. Marriage certificate (attested): married. Labour card: never required.

## 1. The flow

```
HR: create round ──► add vendors ──► open ──► send links
                                                  │  (email to the vendor's contact)
Vendor: open link ─► one-time code ─► Excel upload / web form / documents zip ─► submit
                                                  │
HR: Review queue ─► open entry ─► complete DIEZ fields ─► Approve / Send back (note) / Reject
                                                  │                      │
                                                  │                      └─► vendor fixes, submits again
HR: tick approved ─► Dry run (per person: would create / would link / fails why) ─► Import
                                                  │
                            employee created (or linked to an existing one) ─► entry IMPORTED / LINKED
```

**Statuses:**
- **Entry:** DRAFT, then SUBMITTED by the vendor, then IN_REVIEW once HR opens it.
- **From IN_REVIEW,** HR chooses APPROVED, SENT_BACK or REJECTED.
  - SENT_BACK goes back to the vendor, who fixes it and submits again.
  - APPROVED ends as IMPORTED (a new employee) or LINKED (matched to an existing employee).
  - HR can reopen an APPROVED entry to IN_REVIEW.
- **Round:** DRAFT, OPEN, then CLOSED. Vendors can edit only while the round is OPEN, and only entries in DRAFT or SENT_BACK. A closed round can still be reviewed and imported.

---

## 2. Data (`intake-01-tables.sql`)

| Table | Holds |
| :--- | :--- |
| `tbl_Round` | name, instructions, status, closes_at, retention_days, who/when |
| `tbl_Round_Vendor` | the vendor in the round. The link token is stored as its SHA-256 only, with issued, expiry and revoked times, opened times, and a lock after too many wrong codes |
| `tbl_Access_Code` | one-time codes, hashed, with expiry and attempts |
| `tbl_Link_Session` | the vendor's signed-in session after the code, hashed, 8 hours |
| `tbl_Upload` | each Excel or zip upload, with the result per row |
| `tbl_Submission` | one row per person: vendor fields, HR fields, status, duplicate match, decision, import result, who/when |
| `tbl_Submission_File` | documents per person: the document type code, title (for "Other"), number (encrypted, with a keyed hash), issue and expiry dates, issuing country, the OCR state and confidence and **the names** of the fields read (never their values), and after import the employee file it became |
| `tbl_Event` | append-only: who did what, when (HR user, the vendor link, or the system), never personal data |
| `tbl_Import_Batch`, `tbl_Import_Row` | each dry run and import, and the result per person (append-only) |

**The fields:**
- **Vendor fields:**
  - vendor staff number, title, first, middle and last name, name in Arabic;
  - nationality, gender, date of birth, marital status;
  - mobile, personal email, address (emirate, area, building, flat), emergency contact;
  - Emirates ID number and expiry, passport number, country and expiry, visa number and expiry, labour card number and expiry;
  - job title (the vendor's words), department and site (the vendor's words), DIEZ supervisor (name as they know it);
  - deployment date at DIEZ, contract end date, education level, a note.
- **HR fields:** see I6.

### 2a. The client's data, field by field (I13, I14)

**From the client's data template, sheet "Master Data"** (header → intake column; R = required to submit, C = required when, O = optional):

| Template header | Column | | Notes |
| :--- | :--- | :--- | :--- |
| Employee Id | `diez_employee_no` | O | The DIEZ employee number, if the person already has one. Prefills HR's employee number and is used for the duplicate check |
| Salutation | `title_code` | R | Mr., Mrs., Ms., Dr. (the masters list) |
| Employee Name | `full_name` | O | Built from the parts when empty; a warning when it differs from them |
| First Name, Middle Name, Last Name | `first_name`, `middle_name`, `last_name` | R, O, R | Capital letters |
| Email ID | `work_email` | O | The DIEZ work email if the person has one. Prefills HR's work email |
| Gender | `gender` | R | |
| Date Of Birth | `date_of_birth` | R | Age 18 to 70 |
| Age | (not stored) | — | Worked out from the date of birth; a warning when the sheet's value differs by more than 1 |
| Date Of Joining | `deployment_date` | R | Not in the future |
| Marital Status | `marital_status` | R | Single, Married, Divorced, Widowed |
| Religion | `religion_code` | R | The masters list |
| Highest Qualification | `education_level` | R | The masters list |
| University | `university_name` | C | Required for a degree (bachelor or higher) |
| Nationality | `nationality_code` | R | The masters list; also decides the visa rule |
| Reporting Line | `supervisor_text` | O | Suggests HR's reporting manager (name search) |
| Business Unit | `business_unit_text` | R | Suggests HR's org unit |
| Department Name | `department_text` | R | Suggests HR's org unit |
| Section | `section_text` | O | Suggests HR's org unit (most specific wins) |
| Position | `job_title_vendor` | R | Suggests HR's designation |
| Contract End Date | `contract_end_date` | O | After the date of joining |
| Work Mobile Number | `work_mobile` | O | UAE mobile |
| Work Phone | `work_phone` | O | UAE landline |
| Personal Email | `personal_email` | R | |

**From the client's Personal Information Form** (the template OMS hands out carries these after the 25 columns; the web form has them all):

| Form field | Column | | Notes |
| :--- | :--- | :--- | :--- |
| Father Name, Mother Name | `father_name`, `mother_name` | R | Capital letters |
| Place of Birth, Country of Birth | `place_of_birth`, `country_of_birth_code` | R | |
| Mobile Number (971) | `mobile` | R | UAE mobile, starts 971 |
| Marriage Date | `marriage_date` | C | When married; not before the 18th birthday |
| Country of Education | `country_of_education_code` | C | With University |
| Relative working in DIEZ (yes or no), Relative Name, Relation | `has_relative_in_diez`, `relative_name`, `relative_relation` | R, C, C | Name and relation when yes. HR sees it as a flag on the entry |
| Emergency contact in UAE: name, relation, mobile (971), landline, emirate (city) | `emergency_name`, `emergency_relation`, `emergency_mobile`, `emergency_landline`, `emergency_emirate` | R, R, R, O, R | |
| Emergency contact in home country: name, relation, mobile | `home_emergency_name`, `home_emergency_relation`, `home_emergency_mobile` | R | Any country's number, international format |
| Declaration and signature | `declaration_signed`, `declaration_date` + the signed form (document) | R | The vendor confirms the employee signed; the signed form is uploaded |

**ID numbers** (not on the client's sheet, needed for the employee record and the duplicate check; the template carries them as extra columns): Emirates ID number and expiry (R), passport number, issuing country and expiry (R), residence visa number and expiry (C: not UAE nationals), labour card number and expiry (O). OCR suggests them from the documents.

**The client's required documents** (`intake.tbl_Required_Document`, seeded by `intake-01-tables.sql`; each imports as the employee document type shown in the file's report):

| Document | Client's note | Rule | HR check |
| :--- | :--- | :--- | :--- |
| Passport size photo | Latest; white background; expats in formal attire (formal shirt and tie) | Always | Photo meets the criteria (I16). Becomes the profile photo |
| Passport | Clear colour copy | Always | |
| Residency visa | Copy | Not UAE nationals | |
| Employment contract | Copy | Always | |
| Emirates ID | Front and back copy | Always, both sides | |
| Marriage certificate | Original, attested; if applicable | Married | Attested original seen (I16) |
| Educational certificate(s) | Original, attested | Always, one or more | Attested original seen (I16) |
| Police clearance certificate | Copy | Always | |
| Personal information form, signed | Capital letters, signed by the employee | Always | |

An entry can't be submitted until every document its rules require is there (both sides of the Emirates ID). Documents beyond the checklist go in as other types or "Other supporting document".

### 2b. Where each field lands in the employee record

Sources: **Vendor** (intake, checked by HR), **HR** (filled at review), **System** (set by the import), **Later** (not collected by intake; the section stays open on the employee to fill in afterwards, by HR or the employee's self-service).

| Employee section (table) | Field | Source |
| :--- | :--- | :--- |
| Identity (`tbl_Employee`, `tbl_Employee_Core`) | employee number (`employee_code`) | HR (prefilled from the template's Employee Id) |
| | title, first, middle, last name | Vendor |
| | profile photo | Vendor (the checklist photo, after HR's criteria check) |
| | joining date | Vendor (Date Of Joining) |
| | employment type, employment status | System: outsourced, active |
| | legal employer (`organization_*`) | System: the vendor |
| | machine code, offer letter reference, end of service | Later |
| Personal (`tbl_Employee_Personal`) | nationality, gender, date of birth, religion, marital status | Vendor |
| | place of birth, country of birth | Vendor (Personal Information Form) |
| | anniversary date | Vendor (Marriage Date) |
| | mother tongue, height, weight, blood group | Later |
| Contact (`tbl_Employee_Contact`) | work email | HR (prefilled from the template's Email ID) |
| | personal email, mobile | Vendor |
| | alternate mobile | Vendor (Work Mobile Number) |
| | residence phone, website, professional profile | Later |
| Address (`tbl_Employee_Address`) | present and home addresses | Later (the client's forms don't ask) |
| Emergency contacts (`tbl_Employee_Emergency_Contact`) | contact 1: name, relationship, mobile, phone (landline), remarks "Emirate: …"; primary | Vendor (UAE contact) |
| | contact 2: name, relationship, mobile, remarks "Home country" | Vendor (home-country contact) |
| Family (`tbl_Employee_Family`) | father and mother: full name, relationship (not dependants; no eligibility) | Vendor (Father Name, Mother Name) |
| | spouse, children, sponsorship | Later |
| Qualification (`tbl_Employee_Qualification`) | qualification type, institution, country, attested (yes, with "Attested original seen by HR on …"), attachment (the educational certificate) | Vendor + HR's check |
| | specialization, completion year, marks | Later |
| Placement (`tbl_Employee_Assignment`) | org unit (and its business unit, department and section names) | HR (suggested from the vendor's Business Unit, Department, Section) |
| | designation | HR (suggested from Position) |
| | grade | HR, optional for outsourced staff |
| | reporting manager | HR (suggested from Reporting Line) |
| | work location, shift, work arrangement, overtime, attendance | HR |
| | outsourced, vendor | System: yes, the vendor |
| | contract end date | Vendor |
| | office extension | Vendor (Work Phone) |
| | probation | System: not applicable |
| | cost centre, site, room, vehicle, accommodation, portal access | Later |
| Documents (`tbl_Employee_Document`, `tbl_Employee_File`) | every checklist document, with type, number, issue and expiry dates, issuing place; accepted by the approving HR user | Vendor + HR |
| More details (`tbl_Employee_Additional_Info`) | additional notes: "Relative working in DIEZ: <name>, <relation>" when yes | Vendor (Personal Information Form) |
| | previous nationality, region of birth, first point of entry, directory reference | Later |
| Languages, skills, experience, awards, disciplinary, benefits, tenancy, approval rights, religious leave | everything | Later |

**Covered at import:** everything employee create requires: employee number, names, nationality, gender, date of birth, work email, org unit, designation, reporting manager, work setup, outsourced and vendor, joining date, type, status, legal employer, Emirates ID and passport with dates. So every approved entry imports without a manual step on the employee afterwards.

**Not on the client's forms but in the employee record:** address, languages, blood group, mother tongue, spouse and children. They stay open on the employee after import (Later). If the client wants any of them at intake, each is one optional section in the vendor form.

**Required to submit (vendor):** everything marked R above, the C fields whose condition holds, and the checklist documents. (The earlier short list below is kept for reference; this section wins where they differ.)

**Earlier list:** first and last name, nationality, gender, date of birth, mobile, Emirates ID number and expiry, a copy of the Emirates ID, passport number, country and expiry, a copy of the passport, job title, department (their words) and deployment date. The visa number, its expiry and a copy are also required unless the nationality is UAE.

**Checks, with every message in words:**
- Emirates ID: 15 digits, starting 784, with a valid check digit.
- Date of birth: age 18 to 70.
- Mobile: a UAE number, stored in international format.
- Email: a valid format.
- Nationality: from the masters list.
- Expired documents: warned, not refused.
- Deployment date: not in the future.
- The same staff number twice in one vendor's round: the second upload updates the first.

**OCR differences:** `ocr_mismatch_json` on the entry lists field names and the document they came from, for example "date of birth: passport". It never holds values.

**Duplicates,** checked on submit and when HR opens an entry, by Emirates ID hash then passport hash:
- **EXISTING_EMPLOYEE:** matches someone already in OMS, using the employee module's own hash of document numbers.
- **SAME_VENDOR_TWICE.**
- **OTHER_VENDOR:** another vendor submitted the same person.

HR sees the match without the number.

---

## 3. Rules

**R1 Rounds (INTAKE_MANAGE).**
- **Create:** name, instructions, closing date, retention days and vendors (active vendors only).
- **Open:** opening needs a working mail sender. Without one, the round can't open, and the reason is shown in words.
- **Close:** at closes_at, or by hand.
- **Changes:** a change to a round needs a reason and writes an event.

**R2 Links.**
- **Send link** makes a new token (32 random bytes), stores only its hash, and emails the link to the vendor's contact email.
- The screen shows the link **once**, with Copy, so HR can also forward it.
- Sending again revokes the old link.
- A link expires at the round's closing date. HR can revoke it at any time.
- The link URL is `/intake/<token>`. The token is never logged: request logging masks that path.

**R3 One-time code.**
- 6 digits, valid 10 minutes, emailed to the vendor's contact email. The screen shows that address masked, for example `a•••@vendor.ae`.
- Limits: 3 codes per 15 minutes, and 5 wrong tries lock the link for 30 minutes.
- Every refusal gets the same generic answer, so nobody can probe which links exist.
- A correct code starts an 8-hour session: an httpOnly, Secure, SameSite=Strict cookie, scoped to the vendor intake API and to that one vendor link.

**R4 Vendor entry.**
- **The list:** the vendor sees only its own entries in this round, each with its status and, for sent-back ones, HR's note.
- **Web form:** one person per entry, grouped as Personal, Contact, IDs, Work at DIEZ and Documents. It has the same input controls as the employee create page.
- **Excel template (I13):**
  - downloaded per round: sheet "Master Data" with the client's 25 columns in the client's order, then the Personal Information Form fields and the ID numbers; an instructions sheet (what each column means, R/C/O, the document type codes for the zip);
  - drop-down lists for salutation, gender, marital status, religion, qualification, nationality, country, emirate and yes/no;
  - no sample person (the client's sample row of "Xxxx" values is never copied).
- **The client's own sheet:** the upload also takes the client's `Outsourced_Employee_Data_Template.xls` filled in as it is. Columns are found by header name (case and spaces ignored); rows full of "Xxxx" placeholders are skipped with a note; missing Personal Information Form fields leave the entry as a draft to finish in the form. Both `.xls` and `.xlsx` are read.
- **Upload:** up to 1,000 rows and 5 MB, checked row by row.
  - New staff numbers create entries.
  - Known ones update entries that are still editable.
  - Locked ones are skipped, with the reason.
  - The result shows created, updated and failed counts, with the row number and the reason in words.
- **Documents per person (I10):** the Documents section lists the document types that apply to outsourced staff (from the registry's `applies_to`), the required ones first: Emirates ID, passport, and visa unless the nationality is UAE. For each document the vendor uploads the file (two sides where the type has two) and fills in its number and dates as the type's rules ask. "Add another document" offers every other type and "Other supporting document" with a title. Documents can be replaced while the entry is editable; the old version is kept until import, then only the current one is imported.
- **Documents zip:** file names follow `<staff number>_<type code>[_<n>].<pdf|jpg|png>`, for example `A1023_PASSPORT.pdf` or `A1023_DEGREE_CERTIFICATE_2.pdf`. Files that don't match a staff number or a type are listed and not stored. The template's instructions sheet lists the type codes.
- **File checks:** the type's own allowed content types and size limit (default PDF, JPG or PNG, 10 MB; photo 5 MB); the file's content must match its type; the same scan as other uploads.

**R4a OCR (I12).**
- **Start from documents:** on Add employee, the vendor can begin with "Start from documents": upload the passport and the Emirates ID first. The system reads them and opens the form with the suggested fields marked "Read from passport: check", each with Accept or Change. Nothing is saved until the vendor saves.
- **While editing:** uploading a passport, Emirates ID or visa to an entry offers its suggestions the same way, for fields that are empty or different.
- **Reading:** the existing extractors of the employee documents module, by the type's `extractor_code` (passport machine-readable zone first; Emirates ID and visa text recognition in English and Arabic), within `EXTRACT_TIMEOUT_MS` and `EXTRACT_CONCURRENCY`. On the DIEZ server only.
- **Suggestions go to the browser once and aren't stored.** The file row keeps only the OCR state, the confidence, and the names of the fields read.
- **Excel and zip:** after a zip is stored, the documents are read in the background and compared with the entry. Each difference is a warning in words for the vendor and HR, for example "The passport shows a different date of birth". Warnings don't block submitting; HR decides.
- **Low confidence** (below 0.80) shows "Couldn't read this clearly: type it in". A failed read never blocks anything.
- **Personal Information Form (I15):** on each entry, "Download the form to sign" makes a PDF laid out like the client's form, filled in from the entry in capital letters, with blank signature and date lines. The vendor has the employee sign it, then uploads it as the "Personal information form, signed" document and ticks "The employee signed the form" with the date. The blank client form is also offered.
- **Submit:** one entry, or all ready drafts. An entry with missing required fields stays a draft, and the missing fields are shown.

**R5 Review (INTAKE_MANAGE).**
- **The queue:** filters by round, vendor, status, match and "has warnings"; search by name or staff number.
- **The entry page:**
  - the vendor data with each warning beside its field;
  - the documents, opened through the API with an audit row;
  - the HR fields, using the same pickers as employee create;
  - a match banner.
- **ID numbers** stay masked unless the user also holds `EMPLOYEE_SENSITIVE_VIEW`.
- **Suggestions for the HR fields:** the vendor's Business Unit, Department and Section text suggest an org unit (closest name match, most specific first); Position suggests a designation; Reporting Line suggests a manager; Email ID and Employee Id prefill the work email and employee number. Each suggestion is marked and needs HR's confirmation.
- **HR checks (I16):** "Photo meets the criteria" (shown beside the photo with the client's criteria), and on each attested certificate "Attested original seen" (records who and when).
- **Decisions:** Approve needs the HR fields complete and the I16 checks ticked. Send back and Reject need a note, which the vendor sees for a send-back. Bulk approve and bulk send back are allowed.
- **Changes by HR:** HR may correct vendor fields while the entry is IN_REVIEW. Each change writes an event: the field name only, never its value.

**R6 Import (INTAKE_IMPORT).**
- **Dry run:** runs on the ticked APPROVED entries. Each person is checked through the employee-create validation inside a transaction that is rolled back. The result per person is "would create", "would link to <employee>" or "fails: <reason in words>".
- **Import:** each person in their own transaction, through the employee-create service and the employee documents commit path:
  - identity, personal (father and mother name, place and country of birth, religion, marital status and marriage date), contact (personal and work mobile, work phone, emails) and both emergency contacts;
  - qualification (highest qualification, university, country of education) as a Qualification entry;
  - every field as section 2b says (father and mother as family members, the two emergency contacts, the qualification with its attested certificate, relative in DIEZ in More details);
  - employment: joining date = deployment date, outsourced, active, legal employer = the vendor;
  - placement and work setup from the HR fields, with vendor = the vendor;
  - documents (I11): every current document of the entry, copied through file storage from `DIEZ/employee-intake/…` into the employee's folder and committed through the employee documents path with its type, number, dates and issuing country, marked as reviewed and accepted by the HR user who approved the entry; the photo becomes the profile photo. The intake file row keeps the employee file id it became;
  - created by the HR user, with the reason "Imported from employee intake: <round name>".
- **Existing employees:** for an EXISTING_EMPLOYEE match, HR chooses Link (the entry becomes LINKED, and nothing on the employee changes) or Reject.
- **Never twice:** an entry is never imported twice, and a failed entry stays APPROVED with its reason.
- **Not created at import:** employee portal logins (later).

**R7 Retention.** A daily job runs for rounds that are CLOSED and past their retention days, and for imported entries 30 days after import:
- personal columns blanked;
- files deleted through `FileStorage.deleteForRetention` (container `employee-intake` added to the allowed list, spec S8 of the storage file);
- `purged_at` set and an event written.

---

## 4. Screens

**Management:** Workforce › Employee intake, at `/app/workforce/intake`, with tabs (`?tab=`):
- **Rounds:**
  - **List:** name, status, closes, vendors, and entries by status.
  - **New round:** `/app/workforce/intake/rounds/new`.
  - **Round page:** `/app/workforce/intake/rounds/[roundId]`. Per vendor it shows the link state (Not sent, Sent, Opened, Locked, Revoked), last opened, and entries by status, with the actions Send link, Copy link (once), Revoke, Add vendors, Open, Close, and Export to Excel (numbers masked).
- **Review:** the queue (R5), with checkboxes, bulk Approve and Send back, and **Import selected**, which opens the dry-run results and then Confirm import.
- **Imports:** the batches and their per-person results.
- **The entry page:** `/app/workforce/intake/submissions/[submissionId]`, with previous and next in the queue.

**Vendor link** (public, outside `/app`, mobile-first, 390 px up):
- **`/intake/[token]`:** the round name, the vendor name, the closing date and the masked email, with **Send me a code**, then entering the code.
- **`/intake/[token]/employees`:**
  - the list with statuses and HR notes;
  - Add employee;
  - Download template, Upload Excel and Upload documents (zip);
  - Submit ready entries;
  - Sign out.
- **`/intake/[token]/employees/new` and `/[submissionId]`:** the form, locked when not editable. New entries can begin with **Start from documents** (R4a). The Documents section is a checklist by type with upload, number and dates per document, "Add another document", and the OCR suggestions with Accept or Change.

English for now. The layout works right to left too, so Arabic can be added later.

---

## 5. API (base `/api/v1`)

| Route | Who | Purpose |
| :--- | :--- | :--- |
| `GET /intake/rounds`, `POST /intake/rounds`, `GET /intake/rounds/:id`, `PUT /intake/rounds/:id` (reason, rowVersion) | INTAKE_MANAGE | R1 |
| `POST /intake/rounds/:id/open`, `/close`, `/vendors` `{ vendorIds }` | INTAKE_MANAGE | R1 |
| `POST /intake/round-vendors/:id/send-link` → `{ link }` once; `POST /intake/round-vendors/:id/revoke` | INTAKE_MANAGE | R2 |
| `GET /intake/rounds/:id/export.xlsx` | INTAKE_MANAGE | Entries, numbers masked |
| `GET /intake/submissions?roundId=&vendorId=&status=&match=&warnings=&q=&page=` | INTAKE_MANAGE | The queue |
| `GET /intake/submissions/:id`, `GET /intake/submissions/:id/files/:fileId` | INTAKE_MANAGE | Entry; file streamed with an audit row |
| `PUT /intake/submissions/:id` (vendor-field corrections), `PUT /intake/submissions/:id/hr` (HR fields), both with `rowVersion` | INTAKE_MANAGE | R5 |
| `POST /intake/submissions/:id/decision` `{ decision: START_REVIEW, APPROVE, SEND_BACK, REJECT, REOPEN, note }`; `POST /intake/submissions/bulk-decision` `{ ids, decision, note }` | INTAKE_MANAGE | R5 |
| `POST /intake/import` `{ submissionIds, dryRun, links: [{ submissionId, employeeId }] }` | INTAKE_IMPORT | R6, result per person |
| `GET /intake/imports`, `GET /intake/imports/:batchId` | INTAKE_MANAGE | History |
| `GET /intake/link/:token` | public | Round, vendor, closing date, masked email; the same 404 for invalid, expired or revoked links |
| `POST /intake/link/:token/code`, `POST /intake/link/:token/verify` `{ code }` | public, rate-limited | R3; verify sets the session cookie |
| `GET`/`POST /intake/vendor/submissions`, `GET`/`PUT`/`DELETE /intake/vendor/submissions/:id` (`rowVersion`; delete drafts only) | link session | R4 |
| `GET /intake/vendor/document-types` | link session | The types that apply to outsourced staff, with their rules (number, dates, sides, sizes) |
| `POST /intake/vendor/submissions/:id/files` (multipart: `docTypeCode`, `title`, `documentNumber`, `issueDate`, `expiryDate`, `issuingCountry`, `side`) → `{ fileId, extract: { status, confidence, suggestions } }`; `DELETE …/files/:fileId` | link session | R4, R4a. `suggestions` is returned once and never stored |
| `POST /intake/vendor/start-from-documents` (multipart: passport, Emirates ID) → `{ submissionId (draft), suggestions }` | link session | R4a |
| `POST /intake/vendor/submit` `{ ids }` (empty = all ready drafts) | link session | R4 |
| `GET /intake/vendor/template.xlsx`, `POST /intake/vendor/upload`, `POST /intake/vendor/documents-zip` | link session | R4 |
| `POST /intake/vendor/sign-out` | link session | Ends the session |

**Errors** (in words): `INTAKE_LINK_INVALID` 404, `INTAKE_CODE_INVALID` 401, `INTAKE_LOCKED` 429, `INTAKE_ROUND_CLOSED` 409, `INTAKE_NOT_EDITABLE` 409, `INTAKE_CHANGED` 409, `INTAKE_VALIDATION` 422 (fields and reasons), `INTAKE_HR_INCOMPLETE` 422, `INTAKE_NO_MAIL_SENDER` 503, plus the file errors of the employee documents module.

**Dev and test only:** `GET /test-support/e2e/intake-code/:roundVendorId` returns the latest code for a ZZ_E2E round. It exists only under the same guards as the purge (IB4).

---

## 6. Tests

| ID | What |
| :--- | :--- |
| IK-1 | Round lifecycle; a round won't open with no mail sender; a link is shown once, its hash stored, the old link revoked on resend; the token never appears in logs (log scan) |
| IK-2 | Code: sent, expired, wrong 5 times → locked; rate limit; the cookie only works for its own vendor link; another vendor's entry → 404 |
| IK-3 | Web form: required fields, EID check digit, the UAE-national visa rule, warnings; submit moves ready drafts only |
| IK-4 | Excel: the template downloads with the client's 25 columns first, in order; the client's own `.xls` (a copy of `docs/client/Outsourced_Employee_Data_Template.xls` with one synthetic row in place of the "Xxxx" row) uploads unchanged and makes a draft that asks for the form fields; an upload creates, updates and skips locked rows with reasons; the "Xxxx" placeholder row is skipped with a note; 1,001 rows refused; a wrong file type refused |
| IK-4a | Client rules: required and conditional fields as section 2a (marriage date when married, university with a degree, relative details when yes, visa unless UAE); names saved in capitals; age difference warning; the checklist blocks submit until every required document is there (both Emirates ID sides); the filled-in Personal Information Form PDF downloads with the entry's values |
| IK-7a | HR checks: approve stays disabled until "Photo meets the criteria" and every "Attested original seen" is ticked; who and when are recorded; org unit, designation and manager suggestions come from the vendor's text and need confirming |
| IK-5 | Documents: several per person by type, with number and dates per the type's rules; "Other" with a title; zip by naming rule; type, size and content checks; objects under `DIEZ/employee-intake/`; bytes in storage differ from the plaintext |
| IK-11 | OCR: a generated passport image with a valid machine-readable zone gives the right suggestions; Start from documents opens a draft with them marked; nothing is stored but field names and confidence (a database scan for the values finds none); a zip passport whose date of birth differs from the Excel row gives a warning; a blank image gives "Couldn't read this clearly" and blocks nothing |
| IK-6 | Duplicates: existing employee, same vendor twice, other vendor; numbers never in responses without EMPLOYEE_SENSITIVE_VIEW |
| IK-7 | Review: approve needs the HR fields; send back reaches the vendor with its note and is editable again; bulk decisions; events written (field names only) |
| IK-8 | Import: dry run changes nothing; import creates the employee with every current document (on the employee's Documents tab, accepted, with number and dates) and the profile photo, and the outsourced vendor; link to existing; never twice; a failure stays APPROVED with its reason |
| IK-9 | Access: no INTAKE_MANAGE → 403 and no menu entry; HR and Super admin see it; vendor link routes refuse an OMS token |
| IK-10 | Retention: an injected clock blanks the personal fields and deletes the files |
| IK-E2E | Browser, ZZ_E2E data (round named `ZZ_E2E…`, ZZ vendor), purged afterwards: HR creates a round and sends the link → the vendor opens it, gets the code, uploads Excel and a zip, submits → HR sends one back → the vendor fixes it → HR completes, approves, dry-runs and imports → the employee opens in Employees with its documents. Screens at 390 and 1440 px; axe |

---

## 7. Open items

1. **Employee number:** does employee create generate it, or does HR type it? The build checks. If HR types it, the HR fields include it, as they do now.
2. **Work email:** decided (I17): optional for outsourced employees, unique when given.
3. **Mail sender in production:** links and codes need it working. Without it, rounds can't open.
4. **Which vendors:** the real vendors must exist in the vendor master first (DIEZ creates them, M4).
5. **Required fields:** section 2a marks what the client's forms imply; the client's forms don't say which fields are optional. Confirm with the client, especially Religion, Father and Mother name and the home-country emergency contact.
6. **Employee record gaps (section 2b):** father and mother go in as family members, "relative working in DIEZ" goes into More details as a note, and Work Phone into the office extension. If the client wants proper fields for the relative or the parents, that's a small employee-record change later.
7. **Extra sections:** address, languages, blood group, mother tongue, spouse and children aren't on the client's forms; they stay open after import unless the client wants them at intake.