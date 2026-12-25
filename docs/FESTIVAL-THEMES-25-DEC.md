# Festival themes: spec (25 Dec 2026)

A light, seasonal layer over the OMS: decorations, a greeting and a small surprise or two during festivals, switched on and dated by an admin, and easy for anyone to turn down or off. Christmas comes first, then New Year straight after it. The others (Eid Al Etihad, Ramadan, Eid al-Fitr, Eid al-Adha, Diwali) use the same system and are added one at a time.

Files: `festival-01-themes.sql` (the table, seven festivals, the permission), `FESTIVAL-THEMES-RUNBOOK.md` (tasks FT0 to FT5).

## 1. Decisions

| # | Decision |
| :--- | :--- |
| FT-1 | **Decoration and colour only.** No festival theme changes data, a workflow, a number or a word in a form, table, PDF, Excel file or email. The one deeper change allowed is the primary colour (FT-10). The app works the same with every theme off. |
| FT-2 | **An admin decides when.** Each festival has an on/off switch and a from–to date range (at most 60 days), in Asia/Dubai time. Fixed-date festivals repeat every year; the lunar ones (Ramadan, both Eids, Diwali) need their dates entered each year, because they move. If two overlap, the lower priority number wins (one theme at a time). |
| FT-3 | **Anyone can turn it down.** Each person picks **On**, **Calm** (decorations, no motion) or **Off** in the user menu. A person whose device asks for reduced motion gets Calm by default. |
| FT-4 | **Respectful by design.** Secular symbols only for Christmas (lights, snow, tree, gifts, Santa hat; no religious imagery), and the wording "Season's greetings". Ramadan has no motion at all (`motion_allowed = 0`) and no confetti, only a crescent and lantern and "Ramadan Kareem". |
| FT-5 | **Where it shows.** The internal app, all pages: the string of lights and the avatar hat. The home page only: the greeting card and the snow. The login page: a quiet scene and the greeting if `show_on_login`. Vendor pages only if `show_on_vendor` (off for Christmas and New Year, so Monday's vendor links are not affected). Never in print, in PDFs, emails or exports, and never over a dialog or a form field. |
| FT-6 | **Light and fast.** No new npm package. The theme code loads only when a festival is active (dynamic import). The snow is one canvas, at most 40 flakes (20 under 600 px), capped at 30 frames a second, paused when the tab is hidden. No layout shift. |
| FT-7 | **Accessible.** Every decoration is `aria-hidden`, `pointer-events: none`, and never lowers text contrast. The snow toggle and the mode choice are real buttons with `aria-pressed`. Colours come from festive tokens scoped to `[data-festival]`, with light and dark values. |
| FT-8 | **Dev first.** The SQL switches Christmas and New Year on only on DIEZ-BUILD-DB. Everywhere else every festival starts off. This is a weekend extra on its own branch, never part of Monday's go-live. |
| FT-10 | **A festival can recolour the primary.** `primary_color` (#RRGGBB) replaces the primary colour family while the festival shows, in On and Calm (not in Off, not on vendor pages unless `show_on_vendor`, never in PDFs or emails). Christmas: **#E95E5E**. Three tokens follow from it: the fill is the colour itself; text on that fill uses `--fest-on-primary`, whichever of #3A0F0F or #FFFFFF reaches 4.5:1 (for #E95E5E: #3A0F0F, 4.96:1; white is only 3.37:1); text and icons drawn in the primary colour on light surfaces use `--fest-primary-text` = the colour mixed 70% with black (#A34242, 6.15:1 on white). Borders, switches and rings use the colour as it is (3.37:1, 3:1 needed). In dark mode text uses the colour as it is (5.56:1 on #121212). The focus ring stays navy. The server refuses a colour where any of these fails (422, in words). |
| FT-9 | **Tests stay steady.** `NEXT_PUBLIC_FESTIVALS=off` turns the whole layer off (used by the existing Playwright runs). `?festival=<code>` previews a theme for the current tab only, and only for someone with `FESTIVAL_THEME_MANAGE`. |

## 2. Christmas ("Winter lights"), 18 to 30 Dec

| Piece | Where | What it does | Calm | Off |
| :--- | :--- | :--- | :--- | :--- |
| String of lights | Under the top bar, every page | A thin wire with a bulb every 48 px (red, green, gold, blue), twinkling slowly at a different time each (2.4 s) | Lit, no twinkle | Hidden |
| Santa hat | On the user's avatar in the top bar | A small tilted hat; the avatar and its menu work as before | Shown | Hidden |
| Snow | Home page, behind the content | Light snowfall. A snowflake button in the top bar turns it on and off (remembered per browser) | No snow | No snow |
| Greeting card | Top of the home page | Tree, "Season's greetings, <first name>", one line: "Thank you for a big year. <n> days to <next year>." Dismiss (×) hides it for this festival and year | Shown, still | Hidden |
| Login scene | Login page | Snowy hills along the bottom edge, the greeting under the logo | Still | Hidden |
| Snow burst | Approve buttons | After a successful approval, a small burst of snowflakes from the button (once per click, 0.8 s) | None | None |
| Easter egg | Anywhere, not in a field | Typing `snow` gives a 6-second flurry | None | None |

**Primary colour:** #E95E5E (FT-10): buttons, the active sidebar item, chips that use the primary, links and switches turn Christmas red; button labels turn dark red #3A0F0F.

Festive tokens (scoped to `[data-festival="christmas"]`, light and dark values in globals.css next to the existing tokens; the only new colours this work may add):
`--fest-red #E24B4A / #F09595`, `--fest-green #3B6D11 / #97C459`, `--fest-gold #EF9F27 / #FAC775`, `--fest-blue #378ADD / #85B7EB`, `--fest-snow #85B7EB @75% / #E6F1FB @85%`, `--fest-hat-trim #FFFFFF / #EFEFEF`. The primary family is overridden from `primary_color` at run time (FT-10), using the real token names FT0 finds (for example `--primary`, its foreground and its dark tonal text token).

## 3. New Year ("Gold sparks"), 31 Dec to 3 Jan

- The lights turn gold and white.
- A short burst of fireworks, drawn on the same canvas, plays once a day on the person's first home-page visit (2.5 s). Calm: none.
- Greeting card: "Happy New Year, <first name>. Welcome to <year>."
- On 31 Dec only, the card counts down: "<h> hours to <year>".
- The approve burst is gold sparks instead of snow.

## 4. Later festivals (same system, one task each when wanted)

| Festival | Look | Motion | Vendor pages |
| :--- | :--- | :--- | :--- |
| Eid Al Etihad, 1 to 3 Dec | A ribbon in the flag's four colours under the top bar, the falcon outline on the card | Ribbon waves gently | Yes |
| Ramadan | A crescent and lantern on the card, a slim lantern string | None, ever | Yes |
| Eid al-Fitr, Eid al-Adha | A lantern string and stars, "Eid Mubarak" | Stars twinkle | Yes |
| Diwali | A row of diyas (lamps) under the top bar, rangoli corner on the card | Flames flicker | No |

## 5. Data and API

**Table** `masters.tbl_Festival_Theme`, created by `festival-01-themes.sql`. Columns:
- the code and the name;
- the greeting in English and Arabic;
- `is_enabled`, `starts_on` and `ends_on`, `repeats_yearly`;
- `primary_color` (#RRGGBB or empty);
- `show_on_login`, `show_on_vendor`, `motion_allowed`, `priority`;
- `created_at`, `updated_at`, `updated_by`, `row_ver`.

Checks: the two dates are both set or both empty; the end is on or after the start; the range is at most 60 days; a festival can only be switched on with its dates set.

**Repeating dates.** A repeating festival is active when today's month and day fall inside its range. Ranges that cross the new year, such as 31 Dec to 3 Jan, are handled.

| Method and path | Who | Returns |
| :--- | :--- | :--- |
| `GET /api/v1/public/festival/active?surface=app\|login\|vendor` | anyone (no sign-in), cached 5 minutes | `{ code, greeting, motionAllowed, endsOn, primaryColor, onPrimary, primaryText }` or `{ code: null }`. Nothing else. The server works out `onPrimary` and `primaryText` (FT-10). |
| `GET /api/v1/admin/festivals` | `FESTIVAL_THEME_MANAGE` | All festivals with every field, `updatedBy` as displayName, `rowVer` |
| `PUT /api/v1/admin/festivals/:code` | `FESTIVAL_THEME_MANAGE` | Body: the editable fields plus `rowVer`. `409 FESTIVAL_CHANGED` if someone saved first; `422 FESTIVAL_INVALID` with plain-English messages. Writes `updated_by` and `updated_at` and a business audit record (`TargetEntityType = 'FestivalTheme'`). |

- **Greeting language.** The greeting goes out in the language of the page: Arabic on vendor pages when Arabic is chosen.
- **Today's date.** "Today" is worked out on the server in Asia/Dubai time.
- **First name.** The card's first name comes from the session the app already has, never from the public endpoint.

**User choice** (On / Calm / Off): saved in the existing user preferences store if FT0 finds one. If not, saved in `localStorage`, with try/catch so a blocked store falls back to On (or to Calm with reduced motion). The dismissed card and the snow toggle are kept in `localStorage`.

## 6. Admin screen

Administration › **Festival themes** (`/app/administration/festival-themes`), seen only with `FESTIVAL_THEME_MANAGE`. Register it the way the Security settings entry is registered.

- **List.** One row per festival: name, status chip, dates, an On/Off switch and **Edit**. The status chip shows "Showing now", "Scheduled", "Off" or "Needs dates".
- **Edit sheet.**
  - Dates, "Repeats every year", the greeting in English and Arabic, priority.
  - Primary colour: a colour field with the hex beside it, a live sample (a button, a link and a switch in that colour, light and dark), the three contrast ratios with pass or fail in words, and "Use the app's normal colour" to clear it.
  - Three switches: "Show on the login page", "Show on vendor pages" and "Allow motion".
  - Saving shows who last saved and when.
- **Preview.** Opens the home page in a new tab with `?festival=<code>`, for the admin only.
- **Same patterns as the other admin pages:**
  - the two copies of the data (saved and edited);
  - the 409 banner when someone else saved first;
  - the house rules: tokens only, 44 px controls, keyboard use, 390 px and 1440 px.

## 7. Tests (IDs used in the runbook)

| ID | What |
| :--- | :--- |
| FT-T1 | Active festival by date: inside, outside, the range crossing the new year, two overlapping festivals (priority wins), a festival switched off, a lunar festival with no dates |
| FT-T2 | Public endpoint returns only code, greeting, motionAllowed and endsOn; `surface=vendor` returns nothing when `show_on_vendor = 0` |
| FT-T3 | PUT: saved and audited, `updated_by` set; stale `rowVer` gives 409; end before start, more than 60 days, or on with no dates gives 422; a colour failing FT-10 (for example #FFD9D9) gives 422; without the permission gives 403 |
| FT-T7 | Colour: with Christmas showing, a primary button's fill is #E95E5E and its label #3A0F0F, primary text on white is #A34242, the focus ring is unchanged; in Off, on vendor pages and in print the normal primary is back. axe shows no new contrast failures on home, a list page and a form page |
| FT-T4 | UI: lights, hat, card and snow on home in On; no motion in Calm and with reduced motion; nothing in Off; nothing with `NEXT_PUBLIC_FESTIVALS=off`; nothing on vendor pages; nothing in print |
| FT-T5 | Performance: the festival chunk loads only when a festival is active; no long task over 50 ms from the snow in a 10-second trace; no layout shift (CLS 0 from the theme) |
| FT-T6 | Admin page: switch, edit dates, 409 banner, preview link; hidden without the permission |
