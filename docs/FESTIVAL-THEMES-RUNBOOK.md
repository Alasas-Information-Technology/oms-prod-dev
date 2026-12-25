# Festival themes: build runbook (25 Dec 2026)

Spec: `FESTIVAL-THEMES-25-DEC.md`. SQL: `festival-01-themes.sql`. Christmas shows 18 to 30 Dec and New Year 31 Dec to 3 Jan, so FT1 to FT3 should be done by Sunday and FT4 by Wednesday 30 Dec.

**Monday comes first.** This work has its own branch and its own folder, so it can run next to the intake loop without touching it. If Antigravity can only do one thing at a time, run the intake loop first.

## The order

| # | Task | What | Needed by |
| :--- | :--- | :--- | :--- |
| 1 | FT0 | Read-only scan: where the shell, tokens, home, login, approve buttons and user preferences live | Sat 26 Dec |
| 2 | FT1 | Back end: run the SQL, the active-festival logic, the public and admin API, the colour check | Sat 26 Dec |
| 3 | FT2 | Front end: the festival layer and the Christmas theme, including the #E95E5E primary | Sun 27 Dec |
| 4 | FT3 | Administration › Festival themes | Sun 27 Dec |
| 5 | FT4 | The New Year theme | Wed 30 Dec |

## Before the first paste (you)

