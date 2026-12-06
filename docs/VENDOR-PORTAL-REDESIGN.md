# Vendor portal redesign: research, structure, design, review (26 Nov 2026)

Status: **agreed on 26 Nov 2026.** All open items 1 to 7 answered (section 9). Build spec: `VENDOR-PORTAL-SPEC.md`; SQL: `vendor-portal-01-phase-1.sql`; prompts: `VENDOR-PORTAL-PROMPTS.md`. Design canvas: "Vendor Portal Mobile" (https://claude.ai/artifact/8BGNzX84JcVCqofBenifYE), 9 phone screens.

Inputs:
- your notes of 26 Nov;
- the DIEZ brand and design rules (`globals.css`);
- diez.ae (English and Arabic, formal institutional tone);
- the five Smart Supplier screenshots (a pattern reference only; nothing of its brand is reused);
- the BRD v1.3 (steps 8 to 11 and the Vendor Contract);
- the sitemap and the SC0 audit: 13 vendor pages, all on demo data;
- the sourcing, WCR and employee documents specs.

---

## 1. Decisions

| # | Decision | Source |
| :--- | :--- | :--- |
| 1 | Mobile first; it must also work on a desktop browser | You |
| 2 | "Vendor requisitions" becomes **Tenders** | You |
| 3 | "Purchase orders" becomes **Awarded** (requisitions awarded) | You |
| 4 | **Invoices show status only.** No uploads. One invoice per month; then funds are released | You |
| 5 | **The document list is configurable by HR**, for company documents and for each person's documents | You |
| 6 | **Confirmed.** Invoice status comes from the WCR module: the month's accepted WCRs make "Work approved". The department confirms "Invoice approved" (BRD step 11). Finance marks "With Finance" and "Funds released". Oracle later | Confirmed 26 Nov |
| 7 | Vendors see amounts: the approved value and the amount released | Confirmed 26 Nov |
| 8 | Several users per vendor, with a vendor admin who adds and removes colleagues | Confirmed 26 Nov |
| 9 | **English and Arabic at launch**, with right-to-left layout in Arabic | You, 26 Nov |
| 10 | A responsive web portal that can be installed on the home screen; no native app now | Confirmed 26 Nov |

---

## 2. Who uses it (proto-personas, to check with 2 or 3 vendor coordinators)

| Persona | Job to be done | Where they are | What hurts today (likely) |
| :--- | :--- | :--- | :--- |
| **Vendor coordinator** (primary) | "When DIEZ sends a requirement, I want to send good CVs before the deadline, so we win placements" | On the phone between calls and interviews; sometimes a laptop | Missed deadlines, re-typing candidate details, no idea if a CV moved on |
| **Account manager** (vendor admin) | "I want my people placed, their documents valid and our invoices paid, so the account stays healthy" | Laptop and phone | Chasing documents and payment status by email |
| **Vendor finance** | "I want to know when money is coming" | Laptop | No visibility between invoice and payment |

**Lean research** (as for procurement):
- 3 interviews with vendor coordinators of 30 minutes each.
- One prototype test on the phone, with three tasks:
  1. "Send 2 CVs before the deadline."
  2. "Upload the missing document for a new joiner."
  3. "When will October be paid?"
- What to measure: time to the first CV sent; whether they find the invoice status without help.

---

## 3. Journey (coordinator, one placement)

| Stage | They need | Screen |
| :--- | :--- | :--- |
| A tender arrives | To know fast, and by when | Push or email, Home "Needs you", Tenders |
| Deciding | The brief, the deadline, the limit | Tender |
| Sending | A quick form, a duplicate warning, a count | Send a CV, Tender "Your CVs" |
| Waiting | Status per CV (phase 2: screening, interview) | Tender, later Awarded |
| Awarded | Who was picked, the start date, the LPO, documents to send | Awarded |
| Joining | Confirm the date, follow the documents | Awarded |
| Working | Documents stay valid, contract end coming | People |
| Paid | Monthly status until funds are released | Invoices |

---

## 4. Sitemap (old to new)

| New | Route | Replaces | Data source | Build phase |
| :--- | :--- | :--- | :--- | :--- |
| Home | `/vendor` | `/vendor` (dashboard) | All below | 1 |
| Tenders (list) | `/vendor/tenders` | `/vendor/requisitions` | Sourcing invitations (SC3, being built) | 1 |
| Tender | `/vendor/tenders/[id]` | `/vendor/requisitions/[id]` | Sourcing | 1 |
| Send a CV | `/vendor/tenders/[id]/cv` | `/vendor/submissions` (form) | Sourcing | 1 |
| My CVs | Inside Tender. All CVs at `/vendor/tenders/cvs` | `/vendor/submissions`, `/history` | Sourcing | 1 |
| Awarded (list and one person) | `/vendor/awarded`, `/vendor/awarded/[id]` | `/vendor/contracts`, `/vendor/onboarding` | Selection decision, LPO, onboarding (phase 2) | 2 |
| Person documents | Inside Awarded and People | `/vendor/onboarding/[id]/documents` | Employee documents module, HR-configured list | 2 |
| People | `/vendor/people`, `/vendor/people/[id]` | (new) | Employee assignment, documents | 2 |
| Invoices | `/vendor/invoices`, `/vendor/invoices/[id]` | (new) | WCR month plus invoice status | 2 (after WCR) |
| Account menu | Sheet from the avatar | `/vendor/profile`, `/vendor/documents`, `/vendor/support` | Vendor master, company documents, vendor users | 1 (profile, documents), 2 (users) |
| Rates, interviews | Not shown | `/vendor/rates`, `/vendor/submissions/[id]/interview` | Phase 2 | later |

Old routes redirect to the new ones. Nothing in the new portal shows demo data: a section whose data doesn't exist yet is hidden, not faked. The bottom bar shows only the tabs that are live, so phase 1 shows Home and Tenders.

---

## 5. HR-configurable documents (decision 5)

One settings screen for HR at `/app/settings/vendor-documents`, extending the existing Document Types settings rather than adding a second list.

| Field | Values |
| :--- | :--- |
| Document | Name in English (and in Arabic) |
| Applies to | Company / Person |
| For people | Onshore, offshore, or both (BRD step 8 lists them by deployment) |
| Required | Yes / no |
| Needs an expiry date | Yes / no |
| Remind before expiry | Days, for example 30 and 7 |
| Allowed files | PDF, JPG, PNG; largest size |
| Checked by HR | Yes / no. Yes means an upload waits as "Waiting for HR check" until HR accepts or rejects it, with a reason |
| Active | Yes / no. Retired types stay on old records |

The portal shows each person's list from these rules, with a status in words: Missing, Waiting for HR check, Accepted, Rejected (with the reason), or Expires in n days.

---

## 6. Design plan (frontend-design)

**Tokens.** The DIEZ tokens only:
- Teal `--primary` #4AB7B6.
- Navy `--secondary` #262C50.
- Surfaces #FFFFFF and #F4F4F4.
- Ink #1A1F3D, secondary text #5B5F72.
- Status pairs from `.req-theme`, because the plain `--warning` and `--danger` fail as text.
- Type: Urbanist for headings, Google Sans Flex for text, 16 px body on the phone.

**Contrast choices (measured):**

| Use | Pair | Ratio |
| :--- | :--- | :--- |
| Primary button | Navy text on teal | 5.6:1 |
| Links | Navy, underlined | — |
| Filled marks (CV squares, done dots) | Navy | — |
| Field borders | #8F8A80 on white | 3.4:1 |
| White text on teal (rejected) | — | 2.4:1, fails |
| `--border` for fields (rejected) | — | 1.4:1, fails |

**Layout.** One column at 390 px:
- A header with the company avatar (menu), the title, and the bell.
- A bottom bar with 5 tabs: icon plus word, the active one on a teal pill.
- Content as cards with 12 px radius and hairline borders.
- A sticky bottom action bar on detail screens.

At desktop width the same screens sit in a centred 720 px column, and the bottom bar becomes a left rail.

**The one memorable element: the money track.** A four-stop line on each invoice: Work approved, Invoice approved, With Finance, Funds released. Done stops are filled navy with a tick, the line fills as it goes, and a sentence says the date. The same track idea shows the Awarded "What happens next" steps. Everything else is quiet.

**Home answers "what do I do now".** "Needs you" cards come first, each with a time chip in words ("2 working days left", "Expires in 16 days") and one action. Then the latest payment, then open tenders.

**Avoided defaults:**
- No KPI tiles with big numbers.
- No gradients.
- No all-caps labels.
- No icon-only buttons except back and bell, which have labels for screen readers.

---

## 7. Design critique (design-critique)

**Overall.** The structure matches how a coordinator works: it is action first, the status words are plain, and money is visible without an upload anywhere. The biggest risk is Home getting crowded as phase 2 adds Awarded and People items.

| Finding | Severity | Change made or proposed |
| :--- | :--- | :--- |
| Three identical teal buttons in "Needs you" competed with each other and with the page | 🟡 | Made: the card actions are outlined. Teal is now kept for the single main action of a detail screen |
| A November invoice showed an amount before anyone approved it | 🔴 | Made: it reads "Not yet approved", and the amount appears once the department approves |
| The Send a CV screen showed both the empty drop zone and the chosen file; the error was at the bottom | 🟡 | Made: once a file is chosen, only the file card shows. The error is a summary at the top, linked to the field |
| Home could grow long in phase 2 | 🟡 | Proposed: "Needs you" shows at most 3 items, with "See all n"; the rows below are capped at 5 cards |
| The "Awarded" title on one person's screen is vague | 🟢 | Proposed: title it with the person's name, with "Awarded" in the back link |
| The DIEZ logo is a text stand-in | 🟢 | Use the official SVG in the build |

**What works.**
- Time is always a word plus a date, not only a colour.
- Every list card has one obvious next step.
- The invoice banner tells vendors they don't upload anything.
- The tender's CV squares match the internal collection board, so both sides read the same picture.

---

## 8. Accessibility review (WCAG 2.1 AA, on the drawn screens)

**Summary:** 6 findings: 1 major, 4 minor, 1 to verify in the build.

| # | Finding | Criterion | Severity | Fix |
| :--- | :--- | :--- | :--- | :--- |
| 1 | The brand token `--border` (#DDD9D2) used for field outlines is 1.4:1 | 1.4.11 | Major | New token `--field-border` (#8F8A80, 3.4:1) for inputs, selects and radios in the portal; keep `--border` for card dividers |
| 2 | Status chips must not rely on colour | 1.4.1 | Minor | Every chip has words (done in the drawings) |
| 3 | Progress tracks need a text equivalent | 1.3.1 | Minor | An ordered list, with "Done", "Now" or "Next" in text (done); the line itself is decorative |
| 4 | The CV squares are a picture | 1.1.1 | Minor | `role="img"` with "6 of 10 CVs sent", plus the visible sentence (done) |
| 5 | Bottom sheet and dialogs | 2.1.2, 2.4.3 | Minor | Trap focus, close on Escape, return focus to the avatar; the sheet has a heading |
| 6 | Right-to-left in Arabic | 1.3.2 | Verify | Use logical CSS (`margin-inline`, `inset-inline`); mirror chevrons, back arrows and the money track; numbers stay left-to-right; a 390 px RTL test in the build |

**Contrast check:**

| Element | Pair | Ratio | Pass |
| :--- | :--- | :--- | :--- |
| Body text | #1A1F3D on #FFFFFF | 15:1 | ✅ |
| Secondary text | #5B5F72 on #FFFFFF | 6.3:1 | ✅ |
| Muted text on page | #595D6B on #F4F4F4 | 6.0:1 | ✅ |
| Primary button | #262C50 on #4AB7B6 | 5.6:1 | ✅ |
| Teal tint, active tab | #262C50 on #E4F5F5 | 12:1 | ✅ |
| Warning chip | #6B4400 on #F6E7C3 | 7.0:1 | ✅ |
| Danger chip | #8A2A22 on #F3D9D4 | 6.4:1 | ✅ |
| Info chip | #27506D on #DCE7EF | 6.8:1 | ✅ |
| Success chip | #1F5C31 on #DCEBDD | 6.4:1 | ✅ |
| White on teal (not used) | #FFFFFF on #4AB7B6 | 2.4:1 | ❌ |

**Touch targets:** every control is 44 px or more; bottom-bar items are 56 px; main buttons are 48 px.

**Keyboard order:** header (menu, bell), content top to bottom, sticky action, bottom bar. Enter and Space activate; Escape closes sheets and dialogs.

**Still to test in the build:**
- VoiceOver and TalkBack on a real phone.
- 200% zoom.
- Arabic.

---

## 9. Answers (26 Nov 2026)

1. Invoice status as decision 6: yes.
2. Amounts shown to the vendor: yes.
3. Several users per vendor with a vendor admin: yes.
4. Arabic: **at launch** (changes the build: every vendor screen ships in both languages; see spec section 2).
5. Responsive web portal, installable: yes.
6. Logo: already in the `oms-prod-dev` source; reused.
7. Joining date: the vendor confirms or proposes; the line manager confirms the first day: yes.

## 10. Next

Written on 26 Nov: `VENDOR-PORTAL-SPEC.md` (phase 1 build spec, frozen API, tests), `vendor-portal-01-phase-1.sql` (document requirements, company documents, user preferences, Arabic decline labels) and `VENDOR-PORTAL-PROMPTS.md` (Antigravity VP0 to VP3, Codex VU1 to VU5; VU2 replaces sourcing SU2). The invoice status table is written with phase 2, once the WCR module is built.
