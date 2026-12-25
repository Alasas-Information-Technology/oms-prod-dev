PASS
Run from docs/MONDAY.md

# FIX0 Report — Festival Work Kept in Main Folders (17:10 Version)

**Date:** 2026-12-25  
**Commits:** `oms-backend` (`v5-requisition`): `da1e33c` · `oms-prod-dev` (`Page-cleanup-and-grouping-v1`): `af1321c`

## REQUIRED EVIDENCE

```text
STATE BEFORE:
  oms-backend: branch v5-requisition (HEAD 6d7e043), festival-themes branch present (61d4d59), worktrees = main folder only; src/modules/festivals did NOT exist (removed by efebc48); FestivalsModule NOT in src/app.module.ts
  oms-prod-dev: branch Page-cleanup-and-grouping-v1 (HEAD 254f92a), festival-themes branch present (37d6712), worktrees = main folder only; components/festival/ and lib/festival/ existed (from 918a0d2), FestivalProvider mounted in components/providers.tsx (not directly in app/layout.tsx), 25 Dec commit bca0d80 was not yet applied
GIT STATUS: oms-backend clean (v5-requisition @ da1e33c); oms-prod-dev clean (Page-cleanup-and-grouping-v1 @ af1321c); no -festival worktrees exist
FESTIVAL IN MAIN: kept in main folders per 17:10 instruction (oms-backend: src/modules/festivals/ + FestivalsModule in src/app.module.ts + docs/sql/festival-02-new-year.sql; oms-prod-dev: bca0d80 festival layer + /api/v1/public/festival/active and /intake/ both preserved in proxy.ts)
BOOT: "[Nest] 73704  - 12/25/2026, 5:54:13 PM     LOG [NestApplication] Nest application successfully started +13ms"
HEALTH: 200 {"success":true,"data":{"status":"ok","service":"oms-backend","uptime":20.451943584,"timestamp":"2026-12-25T13:54:23.706Z"},"meta":{"correlationId":"ad49c4cd-c0ae-4dd1-a660-6749ab3a604c","timestamp":"2026-12-25T13:54:23.706Z","durationMs":4,"path":"/api/v1/health"}}
FESTIVAL ACTIVE: 200 {"success":true,"data":{"code":"NEW_YEAR","greeting":"Happy New Year","motionAllowed":true,"endsOn":"2027-01-03","primaryColor":null,"onPrimary":null,"primaryText":null}}
INTAKE UNIT TESTS: 5/5 suites, 22/22 passed (3.047 s)
F-IK AFTER MERGE: F-IK1..F-IK4 PASS (F-IK1: 7776 ms, F-IK2: 3639 ms, F-IK3: 7192 ms, F-IK4: 10270 ms; full AppModule, 0 page.route mocks, axe seriousOrCritical=0, overflows=0)
POST-PURGE REPORT: No test data found
```

## Notes
- `oms-backend` restored `src/modules/festivals/`, `docs/sql/festival-02-new-year.sql`, and `FestivalsModule` in `src/app.module.ts` from `festival-themes` (`da1e33c`), then built cleanly (`npx nest build` exited 0) and booted the full `AppModule` on `127.0.0.1:4000`.
- `oms-prod-dev` cherry-picked `bca0d80` (`af1321c`), keeping both `pathname.startsWith('/intake/')` and `pathname === '/api/v1/public/festival/active'` in `proxy.ts`.
- All 13 `IK-*` checks and `F-IK1`–`F-IK4` browser proofs ran against the full `AppModule` with `FestivalsModule` enabled and `DIEZ-BUILD-DB` (`0` mocks); `ZZ_E2E_F4` data purged with `TR_Intake_Event_Append_Only` and `TR_Intake_Import_Row_Append_Only` re-enabled.
