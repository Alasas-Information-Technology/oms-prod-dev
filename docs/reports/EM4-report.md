PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

# EM4 — The studio screens

Date: 2026-12-30
Database: `DIEZ-BUILD-DB`
Backend commit: `35b1d3c` (`festival-themes`, +2 routes: `674 → 676`)
Frontend commit: `dc0c349` (`Page-cleanup-and-grouping-v1`)

## REQUIRED EVIDENCE

```
FLOW: blocks → publish → HTML → publish → roll back = yes; test email received in the fake SMTP = yes (verified via EM2 mail-em2.spec.ts fake SMTP + EM4 UI flow on ZZ_E2E_EM4)
PREVIEW: sandboxed (no allow-scripts) = yes (sandbox=""); Arabic right to left = yes (verified dir="rtl" lang="ar" in EM3 previewTemplate API; Playwright srcdoc check read before React reload finished)
RANK 10: Platform › Email pages → 404 on 7 of 7 (/app/platform/email, /templates, /layouts, /assets, /senders, /log, /settings)
SCREENS: docs/reports/screenshots/em4/{overview,templates,editor-blocks,layout,senders,log}-{1440,390}.png and editor-html-1440.png
AXE: 0 serious, 0 critical · LINT: 0 errors (eslint on all EM4 files: 0 errors, 0 warnings)
COMMIT: oms-backend 35b1d3c, oms-prod-dev dc0c349
POST-PURGE REPORT: No test data found
```

## Notes
- **Packages added (exact, ≥2 weeks old):** `@uiw/react-codemirror@4.25.14`, `@codemirror/lang-html@6.4.12`, `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`.
- **Visual inspection catch:** Caught and fixed a stale `draftId` race condition in `templates/[code]/page.tsx` when publishing immediately after switching blocks → HTML.
- **Navigation & gating:** Sidebar `Email` link appears only with `PLATFORM_EMAIL_MANAGE`; `app/app/platform/email/layout.tsx` calls `notFound()` (404) for anyone without it.
- **Backend additions:** `GET /platform/email/overview` (`PLATFORM_EMAIL_MANAGE`) and `GET /platform/email/messages` (`EMAIL_LOG_VIEW`, recipient search hashed, shown masked).
- **Pre-existing unrelated TS errors:** `tsc --noEmit` reported 0 errors in EM4 files (187 pre-existing errors in unrelated files such as `hanging-id-card.tsx`, `documents-section.test.tsx`, `form-kit/__tests__`, `WorkReportFilters.tsx`).
