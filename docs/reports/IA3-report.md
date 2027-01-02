# IA3 Request page as the hub

The request route uses live request, summary, approval and sourcing reads. RequestDetailPage shows the number, role, status and viewer action. Overview, Approvals, Vendors and CVs, and Activity follow the available data. The section links become a select on small screens. Earlier requests returning a list summary keep their ApprovalPanel. RequestSourcing preserves line selection, ranked CVs and vendor controls. Review CVs requires CVs and case permission.

RequestsList uses All, Mine and Needs my action with existing scope and status filters. The list and Wizard step 1 open RouteExplorer in a Sheet. Other reused components include NextActionButton, RequestVendorNames, Amount and the existing decision panel.

Removed the request demo fallback, document pack, amendment and clarification pages, candidate pipeline, interview planning and evaluation screens and demo clients, start page, mine launcher, mine list and routes page. Removed candidate menu and demo command results, including the obsolete command test for that result. Updated related links and next.config.ts. The shared candidate portal rail remains.

## Verification

| Check | Result |
| --- | --- |
| Old requests and candidates, including draft, panel, amendment and interview links | PASS for all 11 HTTP statuses and locations, including fragments |
| Requester and approver actions, anchors, 390 px select and owned CV evidence | DEFERRED. The API, persona logins and live request records were unavailable. Authenticated landing pages remain unverified. |
| Amendment panel | DEFERRED under §5.2 until real amendments exist. The old URL redirects to the record. |
| ESLint on 18 changed files, staged whitespace check | PASS with zero errors and zero warnings |
| Next route generation and TypeScript | Generation PASS. Project check FAIL with 202 errors, matching IA2. Changed files PASS with zero errors. |

Ran `npx playwright test e2e/request-hub.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` with one pass and one skip in 6.9 s. Ran `npx next typegen`, `npx tsc --noEmit`, changed-file compiler diagnostics including the excluded Playwright spec, `npx eslint <changed files>` and `git diff --cached --check`.

## Contract gaps and open question

Both IB1 GET probes (/home/needs-you and /navigation/resolve) returned ECONNREFUSED. No live response was available to compare. CandidateEvidencePage requests evidence directly and gates rescoring separately. The back-end selection controller declares SELECTION_VERIFY or SELECTION_DESIGN_MANAGE on GET /selection/candidates/:id/evidence before the request access check. Can an owning requester without either permission pass that guard under R10-6? No permissions changed.

## Differences

The current spec keeps Candidates, Award, Documents and the amendment panel hidden. Interview links retain #candidates for the future section. Next preserves the draft query on the edit redirect. The local Graphify graph supplied traversal because the hosted index was unavailable.

Find the containing commit with `git log -1 --format=%h -- docs/reports/IA3-report.md`.
