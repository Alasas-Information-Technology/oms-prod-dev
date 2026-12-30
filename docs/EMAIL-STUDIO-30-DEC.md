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
