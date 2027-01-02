# Email studio: spec (30 Dec 2026)

The platform owner manages every email the OMS sends: who sends it, what it looks like, what it says, in which language, to which audience, and whether it arrived. He can also write and send custom emails (broadcasts). James edits the wording.

Files: `mail-01-studio.sql` (schema `mail`, three permissions), `qa-05-e2e-purge-v5.sql` (the purge learns the mail tables), `EMAIL-STUDIO-RUNBOOK.md` (tasks EM0 to EM7).

## 1. Decisions (30 Dec)

| # | Decision |
| :--- | :--- |
| E1 | **Everything goes through one mail service.** Every email the app sends today (vendor mail, data-collection links and codes, user invitations, password resets, notifications, reminders) is moved onto `MailService`. No code sends mail any other way. |
| E2 | **Templates live in the database, with the app's wording as the fallback.** Each system email has a code default in the code (today's exact wording), used until a version is published. "Reset to app default" makes a draft from it. Moving to the studio changes no email anyone receives until someone publishes a change. |
| E3 | **Full customisation:** every system email (subject, body, plain text, English and Arabic); shared layouts and branding; broadcast templates; alternative versions per audience. |
| E4 | **Two editors:** a block editor (heading, text, button, image, divider, spacer, details table, note) and an HTML editor with live preview. A template is in one mode at a time. Blocks can be switched to HTML; HTML can't be switched back to blocks (the screen warns first). |
| E5 | **Senders:** SMTP and Microsoft 365 (Graph). One default sender; a sender per category if wanted (for example, vendor emails from a different address). **Passwords and secrets are never stored:** the sender keeps only the name of the environment variable that holds them. |
| E6 | **Who does what:** the platform owner does everything (`PLATFORM_EMAIL_MANAGE`). James edits and publishes the wording of system emails in the block editor (`EMAIL_TEMPLATE_EDIT`) and sees the delivery log with masked addresses (`EMAIL_LOG_VIEW`). He can't change senders, layouts, HTML, audience rules or on/off, and can't send broadcasts. |
| E7 | **Safe by construction:** published versions are frozen (a trigger in the database), and every publish needs a change note and records who. Security emails (codes, invitations, password resets) can't be switched off and can't be published without their link or code. Templates can't run code: placeholders only, values escaped, HTML cleaned to an allowlist. |
| E8 | **Nothing personal is kept:** the log never stores a body or a value (an access code, a link), only the template, version, variable names, masked address and result. Values waiting in the outbox are encrypted and deleted once sent. |
| E9 | **Dev and UAT never mail real people.** On any environment other than production, an email goes out only if the address is on the allowlist (default: addresses ending `.test`); every other address is recorded as "Not sent: not on the test allowlist". This covers `jamesok@diez.ae` on dev. |

## 2. How an email is made

1. **The trigger.** A feature calls `MailService.send({ templateCode, to, variables, context })` inside its own transaction. The service writes a message row (`QUEUED`) and an outbox row with the values encrypted. If the business action rolls back, so does the email.
2. **Which version.** At queue time the service picks:
   - **the variant:** the most specific active variant with a published version for that language, in this order: org unit (the recipient's or an ancestor's), vendor group, role, user type, then default. Within one kind, the lowest priority number wins;
   - **the language:** the recipient's preference, falling back to English when there's no Arabic version;
   - **the fallback:** the code default if nothing is published.
   The chosen version is recorded on the message.
3. **The dispatcher** (a job every 30 seconds, with locking):
   - renders the subject, body and plain text with the layout;
   - inlines the CSS and embeds images as attachments (CID), so nothing is fetched from outside;
   - picks the sender: the category's route, else the default;
   - sends, records the result and deletes the outbox row.
   Retries come at 1, 5, 15, 60 and 240 minutes; after that the message is FAILED.
4. **Skipped, with a reason in words:**
   - template switched off: "Not sent: this email is switched off";
   - no sender: "Not sent: no sender is set up";
   - not on the allowlist (non-production): "Not sent: not on the test allowlist";
   - broadcast cancelled: "Cancelled".

