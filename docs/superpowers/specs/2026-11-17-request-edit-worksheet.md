# Request edit worksheet

**Product type** — Authenticated internal software. A requisition owner needs to resume a draft, check what it asks for, reconcile its costs, and get advice before choosing a route.

**Visual direction** — Use the existing application typefaces and semantic tokens. Put one flat, ruled worksheet on the app background. Give the request title and cost figures typographic weight. Use one accent for the current step, selected answers, links, and the primary action. Use existing status colors alongside explicit text and icons. The strongest visual change comes at Review, where the editable fields resolve into a brief and a cost ledger.

## Layout and interaction

- At 1024px and above, use a centered workspace up to 1200px wide, with 24px gutters and a 200px step index beside the form. Below 1024px use a single column with 16px gutters and an inline “Step 2 of 4” pattern. The desktop index and mobile progress line show orientation. Step navigation lives in the bottom toolbar at every width.
- Use “Edit request” as the page heading and display the requisition number when available. The current section has its own heading. Give completed, current, and locked steps distinct text or icon states and mark the current step programmatically.
- Keep the existing WizardToolbar at the bottom throughout all four steps. It owns the requisition code and copy action, draft switcher and refresh, autosave status, step navigation, discard, Back, and the context-sensitive primary action. Keep the existing availability rules. On compact screens use a two-row layout or a labeled “Draft actions” popover anchored to the toolbar for secondary controls. Keep the primary action visible. Use 44px minimum action targets. Keep bottom content and focus clear of the toolbar, including with an open phone keyboard. Keep destructive discard actions secondary and retain confirmation.
- Show progress and errors in place. On explicit step navigation move focus to the destination heading. Keep focus on the triggering control during background saves and updates. Use visible focus indicators and respect reduced motion. Surface the existing reason when Continue is unavailable.
- Use existing application tokens and dependencies.
- Preserve the create route presentation and all existing draft, catalog, budgeting, advice, and approval contracts.
- Test at 1440, 1024, 820, 768, 390, and 320 CSS pixels.

## Workflow

| Screen | Composition and behavior |
| --- | --- |
| The need | Begin with role search and the selected role. Label the request narrative, headcount, and preferred route. Place extraction suggestions beside their target or in the existing suggestion control, with an explicit Apply action. Keep the catalog's options and limits. |
| Work details | Keep the eight Brain questions in order. Use the selection treatments below and retain the linked question index. |
| Budget | Present grade and position allocation, funding and lines or justification, then cost basis. Use aligned AED values and keep requested, allocated, and remaining figures close to their controls. On narrow screens, reflow each budget row into labeled values with its inputs. Preserve server-derived figures, draft restoration, and current validation. |
| Review | Place the generated brief above a ruled list of answers and budget values. Label Edit links by section. Show blockers where users can act on them. Keep a single Get advice action. When editing from Review, retain the existing return behavior and refreshed brief. |
| Advice handoff | Keep the existing versioned Advice destination and route-selection workflow. Returning from changed advice should land in Review with the existing notice. Advice and downstream approval pages are outside the visual redesign. |

Use copy that names the task and the next action. Show the actual request and its inputs as the visual subject. Apply the Design Taste Frontend principles of aligned edges, restrained surfaces, legible controls, and responsive checks to this application screen. Marketing hero, effects, and viewport-height rules do not fit a task form.

## Brain selections

| Question | Treatment |
| --- | --- |
| Work type and situation | Use a ruled list with a radio, title, and existing description. Give these decisions room for explanation. |
| Level | Use a vertical ladder with labels and a selected marker on a shared line. Preserve catalog order. |
| Area and location | Use a compact option index with left-aligned labels. Mark Area optional. Keep the current choice clear and preserve the existing clear action where available. |
| Speed and duration | Use discrete stops on a horizontal track only when the catalog options have a clear order and their labels fit. Stack the stops vertically on narrow screens. Categorical options use the ruled list. |
| Hours | Use a segmented row for short labels that fit. Reflow to the ruled list for long labels or narrow widths. |

All treatments use the same single-select contract, visible legend, keyboard behavior, focus indicator, and selected radio state. The controls display real catalog labels and descriptions. Unavailable answers retain their existing state and explanation. Answering a question keeps focus in its group. Wizard navigation stays in the bottom toolbar.

## Recoverable states

Give draft and catalog loading the same header and a brief status. Keep load failure and retry in the worksheet. Show saving, saved, save failure, and version conflict using existing state. A validation failure or unavailable selection must identify the affected section. Keep empty catalog results and disabled choices understandable. Preserve dialog focus and return it when a discard confirmation closes.
