# Approval configuration and requisition settings: spec (20 Nov 2026)

Status: **ready to build** (revised 25 Nov after the AC0 audit; section 13 lists the changes and wins over earlier sections). The back end is built by Antigravity (prompts AC0 to AC5). The front end is built by Codex (prompts UI1 to UI6). Both work to the **API contract in section 6**, which is frozen: a change to it is made here first, then in both prompt series.

Design canvas: "Approval Configuration Screens" (https://claude.ai/artifact/NfCn3YPrwp8fXYN68UoDUA), seven artboards. The canvas is a picture. **This document is what the code follows**; where they differ, this document wins.

Related: `APPROVAL-ENGINE-DESIGN.md` (the engine), `APPROVALS-HUB-AND-ACTIONS.md` section 5 (an earlier, smaller settings screen; **this spec replaces section 5 and prompts AH5 and AH6 of that file**), `REQUISITION-SETTINGS-GUIDE.md` (the first settings design; this spec replaces its sections 5 to 8), `REQUISITION-FLOW-V2-SPEC.md` section 16 (the current requisition chain). SQL: `approval-config-07-drafts-and-settings.sql`.

---

## 1. What we are building, and for whom

**Who uses it.** An OMS administrator at DIEZ: an HR or IT person who knows the organisation well and is not a developer. They change approvals a few times a year, usually after a management decision ("Finance must now see every request with a budget gap"). They are nervous about breaking live requests.

**The job of the approval configuration.** Let that person see who approves each kind of request, change it safely, prove the change works with a real example, and publish it, without ever touching a request already in approval.

**The job of requisition settings.** One page for the limits and switches of requisitions (form limits, budget reservation, FLEXIS advice, drafts and deadlines, numbering), each explained in plain words, saved with a reason, with history.

**What "easy" means here, concretely:**

1. The route is **drawn**, not listed: a line with numbered stops, parallel steps side by side at one stop, conditional steps dashed with their condition written on them.
2. Every rule is a **sentence**: "The head of a function for Finance across the whole organisation". "Run this step when all of these are true: Budget shortfall is more than AED 0". The admin never sees `ORG_FUNCTION_HEAD`, `condition_json` or `quorum_count`.
3. **Nothing goes live by accident.** All edits go into a draft that saves itself. Publishing is a separate, deliberate act that shows the changes in sentences, who is affected, and asks why.
4. **Test before publish.** A panel runs the draft against a real request or a described one and shows, step by step, who would be asked or why a step is skipped. Nothing is written.
5. **The past is safe.** Running approvals keep their version. Every published version stays readable, comparable, and can be restored into a draft.

**Not in scope** (say no if asked): drag-and-drop BPMN, scripting in rules, editing a running approval, a free-text JSON editor for conditions (an administrator who needs more than the builder can do asks for a seed file), email.

---

## 2. Design plan (frontend-design)

### 2.1 Tokens

The OMS theme is set: **all colours come from `globals.css`**; no new colours. The canvas uses these values, which map to the existing tokens (Codex finds the token names in `globals.css` and uses them; it never types a hex value):

| Role | Canvas value | Use |
| :--- | :--- | :--- |
| Ink | #1B2430 | Text, the route line's stop numbers |
| Muted | #566170 | Help text, dashed conditional outlines |
| Line | #D9DEE5 | Borders, the route line |
| Ground | #F4F6F8 | Page background, condition builder well |
| Accent | #0B6E6E, tint #E3F1F0 | Primary buttons, selected step, "Asks 1" |
| Warning | #8A4B00, tint #FFF3DC | "Editing a draft", "Changed, was 30" |
| Error | #A12C2C, tint #FBEAEA | "Removed", field errors, "Remove step" |

Type: the app's font (Inter), one family. Scale 12 / 13 / 14 (body) / 15 / 16 / 18 / 22 / 28. Weights 400, 600, 700. Sentence case everywhere: **no all-caps labels**, no eyebrow labels above headings.

### 2.2 The one memorable element: the route rail

```
 o  Request submitted
 |    By the requester
(1) Step 1
 |  [ Section Head                      ]
 |  [ Head of the requester's section   ]
 |  [ One person decides                ]
 |  ( + Add a step here )
(2) Step 2
 |  [ Department Head ]
 |  ( + Add a step here )
(3) Step 3 · these run at the same time
 |  [ HR            ] [: Finance         :]   <- dashed: conditional
 |  [ Head of HR    ] [: Head of Finance :]
 |                    [: (Only when budget is short) :]
 |  ( + Add a step here )
 o  Approved
      The request goes live
```

- Numbered circles are real sequence (stage numbers), so numbering is earned.
- A conditional step has a **dashed outline and a written condition**: never colour alone.
- The selected step has a 2 px accent outline and tint.
- The same rail, smaller, is used in: the process list (as a row of pills), the publish dialog background, the History tab (read-only, per version), and the mobile view.

Everything else on the screens is quiet: white panels, hairline borders, no shadows except the dialog and the sticky save bar, no gradients, no icons beyond the dropdown chevron and the close cross.

### 2.3 Review against generic defaults (what I changed and why)

| First idea | Problem | Changed to |
| :--- | :--- | :--- |
| Process list as a grid of identical cards | The "SaaS card kit"; hides the route | A table whose second column draws each route as pills |
| Step editor as a form grid of labelled fields | Reads as a database form; the admin must translate | Sentence builder: dropdowns sit inside a sentence |
| Uppercase small labels above every heading (used on the requisition canvas) | Template chrome | Removed; sentence-case headings only |
| Preview as a separate page | Breaks the edit/test loop | Test panel beside the editor, always visible at 1440 px |
| Side drawer for publish | House rule: large content goes in a large modal | Centred dialog, 760 px |
| Colour-coded diff | Colour as the only signal | Each change has a word chip: Added, Changed, Removed, Moved |

### 2.4 Layout

**Approval configuration**, route `/app/settings/approvals` (list) and `/app/settings/approvals/[processId]` (editor, tab in `?tab=route|used-for|rules|history`).

1440 px editor: three columns. Route rail 400 px, step panel flexible (min 520), test panel 340 px. At 1024 to 1279 px the test panel moves under the step panel. At 390 px everything stacks: the rail first; tapping a step opens the step panel as a full-screen dialog; "Test this route" is a button that opens the test panel as a full-screen dialog.

```
+-----------------------------------------------------------------------------------+
| Settings / Approvals / Requisition approval                                        |
| Requisition approval                              [Discard draft] [Review and publish (3 changes)]
| (Editing a draft) Live now: version 4, published 19 Nov 2026. Draft saved 10:42.  |
| Route   Used for   Rules   History                                                 |
+------------------+-----------------------------------------+----------------------+
| route rail       | Step name [Finance        ]  [Move] [Remove step]               |
|                  | Who approves                            | Test this route      |
|                  |  The [head of a function v] for [Finance v] across [...v] | (Real)(Describe)|
|                  | How many must agree                     | Requester [...]      |
|                  |  (One person)(Any one)(All)(A number)   | Funding   [...]      |
|                  | When this step runs                     | Shortfall [37,000]   |
|                  |  (Always)(Only when...)                 | [Run test]           |
|                  |  Run this step when [all v] of these:   | Result               |
|                  |  [Budget shortfall v][is more than v][0] AED [x]  1 Section Head  Asks 1 |
|                  |  + Add a rule                           | 2 ...                |
|                  |  In words: runs only when ...           |                      |
|                  | What the approver can do  [x]Approve... |                      |
|                  | Time limit  Decide within [72] hours, then [remind them v]     |
|                  | If nobody can be found  [Stop the submit and say who is missing v]
+------------------+-----------------------------------------+----------------------+
```

**Requisition settings**, route `/app/settings/requisitions` (the existing route, AC0). Left: group navigation (anchors, shows "2 changed" per group). Right: one panel per group; each setting is a row: label and help on the left, control and "Default x" on the right. Sticky save bar at the bottom when anything is dirty.

Alignment: left-aligned text everywhere; numbers right-aligned with tabular figures; controls right-aligned in setting rows.

### 2.5 Words (copy deck)

One action keeps one name through the flow.

| Place | Text |
| :--- | :--- |
| List page intro | Who approves each kind of request, in what order. Changes are made in a draft, tested, then published. Requests already in approval keep the route they started with. |
| Start editing (no draft yet) | Button **Edit route**. It creates the draft. Toast: "Draft started from version 4." |
| Draft chip | Editing a draft |
| Autosave status | Draft saved 10:42 / Saving… / Not saved: (reason). Retry |
| Primary | Review and publish (n changes) |
| Dialog title | Publish version 5 |
| Dialog impact | Requests submitted after you publish use version 5. The 3 requests in approval now keep version 4 and finish on it. |
| Note label | Why are you making this change? (3 to 300 characters, shown in the history) |
| Dialog button | Publish version 5. Toast: "Version 5 published." |
| Discard | Discard draft. Confirm dialog: "Discard the draft? Your 3 changes are lost. Version 4 stays live." Buttons: Keep editing / Discard draft |
| Untested warning in dialog | "You haven't tested this draft." (not blocking) |
| Someone else published | "Version 5 was published by someone else while you were editing. Your draft was based on version 4." Buttons: Review their changes / Start a new draft from version 5 |
| Draft changed elsewhere (409) | "This draft was changed in another tab or by another administrator. Reload to see the latest." Button: Reload draft |
| Missing approver, test | "Nobody found: the requester's section has no head on record." |
| Empty list | "No approval processes yet. A process says who approves one kind of request." Button: New approval process |
| Settings save | Review changes, dialog "Save n changes", button "Save n changes", toast "Settings saved." |
| Settings conflict | "Someone saved settings while you were editing. Your changes are kept; check them against the new values." |

Resolver sentences (the API returns them; the UI never builds them itself):

| Resolver | Sentence |
| :--- | :--- |
| ORG_HEAD level SECTION, relative to requester | Head of the requester's section |
| ORG_FUNCTION_HEAD function FIN within ORGANIZATION | Head of the Finance function |
| DIRECT_MANAGER | The requester's direct manager |
| USER | A named person: (name) |
| ROLE role R scope REQUESTER_UNIT | Anyone with the role (role name) in the requester's unit |
| CONTEXT_USER field f | The person in "(field label)" on the request |
| CONTEXT_USERS field f | Each person in "(field label)" on the request |

---

## 3. Screens in detail

### 3.1 Approvals list (artboard 1)

Table columns: Process (name link, subject in plain words), Route (pills; dashed pill = conditional), Used for (binding summary; sub-line), Version ("Version 4 live" + "Draft with 3 changes" chip or "No draft"), In approval now (count of running instances on any version). Sorted by name. "New approval process" opens a dialog: Name (3 to 80), What it approves (subject types from the catalog, only those with an adapter), Description (optional). Creates the process and an empty draft, then opens the editor.

Permissions: page needs APPROVAL_DESIGN_VIEW. Without APPROVAL_DESIGN_MANAGE the page is read-only: no "New", no "Edit route", the editor opens on the live version with every control shown as text.

### 3.2 Editor, Route tab (artboards 2 and 3)

- No draft: the editor shows the live version read-only, banner "This is the live route. To change it, start a draft." with **Edit route**.
- Draft: everything editable; the page autosaves **1.5 seconds after the last change** (and on tab change and before publish) with `PUT .../draft`, sending the whole definition and the revision. Never two saves in flight: queue the latest.
- Selecting a step in the rail opens it in the step panel; the URL keeps `?step=FINANCE`.
- **Add a step here** inserts a step at that point: between stops it creates a new stop (later stops renumber); on a stop row's "+ Add beside" (shown in a stop's overflow) it adds a parallel step to that stop. New step defaults: name "New step", kind approval, resolver none (shown as an error "Choose who approves"), mode single, condition always, actions approve, reject, send back, no time limit, unresolved = stop.
- **Move**: dialog "Move Finance to: (list of stops: Step 1, Step 2, Step 3 beside HR, a new step after Step 3 …)". Keyboard friendly; no drag needed. Drag and drop in the rail is a nice-to-have on desktop only, and must not be the only way.
- **Remove step**: confirm "Remove Finance from the draft?" The last approval step cannot be removed (button disabled with reason).
- Step code (`stepKey`): generated from the name on creation (upper case, underscores, unique), shown muted, editable only before the first publish of that step ("Code FINANCE"). Published codes never change; they link history.
- Validation errors from the server show on the step (in the rail as a chip "⚠ Choose who approves" and in the panel at the field). The publish button stays enabled; the dialog lists errors and disables "Publish" until they are fixed.