Features that must not run without mail (opening a data-collection batch) ask `MailService.canSend(category)`.

## 3. Templates

**System templates** come from a registry in code, one entry per email EM0 finds. Each entry has:
- the code, name, category and description;
- whether it's a security email;
- the variables (name, label, description, sample value, required or not, kind: text, link, date or code);
- the code default (subject, body as blocks, plain text, English; Arabic where the app has it today).

At start-up the registry is synced to `mail.tbl_Template` (new rows added; nothing removed or overwritten).

**Variables everyone can use:** `recipientFirstName`, `recipientName`, `appName` (from the platform setting), `appUrl`, `supportEmail`, `currentYear`.

**Placeholder rules:**
- `{{name}}` inserts a value, escaped. `{{#if name}} … {{/if}}` shows a part only when there's a value. Nothing else: no helpers that run code, no partials, no raw HTML values.
- Link variables must start with the app's own address. A value that doesn't is refused at send time and logged as FAILED: "Link not allowed".
- Publishing is refused, with the missing names in words, when a required variable is missing from the subject or body. Security templates require their link or code.
- An unknown placeholder is refused at save: "{{vendorNme}} isn't a variable of this email. Did you mean {{vendorName}}?"

**HTML rules:**
- Cleaned on save and on send, to an allowlist:
  - tags: table, tbody, thead, tr, td, th, div, span, p, h1 to h3, a, img, strong, em, b, i, u, br, hr, ul, ol, li, blockquote;
  - attributes: style, align, width, height, bgcolor, dir, lang, colspan, rowspan, alt, role;
  - `href`: https, mailto or a link variable only;
  - `src`: a studio asset only.
- No script, iframe, form, input, object, embed or svg, and no `on…` attributes. What was removed is listed to the editor.
- Each template keeps a plain-text version, made from the HTML and editable.

**Blocks** compile to email-safe table HTML: heading, text (bold, italic, link, variable chips), button (label and a link variable), image (an asset, alt text required), divider, spacer, details table (label → variable rows), note box. The platform owner also gets a raw HTML block, which goes through the same cleaning.

**Versions:**
- Draft, published or archived, per variant and language.
- Publish needs a change note of 3 or more characters. The new version becomes the published one and the old one is archived.
- History shows each version with who, when and the note, and a side-by-side diff.
- "Roll back to this version" publishes an archived one again.
- Published and archived versions never change.

**Variants (alternative per audience):**
- the default variant, plus variants for a user type (DIEZ staff, vendor), a role, a vendor group or an org unit (including the units below it);
- each variant has its own versions and languages;
- a variant without a published version is skipped.

**Languages:** English is required; Arabic is optional. Arabic versions render right to left (`dir="rtl"`, `lang="ar"`). The editor shows both side by side.

**Broadcast templates** are made by the platform owner (kind BROADCAST) and use the common variables only.

## 4. Layouts and branding

- A layout is the shell around every email: header, logo, colours, footer, disclaimer.
- Its HTML must contain `{{{content}}}` exactly once.
- Its branding form sets the logo (an asset), the colours (primary, text, background), the footer text in English and Arabic, the disclaimer, and whether to show the app name.
- It has the same versioning as templates: draft, publish with a note, history, roll back.
- One default layout. Each template uses the default unless set to another.
- **Assets:** PNG, JPEG or GIF, up to 1 MB. They're stored through file storage (container `mail-assets`), checked by type and size, and embedded in emails as attachments.

## 5. Senders

| Field | SMTP | Microsoft 365 (Graph) |
| :--- | :--- | :--- |
| Shown name, from address, reply-to | yes | yes |
| Server | host, port, security (none, STARTTLS, TLS), user name | tenant id, app (client) id, mailbox to send as |
| Secret | name of the environment variable with the password | name of the environment variable with the client secret |

