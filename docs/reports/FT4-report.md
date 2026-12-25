PASS

## REQUIRED EVIDENCE

SCREENS: [home 31 Dec 18:00 (countdown)](../evidence/festival/FT4/dec-31-countdown.png), [home 1 Jan On](../evidence/festival/FT4/jan-01-on.png), [home 1 Jan Calm](../evidence/festival/FT4/jan-01-calm.png), [a second visit the same day (no fireworks)](../evidence/festival/FT4/jan-01-repeat.png)

PRIMARY BUTTON: normal colours (not #E95E5E). Computed fill rgb(74, 183, 182), label rgb(255, 255, 255), identical in On and Off.

FIREWORKS TRACE: longest task 4.5 ms (must be under 50)

| Check | Expected | Actual | Pass |
| --- | --- | --- | --- |
| FT-T4, Dubai clock | 6 hours at 18:00 on 31 Dec, no countdown on 1 Jan | Correct in Chromium with the browser set to New York and the date fixed in Dubai time | PASS |
| First home visit | Gold and white lights, welcome to 2027, 2.5 seconds of fireworks | 51 measured draws, 2500 ms canvas lifetime | PASS |
| Second visit | No repeat that Dubai day | No canvas or draw calls until the approval event | PASS |
| Approval | Gold sparks in On only | Success event produced a temporary canvas in On, none in Calm | PASS |
| Calm and reduced motion | Still greeting and lights | No fireworks, Calm lights had no twinkle class | PASS |
| Off, print and vendor | No decorations visible | Off cleared the theme, print hid the card and lights, vendor route had no festival attribute or decorations | PASS |
| Login | Still greeting, no fireworks | Happy New Year without a canvas | PASS |
| NEXT_PUBLIC_FESTIVALS=off | No festival fetch or decorations | Zero festival requests and no decorations on login | PASS |

Chromium ran `e2e/festival-new-year.spec.ts` with a mocked public festival response, a fixed clock and real API sign-in. The test timed callbacks drawing the New Year canvas and checked overlapping browser long tasks. The approval event was dispatched directly. No approval or festival data was changed. Names are obscured in the screenshots.

The dynamic module uses the shared SVG lights, existing seasonal tokens and dismissal controls. One temporary canvas handles both fireworks and approval sparks. The last Dubai date is stored per user in localStorage with an in-memory fallback.

Scoped ESLint passed. The repository-wide TypeScript check returned the same 199 errors as FT3, with none in the changed files.
