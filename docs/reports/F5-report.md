FAIL

# F5 Report — Full Back-End Suite & IA9a / VMX Proofs (Second Attempt, 25 Dec)

**Date:** 2026-12-25  
**Environment:**
- `npx playwright install chromium` → **installed** (`Chrome Headless Shell 156.0.8078.4`, `chromium_headless_shell-1248`).
- `NODE_OPTIONS=--max-old-space-size=4096 pnpm exec jest --runInBand --no-coverage` → **all 235 suites ran in 130.62 s (zero OOM)**.
- Remote SQL Server (`DIEZ-BUILD-DB`) dropped connections (`ECONNRESET` / `socket hang up`) during the integration tests and on the post-suite purge check.
- `oms-backend` dev server (port 4000) is stopped, and unrelated uncommitted `FestivalsModule` throws `UnknownDependenciesException` for `MSSQL_CONNECTIONDataSource` when booting full `AppModule`.
- `E2E_MAIL_SINK_PATH` is **not set** (`VMX step 2` blocked by it).

## REQUIRED EVIDENCE (summary; full 75-line triage in `oms-backend/docs/reports/F5-report.md`)

```text
SUITE: suites=235 of 235 completed tests=1967 passed=1381 failed=584 (2 suites / 2 tests skipped)
TRIAGE SUMMARY: A=0 B=75 C=0 (73 SQL Server ECONNRESET/socket hang up; 2 Jest --experimental-vm-modules)
EMPLOYEE DOCUMENTS AND PHOTO SUITES: document-commit.service.spec.ts PASS; employee-documents.df5.integration.spec.ts and employee-photo.df6.integration.spec.ts FAIL (B: SQL Server ECONNRESET/socket hang up)
PURGE AFTER SUITE: NOT VERIFIED (DB_ERR: Connection lost - socket hang up)
IA9a: all 9 personas FAIL (blocked: oms-backend port 4000 stopped & DB socket hang up)
VMX: steps 1-7 FAIL (blocked: oms-backend port 4000 stopped & DB socket hang up; step 2 also missing E2E_MAIL_SINK_PATH)
POST-PURGE REPORT: NOT VERIFIED (DB_ERR: Connection lost - socket hang up)
```
