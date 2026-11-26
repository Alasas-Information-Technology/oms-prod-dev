# Vendor portal: build spec, phase 1 (26 Nov 2026)

What to build first. The design and its reasons are in `VENDOR-PORTAL-REDESIGN.md`; the drawn screens are on the canvas "Vendor Portal Mobile" (https://claude.ai/artifact/8BGNzX84JcVCqofBenifYE). Data: `vendor-portal-01-phase-1.sql`. Prompts: `VENDOR-PORTAL-PROMPTS.md`.

This spec builds on `SOURCING-PHASE-1-SPEC.md`. Its vendor API (section 8.2) stays as it is, with the additive changes in section 7.2 here. **The front-end prompt SU2 of the sourcing series is replaced by VU2 of this series**: do not run SU2.

---

## 0. Decisions in force

| # | Decision |
| :--- | :--- |
| 1 | Mobile first; it also works on a desktop browser. A responsive web portal, installable on the home screen. No native app |
| 2 | Names: **Tenders** (was vendor requisitions), **Awarded** (requisitions awarded, was purchase orders), Invoices, People |
| 3 | Invoices show status only; nothing is uploaded. One invoice per month: Work approved → Invoice approved → With Finance → Funds released |
| 4 | Invoice status: the month's accepted work reports make "Work approved"; the department approves the invoice; Finance marks "With Finance" and "Funds released". Oracle later |
| 5 | Vendors see amounts: the approved value and the amount released |
| 6 | Several users per vendor. A vendor admin adds, removes and promotes colleagues |
| 7 | **English and Arabic at launch**, with right-to-left layout in Arabic |
| 8 | The document list is set by HR, for company documents and for each person's documents |
| 9 | Joining date: the vendor confirms or proposes a date; the line manager confirms the first day |
| 10 | The DIEZ logo already exists in `oms-prod-dev` source; it is reused, not redrawn |

**Phase 1 (this spec):**
- the portal shell, Home and Tenders (on the sourcing API);
- the account area: company profile, company documents, users, preferences, notifications, help;
- for HR: the document requirements settings and the company document review queue.

**Phase 2 (section 10, not frozen):** Awarded, People and Invoices. They need the selection, onboarding and Work Completion Report modules first. Until then their tabs are hidden.

---

## 1. Who does what

| Who | Role | Can |
| :--- | :--- | :--- |
| Vendor coordinator | `VENDOR` (exists) | Tenders, CVs, company documents (view and upload), profile (view), notifications, own preferences |
| Vendor admin | `VENDOR` plus the new `VENDOR_ADMIN` | All of the above, plus managing the vendor's users |
| HR | `HR` (sets the requirements and reviews), `HR_SPECIALIST` (reviews) | Set the document requirements; review company documents |
| Admin | `SUPER_ADMIN`, `SYSTEM_ADMIN` | Everything |

| Permission (new unless marked) | Granted to |
| :--- | :--- |
| `VENDOR_SOURCING_RESPOND` (exists, from SC1) | VENDOR |
| `VENDOR_COMPANY_VIEW` | VENDOR |
| `VENDOR_COMPANY_DOCUMENTS_MANAGE` | VENDOR |
| `VENDOR_USERS_MANAGE` | VENDOR_ADMIN |
| `VENDOR_DOCUMENT_REQUIREMENTS_MANAGE` | HR, SUPER_ADMIN, SYSTEM_ADMIN |
| `VENDOR_DOCUMENT_REVIEW` | HR, HR_SPECIALIST, SUPER_ADMIN, SYSTEM_ADMIN |

The vendor is always taken from the caller's own user record, through the vendor guard of sourcing spec 8.2. It is never read from the request. Another vendor's ids answer **404**.

---

## 2. Language and layout (Arabic at launch)

**L1. Languages.**
- The portal offers `en` and `ar`.
- The user's choice is stored in `vendor.tbl_Vendor_User_Preference.language`.
- On the first visit, before a choice exists, the portal uses `ar` if the browser's first language is Arabic, and `en` otherwise.

**L2. Language of API texts.**
- Every `/vendor/*` request carries `Accept-Language: en` or `ar`; the client always sends the user's chosen language.
- The API answers every server sentence in that language. Any other value means `en`.
- Responses carry `Content-Language`.

**L3. Server sentences.**
- Texts live in `*.texts.ts` files as ICU MessageFormat strings, one set for `en` and one for `ar`, formatted with the `intl-messageformat` package.
- Arabic plurals use all six categories: zero, one, two, few, many, other.
- No sentence is built by joining fragments.

**L4. Numbers, dates and money.**
- Western digits (0–9) in both languages: format with `en-AE` and `ar-AE-u-nu-latn`.
- Gregorian calendar.

| | English | Arabic |
| :--- | :--- | :--- |
| Date | "Thu 27 Nov" | "الخميس 27 نوفمبر" |
| Time | "23:59 Dubai time" | "23:59 بتوقيت دبي" |
| Money | "AED 12,500" | "12,500 درهم" |

**L5. What is not translated.**
- Names, company names, reference numbers, emails, phone numbers, file names and anything a user typed stay as written.
- In the browser they are wrapped in `<bdi>` so they never break the line direction.
- Phone numbers, IBANs and codes are always left to right.

**L6. Content with two languages.**

| Content | Arabic source | Rule |
| :--- | :--- | :--- |
| Decline reasons | New column `label_ar` | |
| Countries | Arabic names in `countries.ts`, from Unicode CLDR (source noted in the file) | |
| Document requirements | `name_ar` and `description_ar` | `name_ar` is required while a requirement is active |
| Tender brief | New sourcing setting `vendor_brief_template_ar` | If it is empty, the Arabic portal shows the English brief inside a left-to-right block, with the notice "التفاصيل متاحة باللغة الإنجليزية فقط." ("The brief is available in English only.") |

**L7. Layout.**
- Vendor pages set `<html lang>` and `dir` (`rtl` for Arabic).
- CSS uses logical properties only (`margin-inline`, `padding-inline`, `inset-inline`, `text-align: start`).
- Directional icons (back, chevrons, arrows) mirror in Arabic.
- The money track and step lists run right to left in Arabic.
- Nothing is placed with physical left or right.

**L8. Fonts.**
- Urbanist and Google Sans Flex have no Arabic letters.
- Arabic pages use **IBM Plex Sans Arabic** (Google Fonts, Open Font License) for headings and text, loaded with `next/font`, followed by the brand fonts in the stack so Latin words keep the brand look.
- Open item 2: the brand owner to confirm the face.

**L9. Arabic copy.** The Arabic strings in section 4.6 are my draft. A native Arabic reviewer at DIEZ approves them before launch (open item 1). The UI keeps them in message files, so a reviewer can change them without code.

---

## 3. Shell and navigation

**Phone (under 1024 px):**
- **App bar:** the vendor's initials avatar (opens the account sheet), the DIEZ logo with "Supplier portal", and the bell with the unread count.
- **Bottom bar:** Home, Tenders, Awarded, People, Invoices. Each tab has an icon and a word; the active tab sits on a teal-tint pill.
- **Live tabs only:** the bar shows only the tabs that `GET /vendor/portal/me` marks live, so phase 1 shows Home and Tenders.

**Desktop (1024 px and wider):** the same pages in a centred column of 720 px. The bottom bar becomes a left rail with the same items.

**Account sheet** (a bottom sheet on the phone, a menu on desktop):
- Company profile, Company documents, Users (vendor admin only);
- Notifications, Language (English / العربية, switches at once), Preferences;
- Help, Sign out.

**Old routes** redirect permanently:

| Old | New |
| :--- | :--- |
| `/vendor/requisitions`, `/vendor/requisitions/[id]` | `/vendor/tenders`, `/vendor/tenders/[id]` |
| `/vendor/submissions`, `/vendor/history` | `/vendor/tenders/cvs` |
| `/vendor/profile` | `/vendor/account/company` |
| `/vendor/documents` | `/vendor/account/documents` |
| `/vendor/support` | `/vendor/help` |
| `/vendor/contracts`, `/vendor/onboarding` (the list), `/vendor/rates`, `/vendor/submissions/[id]/interview` | `/vendor` (until phase 2) |
| `/vendor/onboarding/[onboardingId]/documents` | **Kept as it is** (it runs on a real API), inside the new shell, until Awarded replaces it in phase 2 |

The old demo pages and their fixture data are removed.

---

## 4. Screens (phase 1)

Every screen has a loading state, an empty state with one sentence and one action (where an action exists), and an error state that says what to do.

### 4.1 Vendor

**H1. Home** (`/vendor`):
- **Greeting** with the vendor's name.
- **"Needs you":** at most 3 cards from the API, ordered by urgency. Each card has a title, a detail line, a time chip (words plus tone) and one outlined button. "See all n" appears when there are more than 3 and opens `/vendor/needs-you`, the full list.
- **Open tenders:** up to 5 cards in a horizontal scroller, each with role, deadline chip and CV squares.
- **Latest payment:** shown only when the API returns it (phase 2).
- **Empty state:** "Nothing needs you right now." with the button "See tenders".

**T1. Tenders** (`/vendor/tenders`):
- A search box (request number or role, 400 ms debounce).
- Segments Open, Answered and Closed, with counts.
- Each card shows request number and role, positions, the deadline chip, the status chip, the CV squares with "n of N CVs", and the whole card opens the tender.
- Paging with "Show more".

**T2. Tender** (`/vendor/tenders/[invitationId]`):
- **Deadline card:** words plus date and time, batch, CV limit.
- **Your CVs:** each CV has its reference, name, date and status chip, with Withdraw (confirm) and Replace.
- **The brief** (rule L6).
- **Accept** while the invitation is unanswered; **Decline** opens a sheet with the reasons (text box for Other).
- **Sticky bottom bar:** "Send a CV" (teal, navy label) while upload is allowed.
- **After the deadline:** controls are hidden and the reason is shown as a sentence.

**T3. Send a CV** (`/vendor/tenders/[invitationId]/cv`; `?replace=<candidateId>` for Replace):
- **File:** chosen or dropped. Once chosen, only the file card shows (name, size, "Change file").
- **Fields** as sourcing R22, with these help texts:
  - Email and mobile: "Used only to spot duplicates. Stored in a form nobody can read back."
  - Replace keeps name and nationality and empties email and mobile.
- **Client checks** of type and size; the server decides.
- **Errors:** a summary at the top that takes focus and links to each field; each field shows its own message and `aria-invalid`.
- **Sticky bar:** Cancel and Send CV. Success returns to T2 with the toast "CV sent." and the new CV highlighted.

**T4. My CVs** (`/vendor/tenders/cvs`): all CVs across tenders, with filter pills by status. Each row opens its tender.

**A2. Company profile** (`/vendor/account/company`): read-only facts from the vendor master, plus the line "To change these details, contact DIEZ procurement." with the help contact.

**A3. Company documents** (`/vendor/account/documents`):
- A summary line ("3 of 5 required documents accepted").
- One card per requirement: name, required or optional, state chip, expiry text, and the rejection reason when rejected.
- The button is "Upload" or "Upload a new version".
- Upload opens `/vendor/account/documents/[requirementId]`: the file plus the dates the rule asks for. On success the card shows "Waiting for HR check" (or "Accepted" when HR does not check that document).

**A4. Users** (`/vendor/account/users`):
- **Everyone sees the list:** name, Admin or Member, status, last sign-in.
- **A vendor admin also has:**
  - "Add a user": name, email, admin yes or no;
  - per row, "Make admin" or "Remove admin";
  - per row, "Deactivate" or "Reactivate", with a confirm step.
- **Limits:** no one can deactivate themselves, and the last admin can't be removed. Both limits show as sentences from the API.

**A5. Notifications** (`/vendor/notifications`):
- Newest first, with unread items marked by a dot and the word "New".
- Tapping an item marks it read and opens its target. "Mark all as read" marks everything read.

**A6. Preferences** (`/vendor/account/preferences`): Language (English or العربية) and "Email me about new tenders and documents" (yes or no).

**A7. Help** (`/vendor/help`): the DIEZ procurement contact from the sourcing settings (`vendor_help_email`, `vendor_help_phone`, `vendor_help_hours_en`, `vendor_help_hours_ar`), shown as selectable text, with copy buttons.

### 4.2 HR (internal app, existing layout and components)

**R1. Vendor document requirements** (`/app/settings/vendor-documents`, `VENDOR_DOCUMENT_REQUIREMENTS_MANAGE`):
- **The list:** two groups, Company documents and Person documents. Columns: name (English and Arabic), required, onshore, offshore, expiry, reminders, HR check, active, and the count of documents held.
- **"Add requirement"** opens a sheet with plain labels, not column names.
- **For a Person document:** pick the employee document type; its file rules and expiry rule are shown read-only, with a link to Document types.
- **Live summary "What vendors will see":** the card as it will look, in both languages.
- **Saving** asks for a reason.
- **History** opens from each row.
- **Deactivate** explains that documents already held are kept.

**R2. Vendor documents to check** (`/app/vendor-documents`, `VENDOR_DOCUMENT_REVIEW`):
- **Tabs:** Waiting for check, Rejected, Expiring in 30 days, with counts.
- **A row** shows vendor, document, version, uploaded and expiry.
- **Opening a row:**
  - the file is shown inline (PDF or image), with facts and earlier versions;
  - **Accept** (HR may correct the expiry date);
  - **Reject** (asks for a reason, at least 3 characters).

### 4.3 Fixed copy (English and draft Arabic)

Only this copy is written in the browser; everything else comes from the API.

| Key | English | Arabic (draft, L9) |
| :--- | :--- | :--- |
| nav.home | Home | الرئيسية |
| nav.tenders | Tenders | المناقصات |
| nav.awarded | Awarded | الترسيات |
| nav.people | People | الموظفون |
| nav.invoices | Invoices | الفواتير |
| app.portal | Supplier portal | بوابة الموردين |
| home.needsYou | Needs you | مطلوب منك |
| home.empty | Nothing needs you right now. | لا يوجد ما يتطلب إجراءً منك حالياً. |
| home.seeTenders | See tenders | عرض المناقصات |
| home.openTenders | Open tenders | المناقصات المفتوحة |
| common.seeAll | See all {n} | عرض الكل ({n}) |
| tenders.search | Search by request number or role | ابحث برقم الطلب أو المسمى الوظيفي |
| tenders.open / answered / closed | Open / Answered / Closed | مفتوحة / تم الرد / مغلقة |
| tenders.showMore | Show more | عرض المزيد |
| tender.yourCvs | Your CVs | سيرك الذاتية |
| tender.brief | The brief | تفاصيل الطلب |
| tender.accept | Accept | قبول |
| tender.decline | Decline | اعتذار |
| tender.sendCv | Send a CV | أرسل سيرة ذاتية |
| tender.withdraw | Withdraw | سحب |
| tender.replace | Replace | استبدال |
| cv.file | CV file | ملف السيرة الذاتية |
| cv.changeFile | Change file | تغيير الملف |
| cv.hashHelp | Used only to spot duplicates. Stored in a form nobody can read back. | تُستخدم فقط لاكتشاف التكرار، وتُحفظ بصيغة لا يمكن لأحد قراءتها. |
| cv.errorsTitle | Fix these before sending: | يرجى تصحيح ما يلي قبل الإرسال: |
| cv.sent | CV sent. | تم إرسال السيرة الذاتية. |
| common.cancel | Cancel | إلغاء |
| common.save | Save | حفظ |
| common.confirm | Confirm | تأكيد |
| account.company | Company profile | ملف الشركة |
| account.documents | Company documents | مستندات الشركة |
| account.users | Users | المستخدمون |
| account.notifications | Notifications | الإشعارات |
| account.language | Language | اللغة |
| account.preferences | Preferences | التفضيلات |
| account.help | Help | المساعدة |
| account.signOut | Sign out | تسجيل الخروج |
| docs.upload | Upload | رفع |
| docs.uploadNew | Upload a new version | رفع نسخة جديدة |
| docs.required / optional | Required / Optional | مطلوب / اختياري |
| users.add | Add a user | إضافة مستخدم |
| users.admin / member | Admin / Member | مسؤول / عضو |
| users.makeAdmin / removeAdmin | Make admin / Remove admin | تعيين كمسؤول / إزالة صلاحية المسؤول |
| users.deactivate / reactivate | Deactivate / Reactivate | إيقاف / إعادة تفعيل |
| notif.markAll | Mark all as read | تعليم الكل كمقروء |
| notif.new | New | جديد |
| prefs.email | Email me about new tenders and documents | راسلني بالبريد الإلكتروني عن المناقصات والمستندات الجديدة |
| track.work | Work approved | اعتماد العمل |
| track.invoice | Invoice approved | اعتماد الفاتورة |
| track.finance | With Finance | لدى المالية |
| track.released | Funds released | تم صرف المبلغ |

Server-side texts that need both languages (VP1 writes them):
- statuses: Invited, Accepted, Declined, Closed, Submitted, Withdrawn, Replaced, Under review;
- time chips: "2 working days left", "Closes today", "Expires in 16 days", "Expired";
- document states: Missing, Waiting for HR check, Accepted, Rejected, Expires in n days, Expired;
- every error sentence;
- every Needs-you title and detail;
- every notification title and body.

---

## 5. Document requirement rules

**D1. Scope.** A requirement is COMPANY (one per vendor) or PERSON (one per placed person; used from phase 2).

**D2. Person requirements.**
- A PERSON requirement points to an employee document type (`masters.tbl_Employee_Document_Type`), so the file lands in the employee documents module.
- Expiry rule, file types and size come from that type. The requirement adds: onshore, offshore (at least one), required, reminder days, and HR check.
- A COMPANY requirement has its own expiry rule (REQUIRED, OPTIONAL, NONE), file types (PDF, JPEG, PNG) and size (1 to 20 MB).

**D3. Code.** UPPER_SNAKE, unique, and immutable after creation.

**D4. Changes.**
- Every create and edit needs a reason (3 characters or more) and writes one history row per changed field. History is append-only.
- An edit sends the `rowVersion` it read. A stale one answers 409 `REQUIREMENT_CHANGED`.

**D5. Deactivating.**
- Documents already held are kept.
- The vendor no longer sees the requirement, unless they hold a document for it; that card then reads "No longer required".

**D6. Versions.**
- Each upload is a new version (1, 2, 3…), numbered under a lock and guarded by a unique index.
- The latest upload is `is_current`. While it waits for HR, the last accepted, unexpired version stays valid, and the card says so: "Your accepted version stays valid until HR checks the new one."

**D7. No HR check.** When `hr_check_required = 0`, an upload is ACCEPTED at once, with the event `AUTO_ACCEPTED`.

**D8. Reviewing.**
- HR may correct the expiry date when accepting.
- A rejection needs a reason, and the vendor sees it.
- Only the latest version can be reviewed; an older one answers 409 `NOT_LATEST`.

**D9. Dates.**
- REQUIRED expiry: the expiry date must be after today (Dubai).
- The issue date, if given, must be on or before today, and before the expiry.

**D10. Reminders** (daily job at 06:00 Dubai, idempotent, injected clock in tests):
- For each accepted current document, on each reminder day (e.g. 30 and 7 days before expiry), one in-app notification goes to the vendor's admins and the uploader, and one row is written to the reminders table.
- On the expiry day the state becomes EXPIRED and a Needs-you item appears.
- Email goes through `VendorMailer` and its gate (sourcing R13).

**D11. Files.**
- Same checks as CVs (sourcing R22): content type and magic bytes for PDF, JPEG and PNG; encrypted PDFs refused.
- Same envelope encryption as employee documents, through the entity-agnostic FileStorage layer, container `vendor-documents`, key `vendor/{vendorId}/{requirementCode}/{uuid}`. The original file name is stored only in the database.
- Rate limit: 20 uploads per vendor user per 10 minutes.

**D12. State shown to the vendor** (the API derives it):

| State | When |
| :--- | :--- |
| MISSING | No document |
| WAITING_FOR_HR | The latest is PENDING_REVIEW |
| REJECTED | The latest is REJECTED |
| EXPIRED | The valid version's expiry has passed |
| EXPIRING | Within the largest reminder day |
| ACCEPTED | Otherwise |

**Seed requirements** (data, written by VP2's script; HR changes them later):

| Scope | Code | English | Arabic | Required | Expiry | Reminders | HR check |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Company | TRADE_LICENCE | Trade licence | الرخصة التجارية | yes | required | 60, 30, 7 | yes |
| Company | VAT_CERTIFICATE | VAT registration certificate | شهادة التسجيل في ضريبة القيمة المضافة | yes | none | — | yes |
| Company | ESTABLISHMENT_CARD | Establishment card | بطاقة المنشأة | yes | required | 30, 7 | yes |
| Company | INSURANCE_CERTIFICATE | Insurance certificate | شهادة التأمين | yes | required | 30, 7 | yes |
| Company | BANK_LETTER | Bank account letter | خطاب تأكيد الحساب البنكي | yes | none | — | yes |
| Person | PASSPORT | Passport | جواز السفر | yes, onshore and offshore | from type | 90, 30 | yes |
| Person | EMIRATES_ID | Emirates ID | الهوية الإماراتية | yes, onshore | from type | 60, 30 | yes |
| Person | VISA | Visa | التأشيرة | yes, onshore | from type | 60, 30 | yes |
| Person | LABOUR_CARD | Labour card | بطاقة العمل | no, onshore | from type | 30 | yes |
| Person | HEALTH_INSURANCE_CARD | Health insurance card | بطاقة التأمين الصحي | no, onshore | from type | 30 | no |

Person rows are created only for the employee document types that exist; the script reports any that are missing.

---

## 6. Data (file `vendor-portal-01-phase-1.sql`)

| Table | What |
| :--- | :--- |
| `masters.tbl_Vendor_Document_Requirement` | The HR list (D1 to D5), with `row_ver` |
| `masters.tbl_Vendor_Document_Requirement_History` | Append-only, one row per changed field |
| `vendor.tbl_Vendor_Document` | One row per uploaded version, with the file pointer and encryption columns, review state and dates |
| `vendor.tbl_Vendor_Document_Event` | Append-only: UPLOADED, AUTO_ACCEPTED, ACCEPTED, REJECTED, EXPIRY_CORRECTED, VIEWED_BY_HR, DOWNLOADED, REMINDER_SENT, EXPIRED |
| `vendor.tbl_Vendor_Document_Reminder` | One row per document and reminder day (idempotency) |
| `vendor.tbl_Vendor_User_Preference` | user_id, language, email_notifications |
| `masters.tbl_Sourcing_Decline_Reasons` | + `label_ar` (the 4 rows filled) |
| `notification.tbl_Notifications` | + `message_code` and `params_json`, both nullable (existing rows untouched) |

Roles, permissions, seed requirements, settings keys and dev users are data: the VP scripts add them, not the file. Errors: 55991 (preflight), 55992 (final check), 55993 (append-only).

---

## 7. API contract (frozen)

Shared rules for `/vendor/*`:
- Vendor users only, through the vendor guard.
- Texts follow L2.
- Errors have the shape `{ code, message, details? }`, with `message` in the request language.
- Paging: `?page=` (1-based), 20 per page, with `total`.
- Dates are ISO strings in UTC; a matching `…Text` field carries the words.
- `tone` is one of `danger`, `warning`, `info`, `success`, `neutral`.
- `target` is `{ type: "TENDER"|"CV"|"COMPANY_DOCUMENT"|"NOTIFICATIONS", id: string|null }`. The client maps a target to its route.

### 7.1 Portal

**GET /vendor/portal/me**
```json
{ "user": { "userId", "displayName", "initials", "isVendorAdmin": false, "language": "ar", "emailNotifications": true },
  "vendor": { "vendorId", "name", "initials" },
  "modules": { "home": true, "tenders": true, "awarded": false, "people": false, "invoices": false },
  "permissions": ["VENDOR_SOURCING_RESPOND", "VENDOR_COMPANY_VIEW", "VENDOR_COMPANY_DOCUMENTS_MANAGE"],
  "unreadNotifications": 2 }
```
`language` is null until the user chooses one. `modules` comes from the server: a module is true only when its API exists.

**PUT /vendor/portal/me/preferences** `{ "language": "en"|"ar", "emailNotifications": boolean }` (either field may be left out) → 200, me. 422 `PREFERENCES_INVALID`.

**GET /vendor/portal/home**
```json
{ "greeting": "Good morning, Gulf Talent Partners",
  "needsYou": { "items": [ { "id", "kind": "TENDER_ANSWER"|"TENDER_DEADLINE"|"COMPANY_DOCUMENT",
                             "title", "detail", "timeText", "tone",
                             "action": { "label", "target" } } ], "total": 5 },
  "openTenders": [ { "invitationId", "requestNo", "designation", "deadlineText", "timeText", "tone", "cvActive", "cvLimit" } ],
  "latestPayment": null }
```
**Needs-you items, by urgency, at most 3:**
1. Expired or rejected required company documents.
2. Unanswered invitations, soonest deadline first.
3. Accepted invitations with free CV slots and 2 working days or fewer left.
4. Missing required company documents.
5. Documents expiring within their largest reminder day.

**Open tenders:** the 5 with the soonest deadline.

**GET /vendor/portal/needs-you** → `{ "items": [ …as in home… ], "total" }`: every item, in the same order.

**GET /vendor/portal/notifications?page=** → `{ "items": [ { "notificationId", "title", "body", "createdAt", "createdText", "isRead", "target" } ], "unread", "total" }`. Title and body are rendered when read, in the reader's language (B-V11). Vendor notifications are written to `notification.tbl_Notifications` with the new `message_code` and `params_json` (file vendor-portal-01). `title` and `body` are still filled in English, so every other reader of the table keeps working. A row with a `message_code` is rendered from the code and parameters; a row without one shows its stored text.

**POST /vendor/portal/notifications/:id/read** → 204. **POST /vendor/portal/notifications/read-all** → 204. Another user's notification → 404.

**GET /vendor/portal/help** → `{ "email", "phone", "hoursText" }` (values may be null).

### 7.2 Changes to the sourcing vendor API (additive; everything else in sourcing 8.2 stays)

- All texts follow L2: `statusText`, `deadlineText`, decline reason `label`, nationality `name`, and error `message`.
- **GET /vendor/sourcing/invitations** gains the optional `q`: request number or designation, contains, case-insensitive. Each list item gains `timeText` and `tone`.
- **GET /vendor/sourcing/invitations/:id:** `brief` becomes `{ "text", "language": "en"|"ar", "notice": null|"…" }` (L6).
- **GET /vendor/sourcing/candidates** gains `statusCounts` for the filter pills.

### 7.3 Company

**GET /vendor/account/company** (`VENDOR_COMPANY_VIEW`)
```json
{ "company": { "name", "tradeLicenceNo", "tradeLicenceExpiry", "tradeLicenceExpiryText", "trn", "address", "phone", "email",
               "contacts": [ { "name", "role", "phone", "email" } ] },
  "changeText": "To change these details, contact DIEZ procurement." }
```
Mapping (VP0): `name`, `trade_license_no`, `trade_license_expiry`, `trn_number`, `contact_phone`, `contact_email` of `vendor.tbl_Vendors`. `address` is always null and `contacts` is always `[]` (no column or table exists); the screen leaves out what is empty.

**GET /vendor/account/documents** (`VENDOR_COMPANY_VIEW`)
```json
{ "summaryText": "3 of 5 required documents accepted",
  "items": [ { "requirementId", "code", "name", "description", "mandatory": true, "noLongerRequired": false,
               "state": "MISSING"|"WAITING_FOR_HR"|"ACCEPTED"|"REJECTED"|"EXPIRING"|"EXPIRED",
               "stateText", "tone", "expiryDate", "expiryText", "note",
               "latest": { "documentId", "version", "fileName", "uploadedAt", "uploadedText", "uploadedByName",
                           "reviewState": "PENDING_REVIEW"|"ACCEPTED"|"REJECTED", "rejectReason" } ,
               "canUpload": true,
               "rules": { "expiryRule": "REQUIRED"|"OPTIONAL"|"NONE", "issueDate": "OPTIONAL"|"NONE",
                          "documentNumber": "OPTIONAL"|"NONE", "fileTypes": ["PDF","JPEG","PNG"], "maxSizeMb": 10,
                          "hrCheck": true } } ] }
```
`latest` is null when nothing was uploaded. `note` holds the D6 sentence or null.

**POST /vendor/account/documents/:requirementId** (`VENDOR_COMPANY_DOCUMENTS_MANAGE`; multipart `file`, plus `data` as JSON `{ "documentNumber"?, "issueDate"?, "expiryDate"? }`) → 201, the item as in the list.
- 404: the requirement is unknown, inactive or not COMPANY.
- 422 `FILE_REJECTED` (`details.reason`: TYPE, SIZE, CONTENT, ENCRYPTED).
- 422 `DOCUMENT_INVALID` (`details.errors: [{ field, code, message }]`).
- 429 `TOO_MANY_UPLOADS`.

**GET /vendor/account/documents/files/:documentId** → streams the file (own vendor only, else 404), `Content-Disposition: inline` with the stored name.

### 7.4 Users

**GET /vendor/account/users** (any vendor user) → `{ "items": [ { "userId", "displayName", "isVendorAdmin", "status": "ACTIVE"|"INVITED"|"INACTIVE", "statusText", "lastSignInText", "isYou" } ], "canManage": false }`. Emails are not returned.

**POST /vendor/account/users** (`VENDOR_USERS_MANAGE`) `{ "displayName", "email", "isVendorAdmin" }` → 201, the item.
- 422 `USER_INVALID` (`details.errors`).
- 409 `EMAIL_IN_USE`, message "This email can't be used. Ask DIEZ for help." The same answer whoever owns the email.
- The user is created through the app's existing user creation and set-password flow (VP0 finds it), with `UserType = 'VENDOR'`, the caller's `vendor_id`, the VENDOR role, and VENDOR_ADMIN when asked.
- The invitation email goes through `VendorMailer`. Without a sender, the event `EMAIL_SKIPPED_NO_SENDER` is recorded and a DIEZ admin finishes the activation with the existing admin tool.
- A set-password link is never logged or returned.

**PUT /vendor/account/users/:userId** (`VENDOR_USERS_MANAGE`) `{ "isVendorAdmin"?, "isActive"? }` → 200, the item.
- 409 `LAST_ADMIN`.
- 409 `CANNOT_CHANGE_SELF`: a user can't deactivate or demote themselves.
- A user of another vendor → 404.
- Deactivation ends the user's sessions the way the existing admin deactivation does, and clears the vendor guard cache.

### 7.5 HR (internal)

**GET /vendor-compliance/requirements?scope=COMPANY|PERSON** (`VENDOR_DOCUMENT_REQUIREMENTS_MANAGE` or `VENDOR_DOCUMENT_REVIEW`)
```json
{ "items": [ { "requirementId", "code", "scope", "nameEn", "nameAr", "descriptionEn", "descriptionAr",
               "employeeDocumentType": { "typeId", "code", "name" } ,
               "appliesOnshore", "appliesOffshore", "mandatory",
               "expiryRule", "remindDays": [30, 7], "fileTypes", "maxSizeMb", "hrCheck",
               "inherited": { "expiryRule", "fileTypes", "maxSizeMb" },
               "sortOrder", "isActive", "documentsHeld": 4, "rowVersion" } ] }
```
For COMPANY, `employeeDocumentType` and `inherited` are null. For PERSON, `expiryRule`, `fileTypes` and `maxSizeMb` are null and `inherited` carries the type's values. `appliesOnshore` and `appliesOffshore` are null for COMPANY.

**GET /vendor-compliance/requirements/options** → `{ "employeeDocumentTypes": [ { "typeId", "code", "name", "expiryRule", "fileTypes", "maxSizeMb" } ], "fileTypes": ["PDF","JPEG","PNG"], "limits": { "maxSizeMb": 20, "remindDaysMax": 5, "remindDayMin": 1, "remindDayMax": 365 } }`.

**POST /vendor-compliance/requirements** (`…_MANAGE`): body as an item without the ids, counts and `inherited`, plus `reason` → 201, the item.

**PUT /vendor-compliance/requirements/:id** (`…_MANAGE`): the same body, without `code` and `scope`, plus `rowVersion` and `reason` → 200, the item.

Errors for both:
- 400 `REASON_REQUIRED`.
- 409 `CODE_IN_USE`.
- 409 `REQUIREMENT_CHANGED`.
- 422 `REQUIREMENT_INVALID` (`details.errors`), for example:
  - `nameAr` missing while active;
  - neither onshore nor offshore for PERSON;
  - own file rules given for PERSON;
  - a duplicate PERSON type;
  - remind days out of range.

**GET /vendor-compliance/requirements/:id/history** → `{ "items": [ { "changedAt", "changedText", "changedByName", "reason", "changes": [ { "field", "from", "to" } ] } ] }`.

**GET /vendor-compliance/review?tab=WAITING|REJECTED|EXPIRING&page=** (`VENDOR_DOCUMENT_REVIEW`) → `{ "items": [ { "documentId", "vendorName", "requirementName", "version", "uploadedAt", "uploadedText", "expiryDate", "expiryText", "stateText", "tone" } ], "counts": { "WAITING", "REJECTED", "EXPIRING" }, "total" }`.

**GET /vendor-compliance/review/:documentId** → `{ "document": { …row fields, "documentNumber", "issueDate", "uploadedByName", "reviewState", "rejectReason", "reviewedByName", "reviewedAt" }, "requirement": { "name", "expiryRule", "hrCheck" }, "versions": [ { "documentId", "version", "reviewState", "uploadedText" } ], "events": [ { "text", "at", "atText" } ], "canReview": true }`.

**GET /vendor-compliance/review/:documentId/file** → inline stream; writes `VIEWED_BY_HR`.

**POST /vendor-compliance/review/:documentId/accept** `{ "expiryDate"? }` → 200, detail. 409 `ALREADY_REVIEWED`, 409 `NOT_LATEST`, 422 `DOCUMENT_INVALID`.

**POST /vendor-compliance/review/:documentId/reject** `{ "reason" }` → 200, detail. 422 `REASON_REQUIRED`, 409 `ALREADY_REVIEWED`, 409 `NOT_LATEST`.

Vendor users calling `/vendor-compliance/*` → 403.

---

## 8. Tests (IDs used by the prompts)

Back end:

| ID | What |
| :--- | :--- |
| B-V1 | `me` and preferences; Accept-Language `ar` gives Arabic texts, `en` and unknown give English; `Content-Language` set |
| B-V2 | Home: the 5 needs-you kinds in order, at most 3 items, a correct `total`, open tenders capped at 5 |
| B-V3 | ICU plurals: "n working days left" and "n of N CVs" for n = 0, 1, 2, 3, 11, 100 in Arabic match the expected strings |
| B-V4 | Sourcing vendor endpoints in Arabic: decline labels, nationality names, deadline text; the brief notice when `vendor_brief_template_ar` is empty; `q` filter |
| B-V5 | Requirements: create and edit with reason and history, `REQUIREMENT_CHANGED` on a stale rowVersion, `CODE_IN_USE`, PERSON inherits file rules and refuses its own, `nameAr` required while active |
| B-V6 | Company upload: magic bytes, encrypted PDF refused, size limit; bytes in storage differ from the plaintext; versions 1 then 2; no HR check means ACCEPTED at once |
| B-V7 | Review: accept with a corrected expiry, reject with reason; the vendor sees the reason; the accepted v1 stays valid while v2 waits (state, note); `NOT_LATEST` |
| B-V8 | Isolation: another vendor's documentId, userId and notificationId answer 404; vendor users get 403 on `/vendor-compliance/*` |
| B-V9 | Expiry job with an injected clock: reminders on the reminder days only, once each (second run writes nothing), EXPIRED on the day |
| B-V10 | Users: an admin adds a `.test` user; non-admin 403; `CANNOT_CHANGE_SELF`; `LAST_ADMIN`; no link, token or password in the response, the logs or the events |
| B-V11 | One notification read by an English user and an Arabic user comes back in each one's language |

Front end:

| ID | What |
| :--- | :--- |
| F-V1 | Shell: Home shows needs-you and only the live tabs; switching to العربية sets `lang="ar"` and `dir="rtl"` and stays after a reload; back arrows mirror |
| F-V2 | Tenders: open a tender, accept, send 2 CVs, see the duplicate message, withdraw one (replaces sourcing F-4) |
| F-V3 | Send a CV errors: submitting with a bad email puts focus on the summary at the top; its link moves focus to the field, which has `aria-invalid="true"` |
| F-V4 | Company documents: upload a missing document and see "Waiting for HR check" |
| F-V5 | Users: an admin adds a user; a member sees the list without manage controls |
| F-V6 | HR settings: add a Person requirement, edit it with a reason, see the history row |
| F-V7 | HR review: reject with a reason; the vendor's card shows Rejected and the reason |
| F-V8 | axe at 390 px on Home, Tender, Send a CV and Company documents, in English and Arabic: no serious or critical issues; no horizontal page scroll at 390 and 1440 px in both directions |
| F-V9 | Old routes: `/vendor/requisitions` redirects to `/vendor/tenders` |

---

## 9. Dev data

- One user per DEV vendor gets VENDOR_ADMIN; a second DEV vendor user stays a member. The SC1 personas are reused; no new passwords. If a DEV vendor has a single user, VP1 adds a member through the service with a `.test` address and reports it.
- One DEV vendor user is set to Arabic, so both languages are always visible in dev.
- The seed requirements of section 5.
- The Arabic decline labels come from the SQL file. `vendor_brief_template_ar` stays empty, so the notice is visible in dev.
- Restore scripts for everything the VP scripts add, with the ALLOWED_DB_NAMES guard.

---

## 10. Phase 2 (outline; frozen later, when its sources exist)

| Area | Source | Notes |
| :--- | :--- | :--- |
| Awarded | Selection decision, LPO, onboarding | List and person page as on the canvas; "Confirm joining date" (decision 9); person documents from the PERSON requirements (onshore or offshore by deployment), uploaded into the employee documents module as pending until HR checks |
| People | Employee assignment, documents, contract dates | Filter pills; document and contract status in words |
| Invoices | WCR months plus a new `vendor.tbl_Vendor_Invoice` (status per vendor and month, approved value, released value and date, Finance reference) | Track of decision 3; "Not yet approved" until the department approves; amounts shown (decision 5); invoice approval through the approval engine as a new subject type |

Home then adds the latest payment and the awarded and document items. The `modules` flags turn on as each API lands.

---

## 11. Open items

1. **Arabic copy review:** a native Arabic reviewer at DIEZ approves section 4.3 and the server texts before launch.
2. **Arabic font:** IBM Plex Sans Arabic proposed (L8); the brand owner to confirm.
3. **HR role codes:** taken from VP0.
4. **Vendor master fields** for the company profile: taken from VP0. The vendor master edit screen is still sourcing open item 1.
5. **User invitation flow:** VP0 finds it. If none exists, adding users answers as in 7.4, and the activation is completed by a DIEZ admin.

---

## 12. Changes after the VP0 audit (26 Nov 2026)

| VP0 finding | Change |
| :--- | :--- |
| The brief setting is `vendor_brief_template` | The Arabic one is `vendor_brief_template_ar` |
| No role `ADMIN`; HR roles are `HR` and `HR_SPECIALIST` | Grants go to `SUPER_ADMIN` and `SYSTEM_ADMIN`; `HR` sets requirements and reviews; `HR_SPECIALIST` reviews (section 1) |
| The type code is `HEALTH_INSURANCE_CARD` | The seed requirement uses that code |
| Notifications store finished text only | File vendor-portal-01 adds `message_code` and `params_json` to `notification.tbl_Notifications` (7.1) |
| No address column, no vendor contacts table | `address` null and `contacts` `[]` (7.3) |
| A vendor user creation service and an invitation flow exist (`VendorUsersService`, `UserCredentialsService.inviteUser`, `auth.tbl_User_Invitations`) | VP3 reuses both. The invitation token is never logged or returned |
| `VendorUsersService.deactivate` leaves sessions open and the vendor guard cache warm | VP3 fixes it for every caller: revoke sessions with `IdentityRepository.revoke` and clear the guard cache |
| 8 of 9 DEV vendors have one user | VP1 adds one `.test` member to each of the 8 |
| `/vendor/onboarding/[onboardingId]/documents` already runs on a real API | Kept inside the new shell until phase 2 (section 3) |
| The front end already has `lib/sourcing/api` and `src/lib/vendor-documents` | VU2 reuses `lib/sourcing`. The HR API moves to `/vendor-compliance/*`, so it cannot be mixed up with the existing vendor documents client |
| No `intl-messageformat`, no `Accept-Language`, no i18n library, no `--field-border`, no Arabic font | Added by VP1 (back end) and VU1 (front end) as already planned |