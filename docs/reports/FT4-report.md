PASS

# FT4 Report — New Year Theme ("Midnight gold", 25 Dec Spec)

**Date:** 2026-12-26  
**Database:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Branches:** `oms-backend` `festival-themes` (`2ee00f7`) · `oms-prod-dev` `festival-themes` (`0613cb9` + this commit)

## REQUIRED EVIDENCE

```text
SQL: festival-02-new-year.sql grids:
  database_name: DIEZ-BUILD-DB
  NEW_YEAR:    priority=40, is_enabled=true,  starts_on=2026-12-24, ends_on=2027-01-03, primary_color=#B8862B, on_primary_color=null,    updated_at=2026-12-26T05:13:09.992Z
  CHRISTMAS:   priority=50, is_enabled=false, starts_on=2026-12-18, ends_on=2026-12-30, primary_color=#B10021, on_primary_color=#FFFFFF, updated_at=2026-12-26T05:13:09.992Z
LABELS: New Year button fill rgb(184, 134, 43) label rgb(46, 34, 11); Christmas button label rgb(255, 255, 255)
GOLD TEXT ON WHITE: rgb(129, 94, 30)
FUSE: 00:00 = 0.01%, 12:00 = 50.01%, 23:59:50 = 100.00%; midnight: greeting changed without reload = yes, show played = yes; 1 Jan: full line with glint = yes
CALM: spark=0, glint=0, fireworks=0, sparkles=0 (none)
SCREENS:
  docs/evidence/festival/FT4/home-light-dec31-1800.png
  docs/evidence/festival/FT4/home-dark-dec31-1800.png
  docs/evidence/festival/FT4/home-jan01.png
  docs/evidence/festival/FT4/home-calm.png
  docs/evidence/festival/FT4/login-new-year.png
  docs/evidence/festival/FT4/phone-390.png
  docs/evidence/festival/FT4/admin-edit-new-year.png
TRACE 10 s with the fireworks: longest task 0 ms (under 50), CLS from the theme 0
AXE: new contrast failures = 0 (home, New Year, light=0 and dark=0)
ROUTE CHANGES: none
```

## Verify Table

| Check | Expected | Actual | Pass |
| --- | --- | --- | --- |
| `festival-02-new-year.sql` | `on_primary_color` column added; CHRISTMAS `#FFFFFF`; NEW_YEAR `#B8862B` | Executed cleanly on `DIEZ-BUILD-DB`; both rows verified | PASS |
| Live public endpoint | `primaryColor: #B8862B`, `onPrimary: #2E220B`, `primaryText: #815E1E` | Returned exact JSON from `GET /api/v1/public/festival/active` (`200 OK`) | PASS |
| New Year labels & gold text | Fill `rgb(184, 134, 43)`, label `rgb(46, 34, 11)`, text `rgb(129, 94, 30)` | Exact computed RGB matches in Chromium | PASS |
| Christmas stored label | Label `rgb(255, 255, 255)` | Exact computed RGB match in Chromium | PASS |
| Fuse progress & midnight hand-off | `00:00 ≈ 0%`, `12:00 ≈ 50%`, `23:59:50 ≥ 99.9%`, midnight switches greeting + plays fireworks without reload | `0.01%`, `50.01%`, `100.00%`; `midnightGreetingChanged=true`, `midnightFusePhase=glint`, `midnightShowPlayed=true` | PASS |
| 1 Jan glint | Full line (100%) with `.fest-fuse-glint` | `pct=100.00`, `hasGlint=true` | PASS |
| Calm mode | No spark, glint, fireworks, or sparkles | `spark=0, glint=0, fireworks=0, sparkles=0` | PASS |
| 10 s trace & CLS | Longest task < 50 ms, CLS = 0 | `longestTask=0 ms`, `cls=0` | PASS |
| Axe contrast (light & dark) | 0 new serious/critical contrast failures on home | `axeLightContrast=0`, `axeDarkContrast=0` | PASS |
| Artwork & build | All 9 SVGs copied to `public/images/illustrations/new-year/`; `nest build` & `eslint` 0 errors | All 9 SVGs committed; `nest build` 0 errors; `eslint` 0 errors | PASS |

## Bug Fixed During Verification
- Fixed `FestivalSlotProps` destructuring in `components/festival/themes/new-year.tsx` (`effectiveMotion` → `motion`) so the fuse spark, 1–3 Jan glint, midnight fireworks show, and drifting gold sparkles run in `On` mode and stay disabled in `Calm` mode.
