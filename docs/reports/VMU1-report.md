# VMU1 · Vendor directory and record

Added the permission-gated directory, creation form, record, history, edit and activity sheets. A conflict keeps edits open. The creation redirect selects Documents when VMU2 is installed. Updated navigation, page and API gates, IA hidden routes, vendor types, Playwright setup and the shared Axios client area. Reused ModuleTabs, Sheet, Button, Input and the internal users lookup. Found no remaining directory store or demo imports to remove. No files deleted.

| Check | Result |
| --- | --- |
| F-VM1 Chromium | DEFERRED, one skipped. Procurement and HR environment logins absent. Directory, suggested code, record, open work and history GETs returned 404. No test records created. |
| Scoped ESLint | Passed on initial scope. |
| tsc --noEmit | FAIL, 203 errors. Replaced the unsupported Playwright options call with fetch using OPTIONS. Remaining 202 diagnostics outside scope. |

The working frontend spec contains prompts. Used the backend copy of the December 18 spec. Response field names and pagination need confirmation. The write proof requires a DEV teardown path that accepts a run marker and removes its dependent rows in reverse order. Neither that facility nor a vendor DELETE is specified. The test refuses writes without it. The build log records the commit and final retry.
