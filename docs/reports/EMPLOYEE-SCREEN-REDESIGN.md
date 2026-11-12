# Employee detail screen redesign

## Implemented direction

A working employee dossier, with a persistent identity column and a wider section workspace. This replaces the previous full-width header composition. The design-taste-frontend layout deal selected “collage”; its asymmetric composition is adapted to the operational app, without promotional sections or decorative rotating content.

The existing Next.js / React stack, Tailwind utilities, CSS Modules, Urbanist and Google Sans Flex typography, navy and teal brand palette remain in use. No dependency was added.

## Changes

- **Desktop structure:** the employee header now sits alongside the selected section instead of above the entire page. Identity and actions stay visible while the section navigation scrolls independently beneath them.
- **Header:** compact portrait, readable multiline name, employee code and status, role, department, employment facts and tenure are grouped on a navy surface. Version, edit and additional actions remain directly below the identity.
- **Navigation:** all original tabs and Record / Audit groups remain. Single-line labels, compact completion counts, a teal selected marker and keyboard focus make position and progress explicit. Mobile retains its native section selector; tablet navigation scrolls horizontally.
- **Overview:** portal account management is immediately available above reporting relationships and record tasks. Organization and approval route share the primary column; outstanding record tasks occupy the adjoining column. Work and activity, employee details and employment milestones follow as distinct groups.
- **Record sections:** larger section headings establish hierarchy. Wide layouts place section labels and status in a separate column beside the aligned data fields. Narrow layouts return to stacked content; collection tables retain their existing behavior.
- **Motion:** portrait/name/action entrances, staggered overview groups, tab-content transitions, progress updates, directional icon feedback and button press states. Motion is gated by the reduced-motion preference.
- **Existing functionality retained:** same-page edit sheet, current form payloads, five-star skill ratings and clearing, user-management sheet, permissions, document actions, archive/reinstate controls, scheduled changes, version history and historical read-only behavior.

## Preservation and scope

This latest structural revision changes EmployeeDetailShell.tsx and employee-detail.module.css. Earlier employee-specific changes in the working tree are retained. The routes, form data contracts, API calls, logos and legal copy were not changed in this revision. Unrelated requisition changes were left untouched.

Supporting documentation reviewed includes EMPLOYEE-DETAIL-REDESIGN.md, EMPLOYEE-USER-ORG-INTEGRATION.md and DESIGN-SYSTEM.md. The running application's globals.css is the source for current color tokens where older documentation differs.

## Verification

- 97 existing employee-detail and portal-access tests passed; a temporary component-render fixture export also passed.
- Actual React component output checked in Chrome with fixture data at 320, 390, 768, 1024, 1280, 1440 and 1680 px. No page-level horizontal overflow detected.
- Sidebar label checks found no wrapping or truncation at desktop widths.
- Personal, career, family, benefits and assignment fixtures checked on mobile; personal also checked on desktop.
- Updated dark-mode and RTL fixtures checked for layout overflow.
- Configured Axe WCAG A/AA scans reported zero violations on overview at 390 / 768 / 1440 px, personal at 390 / 1440 px, and dark overview at 1440 px.
- Desktop overview, desktop personal details and mobile overview screenshots visually inspected.
- Component changes passed git diff --check.

## Limits

The localhost employee URL redirects to login in the unauthenticated automated session. Browser checks therefore use actual component markup with fixture data and a simplified application frame, not an authenticated end-to-end session. No live employee save or account mutation is claimed as verified. Automated accessibility results are not a full accessibility certification.

The design skill's marketing-page gate is not a passing app acceptance result; no gate pass or performance benchmark is claimed. The component tests and browser checks above are the verification evidence.

## Local review artifacts

- `.taste-skill/profile-review/overview-1440.png`
- `.taste-skill/profile-review/personal-1440.png`
- `.taste-skill/profile-review/overview-390.png`
- `.taste-skill/profile-review/checks.json`