**Who approves**: first dropdown = kind of approver (catalog `resolverTypes`, labels from the API). Its parameters follow inline as more dropdowns, each from the catalog: org level (levels list), function (functions list), scope ("the whole organisation" / "the requester's department" …), role (roles list), person (user search box, 2+ characters, active users only), request field (fields of type USER or USER_LIST). Under the sentence: "For the sample on the right this finds n people." when a test has run.

**How many must agree**: segmented control; "A number of them" shows a number input (2 to 20).

**When this step runs**: Always / Only when…. The builder: "Run this step when [all|any] of these are true:" then rule rows `[fact][comparison][value]` and "+ Add a rule" (max 10 rules). One level of nesting: "+ Add a group" adds an inner box with its own all/any (max one level). Value control depends on the fact's type from the catalog: MONEY (number + AED, entered in AED, sent in fils), NUMBER, TEXT, ENUM (dropdown or multi-select for "is one of"), BOOLEAN (yes/no), DATE. Comparisons offered per type come from the catalog. Under the builder: "In words: …" from the server's `conditionText` (returned on save and on test). A stored condition deeper than the builder shows read-only text with "Replace with a simpler rule" (clears it after confirm).

**What the approver can do**: checkboxes from the catalog actions. Approve is required for approval steps (checkbox disabled, ticked). An "inform" step (kind INFORM: someone is told, decides nothing) hides this group and "How many must agree".

