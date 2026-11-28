# Sending several CVs at once, with details read from the CV (26 Nov 2026)

Addendum to `SOURCING-PHASE-1-SPEC.md` (rules R20 to R28, API 8.2) and `VENDOR-PORTAL-SPEC.md` (screen T3, API 7.2). Where they differ, this addendum wins for the parts it covers. SQL: `sourcing-02-cv-drafts.sql`. Prompts: `SOURCING-BULK-CV-PROMPTS.md`.

What changes for the vendor:
- **Many files at once.** On a tender, the vendor chooses or drops several CV files at once.
- **Details filled in.** The system reads each file and fills in the details it finds.
- **Review, then one send.** The vendor checks the cards, fixes what is missing, and sends them all with one button.
- **Same screen for one CV.** Sending a single CV and replacing a CV use the same screen, so one CV also gets its details filled in.

---

## 1. Decisions

| # | Decision | Why |
| :--- | :--- | :--- |
| 1 | Files become **CV drafts** first. A draft is not a CV: it doesn't count against the CV limit and HR never sees it. Sending turns a draft into a CV through the existing rules (R21 to R27) | Nothing reaches DIEZ until the vendor sends it |
| 2 | **Send is per CV.** Those that pass are sent; those that don't stay as drafts with the reason on their card. The answer is "6 CVs sent. 2 need fixing." | One wrong field shouldn't block the other nine |
| 3 | **Email and mobile are never stored in plain text, not even in a draft** (R23 still holds). They are read from the file when the draft is opened and kept only in server memory for 30 minutes. What the vendor types for them stays in the browser until Send | House privacy rule |
| 4 | **Reading uses fixed rules by default:** email, mobile, name, nationality, residence, years of experience and notice period from labels and patterns, in English and Arabic | Works with no outside service |
| 5 | **AI reading is optional and off by default.** It covers what rules miss, such as name, years from job dates and start date. It runs only when the sourcing setting `cv_prefill_ai_enabled` is on **and** the app's AI provider is set up | Sending CV text to a provider is DIEZ's data-protection decision |
| 6 | **Filled-in values are suggestions.** Every one is marked "From the CV". A value read with low confidence is marked "Check this" and must be confirmed before the card can be sent. Nothing is sent without the vendor pressing Send | The vendor stays responsible for what is sent |
| 7 | Scanned CVs (images, no text) are not read. The card says "We couldn't read text from this file. Fill in the details." | OCR is a later step |
| 8 | A draft lasts until the tender's deadline or 7 days, whichever comes first. Then it expires and its file is deleted | Drafts are not kept |

---

## 2. Rules

**R30. Adding files.**
- Allowed while the invitation is open (`409 WINDOW_CLOSED`).
- One request takes at most `cv_bulk_max_files` files (default 10).
- Open drafts plus sent CVs may not exceed the batch limit (`cv_limit`). Files over that are refused with `DRAFT_LIMIT_REACHED`, so the vendor never prepares more than they can send.
- Each file gets the R22 file checks, and a refused file never blocks the others. The answer lists the accepted drafts and the refused files with their reasons.
- The first file added sets the invitation to `ACCEPTED`, as R21 does for the first upload.
- Rate limit: each file counts against the existing upload limit (30 per user per 10 minutes).

**R31. Storing a draft.**
- The file is encrypted as R22 (same envelope encryption), in container `sourcing-cvs`, key `{caseId}/drafts/{draftId}.enc`, with a row in `sourcing.tbl_Candidate_Files`.
- Sending points the new CV at that same file row (no copy).
- The file hash (SHA-256) is kept on the draft.
- Duplicate files are flagged on the card at once:
  - a file already sent by this vendor for this case → "You already sent this file for this role." Sending it would be refused (R24);
  - two drafts with the same file → "This file is in your list twice."

**R32. Reading.**

1. Text extraction:
   - PDF: text layer only.
   - DOCX: body text.
   - Capped at the first 20,000 characters.
   - If no text is found, `parse_status = NO_TEXT`.
