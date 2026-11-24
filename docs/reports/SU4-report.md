# SU4 Implementation Report: Sourcing Settings, Template Editor, and Audit Governance

## Executive Summary
This report documents the completion of **TASK SU4** under `docs/SOURCING-PHASE-1-SPEC.md` (Sections 4, 6.2 S6; Settings API 8.1, `APPROVAL-CONFIG-AND-SETTINGS.md` 6.1, TEMPLATE, and INTEGER_LIST) and the project's FAST UI TESTS guidelines.

The `/app/settings/sourcing` workspace has been implemented with optimistic concurrency control, type-driven editors (including rich template and integer list editors), audit reason capture, leave-page protection, and historical audit trail inspection. All features have been verified with Playwright E2E test `F-8`.

---

## Deliverables & Features Built

### 1. Sourcing Settings Workspace (`/app/settings/sourcing`)
- **Access & Permissions**:
  - Gated by `SOURCING_SETTINGS_MANAGE` (full editing rights) and `SOURCING_VIEW_ALL` (read-only view with an informational top banner and disabled form inputs).
  - Linked directly in the main internal settings navigation (`lib/navigation/internal-nav.ts`) under `nav-settings-group`.
- **Setting Groups & Type-Specific Editors**:
  - **Window**: Default window days, minimum window days, maximum window days, and extension maximum days.
  - **CVs**: Default CV limit per vendor, max CV limit, allowed file types (multi-select chip list for `PDF`, `DOCX`, `DOC`), and max file size in MB.
  - **Vendors**: Maximum vendors per case and trade licence expiry warning threshold.
  - **Reminders**: Configurable reminder hour intervals before deadlines using `IntegerListEditor`.
  - **Email**: Toggle for vendor email notifications, communication channel, and sender address.
    - Features the exact informational note: *"Vendor email is off until a channel and a sender address are set."*
    - Unset email fields display a `"Not set"` placeholder/badge.
  - **Retention**: Enablement toggle and retention periods (days) for withdrawn CVs, duplicates, and closed cases.
    - Unset retention values cleanly display as `"Keep"` per spec 4.
  - **Brief**: Full brief template editor using `TemplateEditor`.
- **Persistent Save Bar (`components/sourcing/settings/SettingsSaveBar.tsx`)**:
  - Automatically appears when modifications are detected (`isDirty`).
  - Summarizes the number and names of altered parameters.
  - Provides a "Discard Changes" button to revert to baseline and a "Review & Save" trigger.
- **Review Dialog (`components/sourcing/settings/SettingsReviewDialog.tsx`)**:
  - Presents a comparative table showing Setting Label, Current Value, and New Value.
  - Mandates an audit justification reason (3 to 300 characters) with real-time character counting.
  - Submits the payload alongside the revision hex token for optimistic concurrency verification.
- **Concurrency & Validation Handling**:
  - **409 Conflict (`SETTINGS_CHANGED`)**: Displays a dedicated warning alert with a "Reload Latest Settings" button to re-fetch upstream changes without losing context.
  - **422 Validation (`SETTINGS_INVALID`)**: Surfaces inline error messages on the affected rows and highlights cross-rule violations (e.g., $w_{\min} \le w_{\text{def}} \le w_{\max} \le \text{ext}_{\max}$).
- **Audit History Dialog (`components/sourcing/settings/SettingsHistoryDialog.tsx`)**:
  - Opens from the page header to inspect the paginated revision trail (`GET /sourcing/settings/history`).
  - Displays formatted date/time, author name, affected setting, previous $\to$ new values, and the associated justification reason.
- **Leave-Page Guard**:
  - Binds to `beforeunload` to prevent accidental navigation loss when unsaved edits exist.
- **Modular Architecture**:
  - All editor and dialog components are decoupled in `components/sourcing/settings/`, ready for direct reuse by the requisition settings page.

### 2. TEMPLATE Editor (`components/sourcing/settings/TemplateEditor.tsx`)
- Provides interactive placeholder pills (`{requestNo}`, `{designation}`, `{level}`, `{positions}`, `{deploymentModel}`, `{location}`, `{durationMonths}`, `{expectedStart}`, `{brief}`, `{skills}`, `{deadline}`, `{cvLimit}`, `{batchNo}`, `{message}`).
- Clicking any placeholder inserts it at the current cursor position in the textarea (`setRangeText`).
- **Live Preview**: Automatically computes a real-time preview replacing placeholders with official sample values from the registry definition.
- **Flagging Unknown Placeholders**: Identifies unrecognized `{...}` tokens in real-time with visual amber badges and warning copy.

### 3. INTEGER_LIST Editor (`components/sourcing/settings/IntegerListEditor.tsx`)
- Manages `reminder_hours` (spec: default `[48, 24]`).
- Interactive badge list with removal (`✕`) buttons.
- Numeric input field (1 to 168 hours) with duplicate prevention, automatically disabling once reaching `maxItems` (3).

---

## Test Execution & Verification

### Playwright E2E Suite (`e2e/sourcing-su4.spec.ts`)
Run command:
```bash
npx playwright test e2e/sourcing-su4.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line
```

**Result**: 1 passed (1.8m)

#### Test F-8: Settings page: change the window default and brief template, preview updates, save with a reason, history shows it
- Authenticated as System Administrator (`suyogsanjeevanpp@gmail.com`) using `admin-storage-state.json`.
- Navigated to `/app/settings/sourcing` and verified heading and group sections.
- Verified presence of the required email notice: `"Vendor email is off until a channel and a sender address are set."`.
- Changed `window_default_days` from 5 to 7.
- Updated `vendor_brief_template` with an additional note containing `{positions}` and `{designation}` placeholders.
- Verified that the live preview immediately updated, rendering `"4 Event Coordinator"`.
- Captured screenshot `s6-template-preview.png`.
- Clicked **Review & Save** and confirmed the review dialog rendered the changed settings.
- Captured screenshot `s6-review-dialog.png`.
- Input audit reason: `"Adjust default window to 7 days and update template disclaimer for Q4"`.
- Clicked **Confirm & Save**, asserted success toast and dialog dismissal.
- Opened **Audit History** dialog and verified the newly created revision entry displayed the audit reason.

---

## Evidence Screenshots
- `docs/evidence/sourcing/s6-template-preview.png`: Brief template editor showing clickable placeholder pills, source textarea, and live preview with substituted sample data.
- `docs/evidence/sourcing/s6-review-dialog.png`: Review dialog displaying before/after differences and mandatory audit reason input.

---

## Code Quality & Verification
- **ESLint**: 0 errors, 0 warnings across all created and touched files.
- **TypeScript**: 0 errors in settings and sourcing components.
