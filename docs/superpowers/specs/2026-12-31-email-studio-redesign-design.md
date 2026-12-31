# Email Studio Redesign — Design Spec

**Date:** 2026-12-31
**Status:** Draft (awaiting approval before implementation)
**Repos:** `oms-prod-dev` (`Page-cleanup-and-grouping-v1`), `oms-backend` (`v5-requisition`)

## 1. Intent and Why

The current Email Studio works end-to-end on the backend, but the UI grew in two overlapping layers (the original Platform technical studio, then the HR layer on top), leaving:
- **Three overlapping HR menu entries** (`Emails`, `Email wording`, `Email log`).
- **Eight Platform Owner tabs** (`Overview`, `Templates`, `Layouts`, `Assets`, `Senders`, `Broadcasts`, `Delivery log`, `Settings`) mixing plumbing with content.
- **Confusing abstractions** (`Layouts` showing raw `<html><body>{{{content}}}</body></html>`, a separate `Assets` upload page, a flowchart-style `Email map`, and a 4-step `Announcements` wizard).
- **Verified P0/P1 bugs from the Impeccable audit (`12/20`):** Arabic edits never save/publish, `saveBrandLook` doesn't escape footer/color HTML or render the logo, `brand/page.tsx` doesn't load current saved settings, editor `Phone` toggle doesn't render a real email preview, drag handles lack `touch-action: none`, editor controls are under 44px, and audience/announcement pickers ask for raw IDs.

This redesign simplifies the entire module into **two clean, non-overlapping worlds** while keeping the existing, solid backend engine (`MailService`, `TR_MailVer_Frozen`, HTML sanitizer, raw-token stripping, permission split).

## 2. Goals, Non-Goals, Anti-Goals

### Goals
- **Clear role split:**
  - **Platform Owner (`Platform › Email`):** Services, transport connections, routing, core settings, health, and full delivery log only.
  - **HR / Super Admin (`Emails`):** One single sidebar menu entry covering the 11 emails, named Brand styles, simplified single-page Announcements, and masked Sent log.
- **Multiple layouts without HTML:** Turn `Layouts` + `Brand and look` into **named Brand styles** built from a visual form (with a per-email `Look:` dropdown in the editor).
- **Fix every P0/P1 audit defect** (Arabic persistence & publish, brand HTML escaping & logo rendering, brand hydration, live sandboxed Computer/Phone preview, `touch-action: none`, 44px targets, searchable audience pickers).

### Non-Goals
- Rewriting `MailService`, `MailDispatcherJob`, `TR_MailVer_Frozen`, or the SMTP / Microsoft 365 Graph transports.
- Changing database triggers or removing immutability on published email versions.
- Replacing email-safe fallback fonts (`Arial, sans-serif`) inside rendered email HTML.

### Anti-Goals (failure even if it technically works)
- Leaving `Email wording` and `Email log` visible alongside `Emails` in the sidebar.
- Exposing raw `<html>{{{content}}}</html>`, `Assets`, or `Broadcast template codes` to HR users.
- Making HR type raw UUIDs/codes for vendor groups, departments, or roles.
- Requiring HR to visit any `Platform` page to edit emails, brand styles, or announcements.

## 3. Constraints
- **Permissions:** Keep `PLATFORM_EMAIL_MANAGE` (Platform Owner only) and `EMAIL_MANAGE` / `EMAIL_TEMPLATE_EDIT` / `EMAIL_LOG_VIEW` (HR / Super Admin) strictly separated.
- **Immutability:** Never weaken `TR_MailVer_Frozen` or allow deleting published/archived versions.
- **Security:** Keep `mail-cleaner.ts` sanitization, `sandbox=""` preview iframes, `.test` allowlist in non-prod, and zero raw tokens in API responses.
- **Existing DB schema:** Reuse `mail.tbl_Layout`, `mail.tbl_Layout_Version`, `mail.tbl_Template.layout_id`, `mail.tbl_Template_Variant`, `mail.tbl_Template_Version`, `mail.tbl_Asset`, and `mail.tbl_Broadcast`. No new tables required.
- **API baseline:** Update `baseline/routes.txt` and `baseline/openapi.json` via `pnpm run snapshot:api` and pass `pnpm run verify:structure` after backend changes.

## 4. Approaches Considered

| Approach | Summary | Trade-off | Selected? |
|---|---|---|---|
| **A. Clean two-world split + named Brand styles** | Keep the solid backend engine. Strip `Platform › Email` down to plumbing (`Overview`, `Senders`, `Delivery log`, `Settings`). Consolidate HR into one `Emails` menu (`All emails`, `Brand styles`, `Announcements`, `Sent log`) with named form-driven Brand styles, per-email `Look:` selector, and a single-page Announcement composer. Fold in all P0/P1 audit fixes. | Retires redundant UI tabs (`Templates`, `Layouts`, `Assets`, `Broadcasts`, `Email wording`, `Email log`); Platform Owner gets a collapsed *"Advanced HTML"* toggle inside a Brand style instead of a top-level tab. | **Yes (picked)** |
| **B. Minimalist (drop Announcements)** | Same split as A, without any one-off group announcement UI. | Simplest UI, but removes broadcast sending capability HR may need. | No |
| **C. Simplify HR only** | Leave all 8 Platform Owner tabs untouched and only tidy HR. | Leaves Platform Owner with the confusing `Templates`/`Layouts`/`Assets`/`Broadcasts` maze. | No |