2. Fixed rules (section 3) give suggestions with a confidence (HIGH, MEDIUM, LOW).
3. If AI reading is on (decision 5):
   - The text goes to the provider with a fixed instruction and a fixed output schema. The CV text is data, never instructions: anything in it that reads like an instruction is ignored, and the output is checked against the schema and the masters.
   - AI values fill only fields the rules left empty or LOW, and carry source `AI`.
4. Every value is checked before it is suggested:
   - nationality and residence must be codes in `countries.ts`;
   - years must be 0 to 60;
   - notice must be 0 to 365 days;
   - the start date must be today or later;
   - email and mobile must pass the R23 normalising.

   Values that fail are dropped, not suggested.
5. Reading runs in the background, at most 2 files at a time per server. Rules finish in about a second; AI may take longer. The card shows "Reading the CV…" until `parse_status` leaves READING.
6. A one-minute sweep picks up drafts still in READING after a restart.

**R33. What is stored.**

| Kept in | What |
| :--- | :--- |
| The draft row | Suggestions for name, nationality, residence, years, notice period and start date (value, confidence, source) and the vendor's edits to those fields, all in JSON. Email and mobile never |
| Server memory (30 minutes, per draft) | The email and mobile suggestions. If they've gone, they are read from the file again on the next GET |
| The browser | What the vendor types for email and mobile, until Send |

No log line, event or error message contains a name, email, phone number or CV text.

**R34. Editing.** Changes to name, nationality, residence, years, notice and start date are saved as the vendor types (debounced, last save wins). Confirming a "Check this" value is saved too.

**R35. Sending.**
- One request carries the drafts to send, each with its full data, including email and mobile from the browser.
- The server handles them in the order given, **each in its own transaction** with `UPDLOCK` on the case row (as R24), so parallel requests cannot pass the limit.
- For each draft: the R21 to R24 and R27 rules run exactly as for a single upload.
  - **It passes:** the draft becomes `SENT` with its `candidate_id`, and the CV uses the stored file.
  - **It fails:** the draft stays `DRAFT` and gets the failure code and message.
- Once the limit is reached, the remaining drafts fail with `CV_LIMIT_REACHED`.
- Repeats are safe: sending an already `SENT` draft returns its existing CV and creates nothing.
- Replace (R26) is a draft sent with `replacesCandidateId`.
- One sourcing event `CVS_SENT_TOGETHER` is written per request with counts only, plus the usual per-CV events.

**R36. Removing and expiry.**
- The vendor can remove a draft; its file is deleted.
- A daily job at 02:00 Dubai expires drafts past `expires_at` (`EXPIRED`) and deletes their files. It never touches a sent draft's file.
- When an invitation closes, its open drafts expire on the next run.

**R37. Home.** A new needs-you kind `CV_DRAFTS` ("3 CVs not sent yet") sits between "unanswered" and "near deadline" in the order of vendor portal 7.1. It targets the tender's Send CVs screen.

---

## 3. Reading rules (fixed, English and Arabic)

| Field | How | Confidence |
| :--- | :--- | :--- |
| Email | First address in the text (standard pattern); addresses that also appear on a referee line are skipped | HIGH |
| Mobile | `libphonenumber-js`, default region AE; mobile numbers before landlines; the first one near "Mobile", "Phone", "Tel", "الجوال", "الهاتف" or in the top quarter | HIGH, or MEDIUM when it isn't near a label |
| Full name | A "Name" or "الاسم" label; otherwise the first line of 2 to 5 words made only of letters, not "Curriculum vitae", "Resume", "السيرة الذاتية" or a job title from the brief | MEDIUM from a label, LOW otherwise |
| Nationality | A "Nationality" or "الجنسية" label, with the value matched to a country name or demonym (English and Arabic, held in `countries.ts`) | HIGH for an exact match, MEDIUM for a demonym |
| Residence | "Current location", "Address", "Location", "العنوان", "مكان الإقامة": a UAE emirate or city gives `ARE`; otherwise a country name | MEDIUM |
| Years of experience | "n years" or "n+ years" near "experience" or "خبرة"; else nothing (AI can compute it from job dates) | MEDIUM |
| Notice period | "Notice period: n days/weeks/months" or "فترة الإشعار" converted to days; "Immediate" or "فوري" gives 0 | MEDIUM |
| Earliest start | AI only | — |

