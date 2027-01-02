# VMU2 · Documents, accounts and departments

Added record tabs, on-behalf uploads, version links, review, invitation and direct account setup, user actions, department membership, first-login routing, expiry copy, accreditation and mandatory requirement preview. Reused the review page as Review, extracted the portal multipart builder, and reused the group client, Sheet, ModuleTabs, Button and Input. Removed the Administration creation dialog and added record links. No files deleted.

| Check | Result |
| --- | --- |
| F-VM2 Chromium | DEFERRED, one skipped. Procurement login unavailable. No vendor created. Mobile, axe, review, last administrator and first login remain unverified. |
| Scoped ESLint | PASS after two Axios type fixes. One existing image warning. |
| tsc --noEmit | FAIL, 202 outside scope. No changed-file errors. |

Document/user GETs, requirement impact, policy and change-password GET probes returned 404. Group and company routes returned 401. The existing review client uses the vendor-documents mapping. No backend code changed. Confirm the assumed policy rules, change-password POST and refresh, user flags, localized status fields, and new requirement impact identifier with VMB2. The preview blocks saving on service failure. History transactions require backend verification. See the frontend build log for the commit and final rerun.
