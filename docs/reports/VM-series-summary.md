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

## 19 December · VMX build checks

**DEFERRED before step 1.** Admin sign-in returned 409 requiring permission to end an existing session. The unsigned directory and document list GETs both returned 401. The document probe used a synthetic identifier. This establishes protected routes only. No authenticated response or returned document schema was verified.

Compared the frontend vendors proxy and the backend VendorsController with VM0, VMB1 and VMB2. Both GET paths match under /api/v1. The previous 404s did not recur. No path rewrite was indicated. The project type check found no VMX diagnostics and 202 errors elsewhere.

Unsigned IB4 REPORT returned 404. No authenticated REPORT, DELETE, setup, fixtures, generated files, screenshots or teardown ran. All seven steps remain DEFERRED at this gate. No invitation or upload fallback was exercised.

Build review also found integration work for the next live run. The existing proof still uses separate logins and an invitation-first flow. It needs the disposable persona setup, marker-safe purge lifecycle, direct administrator setup, invitation fallback and runtime PDF generation. The change-password controller requires both current and new password fields. The frontend currently sends only the new field and depends on a policy endpoint absent from the auth controller. VMB1 returns accreditationStatus and isActive, while the UI expects accreditationText and active. Resolve these contract gaps before accepting a live run.

## 21 December · VMX live check & rerun gate

**DEFERRED before writes.** Live authenticated checks with the admin login (`confirmRevokeOldest: true`) against `http://localhost:4000/api/v1`:

| Check | HTTP | Finding |
| --- | ---: | --- |
| `GET /api/v1/vendors` | 200 | 20 items returned (`vendorId`, `code`, `name`, `accreditationStatus`, `accreditationReason`, `isActive`, `tradeLicenseExpiry`, `licenceSource`, `acceptedMandatory`, `totalMandatory`, `portalUsers`, `activeAdmins`, `departments`, `noAdmin`). |
| `GET /api/v1/vendors/:id/documents` | 200 | Authenticated read succeeded. |
| `GET /api/v1/auth/password-policy` | 404 | Route missing in backend `AuthCoreController` (contract gap confirmed). |
| `POST /api/v1/test-support/e2e/purge` (`REPORT`) | 200 | `Blocked: test data is linked to real data (see the grids)` (604 rows, 21 tables, 2 blocking links: `FK_Grade_Family_Family` 2, `FK_SrcFile_By` 133). |

- Backend `AuthCoreService.changePassword` (`auth-core.service.ts:457`) still requires `currentPassword` unconditionally; `lib/api/vendors.ts:76` sends only `{ newPassword }`.
- All 7 VMX end-to-end steps remain **DEFERRED** until the purge returns `Ready` and the contract gaps above are resolved. No `DELETE` ran, no synthetic PDFs or `ZZ_E2E` rows were created.