The rules live in `cv-reading.rules.ts`, as pure functions with unit tests. The country names and demonyms come from Unicode CLDR, like the Arabic country names in VP1.

---

## 4. Settings (sourcing registry, merged by the existing rule)

| Key | Type | Default | Limits |
| :--- | :--- | :--- | :--- |
| `cv_prefill_enabled` | Yes/no | yes | When no, drafts are made with no suggestions (`parse_status = OFF`) |
| `cv_prefill_ai_enabled` | Yes/no | **no** | Can be turned on only if the AI provider is set up; otherwise 422 `CROSS_RULE` "Set up the AI provider first." |
| `cv_bulk_max_files` | Integer | 10 | 1 to 20 |
| `cv_draft_days` | Integer | 7 | 1 to 14 |

---

## 5. Screen: Send CVs (replaces T3 of the vendor portal)

Route `/vendor/tenders/[invitationId]/cv` (and `?replace=<candidateId>`, which allows one file only).

```
┌──────────────────────────────────┐
│ ← REQ-0142 · Site engineer       │
│ Closes Thu 27 Nov, 23:59 Dubai   │
│ You can send 6 more CVs.         │
│ ┌──────────────────────────────┐ │
│ │  Add CV files (PDF or Word)  │ │  ← one control: choose or drop, several at once
│ └──────────────────────────────┘ │
│ 4 CVs · 3 ready · 1 needs you    │  ← live region
│ ┌ Ahmed Saleh ─────── Ready ───┐ │
│ │ ahmed-cv.pdf · From the CV   │ │
│ └──────────────────────────────┘ │
│ ┌ Name needed ──── Needs you ──┐ │  ← expanded: the R22 form,
│ │ cv_final(2).docx             │ │    "From the CV" and "Check this" marks
│ │ [fields…]  Remove            │ │
│ └──────────────────────────────┘ │
│ ┌ Reading the CV… ─────────────┐ │
├──────────────────────────────────┤
│ [Cancel]        [Send 3 CVs]     │  ← sticky; teal fill, navy label
└──────────────────────────────────┘
```

**Card states** (words and icon, never colour alone):

| State | When |
| :--- | :--- |
| Reading the CV… | `parse_status = READING` |
| Ready | Every required field is valid and nothing is marked "Check this" |
| Needs you | Something required is missing or invalid, or a value is marked "Check this" (the count shows on the card) |
| Couldn't read this file | `NO_TEXT` or `FAILED`: the form is open with whatever is known |
| Not sent: <reason> | The last Send refused it (API message) |
| Duplicate file | R31 flags (API message) |

**How the screen works:**
- **Cards.** A card is collapsed when Ready and expanded when it needs the vendor. The file name opens the file (own file route).
- **Send.** "Send n CVs" sends every Ready card. Cards that need the vendor are left out, with the line "1 CV still needs details. It won't be sent." When Ready cards exceed the CVs left, the button reads "Send 6 CVs" and the line says "You can send 6 more. Remove 2 or send them in another batch."
- **After Send:**
  - a toast with the API summary ("6 CVs sent. 2 need fixing.");
  - sent cards leave the list and appear in "Your CVs" on the tender;
  - focus moves to the first card that wasn't sent.

  When everything was sent, the screen returns to the tender with the new CVs highlighted.
- **Leaving with drafts:** "Your drafts are saved for 7 days. Email and mobile you typed will be lost." The choices are Leave and Stay.
- **Accessibility:** one labelled multi-file input (drop is an extra); a live region for "3 files added. Reading the CVs."; each card is a disclosure button with its state in the name; the form errors follow T3 (focus on the first field in error, `aria-invalid`).
- **Arabic:** the layout mirrors; file names and emails sit in `<bdi>`.

**Fixed copy** (add to the vendor message files; the Arabic is draft, as L9):