**Time limit**: "Decide within [n] hours, then [do nothing | remind them | pass it to the head of the unit above | close the request]". The engine escalates to the head of the unit directly above; there is no target to choose (AC0). Empty hours = no time limit (the "then" dropdown hides).

**If nobody can be found**: Stop the submit and say who is missing / Skip this step / Ask someone else instead → a "Who approves"-style sentence for the fallback.

### 3.3 Test this route (in artboard 2)

Two modes:
- **A real request**: search box (request number or title, 3+ characters) over the subject type's recent subjects (drafts and submitted, last 90 days, that the admin can see). The server builds the context exactly as submit would.
- **Describe one**: the requester (a person picker, default "me") plus one input per catalog fact that the draft's conditions or resolvers use (the panel shows only those, with a link "Show all facts"). Values default from the catalog example values.

"Run test" calls preview with the current draft (unsaved changes are sent in the body, so the test always matches what is on screen). Result: one row per step, in order, with a status word chip: **Asks n** (names listed, max 5 then "and n more"), **Skipped** with the reason ("the condition is false: shortfall AED 0 is not more than AED 0", "the requester is the approver", "already asked in step 2"), **Nobody found** with the reason and what will happen ("The submit will stop" / "This step will be skipped" / "Head of HR will be asked instead"). A summary line: "4 steps, everyone found" or "The submit would stop at step 1: nobody found." The time of the test is shown; the result greys out with "The draft changed since this test. Run again." after any edit.

### 3.4 Review and publish (artboard 4)

Opens from the primary button. Content from `GET .../draft/changes` and the last validation:
1. **Problems to fix first** (only when errors exist): list of errors as links that close the dialog and select the step. Publish disabled.
2. **What changes**: one line per change, chip + sentence from the server. Groups: route, rules, used for.
3. **Who this affects**: new requests use version n+1; the running count stays on their versions (counts per version if more than one).
4. **Tested** chip and last test summary, or "You haven't tested this draft." (warning, not blocking).
5. Change note, required, 3 to 300 characters, live counter.
6. Buttons: Back to the draft / Publish version n+1.

After publish: toast, the editor shows the new live version read-only, the draft is gone, History shows the new row.

### 3.5 Used for tab

The process's bindings: when this process is chosen for a request. Each binding row as a sentence: "Use this process for **every requisition**" or "…for requisitions **when route is one of Seasonal, Interim**", plus priority ("Checked 1st"), dates ("From 1 Dec 2026", optional "until"), on/off switch. Add / edit in a dialog with the same condition builder (facts from the catalog). A warning under the list when another process also matches the same subject type with the same priority ("Leave request and Leave (old) both apply to all leave at priority 1; the one checked first wins."). Bindings are **part of the draft**: they change only when the draft is published, and the publish dialog lists them.

### 3.6 Rules tab (artboard 5)

The process settings in sentences (radio cards, switches, numbers). Fields and API names in section 6.3 `settings`. "Important changes" chips are the subject's material fields from the catalog (`materialFields`), edited in a small dialog with checkboxes.

### 3.7 History tab

Table: Version, Published (date, time), By, Note, Steps (mini rail pills), action links **View**, **Compare with live**, **Restore into a draft**. View opens the version read-only in the editor layout (banner "You are looking at version 2. Version 4 is live."). Compare: a dialog with two selects (from, to) and the server's change sentences. Restore: when a draft exists, confirm "Replace your draft with version 2?"; else "Start a draft from version 2?". It never publishes.

### 3.8 Requisition settings (artboards 6 and 7)

- Data from `GET /requisition/settings`. Groups and items come from the API (the registry); the page hard-codes no setting.
- Each control: integer/decimal → number input with unit text; boolean → switch with "On/Off" text; enum → select; text → input. Min/max/pattern hints from the API. Client checks the same limits for instant messages; the server is the judge.
- Dependent settings (e.g. advice limits when advice is off) are shown dimmed and disabled with the note "Used only when FLEXIS advice is on."
- Each changed row shows "Changed, was 30" and a per-row "Undo". A row whose saved value differs from the default shows a quiet "Reset to default" link.
- Save bar (sticky bottom, appears when dirty): "n unsaved changes" + "One needs fixing before you can save." + Discard / Review changes (disabled while any error).
- Review dialog: table Setting / Now / New, reason (3 to 300), "Save n changes". On 409: reload values, re-apply the user's edits on top, show the conflict sentence, keep the dialog closed. On 422: show server messages on rows.
- History: "View history" opens a large dialog: filter by setting, paged list of saves (date, who, reason, then each change "Months of cost reserved at submit: 0 → 6").
- Leaving the page with unsaved changes asks: "Leave without saving? Your 3 changes are lost." (Stay / Leave).
- Read-only without REQUISITION_SETTINGS_MANAGE: values as text, no save bar.
- The link panel "Who approves a requisition is set in Approvals. Open Requisition approval" goes to the process bound to requisitions (from the API `links`).

---

## 4. Requisition settings: the registry after the redo

Metadata lives in code (`settings.registry.ts`), values in `requisition.tbl_Requisition_Settings`. AC0 lists every key in the registry and in the table and every place that reads each key. Target list:

