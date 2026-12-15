# KSCR UI series summary

KF1 through KF5 were implemented and committed in order. The frontend checkout lacked the two integration documents. The series used the OMS backend checkout’s copy of `KSCR-INTEGRATION-PROMPTS.md` and section 6.4 of `KSCR-INTEGRATION-SPEC.md`, alongside the frontend’s Vendor Portal rules and the KSCR Link block.

The UI uses the existing job-family and sourcing layouts. Criteria editing stays in the family sheet, candidates can switch between server-ranked and received order, and evidence has its own URL. Search and aggregate fairness have separate permission-gated navigation entries. The browser requests these features from OMS through its existing client and proxy.

The configured OMS host refused the connections during the task probes. All six Playwright IDs are **DEFERRED**, including the final 390 px and axe pass. Playwright discovered all six tests, changed-file lint passed, and the project type check showed 202 diagnostics outside the changed files. There are no runtime measurements or screenshots. No backend code, fixture database or real scoring records were changed.

Static inspection revealed differences between the frozen contract and the backend checkout for criteria, rankings, evidence and meaning search. See the individual reports. Endpoint acceptance and contract parity remain release blockers for those paths. The final runbook log lists the commit and test status for each task.

## 15 December retest

The configured OMS API responded with HTTP 401 for unauthenticated probes. Live F-K1 through F-K5 and F-KX remain **DEFERRED** because an isolated live fixture was unavailable. The prior connection refusal no longer applies.

All six browser tests passed in 24.1 seconds with a temporary synthetic API matching the written contract. Axe returned zero violations in the tested sections at 390 × 844. The run also verified that the fairness table scrolls with the keyboard. No backend code or live data was changed. See the [runbook log](RUNBOOK-10-DEC-KSCR-UI-log.md).
