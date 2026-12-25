FAIL

## REQUIRED EVIDENCE

SCREENS: the list (list.png), the Edit sheet for Christmas (#E95E5E with 3.37:1, 4.96:1 and 6.15:1, edit-christmas.png), a 422 on the colour (colour-422.png), the 409 banner (conflict-409.png), phone 390 px (mobile-390.png). All five are under [FT3 evidence](../evidence/festival/FT3/).

WITHOUT PERMISSION: Navigation builder omitted the link and the page guard returned HTTP 403 with viewer claims. Live non-manager verification failed because the configured persona is the administrator and the documented viewer login returned HTTP 401.

ROWS RESTORED: yes (before = after). All seven live rows including row versions and audit fields compared equal. Playwright intercepted successful PUTs for the date edit and switch. The real service rejected the invalid colour and stale version.

| Check | Expected | Actual | Pass |
| --- | --- | --- | --- |
| FT-T6 admin at 1440 and 390 px | Seven rows, edit, contrast, preview link, switch and dates | Chromium passed, including preview href and new tab target, simulated successful saves and reload | PASS |
| FT-T6 negative saves | Inline colour error and conflict banner | Live 422 and 409, reload latest cleared the conflict | PASS |
| FT-T6 permission logic | No navigation link and 403 without management permission | Direct navigation and route guard tests passed with SECURITY.ADMIN alone, access granted after adding FESTIVAL_THEME_MANAGE | PASS |
| FT-T6 live non-manager | Sidebar hidden, page and API return 403 | Separate viewer credentials unavailable | FAIL |
| Data integrity | All rows unchanged | Seven full records identical on DIEZ-BUILD-DB | PASS |

The page uses SettingsHeading, Sheet, Switch, Input, Button, Badge, Skeleton, Sonner and the existing Axios client and backend proxy. Changes cover the administration page, festival admin components and helpers, API routes, navigation, page access, proxy and scoped sample tokens.

Run `E2E_WEB_PORT=3013 E2E_WEB_BASE_URL=http://127.0.0.1:3013 E2E_API_BASE_URL=http://127.0.0.1:3101 npx playwright test e2e/festival-admin.spec.ts -g "without permission"` with the festival services running and E2E_FESTIVAL_VIEWER_USER and E2E_FESTIVAL_VIEWER_PASSWORD set for an internal account without FESTIVAL_THEME_MANAGE. No task commit pending successful verification.

TypeScript (tsc --noEmit --incremental false) reported 200 project errors before and 199 after, none in FT3 files. Scoped ESLint went from three errors to zero.