- **Test connection:** SMTP connects and logs in; Graph gets a token and reads the mailbox. The result and time are kept on the sender.
- **Send test:** goes to the signed-in user's own address only, at most 10 an hour, with the subject starting "[Test]".
- **Routes:** a sender per category; categories without a route use the default.
- **Health:** the platform dashboard's mail check uses the default sender's last test, and also shows messages failed in the last 24 hours.
- **Sending setup:** SPF, DKIM and DMARC are DNS work outside the app. The Senders page shows a short checklist and the domain's current records (read-only lookup).

## 6. Broadcasts (platform owner)

- **Write:** pick a broadcast template, or write one there and then (saved as a broadcast template).
- **Audience:** any mix of roles, org units (with the units below), user type, vendors (all accredited, a vendor group, or chosen vendors, meaning their active vendor users) and chosen users. Excluded every time: inactive users, platform accounts, and people without an address.
- **Before sending:**
  - the count, and a sample of 10 (names and masked addresses);
  - "Send now" or a date and time (Dubai);
  - a throttle (per minute, default 60);
  - confirm by typing the number of recipients.
- **While and after sending:**
  - progress (queued, sent, failed, skipped);
  - "Cancel": the ones not yet sent are cancelled;
  - each recipient is a message row, linked to the broadcast.

## 7. Screens

**Platform › Email** (platform owner):
- **Overview:** each sender's health; the last 24 hours sent, failed and skipped; the latest failures with their reason.
- **Templates:** grouped by category. Each row shows variants, languages, published version, last change and by whom, and on/off.
- **Template editor:**
  - top bar: variant and language pickers;
  - left: blocks or HTML;
  - right: live preview at desktop and phone width, English or Arabic, with sample values you can edit;
  - buttons: Save draft, Send test to me, Publish (with a change note), History (diff, roll back), Reset to app default, Switch to HTML.
- **Layouts:** the editor plus the branding form plus preview. **Assets:** upload and list.
- **Senders:** list, add SMTP or Graph, test connection, send test, default, routes per category, the DNS checklist.
- **Broadcasts:** list, new broadcast (the steps of section 6), progress.
- **Delivery log:**
  - filters: template, status, date, category, broadcast, and a recipient search by full address (matched by hash, shown masked);
  - detail: template, variant, version, language, sender, attempts, error and variable names.
- **Settings:** test allowlist, log retention (default 180 days), retry policy.

**Administration › Email wording** (James, `EMAIL_TEMPLATE_EDIT`):
- the system templates in the block editor, text and button labels only;
- preview, send test to me, publish with a note;
- a template edited in HTML mode shows its subject as editable and its body as "Edited in HTML by the platform owner".

**Administration › Email log** (James, `EMAIL_LOG_VIEW`): the delivery log, read-only.

The preview is a sandboxed frame (no scripts), filled with the rendered email.

## 8. Tests (IDs used in the runbook)

| ID | What |
| :--- | :--- |
| EM-T1 | Every email EM0 found still goes out with the same subject and text as before, rendered from its code default (compared with the old output, with the same sample values) |
| EM-T2 | Access codes and links never appear in `mail.tbl_Message` or in the logs (scan after sending), and the outbox row is gone after sending |
| EM-T3 | Cleaning: `<script>`, an `onerror` attribute, a `javascript:` link, an iframe and an svg are removed and listed; a variable value containing HTML is shown as text |
| EM-T4 | Publish refused without a required variable; an unknown placeholder refused; a published version can't be changed or deleted (the trigger's message) |
| EM-T5 | Variant choice: org unit beats vendor group beats role beats user type beats default; a variant without a published version is skipped; Arabic falls back to English; nothing published falls back to the code default |
| EM-T6 | Skips: switched-off template; security template can't be switched off; no sender; non-production allowlist (a `diez.ae` address skipped on dev) |
| EM-T7 | Senders: a local fake SMTP server receives the email with the right from, reply-to and attachments; a local fake Graph endpoint gets the right call; the secret is read from the named environment variable and never returned by the API or logged |
| EM-T8 | Retries and failure: 5 retries, then FAILED with the error in words; the dispatcher's lock stops a double send when two run at once |
| EM-T9 | James: edits and publishes text in blocks; HTML mode, senders, layouts, variants, on/off and broadcasts are refused (403, or 404 for the platform pages); the platform owner sees "Published by James" and rolls it back |
| EM-T10 | Broadcast: the audience count leaves out inactive users and platform accounts; confirming needs the typed count; the throttle holds; cancelling stops the rest |

