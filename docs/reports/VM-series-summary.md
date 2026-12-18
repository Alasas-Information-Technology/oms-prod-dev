# Vendor master · VMX proof and series summary

[VMU1](VMU1-report.md) 49a72f9 added the directory and editable record. [VMU2](VMU2-report.md) f0d2d42 added document review, accounts, departments, portal and settings changes. Both live checks remain DEFERRED after one retry. See [the build log](BUILD-18-DEC-frontend.md) for all hashes.

VMX adds one Chromium scenario in vendor-master-proof.spec.ts. It reuses the vendor setup, creation, account and review helpers. It checks real HTTP results and prepares masked capture at 390 and 1440 px for steps 1, 2, 4 and 7. No files removed.

| Step | Final result | Reason |
| --- | --- | --- |
| 1. Create and invite | DEFERRED | Directory returned 404. Procurement and reversible fixtures unavailable. |
| 2. Activate accounts | DEFERRED | No new vendor, invitation sink or temporary login. |
| 3. Upload | DEFERRED | No colleague session or disposable documents. |
| 4. Review and accredit | DEFERRED | Vendor documents GET returned 404. |
| 5. Department group | DEFERRED | No department head login or vendor. |
| 6. Submit and approve | DEFERRED | Section head and approver logins unavailable. |
| 7. Send CV | DEFERRED | No approved request, tender or vendor session. |

Ran the single Chromium file twice including the final retry, one worker, no retries or trace, line reporter. Both runs skipped before writes. No screenshots were produced. Teardown ran twice and found no pending fixture. Zero users or vendors created or removed. Real deletion remains unproven.

The proof assumes a same-origin DEV mail sink and a marker-scoped reverse cleanup service. It registers the run marker before vendor creation and retries interrupted cleanup during global teardown. The backend has no confirmed implementation of that contract. Also required are synthetic documents, CV fields, request inputs, department selection and separate environment logins. No backend changes were made.

Scoped ESLint passed. Project tsc --noEmit failed with 202 diagnostics, all outside this series' changed files. The final screenshot allowlist was linted separately.
