# UI System Specification — Accessible Modern-Skeuomorphic

**Scope note:** this spec introduces a distinct visual language (Urbanist/Google Sans Flex, navy/cyan/indigo palette, skeuomorphic affordances, 50+ layman audience) that is different from RASIKH's editorial/serif identity built for DIEZ's internal staff-facing OMS. Treat this as the UI system for the **layman-facing surfaces** of the product unless you tell the implementing team otherwise — it is written so it can be adopted wholesale by a Claude Code session with no other context than this file and the prompts in `CLAUDE-CODE-PROMPTS-UI-SYSTEM-OVERHAUL.md`.

**Revision 2 (client feedback):** (1) buttons now have two sizes — `md` 36px (default) and `lg` 48px — replacing the single 48px floor; (2) the whole UI moves to **squared edges** (2–6px radii, no pills). Sections 4, 7 and 8 reflect this.

---

## 1. Why these rules exist

The audience is normal people, most 50+, using this without training. Every rule below optimizes for one thing: **can someone tell what to do, without being told?** That means large legible text, obvious pressable affordances (skeuomorphic, not flat), conventional colors (not designer-subtle), and no motion or gradient tricks that could be mistaken for noise, error, or decoration.

---

## 2. Typography

| Role | Font | Weight | Notes |
| :--- | :--- | :--- | :--- |
| Headings (h1–h3) | **Urbanist** (Google Font) | 600–700 only | Never used below h3. Never used for body or controls. |
| Body / UI / controls | **Google Sans Flex** (variable) | 400–600 | `font-variation-settings: 'ROND' 45, 'wdth' 100;` — rounded terminals read softer and friendlier for this audience than sharp ones |

### Type scale (deliberately large — do not shrink to fit more content)

| Token | Size / line-height | Use |
| :--- | :--- | :--- |
| `--text-h1` | 34px / 1.25 | Page titles only |
| `--text-h2` | 26px / 1.3 | Section headers |
| `--text-h3` | 22px / 1.35 | Card/widget titles |
| `--text-body` | **18px** / 1.6 | Default body text — not 14–16px |
| `--text-label` | 16px / 1.5 | Form labels, table headers |
| `--text-caption` | **15px** / 1.5 | Absolute floor. No text anywhere on this surface renders smaller than 15px. |

No micro-copy, no 11–13px "fine print." If a disclaimer is legally required, it is still 15px.

---

## 3. Color

### 3.1 Brand tokens (as given)

```css
--primary:        #262C50;  /* navy blue */
--secondary:       #4AB7B6;  /* cyan */
--accent:          #7474C1;  /* indigo */
```

### 3.2 Tonal scales (for hover/pressed/disabled — generated off the base, not invented)

```css
/* Primary (navy) */
--primary-dark:    #1A1E38;   /* pressed */
--primary-light:   #3B4370;   /* hover */
--primary-tint:    #E7E9F0;   /* subtle backgrounds, selected-row wash */

/* Secondary (cyan) */
--secondary-dark:  #3A9796;
--secondary-light: #6FC9C8;
--secondary-tint:  #E4F5F5;

/* Accent (indigo) */
--accent-dark:     #5D5DA3;
--accent-light:    #9292D1;
--accent-tint:     #ECECF8;
```

### 3.3 Neutrals (natural, not pure black/white — reduces glare for older eyes)

```css
--background:       #FAFAF8;  /* warm off-white page background */
--surface:           #FFFFFF;
--surface-2:         #F3F2EF;
--border:            #DDD9D2;
--text-primary:      #1A1F3D;  /* near-navy-black, not pure black */
--text-secondary:    #5B5F72;
--text-muted:        #8A8D99;
```

### 3.4 Semantic colors — deliberately ordinary, not sophisticated

This audience is better served by traffic-light-familiar colors than desaturated "designer" ones.