---

## 9. The HR version (added 30 Dec)

Picture: the canvas "Email studio for HR" (three screens: Email map, Edit an email, Brand and look). The screens follow it. Where this section and the canvas differ, this section wins.

### 9.1 Who does what now

| | HR (and Super administrator) | Platform owner only |
| :--- | :--- | :--- |
| Permission | `EMAIL_MANAGE`, `EMAIL_TEMPLATE_EDIT`, `EMAIL_LOG_VIEW` (`mail-02-hr-permissions.sql`) | `PLATFORM_EMAIL_MANAGE` |
| Wording, headings, buttons, pictures, adding and removing blocks | yes | yes |
| A different email for some people (audience versions) | yes, picked in plain words | yes |
| Switch an email on or off | yes, not security emails | yes, not security emails |
| Brand and look (logo, colours, footer) | yes, through the form | yes, plus the layout's HTML |
| Announcements | yes | yes |
| Delivery log | yes, masked | yes, masked |
| HTML editor, raw HTML block, senders, routes, test allowlist, retention | no | yes |

This replaces E6's limits for James: with `EMAIL_MANAGE` he does what HR does.

### 9.2 Words on HR's screens

- **Never** a code, a category code, a status code, "template", "variant", "version", "publish", "layout", "asset", "broadcast", "payload" or "ZZ_E2E".
- **Use:**

  | Technical | On HR's screens |
  | :--- | :--- |
  | template | email |
  | publish | make it live |
  | version | earlier version |
  | variant | a different email for some people |
  | layout | brand and look |
  | broadcast | announcement |
  | variable | information, inserted as a chip |
  | DRAFT | "Changes not live yet" |
  | SKIPPED_NOT_ALLOWED | "Not sent: test system" |
  | FAILED | "Couldn't be delivered" |

- Every email, category and variable has a plain label and a one-line description in the registry. They're in English, plus Arabic where the screen shows them in Arabic.
- Areas are named for what they're for: "Employee data collection", "Asking vendors for CVs", "Vendor documents", "Accounts and access". Never "AUTH" or "SOURCING".
- Announcements get their code made by the system from the title (for example `ANN_2027_01_07_EID_HOLIDAY`). HR never types one.

### 9.3 The email map (HR's home for emails)

- One section per area; inside it, each journey drawn left to right: the trigger (what makes it happen), arrows, the email cards.
- **Timing on the arrows** ("48 hours before deadline", "60, 30 and 7 days before"). Clicking one opens a small editor of that timing, which saves through the owning module's own settings and its own permission:
  - sourcing reminders: the sourcing settings, which need the sourcing settings permission;
  - document reminders: the vendor document requirements, which HR already manages.
  If the user doesn't hold that permission, the chip is read-only, with "Ask Procurement to change this".
- **Each card shows:** the email's name, a small picture of it, who it goes to, the status ("Live", "Changes not live yet", "Off"), the languages, the number of different versions, and a lock for security emails. Clicking a card opens the editor.
- **At the top:**
  - the delivery bar: "Emails are being delivered. 214 sent in the last 24 hours. 2 couldn't be delivered: see why";
  - buttons for "Brand and look" and "Send an announcement";
  - filters: All, To vendors, To DIEZ staff, Not live yet.
- The map comes from the registry: each email declares its area, its trigger in words, the email before it, and its timing setting if any. `GET /email/map` returns it.

### 9.4 The editor: what makes it easy

