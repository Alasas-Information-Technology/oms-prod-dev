PASS

# FT2 — Festival Layer & Christmas Theme Report

Built and verified in `oms-prod-dev-festival` on branch `festival-themes` (port `3001`, `--webpack`) against live `oms-backend` on port `4000` (`DIEZ-BUILD-DB`).

## REQUIRED EVIDENCE

  SCREENS: home light On (`docs/evidence/festival/FT2/home-light-on.png`), home dark On (`docs/evidence/festival/FT2/home-dark-on.png`), home Calm (`docs/evidence/festival/FT2/home-calm.png`), home Off (`docs/evidence/festival/FT2/home-off.png`), login On (`docs/evidence/festival/FT2/login-on.png`), phone 390 px On (`docs/evidence/festival/FT2/home-390-on.png`), a form page On (`docs/evidence/festival/FT2/form-on.png`, no snow), print preview (`docs/evidence/festival/FT2/print-preview.png`, no decorations)
  PRIMARY BUTTON: fill rgb(233, 94, 94) label rgb(58, 15, 15)
  PRIMARY TEXT ON WHITE: rgb(163, 66, 66)
  FOCUS RING: unchanged (#4AB7B6)
  NO FESTIVAL: festival chunk requested = no
  SNOW TRACE 10 s: longest task 0 ms (must be under 50), CLS from the theme 0
  AXE: new contrast failures = 0 (home, list, form)
  VENDOR PAGE: no data-festival, normal primary

---

## Files Added / Modified

- `.env.example` — added `NEXT_PUBLIC_FESTIVALS=on`
- `app/api/v1/public/festival/active/route.ts` — proxy route for `GET /api/v1/public/festival/active`
- `lib/festival/types.ts` — modes, storage helpers (try/catch), preview tab helper, `emitFestivalApproveBurst`
- `lib/festival/api.ts` — calls public endpoint via existing `api` axios client
- `components/festival/FestivalProvider.tsx` — root provider, dynamic `import("./themes/christmas")`, React StrictMode safe effect cleanup, email-safe `getFirstName`, `NEXT_PUBLIC_FESTIVALS=off`, `?festival=<code>` admin preview, vendor exclusion, approve burst & `"snow"` easter egg listeners
- `components/festival/themes/christmas.tsx` — inline SVG scalloped lights, avatar Santa hat, home-only snow canvas (max 40 / 20 flakes, 30 fps cap, paused when hidden), greeting card with dismiss, login scene (hills + greeting), 0.8 s approve snow burst
- `app/globals.css` — single `[data-festival]` block (light/dark tokens, FT-10 runtime overrides preserving base `--ring`, twinkle animation, `@media print` reset)
- `components/providers.tsx` — wrapped app in `<FestivalProvider>`
- `components/ui/layouts/InternalHeader.tsx` — snowflake `aria-pressed` toggle + lights slot
- `components/ui/layouts/AccountDropdown.tsx` — avatar hat slot + `"Festive decorations: On / Calm / Off"` buttons
- `components/oms/dashboard/UserDashboardPage.tsx` — home snow & greeting card slots
- `app/login/page.tsx` — login scene slot
- `components/approval/DecisionPanel.tsx` & `components/approval/hub/HubBulkApproveModal.tsx` — approve burst calls on all 4 approve success callbacks
- `playwright.config.ts` — exempted `festival-*.spec.ts` from unrelated global setup
- `e2e/festival-christmas.spec.ts` — Playwright suite for FT-T4, FT-T5, FT-T7, and axe

---

## Verify Table

| Check | Expected | Actual | Pass |
| :--- | :--- | :--- | :--- |
| FT-T4 decorations & modes | Lights, hat, card, snow in On; still/no snow in Calm; nothing in Off; login scene; no snow on form; none in print | All asserted & screenshotted | PASS |
| FT-T7 colours & focus ring | Fill `rgb(233, 94, 94)`, label `rgb(58, 15, 15)`, text `rgb(163, 66, 66)`, ring unchanged | `{"fill":"rgb(233, 94, 94)","label":"rgb(58, 15, 15)","textOnWhite":"rgb(163, 66, 66)","ring":"#4AB7B6","primaryVar":"#E95E5E"}` | PASS |
| FT-T5 chunk gating | No `christmas` chunk requested when inactive | 0 requests | PASS |
| FT-T5 10 s snow trace | Longest task < 50 ms, CLS = 0 | `{"maxLongTask":0,"cls":0}` | PASS |
| FT-T7 axe contrast | 0 new contrast failures on home, requests list, new-request form | `/app: 0`, `/app/requests: 0`, `/app/requests/new: 0` | PASS |
| Vendor page isolation | No `data-festival`, normal primary | Passed | PASS |
| Screenshots (8) | All 8 PNGs saved in `docs/evidence/festival/FT2/` | All 8 present & inspected | PASS |
