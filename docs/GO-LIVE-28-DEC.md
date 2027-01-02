# Go-live checklist: employee data collection, Monday 28 Dec 2026

The build runs in dev (Antigravity, `INTAKE-BUILD-RUNBOOK.md`). This list covers what people must do to put it in **production in the UAE** and send the vendor links on Monday. Owners in brackets.

## By Thursday 24 Dec
- [ ] **Vendor list from DIEZ** (James): name, trade licence number, contact person, contact email (where the link goes), phone. One line per vendor. (Email to James sent today.)
- [ ] **A friendly vendor** who'll try the link on Sunday before everyone else gets it (DIEZ).
- [ ] **Production facts** (your infra team): the app and API addresses, the database name, the in-country storage (bucket or share) and its keys, the mail sender (SMTP or service) and its "from" address.

## By Saturday 26 Dec (build done in dev: F2, FB1, U0, U1, U2, U5, U6 PASS)
- [ ] **Production database is up to date.** Every SQL file run on DIEZ-BUILD-DB this month must also have run on production, in the same order. I'll give you a read-only check that lists what production is missing: ask me for it with the production database name.
- [ ] **Run on production, in order:** `intake-01-tables.sql`, `intake-02-fixes.sql`, `intake-03-feedback.sql`. **Not** the `qa-0x` purge files: test tools never go to production.
- [ ] **Production settings:**
  - `FILES_PROVIDER` = the in-country storage (never the iDrive London endpoint: the app refuses it in production)
  - the file encryption master key (its own production key, kept like other secrets)
  - the mail sender and from address
  - `APP_DISPLAY_NAME` / `NEXT_PUBLIC_APP_DISPLAY_NAME` (today's name until DIEZ decides)
  - `INTAKE_IMPORT_ENABLED=false`
  - `E2E_SUPPORT_ENABLED` **not set**
- [ ] **Deploy** the back end and front end at the commits of the last passing task. Restart. Health page green; "File storage" up.
- [ ] **HR access:** the HR people who'll run it hold the HR role (INTAKE_MANAGE). Super admin has it too.

## Sunday 27 Dec: trial with one vendor
- [ ] Create the vendors from DIEZ's list in **Vendors › New vendor**, each with its contact email.
- [ ] In **Employee data collection › New batch**: name, closing date (two weeks), the message to vendors, and **only the friendly vendor**. Create and send the link.
- [ ] The friendly vendor opens the link, gets the code by email, adds one real person and uploads one Excel file. Check with them by phone: anything unclear?
- [ ] HR opens that entry on the review side: data and documents look right; the files open.
- [ ] Fix anything found today (tell me; I'll write the fix task).

## Monday 28 Dec: send to all
- [ ] Add the remaining vendors to the batch (or a new batch) and **Send links to all not sent**.
- [ ] Watch the batch page during the day: who opened, who's stuck. Locked links reset after 30 minutes.
- [ ] Keep a line open for vendor questions (the Help contact on the vendor pages).

## After Monday
- Review screens (U3, U4) and the tests (F4) land by Wednesday 30 Dec; HR reviews as entries arrive.
- Import stays off until the two approvals are built (Phase 2).