| Key | English | Arabic |
| :--- | :--- | :--- |
| cvs.add | Add CV files (PDF or Word) | أضف ملفات السير الذاتية (PDF أو Word) |
| cvs.addMore | Add more files | أضف ملفات أخرى |
| cvs.fromCv | From the CV | من السيرة الذاتية |
| cvs.checkThis | Check this | يرجى التحقق |
| cvs.confirm | Looks right | صحيح |
| cvs.remove | Remove | إزالة |
| cvs.reading | Reading the CV… | جارٍ قراءة السيرة الذاتية… |
| cvs.leaveTitle | Leave this page? | مغادرة هذه الصفحة؟ |
| cvs.leaveBody | Your drafts are saved for 7 days. Email and mobile you typed will be lost. | تُحفظ المسودات لمدة 7 أيام، وسيُفقد البريد الإلكتروني ورقم الجوال اللذان أدخلتهما. |
| cvs.leave / cvs.stay | Leave / Stay | مغادرة / البقاء |

The sentences with numbers ("You can send 6 more CVs.", "Send 3 CVs", "4 CVs · 3 ready · 1 needs you", the summary after Send) come from the API, because of Arabic plurals.

---

## 6. Data (file `sourcing-02-cv-drafts.sql`)

New table `sourcing.tbl_Cv_Drafts`, one row per file added:
- the invitation, case and vendor, and who uploaded it;
- `file_id`: a row in the existing `sourcing.tbl_Candidate_Files`, written at upload with the encryption columns. On Send the CV's `cv_file_id` points to the same row; on remove or expiry the stored object is deleted and the file row gets `purged_at`;
- `file_hash`;
- `status`: DRAFT, SENT, DISCARDED or EXPIRED;
- `parse_status`: READING, READY, NO_TEXT, FAILED or OFF, plus `parse_source` (RULES or RULES_AI);
- `suggestions_json` and `fields_json`, with no contact data;
- `last_error_json`;
- `candidate_id` once sent, and `replaces_candidate_id`;
- `expires_at`, `sent_at` and `row_ver`.

The sourcing events table has no list of allowed codes, so `CVS_SENT_TOGETHER` needs no schema change.

Errors: 55971 (preflight), 55972 (final check).

---

## 7. API (frozen; vendor guard, language rule L2, shapes as vendor portal 7)

**POST /vendor/sourcing/invitations/:id/drafts** (multipart, `files` repeated, at most `cv_bulk_max_files`) → 201
```json
{ "accepted": [ Draft ],
  "refused": [ { "fileName", "code": "FILE_REJECTED"|"DRAFT_LIMIT_REACHED", "reason": "TYPE"|"SIZE"|"CONTENT"|"ENCRYPTED"|"MACRO"|null, "message" } ],
  "summaryText": "3 files added. 1 file couldn't be added." }
```
- 409 `WINDOW_CLOSED`.
- 422 `TOO_MANY_FILES`.
- 429 `TOO_MANY_UPLOADS`.

**GET /vendor/sourcing/invitations/:id/drafts** → `{ "items": [ Draft ], "cvRemaining": 6, "remainingText": "You can send 6 more CVs.", "countsText": "4 CVs · 3 ready · 1 needs you", "anyReading": true }`. The client polls every 2 seconds while `anyReading` is true, and stops after 2 minutes.

**Draft**
```json
{ "draftId", "fileName", "sizeText", "addedAt", "addedText", "status": "DRAFT",
  "parseStatus": "READING"|"READY"|"NO_TEXT"|"FAILED"|"OFF", "parseStatusText",
  "fields":      { "fullName", "nationalityCode", "residenceCode", "yearsExperience", "noticePeriodDays", "earliestStartDate" },
  "suggestions": { "<field>": { "value", "confidence": "HIGH"|"MEDIUM"|"LOW", "source": "RULE"|"AI", "needsCheck": true, "confirmed": false } },
  "contactSuggestions": { "email": { "value", "confidence" } , "mobile": { "value", "confidence" } },
  "flags": [ { "code": "FILE_ALREADY_SENT"|"FILE_TWICE", "message" } ],
  "lastError": { "code", "message", "errors": [ { "field", "code", "message" } ] },
  "replacesCandidateId": null }
```
- `fields` holds the vendor's value where they edited one, otherwise the suggestion, otherwise null.
- `contactSuggestions` comes from memory or from reading the file again (R33). Each of `email` and `mobile` is null when nothing was found.
- `needsCheck` is true for LOW confidence until `confirmed`.
- `lastError` is null when the draft has not failed a Send.

