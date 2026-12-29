PASS

## REQUIRED EVIDENCE

SCREENS: the list (list.png), the Edit sheet for Christmas (#E95E5E with 3.37:1, 4.96:1 and 6.15:1, edit-christmas.png), a 422 on the colour (colour-422.png), the 409 banner (conflict-409.png), phone 390 px (mobile-390.png). All five are under [FT3 evidence](../evidence/festival/FT3/).

WITHOUT PERMISSION: no sidebar entry, the route answers 403. The signed-in viewer received HTTP 403 from both /app/administration/festival-themes and /api/v1/admin/festivals.

ROWS RESTORED: yes (before = after). All seven live rows including row versions and audit fields compared equal. Playwright intercepted successful PUTs for the date edit and switch. The real service rejected the invalid colour and stale version.

| Check | Expected | Actual | Pass |
| --- | --- | --- | --- |
| FT-T6 admin at 1440 and 390 px | Seven rows, edit, contrast, preview link, switch and dates | Chromium passed, including preview href and new tab target, simulated successful saves and reload | PASS |
| FT-T6 negative saves | Inline colour error and conflict banner | Live 422 and 409, reload latest cleared the conflict | PASS |
| FT-T6 permission logic | No navigation link and 403 without management permission | Direct navigation and route guard tests passed with SECURITY.ADMIN alone, access granted after adding FESTIVAL_THEME_MANAGE | PASS |
| FT-T6 live non-manager | Sidebar hidden, page and API return 403 | No sidebar link. Both HTTP responses were 403 | PASS |
| Data integrity | All rows unchanged | Seven full records identical on DIEZ-BUILD-DB | PASS |

The page uses SettingsHeading, Sheet, Switch, Input, Button, Badge, Skeleton, Sonner and the existing Axios client and backend proxy. Changes cover the administration page, festival admin components and helpers, API routes, navigation, page access, proxy and scoped sample tokens.

### Live verification

`npx playwright test e2e/festival-admin.spec.ts` ran all three Chromium checks. 3 passed in 2.2 minutes, none skipped. The live viewer check took 21.4 seconds.

On DIEZ-BUILD-DB, EmployeeCreateService provisioned an isolated ZZ_E2E employee and linked internal account through IdentityProvisioningService. UserCredentialsService set up local sign-in. The viewer had neither FESTIVAL_THEME_MANAGE nor wildcard access. Chromium used the normal login API against the local festival services (frontend 3013, backend 3101).

The test backend used a single rollback-only transaction. After rollback, a fresh DB_NAME() check confirmed DIEZ-BUILD-DB and a lookup by the unique fixture identifiers found zero user rows and zero employee rows. No shared test purge ran.

TypeScript (tsc --noEmit --incremental false) reported 200 project errors before and 199 after, none in FT3 files. Scoped ESLint went from three errors to zero.
