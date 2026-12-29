PASS

# FT0 — Read-only Scan Report (Festival Themes)

Scanned **read-only** against existing `oms-backend` (branch `v5-requisition`) and `oms-prod-dev` (branch `festival-themes`), as confirmed by the user because `oms-backend-festival` and `oms-prod-dev-festival` worktrees do not yet exist. No source files were modified.

## REQUIRED EVIDENCE

  PRIMARY TOKENS: --primary, --primary-foreground, --primary-dark, --primary-light, --primary-tint, --ring, --sidebar-ring, used in 1763 places
  DARK MODE: class (`next-themes` with `attribute="class"` on `<html>`, `@custom-variant dark (&:where(.dark, .dark *));`)
  HOME: app/app/page.tsx (re-exporting components/oms/dashboard/UserDashboardPage.tsx); LOGIN: app/login/page.tsx; APPROVE SUCCESS: 4 places
  PREFERENCES STORE: not found (internal users; vendor-only exists at PUT /vendor/portal/me/preferences, and sidebar collapse state uses cookie `SIDEBAR_COOKIE_NAME`)
  PUBLIC ENDPOINT PATTERN: oms-backend/src/modules/health/health.controller.ts

---

## 1. App Shell

- **Root layout (`<html>` / `<body>` attributes):** [app/layout.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/layout.tsx#L39-L56)
  - `<html lang="en" className={cn("min-h-full antialiased", fontDisplay.variable, fontUI.variable, fontArabic.variable, "font-sans")} suppressHydrationWarning>`
  - `<body className="min-h-full bg-card dark:bg-background text-foreground">`
  - Wraps children in `<Providers>` (`components/providers.tsx`).
- **Internal app layout:** [app/app/layout.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/app/layout.tsx#L20-L61)
  - Renders `SidebarProvider`, `PageBarProvider`, `LayoutGroup`, `InternalSidebar`, `AppSurfaceInset`, `InternalHeader`, and scroll container `<div id="main-content" ...>` with `InternalPageAccess`.
- **Top bar component:** [components/ui/layouts/InternalHeader.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/ui/layouts/InternalHeader.tsx#L25-L89)
  - `<header>` with `z-30!`, `border-b border-border/30`, `bg-card`, `print:hidden` (line 38).
  - Contains mobile trigger, desktop sidebar toggle, `AppBreadcrumb`, `#page-bar-actions-slot`, `GlobalSearch`, and `InternalHeaderUtilities` (`Notification` + `AnimatedThemeToggler`, lines 17–24).
- **Sidebar component:** [components/ui/layouts/InternalSidebar.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/ui/layouts/InternalSidebar.tsx#L41-L177)
  - `<Sidebar id="internal-sidebar" collapsible="icon" ... print:hidden>` (lines 89–92).
  - Nav groups rendered from `useInternalNavigation()` (lines 114–149).
  - Active row uses `bg-primary text-internal-nav-active-foreground font-semibold` (line 130).
  - Approvals badge uses `bg-primary text-secondary-foreground dark:text-primary-foreground` (line 35).
- **Avatar and its menu:** [components/ui/layouts/AccountDropdown.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/ui/layouts/AccountDropdown.tsx)
  - Mounted in `InternalSidebar` footer (lines 162–169).
  - `AccountTrigger` renders `<Avatar>` + presence dot (lines 115–208).
  - `AccountDropdown` renders `DropdownMenu` with `AccountHeader`, internal links ("My profile", "Active sessions", lines 715–736), and `AccountLogoutItem` (lines 744–748).

---

## 2. Design Tokens & Dark Mode

**Token definitions in [app/globals.css](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/globals.css):**

| Role | CSS variable | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- | :--- |
| Fill | `--primary` (lines 17, 138) | `#4AB7B6` | `#6bd4d3` |
| Foreground (text on fill) | `--primary-foreground` (lines 55, 155) | `var(--surface)` (`#FFFFFF`) | `#081719` |
| Hover / dark tonal text | `--primary-dark` (lines 22, 139) | `#3A9796` | `#82e0df` |
| Light tint / highlight | `--primary-light` (lines 23, 140) | `#6FC9C8` | `#9ae5e3` |
| Soft surface tint | `--primary-tint` (lines 24, 141) | `#E4F5F5` | `#173132` |
| Ring | `--ring` (line 63) / `--sidebar-ring` (line 73) | `var(--primary)` | inherits `var(--primary)` |

Tailwind v4 `@theme inline` maps these at lines 179–231. Focus ring uses `:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }` (lines 296–299) and `.focus-ring` utility (lines 422–425).

**Dark mode switch:**
- `next-themes` `ThemeProvider` in [components/providers.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/providers.tsx#L27-L31): `attribute="class" defaultTheme="system" enableSystem`.
- Tailwind variant in [app/globals.css](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/globals.css#L12): `@custom-variant dark (&:where(.dark, .dark *));`.
- Toggler: [components/ui/animated-theme-toggler.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/ui/animated-theme-toggler.tsx#L198-L199) (`setTheme` + `document.documentElement.classList.toggle("dark", newTheme)`).

**Usage counts across `app/`, `components/`, `lib/`, `hooks/` (excluding `node_modules`, `.next`, `docs`):**

| Token / pattern | Occurrences | Files |
| :--- | ---: | ---: |
| `primary` (`bg-/text-/border-/from-/to-/via-/fill-/stroke-/outline-/decoration-/accent-/caret-/divide-/placeholder-primary`, `var(--primary)`) | 1343 | 306 |
| `primary-foreground` | 88 | 57 |
| `primary-dark` | 67 | 28 |
| `primary-light` | 15 | 9 |
| `primary-tint` | 30 | 20 |
| `ring` (`ring-ring`, `ring-primary`, `ring-sidebar-ring`, `var(--ring)`, `var(--sidebar-ring)`) | 220 | 121 |
| **Total (distinct family)** | **1763** | — |
| *Subset: `hover:`/`active:*-primary*` | *137* | *79* |
| *Subset: `text-primary`* | *474* | *201* |

**Top 20 files for `primary`:**
1. `components/oms/requests/ui/Step3ReviewAndSend.tsx` (26)
2. `components/oms/requests/ui/RequisitionSummaryPane.tsx` (23)
3. `components/oms/requests/ui/DraftManagementModal.tsx` (18)
4. `components/approval/DecisionPanel.tsx` (18)
5. `components/oms/requests/ui/ChoiceCard.tsx` (17)
6. `components/oms/requests/ui/NewRequisitionShell.tsx` (16)
7. `components/organization/OrgUnitDetailView.tsx` (15)
8. `components/ui/layouts/AccountDropdown.tsx` (15)
9. `components/oms/requests/ui/Step1Details.tsx` (15)
10. `components/oms/requests/ui/FundingRouteEditor.tsx` (15)
11. `components/landing/FlexisExperience.tsx` (15)
12. `components/request-flow/WizardToolbar.tsx` (15)
13. `components/intake/VendorEmployeeForm.tsx` (14)
14. `components/oms/employees/detail/LeaveBalanceCard.tsx` (13)
15. `components/intake/DocumentScanningModal.tsx` (13)
16. `components/ui/dropdown-menu.tsx` (12)
17. `components/request-flow/StepReview.tsx` (12)
18. `components/approval/settings/ApprovalRouteCanvas.tsx` (12)
19. `components/budget/BudgetRequestsSection.tsx` (12)
20. `components/organization/OrgChartCanvas.tsx` (11)

**Top 20 files for `primary-foreground`:**
1. `app/login/page.tsx` (4)
2. `components/ui/layouts/AccountDropdown.tsx` (4)
3. `components/oms/dashboard/StatusTooltipIcon.tsx` (4)
4. `components/ui/calendar.tsx` (3)
5. `components/oms/requests/ui/NewRequisitionShell.tsx` (3)
6. `components/oms/requests/ui/req-components.tsx` (3)
7. `components/oms/requests/ui/Step2LinesWorkspace.tsx` (3)
8. `components/oms/persona/RequisitionPersonaBar.tsx` (3)
9. `components/oms/employees/EmployeeForm.tsx` (3)
10. `app/app/settings/job-families/Families.tsx` (2)
11. `app/app/vendors/DepartmentGroups.tsx` (2)
12. `app/vendor/vendor-theme.css` (2)
13. `components/organization/OrgChartCanvas.tsx` (2)
14. `components/ui/button.tsx` (2)
15. `components/oms/salary-grade/CreateGradePage.tsx` (2)
16. `components/oms/interviews/rail/InterviewProgressRail.tsx` (2)
17. `components/oms/vendor-documents/VendorProgressRail.tsx` (2)
18. `components/approval/ApprovalInboxPage.tsx` (2)
19. `components/budget/BudgetLinesTable.tsx` (2)
20. `app/globals.css` (1)

**Top 20 files for `primary-dark`:**
1. `components/request-flow/FlexisResultChoices.tsx` (9)
2. `components/oms/employees/detail/GeneralDetailsCard.tsx` (4)
3. `components/oms/employees/detail/ToDoCard.tsx` (4)
4. `components/oms/employees/detail/LeaveBalanceCard.tsx` (4)
5. `components/request-flow/ReviewAdvice.module.css` (4)
6. `components/sourcing/ReassignCaseDialog.tsx` (4)
7. `app/vendor/tenders/[invitationId]/page.tsx` (3)
8. `components/oms/dashboard/OutsourceTeamDashboard.tsx` (3)
9. `components/oms/employees/detail/OrganizationCard.tsx` (3)
10. `components/sourcing/CvSlots.tsx` (3)
11. `components/sourcing/NewBatchDialog.tsx` (3)
12. `app/globals.css` (2)
13. `app/vendor/page.tsx` (2)
14. `app/vendor/account/preferences/page.tsx` (2)
15. `app/vendor/account/users/page.tsx` (2)
16. `components/sourcing/CloseCollectionDialog.tsx` (2)
17. `components/sourcing/ExtendDeadlinesDialog.tsx` (2)
18. `app/vendor/account/documents/page.tsx` (1)
19. `app/vendor/account/documents/[requirementId]/page.tsx` (1)
20. `components/oms/dashboard/section-head/SectionHeadOverview.tsx` (1)

**All 9 files for `primary-light`:**
1. `components/oms/dashboard/OutsourceTeamDashboard.tsx` (4)
2. `components/ui/3d-box-loader-animation.tsx` (2)
3. `components/oms/requests/ui/Step2LinesWorkspace.tsx` (2)
4. `components/oms/dashboard/requestor/RequestorWelcomeBanner.tsx` (2)
5. `app/globals.css` (1)
6. `components/oms/requests/ui/NewRequisitionShell.tsx` (1)
7. `components/oms/requests/ui/LineEditorModalShell.tsx` (1)
8. `components/oms/dashboard/section-head/SectionHeadWelcomeBanner.tsx` (1)
9. `components/oms/dashboard/department-head/DepartmentHeadWelcomeBanner.tsx` (1)

**Top 20 files for `primary-tint`:**
1. `components/oms/employees/upload/UploadScaffold.tsx` (5)
2. `components/oms/employees/documents/AddDocumentSheet.tsx` (3)
3. `components/request-flow/ReviewAdvice.module.css` (3)
4. `components/request-flow/FlexisResultChoices.tsx` (2)
5. `components/request-flow/ScoringWeights.tsx` (2)
6. `app/globals.css` (1)
7. `app/vendor/tenders/[invitationId]/page.tsx` (1)
8. `components/oms/requests/ui/GradeLadder.tsx` (1)
9. `components/oms/requests/ui/SuggestionChips.tsx` (1)
10. `components/oms/requests/ui/BudgetMeter.tsx` (1)
11. `components/oms/requests/ui/PersonStepper.tsx` (1)
12. `components/oms/employees/detail/ToDoCard.tsx` (1)
13. `components/oms/employees/detail/LeaveBalanceCard.tsx` (1)
14. `components/oms/employees/photo/AvatarUploader.tsx` (1)
15. `components/request-flow/WizardRail.tsx` (1)
16. `components/request-flow/BudgetStep.module.css` (1)
17. `components/request-flow/RequestDetailPage.tsx` (1)
18. `components/request-flow/steps/SpeedQuestion.tsx` (1)
19. `components/sourcing/NewBatchDialog.tsx` (1)
20. `components/sourcing/ReassignCaseDialog.tsx` (1)

**Top 20 files for `ring`:**
1. `components/oms/settings/document-types/DocumentTypeSheet.tsx` (10)
2. `app/globals.css` (8)
3. `app/app/workforce/intake/page.tsx` (6)
4. `components/oms/requests/ui/req-components.tsx` (6)
5. `components/budget/BudgetRequestsSection.tsx` (6)
6. `app/app/administration/users/[id]/page.tsx` (5)
7. `components/oms/clarifications/ClarificationInlineFieldEditors.tsx` (5)
8. `components/request-flow/RequestVendors.tsx` (5)
9. `components/ui/halo-card.tsx` (4)
10. `components/oms/requests/ui/RequisitionSummaryPane.tsx` (4)
11. `components/ui/button.tsx` (3)
12. `components/oms/requests/ui/DraftManagementModal.tsx` (3)
13. `components/oms/requests/ui/ChoiceCard.tsx` (3)
14. `components/oms/employees/detail/FullOrgChartDialog.tsx` (3)
15. `components/oms/employees/detail/record/SectionHistoryPanel.tsx` (3)
16. `components/oms/employees/photo/AvatarUploader.tsx` (3)
17. `components/landing/EnvironmentSwitcher.tsx` (3)
18. `components/request-flow/WizardRail.tsx` (3)
19. `components/request-flow/RouteExplorer.tsx` (3)
20. `app/app/settings/requisitions/page.tsx` (2)

**Top 20 files for `text-primary`:**
1. `components/oms/requests/ui/Step3ReviewAndSend.tsx` (12)
2. `components/request-flow/WizardToolbar.tsx` (10)
3. `components/organization/OrgUnitDetailView.tsx` (8)
4. `components/oms/requests/ui/NewRequisitionShell.tsx` (8)
5. `components/oms/settings/document-types/DocumentTypeSheet.tsx` (7)
6. `components/oms/requests/ui/Step1Details.tsx` (7)
7. `components/oms/requests/ui/DraftManagementModal.tsx` (7)
8. `components/organization/MoveUnitDialog.tsx` (6)
9. `components/ui/layouts/notification-dropdown.tsx` (6)
10. `components/oms/clarification/AskList.tsx` (6)
11. `components/oms/employees/detail/ToDoCard.tsx` (6)
12. `components/oms/employees/detail/EmployeeDetailRail.tsx` (6)
13. `components/oms/employees/documents/RequiredDocumentCards.tsx` (6)
14. `components/oms/employees/documents/AddDocumentSheet.tsx` (6)
15. `components/approval/DecisionPanel.tsx` (6)
16. `components/budget/BudgetRequestsSection.tsx` (6)
17. `components/ui/dropdown-menu.tsx` (5)
18. `components/oms/shared/ModuleUnderDevelopment.tsx` (5)
19. `components/oms/requests/ui/PositionDrawer.tsx` (5)
20. `components/oms/requests/ui/LineEditorProgressiveForm.tsx` (5)

---

## 3. Pages & Approve Success Callbacks

- **Home page route:** [app/app/page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/app/page.tsx#L1) re-exports [components/oms/dashboard/UserDashboardPage.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/oms/dashboard/UserDashboardPage.tsx#L27-L88).
- **Login page:** [app/login/page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/login/page.tsx#L10-L80) (renders `LoginForm` with top 50vh brand banner and `mobile-office.svg` illustration).
- **Approve success callbacks (4 places across 2 files):**
  1. [components/approval/DecisionPanel.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/approval/DecisionPanel.tsx#L222-L261) — `handleFinanceApprove` calls `submitFinanceApproval(...)` → `toast.success("Finance allocation approved.", { id: toastId })` (line 252) and `onDecisionComplete?.()` (line 253).
  2. [components/approval/DecisionPanel.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/approval/DecisionPanel.tsx#L328-L341) — bulk approve branch calls `submitBulkDecision(...)` → `toast.success(outcome, { id: toastId })` (line 340) and `onDecisionComplete?.()` (line 364).
  3. [components/approval/DecisionPanel.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/approval/DecisionPanel.tsx#L342-L359) — single approve branch calls `submitDecision(...)` → `toast.success("Successfully approved!", { id: toastId })` (line 350) and `onDecisionComplete?.()` (line 364).
  4. [components/approval/hub/HubBulkApproveModal.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/approval/hub/HubBulkApproveModal.tsx#L61-L85) — `handleSubmit` calls `submitBulkDecision(...)` → `onResults()` (line 77).

---

## 4. User Preferences

- **Internal user preferences store:** **Not found** in `oms-backend/src/modules/employee-self-service/` (no preferences controller/table/service) or frontend internal hooks.
- Only **vendor** preferences exist: `PUT /vendor/portal/me/preferences` ([oms-backend/src/modules/vendor-portal/portal/portal.controller.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-backend/src/modules/vendor-portal/portal/portal.controller.ts#L30-L31)) and frontend `app/vendor/account/preferences/page.tsx`.
- Internal sidebar open/closed state uses a cookie (`SIDEBAR_COOKIE_NAME` in [app/app/layout.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/app/layout.tsx#L7)).
- Therefore FT2 should persist the festive mode in `localStorage` (wrapped in `try/catch`).

---

## 5. Public Endpoints & Caching

- **Guard bypass decorator:** `@Public()` in [oms-backend/src/modules/auth/decorators/public.decorator.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-backend/src/modules/auth/decorators/public.decorator.ts#L1-L4) (`SetMetadata(IS_PUBLIC_KEY, true)`).
- **Reference public endpoint:** [oms-backend/src/modules/health/health.controller.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-backend/src/modules/health/health.controller.ts#L19-L23) uses `@Public()`, `@AuditIgnore()`, `@SkipRateLimit()`.
- **Rate limiting:** Global `RateLimitGuard` registered in `oms-backend/src/app.module.ts:14` with `@RateLimit(RateLimitTier.*)` decorator; tiers defined in [oms-backend/src/common/guards/rate-limit.constants.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-backend/src/common/guards/rate-limit.constants.ts#L1-L80) (e.g., `TIER_3_DASHBOARD`: 60/min, `TIER_4_CRUD`: 120/min, `TIER_5_SEARCH`: 30/min).
- **Caching pattern:**
  - HTTP header: `res.setHeader('Cache-Control', 'private, max-age=60')` (e.g. `catalog.controller.ts:55`, `request-flow.controller.ts:69`, `list.controller.ts:139`).
  - In-memory TTL cache: `private cache: { values, expiresAt }` checked via `this.cache.expiresAt > Date.now()` in [oms-backend/src/modules/requisition/settings/settings.service.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-backend/src/modules/requisition/settings/settings.service.ts#L39-L72).

---

## 6. Admin Pages & Shared Components

- **Security page route:** [app/app/administration/security/page.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/app/administration/security/page.tsx#L1-L21) renders `ModuleTabs` with `SecuritySettingsDashboard` ([app/app/administration/security/settings/_components/SecuritySettingsDashboard.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/app/app/administration/security/settings/_components/SecuritySettingsDashboard.tsx)).
- **Sidebar entry registration:** [lib/navigation/internal-nav.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/lib/navigation/internal-nav.ts#L209-L216) under `group("administration", "Administration", [...])`:
  `{ id: "sub-security-dashboard", title: "Security", url: "/app/administration/security", icon: ShieldCheck }`
- **Sidebar icon mapping:** [components/ui/layouts/internal-sidebar-icons.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/ui/layouts/internal-sidebar-icons.ts#L33).
- **Route access list:** [components/ui/layouts/InternalPageAccess.tsx](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/ui/layouts/InternalPageAccess.tsx#L11).
- **Shared components available in `components/ui/`:** `sheet.tsx`, `switch.tsx`, `calendar.tsx` (date picker with `popover.tsx`), `sonner.tsx` (toast), `dialog.tsx`, `alert-dialog.tsx`, `adaptive-dialog.tsx`, `input.tsx`. **Colour input:** not found (use native `<input type="color">` + hex `<Input>`).
- **Components used by Security settings:** `Button`, `Form`, `Skeleton`, `Tabs`, `Input`, `Switch`, `Checkbox`, `Badge`, `SettingsWorkspace` (`SettingsHeading`, `SettingsSummary`), `usePageBar`, `toast` (`sonner`).

---

## 7. Time Zone (`Asia/Dubai`)

- Shared helper `getDubaiParts(utcDate: Date)` in [oms-backend/src/modules/sourcing/working-days.ts](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-backend/src/modules/sourcing/working-days.ts#L1-L52) (adds fixed `UTC+4` offset, no DST; returns `{ year, month, date, day, hours, minutes, seconds }`).
- Other modules also use `Intl.DateTimeFormat` with `timeZone: 'Asia/Dubai'` (e.g. `oms-backend/src/modules/requisition/drafts/draft.service.ts:49`, `catalog/catalog.service.ts:69`, `request-flow/request-flow.service.ts:318`, `attendance/attendance.service.ts:23`).

---

## 8. Print Styles

- **Dedicated print stylesheet:** Not found.
- **Global `@media print` rule:** Only found in CSS module [components/request-flow/ReviewAdvice.module.css](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/request-flow/ReviewAdvice.module.css#L214). Not present in `app/globals.css`.
- **Tailwind `print:` utilities:** Used across shell and components (`print:hidden`, `print:overflow-visible`, `print:h-auto`) in `app/app/layout.tsx`, `InternalHeader.tsx`, `InternalSidebar.tsx`, `AppSurfaceInset.tsx`, and request-flow components.

---

## Verify Table

| Check | Expected | Actual | Pass |
| :--- | :--- | :--- | :--- |
| FT0 read-only | No code files modified, only `docs/reports/FT0-report.md` created | Only `docs/reports/FT0-report.md` written | PASS |
| All 8 scan items | File paths & line numbers for 1–8 | All 8 answered with exact paths/lines or "not found" | PASS |
| Required evidence lines | Exact 5 lines with real values | Present at top of report | PASS |
