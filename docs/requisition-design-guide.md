Who this is for
Ordinary working people, most over 50, who are not technical. The screens must feel calm, obvious and forgiving. If a choice is between "clever" and "clear", choose clear.

Look
Modern soft skeuomorphic: the screen looks like well-made physical things on a desk. Raised cards, pressed-in fields, buttons that press down, a toggle that looks like a switch. Natural, simple colours. Solid fills only. NO gradient backgrounds and no gradient text. Depth comes from soft shadows and a thin inner highlight.

Colours (CSS variables, scoped to a wrapper class .req-theme so the rest of the app is unchanged)
--paper            #F5F0E6   page background
--card             #FBF8F2   raised card surface
--card-border      #B9AE98
--inset            #EFE9DC   field background (pressed in)
--inset-border     #8F846F
--ink              #26231E   main text
--ink-soft         #5A5347   secondary text
--primary          #2F6B4F   forest green, main button, links, current step
--primary-press    #245640
--accent           #A84A22   clay, second emphasis (for example "Send back for changes")
--success-ink #1F5C31 on --success-tint #DCEBDD
--warning-ink #6B4400 on --warning-tint #F6E7C3
--danger-ink  #8A2A22 on --danger-tint  #F3D9D4
--info-ink    #27506D on --info-tint    #DCE7EF
--focus            #1B4DB3   focus ring colour (3px outline plus 2px offset)
All text pairs must keep at least 4.5:1 contrast; body text on paper or card is already above 12:1. Check every pair with a script and adjust a colour slightly if any pair fails. Field borders must be at least 3:1 against the field background.

Type
Use the font already in the app. Body 18px, line height 1.5. Field labels 18px bold. Helper text 16px, in --ink-soft. Page title 30px, section title 24px, card title 20px. Never smaller than 16px anywhere. Text must be able to scale to 200 percent without anything being cut off or overlapping.

Shape and depth
- Radius 12px on cards, 10px on fields and buttons.
- Raised card: 1px inner top highlight rgba(255,255,255,0.7), plus box-shadow 0 2px 4px rgba(60,45,20,0.10) and 0 8px 20px rgba(60,45,20,0.08), 1px --card-border.
- Inset field: --inset background, inset shadow 0 2px 3px rgba(60,45,20,0.15), 1.5px --inset-border. On focus: 3px --focus outline.
- Primary button: solid --primary, white bold 18px text, thin inner highlight on top, a 3px darker bottom edge (a "key" look). Pressed: moves down 2px, edge shrinks, colour --primary-press. Disabled: flat, paler, with the reason shown in words beside it.
- Secondary button: --card surface, --ink text, same key look in --card-border. Accent button uses --accent the same way.
- Switch: looks like a physical slider with a knob and a shadow, always with the words "Yes" or "No" beside it.
- Animations 150ms at most, none if the user prefers reduced motion.

Components (all text labels, never icon-only)
- Button: heights 52px minimum, padding 20px sides. Variants: primary, secondary, accent, quiet (text only, underlined).
- Field: label above the field, "(required)" written in words, helper text under the label when useful, error under the field with a warning icon and a friendly sentence. Never use a placeholder as the label.
- Select and search select: big rows (48px minimum), "Type to search" hint, selected value clearly shown.
- Number input for people: typeable, with large minus and plus buttons (56px).
- Money input: "AED" prefix inside the field, thousands separators added as you type.
- Date input: typed or picked, with the format shown ("Day Month Year, for example 01 Mar 2026") and a "Choose from calendar" button with a word label.
- Chip input for skills: chips 44px high with a "Remove" button that is a real 44px target and says "Remove Oracle HCM" to screen readers. An "Add a skill" box with an Add button and a list of suggestions.
- Card: raised surface with a number badge, a title and a one-line helper, as in the client's sample.
- Stepper: large numbered discs joined by a line. Current step is raised and green with "Step 2 of 3" written beside it. Done steps show a tick and the word "Done". Upcoming steps are plain. Clicking a done step goes back to it.
- Status badge: word + icon + colour, for example "Waiting for department approval" (warning), "Sent back for changes" (accent), "Declined" (danger), "Approved" (success), "Draft" (stone). Use the exact words from the glossary.
- Banner: persistent message with icon, in info, success, warning or danger.
- Dialog: large, the title is a question ("Send this request for approval?"), a plain explanation, and two big buttons. The safe choice is the default button and has focus.
- Toast: stays at least 10 seconds, has a Close button, and never carries the only copy of an important result.
- Big table: rows at least 56px high, text 18px, at most 6 columns visible at a time, extra detail in an expandable row. On narrow screens each row becomes a card.
- Sticky action bar at the bottom of long forms: Back, Save as draft, Next, and "Saved at 10:42" text. Buttons keep their position from screen to screen.
- Help box: "Need help with this section?" opens plain tips in sentences.
- Progress bar: a thick bar with the numbers written ("1 of 2 people done").

Behaviour
- Autosave every 30 seconds and when leaving a step. Always show when it was saved.
- Never time the user out. Never remove a message before it can be read.
- Confirm before delete, withdraw, decline or discard. Offer "Undo" for 10 seconds after deleting a line.
- On submit with errors: a summary banner at the top ("3 things need your attention") with a link to each, and move focus to the first one.
- Enter does not submit a form by accident.
- Everything works by keyboard, in a sensible order, with a clear visible focus.
- Use plain words. Short sentences. No abbreviations. No jargon. Numbers have separators, money says "AED 22,000 a month".
- Label every control. Tell screen readers about status and errors.
- Touch targets 48px or more, with space between them.