```css
--success: #2E7D32;   /* ordinary green */
--warning: #ED6C02;   /* ordinary amber */
--danger:  #C62828;   /* ordinary red */
--info:    #4AB7B6;   /* reuses secondary — no 4th hue needed */
```

**Never color alone.** Every semantic state also carries an icon or label text (✓ Approved, ! Needs attention, ✕ Rejected) — color reinforces, never carries, the meaning alone.

### 3.5 Hard limit

Exactly **3 brand hues** (navy, cyan, indigo) + **4 semantic hues** (green, amber, red, cyan-reused-as-info) + neutrals. No fifth accent color is ever introduced, by anyone, for any reason, without revising this spec first.

---

## 4. Modern-skeuomorphic component language

**The guiding test for every component:** *could someone who has never used this app tell, just by looking, that this is pressable — without hovering, without being told?*

### 4.0 Shape and size tokens (single source of truth)

Client direction: squared edges, not rounded. Radii stay small enough to read as "soft-cornered rectangle", never as a pill or a bubble.

```css
--radius-sm: 2px;        /* badges, tags, switch knob */
--radius-md: 4px;        /* buttons, inputs, selects, switch track */
--radius-lg: 6px;        /* cards, modals, popovers, menus */
--radius-full: 9999px;   /* avatars and status dots ONLY */

--button-height-md: 36px;  /* default */
--button-height-lg: 48px;  /* primary action of a page / form / dialog */
```

Nothing else in the UI may use a radius above 6px. Skeuomorphic depth now comes from shadow and the 1px top highlight, not from roundness.

### 4.1 Buttons

