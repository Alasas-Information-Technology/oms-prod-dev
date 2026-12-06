# Requisition approval workspace

An approver should be able to identify the request, understand its financial impact, and find their available decision without reading a duplicate brief. This applies to the requisition detail page reached from the approval queue. The requisition edit wizard and its Review step are outside scope.

## Approaches

The selected approach puts the request essentials and decision side by side wherever both columns fit. A brief-first, full-width layout would give the description more space, but would move the decision down the page. At narrow widths the selected approach naturally stacks the essentials, decision, and supporting sections in that order.

## Page structure

- Identify the request by role and requisition number. Show positions, selected route, funding type, requested amount, and current approval state using real request data and existing Requisition UI Kit conventions.
- Show the requester's reason once, using the stored description. Use labeled fields for relevant Brain answers and route facts. Show the generated brief as a fallback when the description is missing. Separate requested start timing from the route's estimated lead time. Label unavailable data explicitly.
- Put **Your decision** at the top right. Render only actions permitted by the current task and retain comment requirements, destructive-action confirmation, finance allocation inputs, permission checks, and conflict handling. Put any wide financial evidence in the main column. Avoid repeating the brief in the decision form.
- Replace the placeholder delivery pipeline with **Where this request stands**. Use real approval stages and outcomes, including parallel approvals, returned requests, and final decisions. Use delivery milestones only if authoritative data exists.
- Show a short **Recent activity** list, newest first, with actual timestamps and plain-language labels for major approval and budget events. Avoid synthetic dates, duplicated events, and audit jargon. Keep full records available through existing authorized surfaces.
- On actual submission, use one toast that updates from progress to success or failure. Cover approve, decline, send back, finance, withdrawal, and revision as applicable. Keep field errors inline. Report partial outcomes accurately.
- Fix the duplicate React sidebar key from the screenshot by using each navigation entry's stable identity. Preserve distinct links and permissions even when destinations match.

## Responsive behavior and verification

At 320–390 CSS px use one column, wrapped labels, full-width decision controls, and local scrolling only for tables that genuinely need it. Use two columns once both have usable widths. At ultrawide, center a bounded workspace with a readable brief line length and a bounded decision column. Verify at 320 × 568, 390 × 844, 768 × 1024, 1440 × 900, and 7680 × 2160 CSS px. Check keyboard order, light and dark contrast, and loading, success, and error feedback with test data. Keep changes compatible with the current approval work in the checkout.