**Why A:** Directly matches the owner's stated split (Platform = services & core settings; HR/Super Admin = editing emails & brand styles), handles multiple layouts cleanly for different scenarios without raw HTML, and retires every duplicate surface.

## 5. Information Architecture & Screens

### 5.1 Sidebar Navigation (`lib/navigation/internal-nav.ts`)
- **Administration:** Keep **one** item: **`Emails`** → `/app/emails` (requires `EMAIL_MANAGE`). Remove **`Email wording`** and **`Email log`** menu items; redirect `/app/administration/email-wording/**` and `/app/administration/email-log` to `/app/emails/**` so old bookmarks still work.
- **Platform:** Keep **`Email`** → `/app/platform/email` (requires `PLATFORM_EMAIL_MANAGE`).

### 5.2 Platform Owner (`Platform › Email` — 4 tabs)
1. **Overview** (`/app/platform/email`): Sender health, last 24h sent/failed/queued/skipped counts, recent failures, and a link **"Open HR Emails"** → `/app/emails`.
2. **Senders** (`/app/platform/email/senders`): SMTP / Microsoft 365 Graph accounts, connection test, test send, DNS check (SPF/DKIM/DMARC), and category routing.
3. **Delivery log** (`/app/platform/email/log`): Full masked delivery log with template, status, category, and recipient filters.
4. **Settings** (`/app/platform/email/settings`): Test allowlist, log retention days, retry policy.
- *Removed from top-level nav:* `Templates`, `Layouts`, `Assets`, `Broadcasts`. (Redirects go to `/app/emails`, `/app/emails/brand`, `/app/emails/brand`, `/app/emails/announcements` respectively.)

### 5.3 HR / Super Admin (`Emails` — 4 tabs)
1. **All emails** (`/app/emails`):
   - Delivery health bar at top (`"Emails are being delivered. N sent in the last 24 hours."` or `"N couldn't be delivered: see why"`).
   - Filters: `All`, `To vendors`, `To DIEZ staff`, `Not live yet`.
   - Clean grouped cards by area (`Employee data collection`, `Asking vendors for CVs`, `Vendor documents`, `Accounts and access`) — **not** a sprawling flowchart. Each card shows: plain name, one-line trigger, who it goes to, status pill (`Live`, `Changes not live yet`, `Off`), languages, assigned Brand style badge, and lock icon for security emails.
   - Timing chips (`48, 24 hours before deadline`, `60, 30, 7 days before expiry`) stay inline on the relevant card, editable only with the owning permission (`SOURCING_SETTINGS_MANAGE` / `VENDOR_DOCUMENT_REQUIREMENTS_MANAGE`).
2. **Email editor** (`/app/emails/[code]`):
   - **Header bar:** Back link, plain name + one-line description, **`Look: [Default — DIEZ ▾]`** dropdown (assigns `mail.tbl_Template.layout_id`), autosave `"Saved"` status with `aria-live="polite"`, `Undo`/`Redo`, `"Send me a test"`, and `"Make it live"`.
   - **Left column (visual block editor):**
     - Subject line + blocks (`Heading`, `Text`, `Button`, `Picture` with inline upload, `Note box`, `Line`, `Space`).
     - Drag handle with `touch-action: none` and `min-h-11 min-w-11` action buttons (move up/down, duplicate, remove).
     - Information chips (click to insert; required chips refuse deletion with plain-word reason).
     - **Real Arabic persistence:** When Arabic is started, the Arabic panel autosaves `arBlocks` + `arSubject` to `arVersionId` via `PATCH /email/versions/:arVersionId/autosave`, and `"Make it live"` supports publishing English, Arabic, or both cleanly (with amber `"Translate this"` marks cleared as text is edited).
   - **Right column (live sandboxed preview):**
     - Actual rendered HTML iframe (`sandbox=""`) matching the assigned Brand style (header colour, logo, EN/AR footer), with real **`Computer` (full)** vs **`Phone` (375px)** frame toggle and **`Show with example`** toggle.
   - **Bottom collapsible sections:**
     - **Different version for a vendor group:** Uses a **searchable dropdown** of real vendor groups (no raw IDs).
     - **Earlier versions:** Timeline with `"Go back to this one"` and `"Start again from the app's original"`.