1. **Separate folders on a new branch** (so the intake loop's files are never touched):
   ```
   cd oms-backend   && git worktree add ../oms-backend-festival  -b festival-themes v5-requisition
   cd oms-prod-dev  && git worktree add ../oms-prod-dev-festival -b festival-themes Page-cleanup-and-grouping-v1
   ```
2. Put `FESTIVAL-THEMES-25-DEC.md` and this runbook in `docs/` of both new folders, and `festival-01-themes.sql` in `oms-backend-festival/docs/sql/`. Commit on `festival-themes`.
3. Open Antigravity on the two `-festival` folders. In their `.env` files, use ports the intake run isn't using (for example back end 3101, front end 3001). Use the same database (DIEZ-BUILD-DB).

## The line to paste (each time, in a new conversation)

````
Read docs/FESTIVAL-THEMES-RUNBOOK.md. Work only in the oms-backend-festival and oms-prod-dev-festival folders, on branch festival-themes. Take the first task in its order table whose report docs/reports/<task>-report.md is missing, doesn't say PASS on its first line, or doesn't contain every line of that task's REQUIRED EVIDENCE with real values. Do that one task completely, following its text in this runbook, then stop. If every task already passes, reply "Festival themes built and proven" with the five report paths.
````

## Rules for every FT task

````
FESTIVAL RULES
1. The ALWAYS rules of docs/MASTER-PROMPT-21-DEC.md apply (credentials only from environment variables, no personal data in reports, people shown as displayName, data writes only through services, ZZ_E2E test data that cleans itself up, dev database only). Print DB_NAME() before any database step.
2. Schema: the only SQL you may run is docs/sql/festival-01-themes.sql, exactly as written. No other schema change.
3. Back end (BACKEND RULES of docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md): raw parameterised SQL; the guard checks permissions; errors are in plain English; updated_by and updated_at set on every save; business audit through the existing mechanism.
4. Front end (FRONTEND RULES of docs/APPROVAL-CONFIG-PROMPTS.md), with ONE exception: the festive tokens of spec section 2, and the run-time primary-colour override of FT-10, may be added. They go in one block in globals.css, scoped to [data-festival], with light and dark values. Nowhere else may you use a hex value.
5. No new npm package. No library for snow, confetti or fireworks: one canvas, written by hand.
6. Decoration only (spec FT-1): never change a form, table, PDF, Excel file, email or workflow. Decorations are aria-hidden, pointer-events none, under dialogs and toasts, and hidden in print.
7. Don't touch the intake module's files or the vendor pages' files, except to read them.
8. One commit per task: "festival: <task> <short title>". Report docs/reports/<task>-report.md: PASS or FAIL on the first line, then REQUIRED EVIDENCE, then a verify table (check | expected | actual | pass). A skipped test counts as FAIL. Screenshots go in docs/evidence/festival/<task>/.
9. Solve problems inside the task. Stop only for a missing environment variable or a back end that isn't running.
````

## FT0. Read-only scan

````
TASK FT0. FESTIVAL RULES apply. Change nothing, except to write docs/reports/FT0-report.md. Answer each point with file paths and line numbers. "Not found" is fine; a guess is not.
1. App shell: the top bar component, the avatar and its menu, the sidebar, and where the root layout sets attributes on <html> or <body>.
2. Tokens: in globals.css, the exact names of the primary colour family: fill, foreground (the text on it), hover, ring, and the dark tonal text token(s) used for primary-coloured text on light surfaces. List every place that uses each one (count per token; list the files for the top 20). Also how dark mode is switched (class, attribute or media query).
3. Pages: the home page route and component; the login page; every approve button that ends in a successful approval (component and the success callback).
4. User preferences: is there a store for an internal user's preferences (table, API, hook)? If not, say so.
5. Public endpoints: an existing endpoint without sign-in (pattern, guard bypass, rate limit); how the back end caches.
6. Admin pages: how the Security settings page and its sidebar entry are registered, and the shared components it uses (sheet, switch, date picker, toast, colour input if any).
7. Time zone: how the back end works out "today" for Asia/Dubai.
8. Print: is there a print stylesheet or print media rule?
REQUIRED EVIDENCE:
  PRIMARY TOKENS: <names>, used in <n> places
  DARK MODE: <how>
  HOME: <file>; LOGIN: <file>; APPROVE SUCCESS: <n> places
  PREFERENCES STORE: <found at … | not found>
  PUBLIC ENDPOINT PATTERN: <file>
````

## FT1. Back end

````
TASK FT1. FESTIVAL RULES apply. Read spec sections 1, 5 and 7 and docs/reports/FT0-report.md.
0. Run docs/sql/festival-01-themes.sql exactly as written. Paste its grids into the report.
1. A festival service: active(today, surface) uses Asia/Dubai dates and follows spec section 5: repeating ranges by month and day, including ranges that cross the new year; switched off and undated festivals are skipped; when two overlap, the lower priority number wins; surface vendor needs show_on_vendor; surface login needs show_on_login.
2. GET /api/v1/public/festival/active?surface=app|login|vendor, no sign-in, cached 5 minutes, rate-limited like the other public endpoints. Returns only { code, greeting, motionAllowed, endsOn, primaryColor, onPrimary, primaryText }, or { code: null }. The greeting is in Arabic when lang=ar is given and greeting_ar exists.
3. Colour (spec FT-10): onPrimary is #3A0F0F or #FFFFFF, whichever reaches 4.5:1 on the colour (the darker label wins a tie); primaryText is the colour mixed 70% with black and must reach 4.5:1 on #FFFFFF; the colour itself must reach 3:1 on #FFFFFF. Use the WCAG relative-luminance formula. #E95E5E must give onPrimary #3A0F0F and primaryText #A34242.
4. GET /api/v1/admin/festivals and PUT /api/v1/admin/festivals/:code with FESTIVAL_THEME_MANAGE. PUT checks rowVer (409 FESTIVAL_CHANGED), the date rules, and the colour (422 FESTIVAL_INVALID with every message in words, e.g. "Text on this colour would be hard to read. Pick a darker colour."). It sets updated_by and updated_at and writes the business audit record. Responses show updatedBy as displayName.
5. Tests against the real database for FT-T1, FT-T2 and FT-T3. Any festival rows the tests change are put back exactly as they were at the end (read them first, restore by service, compare).
DONE WHEN those tests pass. Commit, report docs/reports/FT1-report.md.
REQUIRED EVIDENCE:
  SQL: festival-01-themes.sql grids (seven festivals; CHRISTMAS on, #E95E5E)
  ACTIVE 2026-12-25 app: CHRISTMAS; 2026-12-31: NEW_YEAR; 2027-01-02: NEW_YEAR; 2027-01-10: none
  ACTIVE 2026-12-25 vendor: none
  PUBLIC BODY: <the JSON for 25 Dec, keys only as listed>
  COLOUR #E95E5E: onPrimary=#3A0F0F primaryText=#A34242
  COLOUR #FFD9D9: 422 with message "<message>"
  STALE ROWVER: 409 FESTIVAL_CHANGED
  NO PERMISSION: 403
  ROWS RESTORED: yes (before = after)
````

## FT2. Front end: the festival layer and Christmas

````
TASK FT2. FESTIVAL RULES apply. Read spec sections 1, 2 and 5, FT0's report, and docs/reports/FT1-report.md (it must say PASS).
1. FestivalProvider in the root layout. It calls the public endpoint once per page load, through the existing API client, with surface app or login. When a festival is active and the person's mode isn't Off, it sets data-festival="<code lowercased>" and data-festival-motion="on|calm" on <html>. It dynamically imports that festival's module, so nothing loads when no festival is active. NEXT_PUBLIC_FESTIVALS=off turns the whole layer off. ?festival=<code> previews for this tab only, and only for someone with FESTIVAL_THEME_MANAGE. Add NEXT_PUBLIC_FESTIVALS to .env.example.
2. Mode: "Festive decorations: On / Calm / Off" in the avatar menu, saved through the preferences store FT0 found, or else localStorage (with try/catch). The default is On, or Calm when prefers-reduced-motion is set.
3. Colour (FT-10): while data-festival is set, override the primary family FT0 listed with primaryColor (fill, ring, border uses), onPrimary (text on the fill) and primaryText (primary-coloured text and icons on light surfaces), using CSS variables set on <html> from the API values. In dark mode primary-coloured text uses primaryColor. The focus ring is unchanged. Vendor pages and @media print keep the normal colours.
4. The Christmas pieces of spec section 2, exactly: the string of lights under the top bar (every page), the Santa hat on the avatar, the snow canvas on the home page only (at most 40 flakes, or 20 under 600 px; 30 fps cap; paused when document.hidden; a snowflake button in the top bar with aria-pressed, remembered per browser), the greeting card on home ("Season's greetings, <first name>" and "Thank you for a big year. <n> days to <next year>.", with a dismiss button remembered per festival and year), the login scene, the snow burst after a successful approval at the places FT0 found, and the "snow" easter egg (ignored while typing in a field). Calm: everything still, no snow, no burst, no flurry. Draw the tree, hat, bulbs and hills as inline SVG; no image files from the internet.
5. Every decoration is aria-hidden, pointer-events none, below dialogs and toasts, and hidden in print. No layout shift: the lights overlay the top bar's bottom edge and the card has a fixed slot.
6. Playwright tests FT-T4, FT-T5 and FT-T7 (the date is fixed by the ?festival preview or by mocking the public endpoint, never by changing data). Run axe on home, the requests list and the new-request form, with Christmas on and off.
DONE WHEN those tests pass. Commit, report docs/reports/FT2-report.md.
REQUIRED EVIDENCE:
  SCREENS: home light On, home dark On, home Calm, home Off, login On, phone 390 px On, a form page On (no snow), print preview (no decorations)
  PRIMARY BUTTON: fill rgb(233, 94, 94) label rgb(58, 15, 15)
  PRIMARY TEXT ON WHITE: rgb(163, 66, 66)
  FOCUS RING: unchanged (<value>)
  NO FESTIVAL: festival chunk requested = no
  SNOW TRACE 10 s: longest task <n> ms (must be under 50), CLS from the theme 0
  AXE: new contrast failures = 0 (home, list, form)
  VENDOR PAGE: no data-festival, normal primary
````

## FT3. Administration › Festival themes

````
TASK FT3. FESTIVAL RULES apply. Read spec section 6 and the FT0 to FT2 reports (FT1 and FT2 must say PASS). Build /app/administration/festival-themes the way the Security settings page is built.
1. The list: name, status chip in words ("Showing now", "Scheduled", "Off", "Needs dates"), dates, the On/Off switch, Edit.
2. The Edit sheet: everything in spec section 6. The primary colour field shows a live sample (a button, a link and a switch, light and dark) and the three contrast ratios with "Passes" or "Too light" in words. Show "Last saved by <displayName>, <date time>". "Preview" opens the home page with ?festival=<code> in a new tab.
3. Two copies of the data (saved and edited), the 409 banner, and plain-English 422 messages on the right fields.
4. A sidebar entry under Administration, visible only with FESTIVAL_THEME_MANAGE.
5. Playwright test FT-T6. Any festival the test changes is put back exactly as it was.
DONE WHEN FT-T6 passes. Commit, report docs/reports/FT3-report.md.
REQUIRED EVIDENCE:
  SCREENS: the list, the Edit sheet for Christmas (#E95E5E with its ratios), a 422 on the colour, the 409 banner, phone 390 px
  WITHOUT PERMISSION: no sidebar entry, the route answers 403
  ROWS RESTORED: yes (before = after)
````

## FT4. New Year

````
TASK FT4. FESTIVAL RULES apply. Read spec section 3. Add the NEW_YEAR module to the FT2 festival layer: gold and white lights; the fireworks on the home canvas (2.5 s, once per person per day, remembered in localStorage); the card "Happy New Year, <first name>. Welcome to <year>." with the 31 Dec countdown "<h> hours to <year>"; gold sparks instead of snow after an approval. Calm: everything still. No primary colour change (primary_color is empty for New Year). Playwright: FT-T4 for New Year, plus the countdown on 31 Dec (mock the endpoint and the clock).
DONE WHEN those tests pass. Commit, report docs/reports/FT4-report.md.
REQUIRED EVIDENCE:
  SCREENS: home 31 Dec 18:00 (countdown), home 1 Jan On, home 1 Jan Calm, a second visit the same day (no fireworks)
  PRIMARY BUTTON: normal colours (not #E95E5E)
  FIREWORKS TRACE: longest task <n> ms (must be under 50)
````

## After FT4

The `festival-themes` branch is merged only when you decide. It goes after Monday's go-live, as its own release, and production starts with every festival off (FT-8).