| Property | Value |
| :--- | :--- |
| Radius | `--radius-md` (4px). Squared edges — never a pill. |
| Default state | Raised: soft dual shadow `0 2px 4px rgba(38,44,80,0.12), 0 1px 2px rgba(38,44,80,0.08)`, 1px lighter top border (`rgba(255,255,255,0.4)` inset) |
| Pressed/active state | Inset shadow `inset 0 2px 4px rgba(38,44,80,0.18)`, no outer shadow — visually sinks in |
| Hover (pointer devices only) | Lighten background 4%, shadow unchanged |
| Size `lg` | **48px tall**, 18px label, 24px horizontal padding. Use for the single primary action of a page, form or dialog |
| Size `md` (default) | **36px tall**, 16px label, 16px horizontal padding. Use for everything else. No other heights exist |
| Touch hit area | Visible height stays 36px, but on touch devices (`@media (pointer: coarse)`) the clickable area extends to at least 44×44px via padding or an invisible `::before`. Keep at least 8px between adjacent `md` buttons so hit areas never overlap |
| Icon-only buttons | **Not permitted in primary flows.** Every primary action button carries a text label. Icon-only is reserved for secondary/tertiary utility actions (e.g. a table row's overflow menu), and even then gets a tooltip + `aria-label` |
| Primary button color | `--primary` background, white text |
| Secondary button | `--surface` background, `--primary` 1.5px border and text |
| Disabled | 40% opacity, no shadow, cursor not-allowed — never just a lighter color alone |

### 4.2 Cards

| Property | Value |
| :--- | :--- |
| Shadow | `0 2px 6px rgba(38,44,80,0.08), 0 1px 2px rgba(38,44,80,0.06)` |
| Top edge | Subtle 1px lighter inset border at the top only — reinforces "raised slab" |
| Radius | `--radius-lg` (6px) |
| Background | **Solid `--surface`. No gradients on background surfaces, full stop.** |
| Padding | 24px |

The no-gradient rule has exactly one narrow exception: the micro-treatment *inside* a button or card's own raised/pressed shadow (the 1px highlight edge above). That is a lighting cue, not a decorative gradient fill, and it never spans more than a few px.

### 4.3 Form inputs

| Property | Value |
| :--- | :--- |
| Label | **Always visible above the field.** Never placeholder-only — a placeholder disappears the instant someone starts typing, and this audience needs the label to stay |
| Field look | Recessed: `inset 0 1px 3px rgba(38,44,80,0.1)` on `--surface-2` background — visually contrasts with buttons' raised look, so the two affordances (push vs. type) read as different by shape alone |
| Height | **56px minimum** |
| Radius | `--radius-md` (4px) |
| Focus | 3px visible `--accent` ring, offset 2px — never rely on border-color change alone |
| Error state | Red border + icon + plain-language message below the field (never a code) |
| Font size | 18px (`--text-body`) inside the field — never smaller, so typed text is legible while typing |

### 4.4 Toggles / switches

Squared track (`--radius-md`) and squared knob (`--radius-sm`) — not a circle or pill. Raised track, recessed-looking knob with its own small shadow so it reads as a physical sliding object, not a flat color swap. Minimum 48×28px hit target even though the visual track is smaller — padding makes up the difference.

---

## 5. Interaction & motion

- **All states must be visible without hovering** — this audience may be on touch devices or unfamiliar with hover at all. Pressed/focus/selected states always have their own visible treatment.
- Motion: 150–250ms, one easing curve (`cubic-bezier(0.2, 0, 0, 1)`), used only for state transitions (press, open, dismiss) — never decorative looping motion.
- Full `prefers-reduced-motion` support: transitions collapse to instant or a 1-frame fade.
- **No auto-advancing carousels**, anywhere.
- **No auto-dismissing toasts under 8 seconds.** This audience reads slower; a toast that vanishes in 3 seconds is a toast they never got to read.
- **Destructive or irreversible actions require an explicit confirmation step** — a modal with a plain-language question and two clearly differently-styled buttons (e.g. "Cancel" secondary, "Delete" danger-colored), never a single click with an undo-toast as the only safety net.

---

## 6. Navigation & structure

- **Maximum two nav levels.** No nav tree deeper than section → subsection.
- A persistent, always-visible path back to home (logo or "Home" always in the top bar).
- Breadcrumbs on any flow longer than two steps.
- **Plain-language error messages.** "We couldn't save your request — please check your internet connection and try again" — never a raw error code or stack trace shown alone. A code may appear in small print *underneath* the plain message, for support purposes, but never replaces it.

---

## 7. Accessibility floor (non-negotiable minimums)

- **Contrast:** AAA (7:1) preferred for all body text; **never below AA (4.5:1)** anywhere, including on `--primary-tint`/`--secondary-tint`/`--accent-tint` backgrounds — these must be checked, not assumed, since light tonal tints are exactly where contrast silently fails.
- **Touch targets:** 44×44px minimum hit area everywhere (48×48px for `lg` buttons), not just buttons — includes checkboxes, radio buttons, table-row tap zones, close icons. A 36px `md` button meets this through its extended hit area (§4.1), not its visible height.
- **Color never carries meaning alone** (§3.4).
- **Full keyboard navigability**, visible focus ring everywhere (3px, `--accent`, 2px offset) — never `outline: none` without a replacement.
- Respects `prefers-reduced-motion`, `prefers-contrast`, and the system/browser text-size setting (no fixed-px containers that clip text when a user scales their browser font size up).

---

## 8. What this spec deliberately does NOT allow

A short list because every one of these has been asked for before on similar projects, and the implementing agent should refuse by citing this section rather than silently complying:

- Gradient-filled page or card backgrounds ("full stop" rule, §4.2)
- Icon-only primary action buttons
- Placeholder-only form fields with no visible label
- Toasts/snackbars that auto-dismiss in under 8 seconds
- A fifth brand/accent hue
- Pill-shaped or heavily rounded corners (anything above 6px) on buttons, cards, inputs, modals, badges or menus — client direction is squared edges. Only avatars and status dots may be circular
- Font sizes below the 15px floor, anywhere, for any reason (legal text included)
- Decorative looping animation (spinners for genuine loading states are fine; ambient motion is not)