3. **Brand styles** (`/app/emails/brand`):
   - **List view:** Named cards (e.g. `Default — DIEZ`, `Security & Sign-in`, `Vendor Portal`, `Announcements`) with colour swatch, logo thumbnail, usage count (`"Used by 4 emails"`), `Default` badge, and **`+ New brand style`**.
   - **Style editor** (`/app/emails/brand/[id]` or inline drawer):
     - Name, description, logo upload (inline PNG/JPEG/GIF ≤ 1 MB—replaces the separate Assets tab), main colour swatches + custom hex with live WCAG contrast check (`"Easy to read"` / `"Hard to read: choose a darker colour"`, blocks save when ratio < 4.5), show/hide app name, English & Arabic footer, `Set as default`, and live Computer/Phone preview iframe.
     - Hydrates the currently saved `branding_json` and logo on load (no more resetting to `#0f2942`).
     - **Collapsed `"Advanced HTML"` drawer (Platform Owner `PLATFORM_EMAIL_MANAGE` only):** Allows editing raw wrapper HTML if ever needed, never visible to HR.
4. **Announcements** (`/app/emails/announcements`):
   - Replaces the 4-step wizard with a **single clear page**:
     - Left: Title (code generated automatically by backend), Subject, Message box, **Who gets it** selector with **searchable pickers** (All accredited vendors, Vendors in a group, Chosen vendors, Department, Role, Chosen people), **When** (`Now` or Dubai date/time), automatic speed note (`"60 a minute"`).
     - Right: Live audience count + 10 masked sample recipients + typed-count confirmation + **Send announcement**.
     - Below: Earlier announcements table with live progress bar and **Stop sending**.
5. **Sent log** (`/app/emails/log`):
   - Masked delivery log with plain-word status labels and exact-email search.

## 6. Backend Changes (`oms-backend`)

Minimal, targeted additions reusing existing tables:
1. **Named Brand styles endpoints (`MailHrController` / `MailHrService`):**
   - `GET /email/brands` — list all active `mail.tbl_Layout` rows with their latest published `branding_json`, `isDefault`, `usageCount`, and `logoAssetId`.
   - `GET /email/brands/:layoutId` — return single brand style (including `branding_json` and logo data/key for hydration).
   - `POST /email/brands` — create a new named `mail.tbl_Layout` + initial published `mail.tbl_Layout_Version` built cleanly from the form.
   - `PUT /email/brands/:layoutId` — save a new published layout version with strict hex validation (`/^#[0-9a-fA-F]{6}$/`), HTML-escaped `footerEn`/`footerAr`, contrast check (`>= 4.5`), and **actual `logoAssetId` rendering** (via `cid:` or inline reference).
   - `POST /email/brands/:layoutId/default` — mark a layout as default.
   - `PUT /email/templates/:code/brand` — update `mail.tbl_Template.layout_id` so the editor's `Look:` dropdown works (requires `EMAIL_MANAGE`).
2. **Fix `saveBrandLook` security & logo rendering:** Escape `footerEn`, `footerAr`, and validate `primaryColor` before generating layout HTML; remove unescaped interpolation.
3. **Fix N+1 and unbounded Map:**
   - Replace per-template language query loop in `MailTemplatesService.listTemplates` with one grouped query.
   - Cap/prune `lastAutosaveAt` Map entries older than 60 seconds in `MailHrService`.
4. **Lookup endpoints (if not already exposed to `EMAIL_MANAGE`):** Reuse existing vendor-group, org-unit, role, and user listing endpoints for searchable pickers (verify permissions during planning).
5. **Baseline update:** Run `pnpm run snapshot:api` and `pnpm run verify:structure`.

## 7. Builder Calls & Minor Decisions Made
- **Keep old URLs redirecting** (`/app/administration/email-wording/**`, `/app/administration/email-log`, removed `/app/platform/email/*` tabs) instead of hard 404s so existing bookmarks never break.
- **No database migration required** — `mail.tbl_Layout`, `mail.tbl_Layout_Version`, and `mail.tbl_Template.layout_id` already support multiple named layouts.
- **Brand style editor** will support setting the style name, logo, colour, header app-name toggle, and EN/AR footers; Platform Owner alone gets a collapsed `"Advanced HTML"` option.
- **Physical CSS cleanup** (`ms-`, `me-`, `ps-`, `pe-`, `text-start`) and `touch-action: none` + `min-h-11` targets will be applied across all redesigned `/app/emails/**` screens.

## 8. What's Left to the Builder
- Exact visual polish of the Brand styles card grid and email card grid inside RASIKH tokens.
- Whether `Brand style` editing opens on `/app/emails/brand/[id]` or in an inline drawer/modal (dedicated route `/app/emails/brand/[id]` is cleaner for deep-linking and mobile).
- Exact Playwright tests verifying: Arabic edit save + reload + publish, brand creation + switching `Look:` on an email + live preview update, searchable announcement picker, and zero overlapping sidebar items.