| Group | Key | Label | Type, unit | Default | Allowed | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Request form | max_resources | People in one request | integer, people | 100 | 1 to 1000 | |
| Request form | max_months | Longest duration | integer, months | 36 | 1 to 120 | |
| Request form | min_justification_length | Shortest reason | integer, characters | 30 | 0 to 500 | ≤ longest |
| Request form | max_justification_length | Longest reason | integer, characters | 500 | 1 to 500 | |
| Budget | budget_reserve_max_months | Months of cost reserved at submit | integer, months | 0 | 0 to 120 | 0 = whole duration |
| FLEXIS advice | advice_enabled | FLEXIS advice | boolean | true | | |
| FLEXIS advice | advisor_display_name | Name shown to requesters | text | FLEXIS | 2 to 30 characters | |
| FLEXIS advice | advice_cache_minutes | Reuse advice for the same answers for | integer, minutes | as in registry today | 0 to 1440 | depends on advice_enabled |
| FLEXIS advice | advice_rate_per_minute | Advice requests per minute, everyone | integer | as today | 1 to 600 | depends |
| FLEXIS advice | advice_daily_limit_per_user | Advice requests per person each day | integer | as today | 1 to 500 | depends |
| FLEXIS advice | advice_model_timeout_seconds | Wait for an answer | integer, seconds | as today | 5 to 60 | depends |
| Drafts and deadlines | draft_retention_days | Keep unsent drafts for | integer, days | 60 | 1 to 365 | |
| Drafts and deadlines | empty_draft_purge_hours | Delete empty drafts after | integer, hours | 24 | 1 to 168 | |
| Drafts and deadlines | auto_close_days | Close requests nobody decides after | integer, days | 30 | 1 to 365 | Note shown if no job closes them yet |
| Drafts and deadlines | deadline_amber_days | Show amber when days left is at most | integer, days | 10 | 1 to 365 | red < amber ≤ auto close |
| Drafts and deadlines | deadline_red_days | Show red when days left is at most | integer, days | 5 | 1 to 365 | |
| Numbering | request_no_prefix | Request number prefix | text | REQ | ^[A-Z]{2,6}$ | Shows "Next number: REQ-2026-0613" |

**Retired:** `approval_include_finance` (Finance is now a conditional step of the approval process, spec 16). Removed from the registry; its row, if any, is moved to history with reason "Retired: Finance is set in Approvals" and deleted, by a saved idempotent script. Any other key that AC0 finds unread by any code is listed for my decision, not removed. "Warn when a line is nearly used up" on the canvas is an example only: **not built** unless AC0 finds code that reads such a key.

"Defaults as today": AC1 keeps the defaults the registry already has for the advice keys and prints them; it does not invent new ones.

Cross-field rules: min_justification_length ≤ max_justification_length; deadline_red_days < deadline_amber_days ≤ auto_close_days.

Reading values: other code uses the one typed helper (`getInt`, `getBool`, `getText`) with a 30-second in-process cache that a save clears. No other code reads the table.

---

## 5. Approval configuration: the model

### 5.1 Drafts

- A draft is a row in `approval.tbl_Process_Versions` with status `DRAFT` and **`version_no` 0**, plus its rows in `approval.tbl_Step_Definitions`, exactly as the engine stores a version. Version 0 is never a real version: the existing unique key (process_id, version_no) therefore allows **at most one draft per process**, and the seed script's next real number never collides with a draft. Publish gives it live + 1. (File 07 also adds a filtered unique index on DRAFT as a second guard.)
- The process settings are the version's existing `settings_json`. Extra draft data (file 07): `based_on_version_no`, `draft_revision` (integer, +1 on every save), `draft_bindings_json` (the bindings as they will be after publish), `change_note`, `change_summary_json` (the Changes items frozen at publish, bindings included), `created_by`, `modified_by`, `modified_at`. `published_at` and `published_by` already exist. No escalation target is stored: the engine always escalates to the head of the unit above (AC0).
- **The engine never reads a draft.** Every engine query that loads a process version must filter status PUBLISHED (or RETIRED for pinned instances). AC0 proves each query; AC3 adds the filter where missing and a test that a draft never resolves.
- Save replaces the draft's step rows inside one transaction (delete draft steps, insert the new set). Only DRAFT rows are ever deleted. Published and retired step rows are immutable: file 07 adds a trigger on `tbl_Step_Definitions` that refuses UPDATE or DELETE of a step whose version is not DRAFT (error 55911), and a trigger on `tbl_Process_Versions` that refuses changing `settings_json` or `version_no` of a version that is not DRAFT, and refuses any status change other than DRAFT → PUBLISHED and PUBLISHED → RETIRED (error 55912).
- A draft may be **invalid** while editing. Save returns the validation result; publish refuses an invalid draft.

### 5.2 Publish (one transaction, SERIALIZABLE on the process)