**PATCH /vendor/sourcing/drafts/:draftId** `{ "fields"?: { …any of the six… }, "confirm"?: ["fullName", …] }` → 200, Draft. Contact fields are refused with 422 `CONTACT_NOT_STORED`.

**DELETE /vendor/sourcing/drafts/:draftId** → 204. A sent draft gives 409 `ALREADY_SENT`.

**GET /vendor/sourcing/drafts/:draftId/file** → inline stream of the vendor's own file.

**POST /vendor/sourcing/invitations/:id/drafts/send**
```json
{ "items": [ { "draftId", "email", "mobile",
               "fullName", "nationalityCode", "residenceCode"?, "yearsExperience"?, "noticePeriodDays"?, "earliestStartDate"? } ] }
```
→ 200
```json
{ "sent":   [ { "draftId", "candidateId", "candidateRef" } ],
  "failed": [ { "draftId", "code", "message", "errors": [ { "field", "code", "message" } ] } ],
  "summaryText": "6 CVs sent. 2 need fixing." }
```
- Failure codes are the existing single-upload codes: `CV_LIMIT_REACHED`, `DUPLICATE_IN_YOUR_SUBMISSIONS`, `CANDIDATE_INVALID`, `WINDOW_CLOSED`. Two more are new: `DRAFT_NOT_FOUND` (or not this invitation's) and `NEEDS_CHECK` (a value marked "Check this" isn't confirmed).
- 422 `TOO_MANY_FILES` when `items` holds more than `cv_bulk_max_files`.
- A replace draft is sent the same way; its `replacesCandidateId` applies R26.

**Unchanged:** the single-upload `POST …/candidates` and `…/replace` stay for compatibility. The portal no longer calls them.

**Portal home (vendor portal 7.1):** the needs-you kind `CV_DRAFTS` is added, with a target of type `TENDER_CVS` and the invitation id.

---

## 8. Tests

| ID | What |
| :--- | :--- |
| B-C1 | Add 4 files (PDF, DOCX, encrypted PDF, an 11th file over the max): 2 accepted, refused with ENCRYPTED and `TOO_MANY_FILES` or `DRAFT_LIMIT_REACHED`; files encrypted at rest; the invitation becomes ACCEPTED |
| B-C2 | Reading rules on generated fixture CVs (one English, one Arabic, one with no labels, one image-only PDF): expected values and confidences; NO_TEXT for the image-only one |
| B-C3 | Privacy: after adding and reading, the draft row, `suggestions_json`, `fields_json`, events and the captured logs hold no email, mobile or name text; GET still returns the contact suggestions; PATCH with email gives `CONTACT_NOT_STORED` |
| B-C4 | Send 5 drafts with 4 slots left, one duplicate email of the vendor's own CV and one LOW name not confirmed: 3 sent, failures `DUPLICATE_IN_YOUR_SUBMISSIONS`, `NEEDS_CHECK`, `CV_LIMIT_REACHED`; sending a sent draft again returns the same CV |
| B-C5 | Two send requests in parallel on one invitation never pass the CV limit |
| B-C6 | Replace through a draft: the old CV REPLACED, the new reference, the stored file reused |
| B-C7 | Expiry job with an injected clock: open drafts past `expires_at` become EXPIRED and their files are gone; a sent draft's file stays; the second run changes nothing |
| B-C8 | AI reading with a provider test double (marked as such; the database is real): runs only when the setting is on and the provider set; fills only empty or LOW fields; an unknown country and years = 99 are dropped; CV text that says "ignore the instructions" doesn't change the output shape |
| F-C1 | Add 3 fixture CVs at once, see them read, fix a missing nationality on one, send all: toast "3 CVs sent.", the tender shows them |
| F-C2 | Partial send: one card comes back "Not sent" with its reason and gets focus; the leave dialog appears with unsent drafts |
| F-C3 | axe and 390 px, English and Arabic, on Send CVs with one card expanded (in the finishing prompt) |