1. **What you see is what is sent.** The email is drawn as it will arrive. Click any words to edit them in place. A small bar offers bold, italic, link and list.
2. **Blocks by dragging:** text, heading, button, picture, details list, note box, line, space. Each block, when selected, shows move up, move down, duplicate and remove. Keyboard: arrows move between blocks; Ctrl+Up and Ctrl+Down move a block.
3. **Information as chips:** click "Vendor name" to put it where the cursor is. Chips look like coloured pills and can't be broken by typing. Required chips (the form link, the code) are marked "required", can't be deleted, and the editor says why when someone tries.
4. **"Show with example"** switches the chips to sample values (made-up names), so the email reads as a vendor will see it.
5. **Saved by itself:** every change is saved as "Changes not live yet" within 2 seconds, with "Saved" shown. Undo and redo (Ctrl+Z, Ctrl+Shift+Z) work across the session. Leaving with unsaved changes isn't possible, because they're always saved.
6. **Before it goes live**, "Make it live" opens a check in words:
   - what changed, one line per change ("Heading: 'You're invited…' → 'Please send your staff details'"), with the old and new emails side by side;
   - anything missing ("The form link must stay in this email");
   - warnings that don't block: subject over 70 characters; a button with no link; a picture with no description; no Arabic version;
   - then "Make it live" again, with an optional note ("Why did you change it?").
7. **Arabic:**
   - English and Arabic open side by side when both exist.
   - "Start the Arabic version" copies the blocks with the English words marked "Translate this" in amber.
   - Until the Arabic version is live, people who chose Arabic get the English one, and the editor says so in words.
   - Arabic is shown right to left.
8. **Phone and computer** preview with one click; **"Send me a test"** to your own address.
9. **Earlier versions** as a timeline (who, when, the note). "Go back to this one" opens it as changes not live yet, so it goes through the same check. "Start again from the app's original" does the same.
10. **Help on the page:** a one-line description of the email under its name ("Sent when HR sends the link for a batch"), and an empty state when an area has none.

### 9.5 Brand and look

- **Logo:** drop or upload. The page checks the type and size, and shows the logo in both previews.
- **Colours:** pick from swatches. The contrast is checked as you pick: "Easy to read" in green, "Hard to read: choose a darker colour" in amber, and an unreadable choice can't be applied.
- **Footer** in English and in Arabic.
- **Preview** with a chosen email, at computer and phone size.
- "Use this look for all emails" goes through the same check in words. It makes the layout's new version, built from the form; HR never sees the HTML.

### 9.6 Announcements (guided)

**The four steps:**
1. **What to say:** the same visual editor.
2. **Who gets it:** pick in words:
   - "All accredited vendors", "Vendors in a group", "Chosen vendors";
   - "DIEZ staff in a department";
   - "People with a role";
   - "Chosen people".
   Then the count, and 10 sample names with masked addresses.
3. **When:** "Now" or a date and time (Dubai). The speed is set by the system (60 a minute) and shown, not asked.
4. **Check and send:** type the number of people to confirm.

**After sending:** progress as a bar (sent, couldn't be delivered, not sent), and "Stop sending".

### 9.7 Fixes on the platform owner's screens

- No `ZZ_E2E` anywhere in the app's placeholders or examples.
- Category headings shown by their plain names.
- Announcement codes made by the system.

### 9.8 Tests

| ID | What |
| :--- | :--- |
| EM-T11 | HR-version words: no technical word of 9.2 and no code on any HR email screen (page text scan) |
| EM-T12 | As an HR ZZ_E2E user: change a ZZ_E2E email's heading by clicking it, add a picture, insert a chip, see "Saved", undo, redo, see the change list, make it live; as the platform owner, see it with the HR user's name |
| EM-T13 | Required chip can't be deleted (with the reason shown); a security email's on/off can't be changed; senders, HTML and settings: no menu and 404 |
| EM-T14 | Arabic: start from English, amber "Translate this", right to left, English sent to Arabic readers until the Arabic version is live |
| EM-T15 | A timing chip changed on the map changes the owning setting (and is read-only without its permission) |
| EM-T16 | Brand and look: a hard-to-read colour can't be applied; the new look shows in every email's preview |
| EM-T17 | Announcement to ZZ_E2E vendors' users: the count, the typed confirmation, progress, stop |