1. Lock the process row (UPDLOCK, HOLDLOCK).
2. Check `revision` equals the draft's `draft_revision` (else 409 DRAFT_CHANGED).
3. Check the live version number equals the draft's `based_on_version_no` (else 409 LIVE_CHANGED, with the live number).
4. Validate (else 422 DRAFT_INVALID with errors).
5. The draft row becomes PUBLISHED with `version_no` = live + 1, `published_at`, `published_by_user_id`, `change_note`. The previous PUBLISHED becomes RETIRED. (If the engine's existing publish in `design.service.ts` does this, call it; do not write a second publish path. AC0 confirms.)
6. Apply `draft_bindings_json` to `approval.tbl_Process_Bindings`: update changed rows, insert new ones, set `is_active = 0` on removed ones. **Never delete a binding row.**
7. Write an audit row (the version row is the audit; bindings changes go into the version's `change_summary_json` if the column exists, else into the change note's companion JSON in file 07).
8. Commit. New instances resolve the new version; running instances keep theirs (engine rule, proved in AC5).

### 5.3 Validation (server, `config.rules.ts`, pure functions, unit-tested)

Errors (block publish):
- E1 at least one APPROVAL step. E2 stepKey `^[A-Z][A-Z0-9_]{1,39}$`, unique in the version. E3 name 3 to 80. E4 stages 1..n with no gaps (the server renumbers on save so the UI never sends a gap; the error exists for API callers). E5 resolver chosen and its parameters valid against the catalog (level exists, function exists, role exists, user active, field exists with a user type). E6 mode QUORUM needs quorumCount 2 to 20; ALL/ANY/QUORUM are allowed with any resolver. E7 condition: fields in the catalog for this subject type, operator allowed for the field's type, value of the right type, depth ≤ 5, ≤ 20 rules. E8 APPROVAL steps include APPROVE in allowed actions; INFORM steps have no actions, mode SINGLE, no time limit. E9 slaHours 1 to 720 or null; onTimeout other than NONE needs slaHours; ESCALATE escalates to the head of the unit above (no target). E10 onUnresolved FALLBACK needs a fallback resolver (E5). E11 settings values in their lists; autoCloseDays 1 to 365 or null; materialFields in the catalog. E12 bindings: priority 1 to 999; effectiveTo after effectiveFrom; condition as E7. E13 a published stepKey cannot be renamed (compare with the live version: a key that disappears is "removed", a new one is "added").

Warnings (shown, do not block):
- W1 another active process binding for the same subject type has the same priority and can match the same subjects (compared by condition text equality or both unconditional).
- W2 a step's condition uses a field that no binding guarantees exists (for example a field only present on one route).
- W3 two steps in one stage with the same resolver and parameters.
- W4 (removed after AC0: ESCALATE has no target).
- W5 no binding is active: the process is never used.

### 5.4 Catalog (what the editor offers)

The catalog is built from the database and from code registries, never hard-coded in the front end:
- `resolverTypes`: the engine's registered resolver classes, each with a label, a sentence template, and its parameters (name, label, kind: ORG_LEVEL, FUNCTION, SCOPE, ROLE, USER, FIELD).
- `orgLevels`: from `masters.tbl_Org_Unit_Types` (code, name, depth) as the engine's ORG_HEAD resolver understands them.
- `functions`: the distinct function codes the org units carry, with names.
- `roles`: active roles.
- `fields` per subject type: **declared by the module's adapter** through a new optional method `describeContext(): ContextField[]` (path, label, type MONEY|NUMBER|TEXT|ENUM|BOOLEAN|DATE|USER|USER_LIST, options for ENUM from the masters, example value). The requisition adapter declares at least: routeCode (ENUM, from Contract_Routes), fundingType (ENUM), budgetShortfallMinor (MONEY), totalMinor (MONEY), resources (NUMBER), months (NUMBER), requesterUnitId (TEXT, not offered in the builder), requester (USER). AC0 lists what the context snapshot really contains today; only fields really in the snapshot are declared.
- `operators` per type: MONEY/NUMBER/DATE eq ne gt gte lt lte; TEXT eq ne in nin exists; ENUM eq ne in nin; BOOLEAN eq; USER exists. Labels: "is", "is not", "is more than", "is at least", "is less than", "is at most", "is one of", "is not one of", "is filled in".
- `actions`, `modes`, `onTimeout`, `onUnresolved`, `settings` option lists, each with a label.
- `materialFields` per subject type: from the adapter (same method, `material: true` on a field).

Adding `describeContext` to the adapter interface is additive and optional; adapters without it get an empty field list (the editor then offers "Always" only and says "This kind of request has no facts to test yet").

---

## 6. API contract (frozen)

Prefix: the app's global `/api/v1`. Responses use the project's existing envelope and error filter; the shapes below are the `data` part. Errors: `{ code, message, details? }` with the HTTP status shown. Money on the wire: integer fils (`...Minor`). Dates: ISO 8601 UTC. Users are returned as `{ userId, displayName }`; never email or employee number.

Permissions: `APPROVAL_DESIGN_VIEW` (read), `APPROVAL_DESIGN_MANAGE` (write), `REQUISITION_SETTINGS_VIEW`, `REQUISITION_SETTINGS_MANAGE`. AC0 reports which exist; missing ones are added by the saved permission seed (data, not schema) and granted to the administrator role.

### 6.1 Requisition settings

**GET /requisition/settings** (VIEW)
```json
{
  "revision": "0x00000000000A3F21",
  "canManage": true,
  "groups": [
    { "code": "BUDGET", "name": "Budget", "description": "How much money a request holds on the budget lines.",
      "items": [
        { "key": "budget_reserve_max_months", "label": "Months of cost reserved at submit",
          "help": "0 reserves the whole duration. The rest is reserved when the request is approved.",
          "type": "INTEGER", "unit": "months", "min": 0, "max": 120, "step": 1, "pattern": null, "options": null,
          "default": 0, "value": 0, "isDefault": true,
          "dependsOn": null, "note": null,
          "modifiedAt": null, "modifiedBy": null }
      ] }
  ],
  "crossRules": [ { "keys": ["deadline_red_days","deadline_amber_days"], "text": "Red must be fewer days than amber." } ],
  "links": [ { "label": "Open Requisition approval", "href": "/app/settings/approvals/<processId>" } ],
  "lastChange": { "at": "2026-11-18T09:12:00Z", "by": { "userId": "…", "displayName": "…" } }
}
```
`type`: INTEGER | DECIMAL | BOOLEAN | TEXT | ENUM. `value` and `default` are typed JSON (number, boolean, string). `options` for ENUM: `[{ "value": "X", "label": "…" }]`. `dependsOn`: `{ "key": "advice_enabled", "equals": true }`. `note`: a fixed sentence such as "Display only: no job closes requests yet."

**PUT /requisition/settings** (MANAGE)
Body: `{ "revision": "0x…", "reason": "…", "changes": [ { "key": "budget_reserve_max_months", "value": 6 } ] }`
- 200: the fresh GET payload plus `"saved": [ { "key", "oldValue", "newValue" } ]` (empty when nothing differed; nothing written).
- 400 `REASON_REQUIRED` (reason missing or outside 3 to 300 after trimming).
- 409 `SETTINGS_CHANGED` `details: { "revision": "<current>" }`.
- 422 `SETTINGS_INVALID` `details: { "errors": [ { "key", "code": "OUT_OF_RANGE|NOT_A_NUMBER|PATTERN|UNKNOWN_KEY|CROSS_RULE|NOT_IN_LIST", "message" } ] }` (all errors, not the first).

**GET /requisition/settings/history?key=&page=1&pageSize=20** (VIEW)
```json
{ "items": [ { "batchId": "…", "changedAt": "…", "changedBy": { "userId": "…", "displayName": "…" }, "reason": "…",
    "changes": [ { "key": "budget_reserve_max_months", "label": "Months of cost reserved at submit", "oldValue": "0", "newValue": "6" } ] } ],
  "total": 14, "page": 1, "pageSize": 20 }
```
pageSize 10, 20 or 50. A retired key keeps its key as label with " (retired)".

### 6.2 Approval configuration: reading

**GET /approval/config/processes** (VIEW)
```json
[ { "processId": "…", "code": "REQ_FLOW_APPROVAL", "name": "Requisition approval",
    "subjectType": "REQUISITION_LINE", "subjectLabel": "Approves a requisition",
    "live": { "versionNo": 4, "publishedAt": "…", "publishedBy": { "userId": "…", "displayName": "…" } } ,
    "draft": { "revision": 7, "changeCount": 3, "modifiedAt": "…", "modifiedBy": { … } },
    "usedFor": { "summary": "All 7 routes", "detail": "Every new requisition", "activeBindings": 1 },
    "routePills": [ { "stageNo": 1, "name": "Section Head", "conditional": false } ],
    "runningCount": 3 } ]
```
`live` null for a process never published; `draft` null when none.

**GET /approval/config/processes/:processId** (VIEW)
```json
{ "process": { "processId", "code", "name", "description", "subjectType", "subjectLabel" },
  "live":  { "versionNo": 4, "publishedAt", "publishedBy", "changeNote", "definition": Definition, "texts": Texts } | null,
  "draft": { "revision": 7, "basedOnVersionNo": 4, "modifiedAt", "modifiedBy", "definition": Definition, "texts": Texts, "validation": Validation } | null,
  "runningByVersion": [ { "versionNo": 4, "count": 3 } ],
  "canManage": true }
```

**Definition** (the one shape the editor edits; identical in every endpoint):
```json
{
  "settings": { "resubmitMode": "RESUME_IF_UNCHANGED", "materialFields": ["lines","totalMinor"],
                "skipSelf": true, "skipDuplicates": true, "resolveAt": "SUBMIT",
                "autoCloseDays": 30, "allowWithdraw": "UNTIL_FINAL",
                "commentRequiredOn": ["REJECT","SEND_BACK"] },
  "steps": [
    { "stepKey": "FINANCE", "stageNo": 3, "name": "Finance", "kind": "APPROVAL",
      "mode": "SINGLE", "quorumCount": null,
      "resolver": { "type": "ORG_FUNCTION_HEAD", "params": { "function": "FIN", "within": "ORGANIZATION" } },
      "condition": { "all": [ { "field": "budgetShortfallMinor", "op": "gt", "value": 0 } ] },
      "allowedActions": ["APPROVE","REJECT","SEND_BACK"],
      "slaHours": 72, "onTimeout": "REMIND",
      "onUnresolved": "BLOCK", "fallback": null }
  ],
  "bindings": [
    { "bindingId": "…|null", "priority": 1, "condition": null,
      "effectiveFrom": "2026-11-19", "effectiveTo": null, "isActive": true }
  ]
}
```
Condition: `{ "all": [Rule|Group] } | { "any": [Rule|Group] }`, Rule `{ "field", "op", "value" }`, Group is again all/any. `null` = always. MONEY values in fils. Order of `steps`: by stageNo, then by position in the stage.

**Texts** (server-made sentences, never built in the browser):
```json
{ "steps": { "FINANCE": { "who": "Head of the Finance function", "mode": "One person decides",
             "condition": "Only when the budget shortfall is more than AED 0", "conditionShort": "budget is short",
             "timeLimit": "Decide within 72 hours, then remind them", "unresolved": "Stop the submit and say who is missing" } },
  "bindings": { "<bindingId or index>": "Use this process for every requisition" } }
```
`conditionShort` is the adapter field's short label when the condition has one rule on a field that declares one; else the full text truncated to 40 characters.

**Validation**: `{ "valid": false, "errors": [Issue], "warnings": [Issue] }`, Issue `{ "code": "E5", "stepKey": "FINANCE"|null, "bindingIndex": 0|null, "path": "resolver.params.function", "message": "Choose a function." }`.

**GET /approval/config/catalog?subjectType=REQUISITION_LINE** (VIEW)
```json
{ "resolverTypes": [ { "type": "ORG_FUNCTION_HEAD", "label": "head of a function",
     "params": [ { "name": "function", "label": "for", "kind": "FUNCTION" },
                 { "name": "within", "label": "across", "kind": "SCOPE" } ] } ],
  "orgLevels": [ { "code": "SECTION", "name": "Section", "depth": 4 } ],
  "functions": [ { "code": "FIN", "name": "Finance" } ],
  "scopes": [ { "code": "ORGANIZATION", "label": "the whole organisation" }, { "code": "UNIT", "label": "the requester's unit" }, { "code": "GLOBAL", "label": "anywhere" } ],
  "roles": [ { "code": "HR_MANAGER", "name": "HR manager", "holders": 2 } ],
  "fields": [ { "path": "budgetShortfallMinor", "label": "Budget shortfall", "shortLabel": "budget is short", "type": "MONEY",
               "options": null, "example": 3700000, "material": false, "userField": false } ],
  "operators": { "MONEY": [ { "op": "gt", "label": "is more than" } ] },
  "actions": [ { "code": "APPROVE", "label": "Approve", "requiredForApproval": true } ],
  "modes": [ { "code": "SINGLE", "label": "One person" }, { "code": "ANY", "label": "Any one of them" }, { "code": "ALL", "label": "All of them" }, { "code": "QUORUM", "label": "A number of them" } ],
  "onTimeout": [ { "code": "NONE", "label": "do nothing" }, { "code": "REMIND", "label": "remind them" }, { "code": "ESCALATE", "label": "pass it to the head of the unit above" }, { "code": "CLOSE", "label": "close the request" } ],
  "onUnresolved": [ { "code": "BLOCK", "label": "Stop the submit and say who is missing" }, { "code": "SKIP", "label": "Skip this step" }, { "code": "FALLBACK", "label": "Ask someone else instead" } ],
  "settingsOptions": { "resubmitMode": [ … ], "resolveAt": [ … ], "allowWithdraw": [ … ] },
  "subjectTypes": [ { "code": "REQUISITION_LINE", "label": "Approves a requisition", "hasAdapter": true }, { "code": "LEAVE_REQUEST", "label": "Approves a leave request", "hasAdapter": true } ] }
```
The real codes (scopes, resolver params, level codes) are those the engine already uses; AC2 prints them and this contract's examples are replaced by the real ones in the report. The **shape** does not change.

**GET /approval/config/lookup/users?q=&limit=20** (VIEW): `[ { "userId", "displayName", "unitName" } ]`, active users only, q ≥ 2 characters.
**GET /approval/config/lookup/subjects?subjectType=REQUISITION&q=&limit=20** (VIEW): `[ { "subjectId", "number", "title", "status", "requester": { … } } ]`, last 90 days, q ≥ 3.

### 6.3 Approval configuration: the draft

**POST /approval/config/processes** (MANAGE) `{ "code", "name", "description", "subjectType" }` → 201 the GET detail. 409 `PROCESS_CODE_TAKEN`. Code `^[A-Z][A-Z0-9_]{2,39}$`.
**POST /approval/config/processes/:id/draft** (MANAGE) `{ "fromVersionNo": 4 | null }` (null = the live version) → 201 detail with the draft, or 200 with the existing draft (`"existing": true`) when one exists and fromVersionNo is null. With a draft present and fromVersionNo set: 409 `DRAFT_EXISTS` unless `"replace": true`.
**PUT /approval/config/processes/:id/draft** (MANAGE) `{ "revision": 7, "definition": Definition }` → 200 `{ "revision": 8, "modifiedAt", "definition" (normalised: stages renumbered, codes made), "texts": Texts, "validation": Validation }`. 409 `DRAFT_CHANGED` `details: { "revision": 9, "modifiedBy" }`. 404 `NO_DRAFT`. 400 `DEFINITION_MALFORMED` (wrong shape only; rule problems are validation, not errors).
**DELETE /approval/config/processes/:id/draft?revision=8** (MANAGE) → 204. 409 `DRAFT_CHANGED`.
**POST /approval/config/processes/:id/draft/preview** (VIEW) and **POST /approval/config/processes/:id/versions/:n/preview** (VIEW)
Body: `{ "definition": Definition | null, "sample": { "kind": "SUBJECT", "subjectId": "…" } | { "kind": "CONTEXT", "requesterUserId": "…", "context": { "budgetShortfallMinor": 3700000, "fundingType": "BUDGETED" } } }`
(`definition` null = the saved draft or the version; set = the unsaved screen state.) Writes nothing, ever.
```json
{ "ranAt": "…", "summary": "4 steps, everyone found", "wouldBlock": false,
  "steps": [ { "stepKey": "FINANCE", "stageNo": 3, "name": "Finance",
      "status": "WILL_ASK" , "approvers": [ { "userId", "displayName" } ], "approverCount": 1,
      "reason": "Runs because the budget shortfall AED 37,000 is more than AED 0",
      "consequence": null } ],
  "context": { "budgetShortfallMinor": 3700000 } }
```
`status`: WILL_ASK | INFORM | SKIPPED_CONDITION | SKIPPED_SELF | SKIPPED_DUPLICATE | NOBODY_FOUND. For NOBODY_FOUND, `consequence` is "The submit will stop", "This step will be skipped", or "(fallback sentence) will be asked instead". `approvers` max 5, `approverCount` the full number. 422 `SAMPLE_INVALID` with field errors. 404 `SUBJECT_NOT_FOUND`.
**GET /approval/config/processes/:id/draft/changes** (VIEW) → Changes.
**POST /approval/config/processes/:id/draft/publish** (MANAGE) `{ "revision": 8, "changeNote": "…" }` → 200 `{ "versionNo": 5, "publishedAt" }`. 409 `DRAFT_CHANGED`; 409 `LIVE_CHANGED` `details: { "liveVersionNo": 5, "publishedBy" }`; 422 `DRAFT_INVALID` `details: { "errors": [Issue] }`; 400 `CHANGE_NOTE_REQUIRED` (3 to 300); 422 `NO_CHANGES` when the draft equals the live version.

**Changes** (also returned by compare):
```json
{ "fromVersionNo": 4, "toVersionNo": null,
  "items": [ { "area": "ROUTE|RULES|USED_FOR", "kind": "ADDED|REMOVED|CHANGED|MOVED",
               "stepKey": "FINANCE", "field": "slaHours", "before": 48, "after": 72,
               "sentence": "HR time limit: 48 hours becomes 72 hours." } ],
  "impact": { "newVersionNo": 5, "running": [ { "versionNo": 4, "count": 3 } ] },
  "lastTest": null }
```
`lastTest` is not stored by the server (the browser keeps the last result; see UI4). Field-level CHANGED items are made for every Definition field; the sentence uses the Texts.

### 6.4 Versions

**GET /approval/config/processes/:id/versions** (VIEW) → `[ { "versionNo", "status": "PUBLISHED|RETIRED", "publishedAt", "publishedBy", "changeNote", "routePills", "runningCount" } ]`, newest first.
**GET /approval/config/processes/:id/versions/:n** (VIEW) → `{ "versionNo", "status", "publishedAt", "publishedBy", "changeNote", "definition", "texts" }`.
**GET /approval/config/processes/:id/compare?from=2&to=4** (VIEW) → Changes. `to` may be `draft`.
Restore = `POST .../draft` with `fromVersionNo`.

---

## 7. Tests (IDs used by the prompts)

Back end:
| ID | What |
| :--- | :--- |
| S-1 | GET settings returns every registry key with value or default, typed |
| S-2 | PUT with stale revision → 409 SETTINGS_CHANGED, nothing written |
| S-3 | PUT with three bad values → 422 with three errors; cross rule red ≥ amber caught |
| S-4 | PUT good → rows and one history batch with reason and user; the typed helper returns the new value at once (cache cleared) |
| S-5 | PUT with values equal to current → 200, `saved` empty, no history row |
| S-6 | approval_include_finance gone from GET; its retire script runs twice without change the second time |
| C-1 | Catalog for REQUISITION lists the real resolver types, levels, functions and the adapter's fields |
| C-2 | Detail of the requisition process returns live definition and texts matching spec 16 (four steps, Finance conditional) |
| D-1 | Create draft from live: one DRAFT row, steps copied, revision 1; second call returns the same draft |
| D-2 | Save with stale revision → 409; save normalises stages (1,3 → 1,2) |
| D-3 | Save an invalid draft → 200 with errors E5 and E7; publish of it → 422 DRAFT_INVALID |
| D-4 | A draft is never used: submit a ZZ_E2E requisition while a draft with an extra step exists; the instance has the live steps |
| D-5 | Trigger refuses UPDATE of a PUBLISHED version's step row (in a rolled-back transaction) |
| P-1 | Preview CONTEXT with shortfall 3,700,000 → Finance WILL_ASK; with 0 → SKIPPED_CONDITION |
| P-2 | Preview SUBJECT on a ZZ_E2E request gives the same route as that request's real instance |
| P-3 | Preview writes nothing (row counts of every approval table before and after) |
| P-4 | Preview with a unit without a head → NOBODY_FOUND with the BLOCK consequence |
| X-1 | Changes lists added step, changed SLA, removed step, binding change, with sentences |
| X-2 | Compare 2 → 4 equals the union of changes published in 3 and 4 (same items) |
| U-1 | Publish: version n+1 PUBLISHED, old RETIRED, bindings applied, binding rows never deleted |
| U-2 | A request in approval on version n keeps version n and completes on it after n+1 is published; the next submit uses n+1 (one HTTP chain) |
| U-3 | Publish with LIVE_CHANGED (two drafts impossible; simulate by publishing through the seed path between draft and publish in a rolled-back test) → 409 |
| U-4 | Restore version 2 into a draft; publish; the definition equals version 2's with new version number |
| U-5 | Permissions: VIEW user gets 403 on every write route |

Front end:
| ID | What |
| :--- | :--- |
| F-1 | Settings page renders groups from the API; edit two values; save bar count 2; review dialog shows now/new; save with reason; toast; history shows the batch |
| F-2 | Settings: an out-of-range value shows the message, disables Review; dependent rows disabled when advice is off |
| F-3 | Settings conflict: change a value over the API between load and save → conflict sentence, user's edits kept |
| F-4 | Approvals list shows the requisition process with its pills and the dashed Finance pill |
| F-5 | Edit route creates the draft; change HR time limit; autosave status "Draft saved"; reload keeps the change |
| F-6 | Add a step with the sentence builder and a condition; the rail shows it dashed with the condition; test panel with Describe one shows it Asks or Skipped as the value changes |
| F-7 | Review and publish lists the changes; publish with a note; history shows version n+1; list shows "No draft" |
| F-8 | Restore an old version into a draft from History; discard it |
| F-9 | Keyboard only: select a step, change who approves, move a step via the Move dialog, open and close the publish dialog; focus returns to the trigger |
| F-10 | 390 px: the editor stacks, the step opens as a full-screen dialog, no sideways scroll |
| F-11 | Read-only user: no Edit route, no save bar, controls shown as text |

---

## 8. Open items for DIEZ

29. Who gets APPROVAL_DESIGN_MANAGE and REQUISITION_SETTINGS_MANAGE? (Default: the administrator role only.)
30. Should publishing an approval change need a second administrator's approval (four eyes)? (Default: no; the history and the change note are the control. The model allows it later: the publish would become an approval subject itself.)
31. Settings the canvas shows as an example and nobody reads yet ("Warn when a line is nearly used up"): build them, or leave out? (Default: leave out.)
32. Should "Ask someone else instead" (fallback) be allowed for the Section Head and Department Head steps, or must a missing head always stop the submit? (Default: allowed, but the requisition process keeps BLOCK.)

---

## 13. Changes after the AC0 audit (25 Nov 2026)

These win over earlier sections where they differ.

| AC0 finding | Change |
| :--- | :--- |
| The requisition process's subject type is `REQUISITION_LINE` (`REQUISITION` has no adapter). `LEAVE_REQUEST` also has an adapter | Every example uses the real codes. The catalog lists only subject types with an adapter. The sandbox process ZZ_E2E_SANDBOX uses `REQUISITION_LINE` |
| Resolver values are the engine's: ORG_HEAD `level` takes unit type codes (`SECTION`, `DEPARTMENT`, `BU_SECTOR`, `EXEC_CHAIR`, `CHAIR`, or a number); ORG_FUNCTION_HEAD `within` takes `ORGANIZATION` or a unit type code; ROLE `scope` takes `ORGANIZATION`, `UNIT`, `GLOBAL` | The catalog returns exactly these codes; the sentences in `config.texts.ts` give the words. `orgLevels` lists only the active unit types (CHAIR, EXEC_CHAIR, BU_SECTOR, DEPARTMENT, SECTION). Functions: CON, FIN, HR, IT, with names from a small code map (no name column exists) |
| `ESCALATE` always goes to the head of the unit directly above; there is no configurable target | No escalation target in the contract, the editor or file 07 (`escalate_config` removed from the file). ESCALATE is offered as "pass it to the head of the unit above". Changing that is a later engine change |
| The requisition context snapshot fields: `routeCode`, `fundingClass`, `spendType`, `resources`, `durationMonths`, `costEstimated`, `totalMinor`, `adviceDecision`, `recommendedRouteCode`, `fundingType`, `budgetShortfallMinor` (plus ids) | `describeContext()` of the requisition line adapter declares these; the ids (`requestId`, `designationId`, `categoryId`, `deploymentId`, `jobFamilyId`) are not offered in the builder. `materialFields` of the live process are already `routeCode, resources, durationMonths, totalMinor, budgetShortfallMinor` |
| No read-only context builder: `persistSubmission` writes while building it | AC4 extracts a pure `buildApprovalContext(requestId, em?)` from the submit path, used by submit, resubmit and preview. Submit behaviour is unchanged, which the existing submit tests prove. Preview SUBJECT mode uses it with no writes |
| An existing settings screen and `POST /approval/processes/:id/versions` (clone and publish) and `previewProcess` (read-only, accepts a draft) exist | AC5 makes the draft publish and the existing endpoint share one publish function. AC4 builds on `previewProcess`. UI2 to UI5 replace the existing `/app/settings/approvals` screens (9 files); the old components are removed in UI6 |
| `hub.service.getProcessVersion` matches `version_no = 0`, so a draft could appear in the old viewer | AC3 adds `status <> 'DRAFT'` to the old version endpoints |
| Three legacy seed scripts update or delete PUBLISHED rows if re-run, and will fail on file 07's triggers | AC1 adds a guard to each: it stops with "This process is already published; change it through Approval settings" when the process has a PUBLISHED version. Changes to live processes go through drafts from now on |
| `PUT /requisition/settings` is guarded by `REQUISITION.CREATE`, so any requester can change settings | AC1: GET needs `REQUISITION_SETTINGS_VIEW`, PUT needs `REQUISITION_SETTINGS_MANAGE`. Both are new permissions; the administrator role gets both, HR gets VIEW |
| The settings registry has 12 keys with defaults that differ from section 4; 5 keys that are read in code (`max_months`, `min_justification_length`, `max_justification_length`, `deadline_amber_days`, `deadline_red_days`) are missing from the registry; `approval_include_finance` is still read somewhere | Section 4 is corrected as follows: **existing registry entries keep their current defaults and limits** (for example `auto_close_days` 14, 1 to 90; `advice_cache_minutes` 10, 0 to 120; `advice_rate_per_minute` 10, 1 to 60; `advisor_display_name` 2 to 20 characters; `request_no_prefix` 2 to 10 capital letters). The five missing keys are added with section 4's values. Groups become the five of section 4. `approval_include_finance`: AC1 finds what reads it. If it only adds Finance (now done by the process's shortfall condition), the reader is removed and the key retired as planned. Otherwise it stays, and AC1 says what it does |
| The settings route is `/app/settings/requisitions` (plural) | Kept |
| No VIEW-only test persona | AC1 creates ZZ_E2E_CFG_VIEWER (already planned) |
| The test process TEST_SETTINGS_FLOW has a priority -999 binding (only when `useTestFlow` is true) and 2 running instances | Left alone; W1 warnings ignore inactive or conditional test bindings. Retiring it is open item 33 |

Open item 33: retire the old processes `REQ_LINE_STANDARD` (active unconditional binding at priority 100, never chosen while `REQ_FLOW_APPROVAL` matches at priority 10) and `TEST_SETTINGS_FLOW`? Default: deactivate both bindings through the new screen after UI5, so the list shows one live requisition process.