# Employee Detail Page Audit (DV0)

> **Audit Date:** 31 October 2026  
> **Status:** Discovery Complete (Read-Only)  
> **Target Spec:** `docs/EMPLOYEE-DETAIL-REDESIGN.md`  
> **Repositories Audited:** `oms-prod-dev` (Next.js 16 Presentation & BFF) · `oms-backend` (NestJS 11 Authoritative API & DB)

---

## 1. Current Page Architecture (`/app/employees/[id]`)

### 1.1 Route Files & Layout
- **Route File:** `oms-prod-dev/app/app/employees/[employeeId]/page.tsx` (Lines 1–17).  
  Receives dynamic `params.employeeId` and mounts `<EmployeeProfile id={employeeId} />`.
- **Layout Shell:** `oms-prod-dev/app/app/layout.tsx` (Lines 1–46).  
  Wraps the entire internal portal in:
  - `<SidebarProvider>` (`components/ui/sidebar.tsx:167`)
  - `<PageBarProvider>` (`components/ui/layouts/page-bar-context.tsx:39`)
  - `<InternalSidebar>` (`components/ui/layouts/InternalSidebar.tsx:32`)
  - `<AppSurfaceInset>` (`components/ui/layouts/AppSurfaceInset.tsx:7`)
  - `<InternalHeader>` (`components/ui/layouts/InternalHeader.tsx:28`): Sticky 56px global app bar containing breadcrumbs, search, notification alerts, user menu, and the `#page-bar-actions-slot` container (line 70).
  - `#main-content`: Single scroll-locked container (`overflow-y-auto overflow-x-hidden`).

### 1.2 Components Mounted on the Route
1. **`EmployeeProfile`** (`oms-prod-dev/components/oms/employees/EmployeeProfile.tsx`, 2,169 lines):  
   Root component handling profile fetch, tab selection (`overview`, `personal`, `career`, `family`, `documents`, `benefits`, `assignment`, `activity`, `history`), card generation, inline modal editing (`CardDialog`), and top bar action injection.
2. **`EmployeeProfileCard`** (`oms-prod-dev/components/oms/employees/EmployeeProfileCard.tsx`, 484 lines):  
   The 248px vertical rail rendered on lines 2052–2055. Displays the `(17%) |||| |||||||||||||||||| 3/18` tick bar, navigation buttons with state icons, and the static contact card.
3. **`EmployeeHistoryTab`** (`oms-prod-dev/components/oms/employees/history/EmployeeHistoryTab.tsx`, 748 lines):  
   Mounted on lines 2056–2075 when `activeTab === "history"`. Handles version timeline, diff comparison, rollback preview/execution, state hash verification, archive, and reinstate.
4. **`PageBarActions` & `PageBarBreadcrumbs`** (`oms-prod-dev/components/ui/layouts/page-bar-context.tsx`, Lines 128–162):  
   Injected inside `EmployeeProfile.tsx` (lines 1899–1937) to portal controls into the global header bar.
5. **UI Primitives:**  
   `Dialog` (`components/ui/dialog.tsx`), `AlertDialog` (`components/ui/alert-dialog.tsx`), `Alert` (`components/ui/alert.tsx`), `Avatar` (`components/ui/avatar.tsx`), `Badge` (`components/ui/badge.tsx`), `Button` (`components/ui/button.tsx`), `Card` (`components/ui/card.tsx`), `Skeleton` (`components/ui/skeleton.tsx`), `StatusBadge` (`components/shared/StatusBadge.tsx`).

### 1.3 Hooks Used
- **In `EmployeeProfile.tsx`:**
  - `useState`: `profile` (line 1683), `loading` (1686), `error` (1687), `activeTab` (1689), `selectedCardId` (1692), `lookups` (1695), `reloadKey` (1698), `savedNotice` (1699), plus inline dialog states: `fieldDrafts` (1049), `listDrafts` (1052), `saving` (1054), `editing` (1055), `saveError` (1056), `discardAction` (1057).
  - `useRef`: `contentRef` (line 1701).
  - `useEffect`: Profile loading triggered on `[id, reloadKey]` (lines 1703–1739); Lookups loading on mount (lines 1741–1755); CardDialog dirty state check (line 1072).
  - `useCallback`: `changeTab` (lines 1830–1836).
  - `useMemo`: Breadcrumb definition (lines 1769–1785), cards construction via `buildCards()` (lines 1787–1794), section status map (lines 1796–1818).
- **In `EmployeeProfileCard.tsx`:**
  - `useMemo`: Navigation item statuses (`byId` map, lines 197–237).
  - `useRef`: `navRefs` (line 305).
- **In `EmployeeHistoryTab.tsx`:**
  - `usePermission`: line 89 (`const { can } = usePermission()`).
  - `useState`, `useCallback`, `useEffect`: lines 99–234 for history versions, diff, verification, rollback, archive, and reinstate.

### 1.4 Network Requests Made by `/app/employees/[id]`
On initial page load:
1. `GET /api/workforce/employees/:id` (via `getEmployeeProfile(id)` in `oms-prod-dev/lib/api/employees.ts:497–503`, called in `EmployeeProfile.tsx:1711`).
2. `GET /api/workforce/employees/lookups` (via `getEmployeeLookups()` in `oms-prod-dev/lib/api/employees.ts:489–493`, called in `EmployeeProfile.tsx:1744`).

Conditional / Interactive requests:
3. If an inline card edit is submitted: `PUT /api/workforce/employees/:id` (via `updateOmsEmployee()` in `lib/api/employees.ts:529–573`), followed by refetch `GET /api/workforce/employees/:id`.
4. When switching to the **History** tab (`activeTab === "history"`):
   - `GET /api/workforce/employees/:id/versions?page=1&pageSize=50` (`lib/api/employees.ts:589`)
   - `GET /api/workforce/employees/:id/history/:section` (`lib/api/employees.ts:712`, default section `'personal'`)
   - On version diff compare: `GET /api/workforce/employees/:id/versions/:version/diff?against=:againstVersion` (`lib/api/employees.ts:643`)
   - On state hash verify: `GET /api/workforce/employees/:id/versions/:version/verify` (`lib/api/employees.ts:682`)
   - On rollback preview: `POST /api/workforce/employees/:id/rollback/preview` (`lib/api/employees.ts:748`)
   - On rollback confirm: `POST /api/workforce/employees/:id/rollback` (`lib/api/employees.ts:732`)
   - On reinstate: `POST /api/workforce/employees/:id/reinstate` (`lib/api/employees.ts:784`)
   - On archive: `DELETE /api/workforce/employees/:id` (`lib/api/employees.ts:770`)

### 1.5 App Bar Actions (Active badge, "v4" chip, Edit employee button)
- **Mechanism:** In `EmployeeProfile.tsx` (lines 1902–1937), `<PageBarActions>` renders inside the page body.
- `PageBarActions` (`oms-prod-dev/components/ui/layouts/page-bar-context.tsx:128–144`) detects the DOM element `<div id="page-bar-actions-slot">` located in `InternalHeader.tsx:70`.
- It executes `ReactDOM.createPortal(children, targetElement)` (line 141), mounting:
  - `<StatusBadge status={statusTone.status} label={statusTone.label} size="sm" />` (Active badge, lines 1905–1909)
  - `<Badge tone="neutral">v{versionLabel}</Badge>` ("v4" chip, lines 1914–1920)
  - `<Button asChild><Link href="/app/employees/:id/edit">Edit employee</Link></Button>` (lines 1931–1936)
  directly into the global top navigation bar.

### 1.6 What "v4" Means Today
- **Source:** In `EmployeeProfile.tsx` (lines 1880–1886):
  ```typescript
  const versionLabel = profile
    ? String(
        profile.version ??
          (profile.employee as Record<string, unknown>).currentVersionNo ??
          1
      )
    : "";
  ```
- **Backend Data Origin:** In `oms-backend/src/modules/employees/profile/employee-profile.repository.ts` (lines 220, 268) and `profile.mapper.ts` (lines 573–585):
  It queries the column `e.current_version_no` on the physical table `oms.employees` (created in migration `employee-temporal-versioning.sql:29`).
- **Meaning:** "v4" is **not computed or synthetic**—it represents the actual integer version from the database column `oms.employees.current_version_no`, incremented by each committed mutation in the temporal history system.

### 1.7 What Activity and History Tabs Show Now & Their Sources
- **Activity Tab:**
  - File: `EmployeeProfile.tsx` (lines 110–111, 360–363, 625–632).
  - Displays: A static card with `ACTIVITY_MESSAGE`:  
    `"The Employee audit activity feed is not connected yet. No demo activity is shown."`
  - Source: **No data source.** It is a hardcoded mock placeholder.
- **History Tab:**
  - File: `EmployeeProfile.tsx` (lines 2056–2075) mounting `EmployeeHistoryTab.tsx`.
  - Displays: Real temporal version history: version timeline with actors and state hashes, per-section before/after diffs, version verification against SHA-256 state hash, rollback preview and execution modal, archive, and reinstate.
  - Source: Real backend endpoints `GET /api/workforce/employees/:id/versions`, `GET /api/workforce/employees/:id/history/:section`, and `GET /api/workforce/employees/:id/versions/:n/diff` powered by `oms-backend/src/modules/employees/history/history.repository.ts` querying temporal audit tables (`tbl_Employee_*_History` and `tbl_Employee_Version`).

---

## 2. Completeness & Progress Engine

### 2.1 Where 17%, 3/18 and "20 details still outstanding" Come From
- In `EmployeeProfileCard.tsx` (lines 239–254, 316–341):
  ```typescript
  const reviewable = sections.filter(section => !section.restricted); // 18 sections
  const completed = reviewable.filter(section => section.complete).length; // 3 sections
  const outstanding = reviewable.reduce((total, section) => total + (section.missing?.length ?? 0), 0); // 20 missing field keys
  const percent = reviewable.length ? Math.round((completed / reviewable.length) * 100) : 0; // 3 / 18 = 16.666% -> 17%
  ```
- **17%:** `Math.round((3 / 18) * 100) = 17%`. Rendered with `TickBar` (`EmployeeProfileCard.tsx:107–135`) which renders 20 discrete vertical tick `<span>` elements (`|||| ||||||||||||||||||`).
- **3/18:** 3 completed non-restricted sections out of 18 reviewable sections (`completed / reviewable.length`).
- **"20 details still outstanding":** `outstanding` is the raw sum of all field keys present in the `missing` string arrays across all 18 sections (`EmployeeProfileCard.tsx:247–250`).

### 2.2 The 18 Sections and Their Tab Mappings
The 18 canonical sections are defined in `oms-backend/src/modules/employees/employees.types.ts:2–21` (`EMPLOYEE_SECTIONS`) and mapped to frontend tabs in `EmployeeProfileCard.tsx:58–71` (`PROFILE_TAB_SECTIONS`):

| # | Section ID (`EMPLOYEE_SECTIONS`) | Mapped Profile Tab (`PROFILE_TAB_SECTIONS`) | Backend Completion Validator (`completion.ts`) |
|---|----------------------------------|---------------------------------------------|------------------------------------------------|
| 1 | `overview` | `overview` | Checks `employeeId`, `firstName`, `lastName`, `offerLetter`, `dateOfJoin` (lines 54–63) |
| 2 | `personal` | `personal` | Checks `nationality`, `gender`, `dateOfBirth` (lines 66–75) |
| 3 | `contact` | `personal` | Checks `present_address`, `present_country`, `present_city`, `present_mobile`, `emergencyContacts` (lines 77–100) |
| 4 | `languages` | `personal` | Checks at least 1 language in `lists.languages` (lines 142–146) |
| 5 | `additional` | `personal` | Checks `maritalStatus` (lines 127–134) |
| 6 | `qualification` | `career` | Checks at least 1 qualification in `lists.qualification` (lines 102–106) |
| 7 | `experience` | `career` | Checks at least 1 entry in `lists.experience` (lines 108–112) |
| 8 | `skills` | `career` | Checks at least 1 skill in `lists.skills` (lines 114–118) |
| 9 | `awards` | `career` | Checks `reviewed` contains `'awards'` (lines 120–125) |
| 10 | `disciplinary` | `career` | Checks `reviewed` contains `'disciplinary'` (lines 136–140) |
| 11 | `family` | `family` | Checks at least 1 member in `lists.family` (lines 148–152) |
| 12 | `sponsorship` | `family` | Checks `reviewed` contains `'sponsorship'` (lines 154–158) |
| 13 | `documents` | `documents` | Checks at least 1 document in `documents` (lines 160–163) |
| 14 | `benefits` | `benefits` | Checks at least 1 benefit in `lists.benefits` (lines 148–152) |
| 15 | `tenancy` | `benefits` | Checks `reviewed` contains `'tenancy'` (lines 154–158) |
| 16 | `assign` | `assignment` | Checks `department`, `position`, `reportingManager` (lines 102–106) |
| 17 | `approval` | `assignment` | Checks `reviewed` contains `'approval'` (lines 120–125) |
| 18 | `religiousLeave` | **UNMAPPED** | Checks `reviewed` contains `'religiousLeave'` (lines 154–158). Exists in backend `EMPLOYEE_SECTIONS`, but omitted from `PROFILE_TAB_SECTIONS`. |

### 2.3 How "Details" Are Counted
On the backend in `oms-backend/src/modules/employees/domain/completion.ts` (lines 49–164):
- For single-record sections, each empty required field key is appended to `missing` array (`missingFields(fields, keys)`).
- For list-based sections, if the array is empty, the list name itself is appended (e.g. `'emergencyContacts'`, `'languages'`).
- For reviewable sections, if unreviewed, the section marker is appended (e.g. `'awards'`, `'tenancy'`).
On the frontend (`EmployeeProfileCard.tsx:247–250`):
- `outstanding` calculates `total + (section.missing?.length ?? 0)`.

### 2.4 UX1 Progress Engine (`lib/employees/form/...`) & Payload Compatibility
- **Does it exist?** **Yes.** Located at `oms-prod-dev/lib/employees/form/progress-engine.ts` (1,059 lines).
  Exports `completeness(data, ui)` (lines 971–1059), `sectionStatus(section, data, ui)` (lines 201–800), and `requiredToCreate(data)` (lines 100–160).
- **Can it take a full profile payload as input?**  
  **No, not directly without an adapter.**
  - `progress-engine.ts` strictly takes `EmployeeFormData` (`{ employee: EmployeeRecord, extras: HrmsExtras, documents?: SessionDocument[] }` per `lib/employees/form/types.ts:86–90`).
  - The API endpoint returns `EmployeeProfile` (`{ employee: EmployeeOverview, extras: { fields, lists, reviewed }, sections, documents, version, archivedOn }` per `lib/api/employees.ts:86–126`).
  - An adapter function `profileToFormData(profile: EmployeeProfile): EmployeeFormData` (mirroring the mapper in `EmployeeForm.tsx:310–370`) is required to bridge the backend profile payload into the UX1 engine.

---

## 3. Profile Endpoint (`GET /workforce/employees/:id`)

- **Controller:** `oms-backend/src/modules/employees/directory/employee-read.controller.ts:233–259`.
- **Service:** `oms-backend/src/modules/employees/directory/employee-read.service.ts:348–388`.
- **Repository:** `oms-backend/src/modules/employees/profile/employee-profile.repository.ts:214–418`.
- **Mapper:** `oms-backend/src/modules/employees/profile/profile.mapper.ts:432–605`.

### 3.1 Response Shape
Returns `EmployeeReadProfile`:
```typescript
{
  employee: EmployeeOverview;     // id, employeeId, firstName, middleName, lastName, fullName, dateOfJoin, status, companyName, etc.
  extras: {
    fields: Record<string, unknown>; // position, department, businessUnit, location, mobile, workEmail, nationality, gender, etc.
    lists: Record<string, EmployeeListRow[]>; // emergencyContacts, languages, qualification, experience, skills, family, etc.
    reviewed: string[];           // array of acknowledged section keys
  };
  sections: EmployeeSectionStatus[]; // [{ id: "personal", complete: true, status: "APPROVED", missing: [] }, ...]
  documents: Array<{              // id, itemKey, fileItemKey, documentType, documentNumber (masked), expiryDate, expiryState
    id: string;
    documentType: string;
    documentNumber?: string;
    expiryDate: string | null;
    expiryState: DocumentExpiryState;
  }>;
  version?: number | string;      // integer current_version_no from oms.employees
  archivedOn?: string | null;     // ISO timestamp if archived, else null
}
```

### 3.2 Masking
- **Sensitive Fields:** In `employee-read.service.ts` (lines 225–248):  
  If the viewer lacks `EMPLOYEE_PERMISSIONS.SENSITIVE_VIEW`:
  - `personal.religion = null`
  - `additional.date_of_death = null`
  - `religiousLeave = undefined`
  - `lists.disciplinary = []`
- **Document Numbers:** In `profile.mapper.ts` (lines 548–552):  
  If `!canViewSensitive`, document numbers are masked via `maskDocumentNumber()` (`domain/mask.ts:4`), displaying only the last 4 characters (e.g. `***1234`).

### 3.3 Permission Checks
1. **Controller Guard:** `EmployeeDirectoryGuard` (`oms-backend/src/modules/employees/auth/employee-directory.guard.ts:22`) validates JWT authentication and populates `request[VERIFIED_EMPLOYEE_ACTOR]`.
2. **Read Permission:** `requireView(actor)` (`employee-read.service.ts:127–154`) verifies `EMPLOYEE_PERMISSIONS.VIEW`. Unless `EMPLOYEE_PERMISSIONS.VIEW_ALL` is held, access is strictly scoped to the employee's assigned organization units or their own employee record via `employeeVisibilityCte`.
3. **Archived Enforcement:** If `profile.archivedOn` is set, viewer must have `EMPLOYEE_PERMISSIONS.HISTORY_VIEW` (`employee-read.service.ts:384–388`), otherwise throws `NotFoundException`.
4. **Temporal History Enforcement:** If `asOfVersion` or `asOfDate` is specified, `requireHistoryView(actor)` is triggered (`employee-read.service.ts:360–364`), which requires `EMPLOYEE_PERMISSIONS.HISTORY_VIEW`, otherwise throws `ForbiddenException`.

### 3.4 Support for `asOfVersion`
- **Supported:** **Yes.** Controller accepts `@Query("asOfVersion") asOfVersion?: string` (`employee-read.controller.ts:241`).
- When provided, it parses integer `versionNo` and executes `EmployeeProfileRepository.readProfileAsOfVersion` (`employee-profile.repository.ts:400–418`), which queries temporal table snapshots up to version $N$, computes canonical profile state as of that version, and sets `current_version_no = versionNo`.

---

## 4. Organization Hierarchy & Org Chart

### 4.1 Queries & Services
- **Unit Path:**  
  - Service: `EmployeeReadService.getOrgContext(id, actor, orgUnitId)` (`employee-read.service.ts:418–428`).
  - Repository: `EmployeeProfileRepository.getOrgContext` (`employee-profile.repository.ts:586–750`).
  - Query: Recursive CTE `Ancestors` starting at `@0 = orgUnitId` traversing `masters.tbl_Org_Unit` parents (`parent_id = child.org_unit_id`) ordered by `depth DESC` (lines 681–713).
- **Department Head:**  
  - Repository: `EmployeeProfileRepository.getOrgContext` (`employee-profile.repository.ts:722–738`).
  - Query: `SELECT TOP 1 user_id FROM masters.tbl_Org_Unit_Manager WHERE org_unit_id = @0 AND is_primary = 1 AND is_active = 1 AND effective_from <= SYSUTCDATETIME() AND (effective_to IS NULL OR effective_to >= SYSUTCDATETIME())` returning `primaryManagerUserId`.
- **Reporting Manager:**  
  - Repository: `EmployeeProfileRepository.readChild("assignment", root.employee_id)` (`employee-profile.repository.ts:539–575`).
  - Query: Joins `tbl_Employee_Assignment` returning `reporting_manager_employee_id` and `reporting_manager_name`.
- **Peers and Direct Reports:**  
  - **NOT FOUND** in `oms-backend`. There are currently no queries or services returning peers (active employees sharing the same reporting manager) or direct reports (active employees whose reporting manager is this employee). Needs to be built in DV2.

### 4.2 Org-Chart Components & Libraries in Repo
- **Installed Libraries:**  
  - `d3-hierarchy` (`^3.1.2`) in `oms-prod-dev/package.json:57`
  - `@types/d3-hierarchy` (`^3.1.7`) in `oms-prod-dev/package.json:96`
- **Tree Layout Engine:**  
  `oms-prod-dev/lib/org-chart/tree-layout.ts` (lines 1–254) uses `d3-hierarchy` `tree()` and `hierarchy()` to compute tree bounds, node layout coordinates ($x, y$), and connector paths.
- **Components:**  
  - `oms-prod-dev/components/organization/OrgChartCanvas.tsx` (38,313 bytes)
  - `oms-prod-dev/components/organization/chart/OrgChartNode.tsx` (3,802 bytes)
  - `oms-prod-dev/components/organization/OrgTree.tsx` (33,420 bytes)
  - `oms-prod-dev/components/organization/UnitPath.tsx` (3,901 bytes)

### 4.3 Directory Search Endpoint
- **Endpoint:** `GET /api/v1/workforce/employees`
- **Controller:** `oms-backend/src/modules/employees/directory/employees.controller.ts:95–127`.
- **Service:** `oms-backend/src/modules/employees/directory/employees.service.ts:179–249` (`findDirectory`).
- **Query Parameters:** `QueryEmployeesDto` (`page`, `pageSize`, `search`, `status`, `jobTitle`, `department`, `orgUnitId`, `sortBy`, `sortOrder`).
- **Permission Scope:** Guarded by `JwtAuthGuard` and `EmployeeDirectoryGuard`. Requires `EMPLOYEE_PERMISSIONS.VIEW`. Users lacking `VIEW_ALL` are filtered by `employeeVisibilityCte` to their permitted org scopes. Pure system admins (`isPureSystemAdmin`) are forbidden (line 189).
- **Response Shape:** `EmployeeDirectoryResponse`:
  ```typescript
  {
    items: EmployeeDirectoryItem[]; // id, employeeId, fullName, dateOfJoin, status, designation, department, businessUnit, email, phone, outsourced
    pagination: { page: number; pageSize: number; total: number; totalPages: number };
  }
  ```

---

## 5. Universal Approval Engine

### 5.1 Exported Services
Defined in `oms-backend/src/modules/approval/approval.module.ts:102–113`:
- `ApprovalEngineService` (`engine/approval-engine.service.ts`): Core workflow orchestrator (`submit`, `preview`, `decide`, `resubmit`, `withdraw`, `cancel`, `reassign`).
- `ApprovalViewService` (`hub/hub.service.ts`): Hub and task feed read models.
- `ApprovalSettingsService` (`design/design.service.ts`): Process designer, version publishing, lock checks.
- `ApprovalAdapterRegistry` (`adapters/index.ts`): Registry where modules register domain subject adapters.
- `ResolverRegistry` (`resolvers/index.ts`): Approver resolution strategies (Org Head, Direct Manager, Role, User).
- `InboxRepository` & `HubRepository` (`hub/inbox.repository.ts`, `hub/hub.repository.ts`).
- `ApprovalSlaService` (`engine/sla.service.ts`).
- `OutboxDispatcher` (`engine/outbox.dispatcher.ts`).
- `InAppNotificationSubscriber` (`subscribers/in-app-notification.subscriber.ts`).

### 5.2 Describing Routes for `LEAVE_REQUEST` Without Creating a Request
- **Can it be described today?** **No.**
- The engine has no read-only `describeSteps()` method that outputs natural-language steps without evaluating dynamic request conditions.
- **`engine.preview` Context Requirements:**  
  `ApprovalEngineService.preview(dto: PreviewInput)` (`approval-engine.service.ts:44–50, 122–155`) requires:
  - `subjectType: string`
  - `orgUnitId: string`
  - `context: Record<string, any>` (e.g. `requestedDays`, `hrApprovalRequired`, `exceedsBalance`, `isRetroactive`)
  - Optional: `requesterUserId?: string`, `today?: string`.
  Because `preview` actively evaluates conditions against `context` and filters out skipped steps, passing an empty context fails or produces an incomplete route. It does not provide step condition rules in human words.

### 5.3 Is `LEAVE_STANDARD` Seeded?
- **No.** "Not found". Process `LEAVE_STANDARD` is not seeded anywhere in `oms-backend` or `oms-tables`.
- The only process seeded in migrations is `REQ_LINE_STANDARD` (`oms-backend/db/migrations/seed-process-req-line-standard.sql:34`).

### 5.4 Which Processes Are Bound to Employee-Related Subjects?
- **None.**  
- The only seeded subject types in `approval.tbl_Subject_Types` are `REQUISITION`, `REQUISITION_LINE`, and `REQUISITION_AMENDMENT` (`oms-backend/db/migrations/approval-engine.sql:448–453`).
- No processes are bound to employee or leave subjects.

---

## 6. Leave, Attendance & Efficiency Modules

### 6.1 Leave Module Status
- **LV0 to LV8 Status:** **None are done in mainline.**
  - Tables exist: 15 tables scripted in `oms-tables/leave/`.
  - Backend setup APIs exist in `oms-backend/src/modules/`: `leave-types` and `leave-plans`.
  - Leave Requests API: An unmerged feature branch exists on `origin/leave-module` (commit `5ee2bab` on Oct 29 2026), adding `src/modules/leave-requests/`. This branch is **not merged** into the working branch `employee-master-versioning`.
  - Approval Adapter: There is **no** `LeaveRequestAdapter` registered with `ApprovalAdapterRegistry`.
  - Frontend: `oms-prod-dev/components/oms/leave/LeaveWorkspace.tsx` saves leave requests strictly to browser `localStorage` (`oms-leave-test-data`).
- **Does `GET /leave-balances/me?employeeId=` exist?**  
  **Does not exist.** "Not found" across both `oms-backend` and `oms-prod-dev`.

### 6.2 Attendance Status
- **Database Table:** **Does not exist.**
- **API:** **Does not exist.**
- **Punch Integration:** **Does not exist.**
- **Summary:** **Does not exist.**
- *Note on `machine_code`:* The column `[machine_code] nvarchar(50)` exists on `oms.tbl_Employee` (`oms-tables/employee/tbl_Employee.sql:5`) and `tbl_Employee_Core_History` for storing an external biometric hardware identifier string. There is no biometric punch log table, import service, or punch synchronization logic anywhere in the codebase.

### 6.3 Efficiency Status
- **Database Table:** **Does not exist.**
- **API:** **Does not exist.**
- *Note:* Task velocity and timesheet punctuality metrics have no backing models or data sources in the system.

---

## 7. History & Versioning (HV) Status

### 7.1 HV0 to HV12 Audit
- **Status:** **HV0 to HV12 are ALL COMPLETED.**
  - **HV0–HV6:** Temporal migration (`employee-temporal-versioning.sql`), temporal triggers, core tables, create/mutation paths, and document versioning implemented.
  - **HV7:** Rollback, archive, and reinstate endpoints implemented in `employee-mutation.controller.ts:143–195`.
  - **HV8:** Daily effective changes scheduled job implemented in `employee-effective-changes.service.ts`.
  - **HV9:** History invariants verified in `history-invariants.t15.spec.ts`.
  - **HV10:** Frontend History tab implemented in `oms-prod-dev/components/oms/employees/history/EmployeeHistoryTab.tsx` and tested in `oms-prod-dev/e2e/employee-history-hv10.spec.ts`.
  - **HV11/HV12:** Full verification suite and evidence screenshots recorded in `oms-backend/docs/evidence/employee-history/` (`T_UI_1` to `T_UI_9`).

### 7.2 Specific Endpoint & Feature Checks
| Feature / Endpoint | Exists? | Path / Implementation Details |
|-------------------|---------|-------------------------------|
| `GET /:id/versions` | **EXISTS** | `oms-backend/src/modules/employees/directory/employee-read.controller.ts:192`<br>`oms-prod-dev/app/api/workforce/employees/[[...path]]/route.ts:51`<br>`oms-prod-dev/lib/api/employees.ts:589` |
| `GET /:id/history/:section` | **EXISTS** | `oms-backend/src/modules/employees/directory/employee-read.controller.ts:285`<br>`oms-prod-dev/app/api/workforce/employees/[[...path]]/route.ts:68`<br>`oms-prod-dev/lib/api/employees.ts:712` |
| `?asOfVersion` | **EXISTS (Backend)** | Supported in backend `employee-read.controller.ts:305` and `employee-read.service.ts:348–380`. (Frontend API client `lib/api/employees.ts:497` needs parameter signature update to forward `?asOfVersion=N`). |
| Scheduled changes | **EXISTS** | `oms-backend/src/modules/employees/directory/employee-effective-changes.service.ts`<br>`cancelScheduledChange`: `DELETE /sections/scheduled` in `employee-mutation.controller.ts:121`<br>`lib/api/employees.ts:800` |
| Archive | **EXISTS** | `DELETE /workforce/employees/:id` in `employee-mutation.controller.ts:143`<br>`archiveEmployee`: `lib/api/employees.ts:770` |
| Reinstate | **EXISTS** | `POST /workforce/employees/:id/reinstate` in `employee-mutation.controller.ts:167`<br>`reinstateEmployee`: `lib/api/employees.ts:784` |
| Frontend History tab | **EXISTS** | `oms-prod-dev/components/oms/employees/history/EmployeeHistoryTab.tsx:83`<br>Mounted in `EmployeeProfile.tsx:2056–2075` |

---

## 8. Reusable UI, i18n & CSS Audit

### 8.1 Reusable UI Primitives
- **Card:** `oms-prod-dev/components/ui/card.tsx` (EXISTS)
- **Tabs:** `oms-prod-dev/components/ui/tabs.tsx` (EXISTS)
- **Chip / Badge:** `oms-prod-dev/components/ui/badge.tsx` & `oms-prod-dev/components/shared/StatusBadge.tsx` (EXISTS)
- **Avatar:** `oms-prod-dev/components/ui/avatar.tsx` (EXISTS)
- **Dialog:** `oms-prod-dev/components/ui/dialog.tsx` (EXISTS)
- **Popover:** `oms-prod-dev/components/ui/popover.tsx` (EXISTS)
- **Tooltip:** `oms-prod-dev/components/ui/tooltip.tsx` (EXISTS)
- **Combobox:** `oms-prod-dev/components/oms/employees/form-kit/SearchableCombobox.tsx` & `components/ui/command.tsx` (EXISTS)
- **Skeleton:** `oms-prod-dev/components/ui/skeleton.tsx` (EXISTS)
- **EmptyState:** **DOES NOT EXIST** as a standalone reusable primitive in `components/ui/`. (Only bespoke implementations exist, e.g. `HubEmptyState.tsx`, `LinesEmptyState`).
- **Progress:** `oms-prod-dev/components/ui/progress.tsx` (EXISTS)
- **Date/Time Util:**  
  Ad-hoc formatting exists in `EmployeeProfile.tsx:182` (`toLocaleDateString("en-GB")`) and `EmployeeHistoryTab.tsx:590, 730` (`toLocaleString("en-GB")`).  
  **Timezone used:** **Browser local timezone.** There is no shared client utility enforcing `Asia/Dubai` (UTC+4).
- **Permission Hook:** `oms-prod-dev/hooks/usePermission.ts` (`can(permission)`, `canAny(permissions)`, `canAll(permissions)`) (EXISTS)
- **Toast:** `oms-prod-dev/components/ui/sonner.tsx` and `halo-toast.tsx` (EXISTS)

### 8.2 i18n & Locale Files
- **Status:** **DOES NOT EXIST.**
- `package.json` contains no internationalization library (`next-intl`, `react-i18next`, etc.).
- There are no application locale dictionary files (`/locales`, `/messages`).

### 8.3 Tailwind CSS Physical vs Logical Classes
Scan of 63 files under `oms-prod-dev/components/oms/employees`:
- **Physical Classes:** **111 total**
  - `ml-`: 45
  - `mr-`: 2
  - `pl-`: 7
  - `pr-`: 12
  - `left-`: 7
  - `right-`: 8
  - `text-left`: 22
  - `text-right`: 8
- **Logical Classes:** **1 total**
  - `start-`: 1
  - `ms-`: 0, `me-`: 0, `ps-`: 0, `pe-`: 0, `end-`: 0, `text-start`: 0, `text-end`: 0

### 8.4 `dir` Handling
- Under `components/oms/employees`: **0 occurrences.** There is zero RTL / `dir` handling.
- Across other app components (`components/organization/`): `dir="rtl"` is applied locally to individual Arabic text spans (`<span dir="rtl" lang="ar">`), but never at the container, card, or page layout level.

---

## 9. Testing Infrastructure

### 9.1 Playwright Configuration
- **File:** `oms-prod-dev/playwright.config.ts` (lines 1–31)
- **Settings:**
  - `testDir: './e2e'`
  - `baseURL: 'http://localhost:3000'`
  - `timeout: 45000` (assertion timeout: 10000)
  - `workers: 1`, `fullyParallel: false`
  - `webServer`: Launches `npm run dev` on port 3000 (`reuseExistingServer: true`, timeout 120000).

### 9.2 How Personas and Logins Are Created
- **In Frontend E2E Tests (`e2e/employee-history-hv10.spec.ts:80–123`):**  
  Tests generate a client-side mock JWT using `SignJWT` from `jose` signed with the development secret. They inject cookies `oms_access_token` and `devBypass=1`, and write `diez_active_persona` to `localStorage`.
- **In Real Backend Dev DB Tests (`oms-backend/test/e2e/e2e-helpers.ts` & `e2e-seed.ts`):**  
  Uses real database credentials from `SEEDED_USERS_CREDENTIALS.md` (e.g. `mariam.almansoori`, `ahmed.aldhaheri`, password `Demo@2026!`). Issues `POST /api/v1/auth/login` to obtain authoritative session tokens.

### 9.3 Running Against Real Backend & Real Dev DB
1. Start SQL Server dev database container/service (matching connection string in `oms-backend/.env`).
2. Run backend API: `cd oms-backend && npm run start:dev` (runs on `http://localhost:4000`).
3. Ensure Next.js BFF points to backend: `BACKEND_BASE_URL=http://localhost:4000` in `oms-prod-dev/.env.local`.
4. Run Next.js server: `cd oms-prod-dev && pnpm dev` (runs on `http://localhost:3000`).
5. Execute Playwright test: `pnpm exec playwright test e2e/<test-file>.spec.ts`.

### 9.4 Existing Employee Detail Tests
- The only test touching `/app/employees/[id]` is `oms-prod-dev/e2e/employee-history-hv10.spec.ts` (lines 313–655).
- It verifies History subtab rendering, version diff comparison, rollback preview modal, conflict reload, and low-privilege hidden actions.
- **Critical Finding:** All responses in `employee-history-hv10.spec.ts` are intercepted and mocked using `page.route()`. **There are currently zero tests executing against real backend APIs for `/app/employees/[id]`, and zero tests for the Overview page cards or completeness rail.**

---

## 10. File Inventory & Classification

| File Path | Action | Reason | Other Routes / Consumers Importing It |
|---|:---:|---|---|
| `oms-prod-dev/app/app/employees/[employeeId]/page.tsx` | **KEEP** | Standard Next.js server component route entry point. Will mount the new detail shell. | `/app/employees/[employeeId]` route |
| `oms-prod-dev/components/oms/employees/EmployeeProfile.tsx` | **REBUILD** | Monolithic 2,169-line file; tightly couples data fetching, inline dialog editors, mock messages, and top-bar actions. Replaced by modular layout zones (DV3–DV5). | `app/app/employees/[employeeId]/page.tsx` |
| `oms-prod-dev/components/oms/employees/EmployeeProfileCard.tsx` | **REBUILD** | Rail component using obsolete `||||` tick marks, unmapped 18-section logic, and redundant contact info. Replaced by clean 248px rail (DV3). | `EmployeeProfile.tsx` |
| `oms-prod-dev/components/oms/employees/history/EmployeeHistoryTab.tsx` | **KEEP** | Complete, tested implementation from HV10. Handles timeline, diff, verify, rollback, archive, and reinstate. | `EmployeeProfile.tsx`, `EmployeeForm.tsx` |
| `oms-prod-dev/components/oms/employees/form-kit/*` | **KEEP** | Production-ready form controls (`SearchableCombobox`, `SegmentedChoice`, `ChipGroup`, etc.). Reused for quick-fix dialogs and detail tabs. | `EmployeeForm.tsx`, `Step1`–`Step6.tsx` |
| `oms-prod-dev/components/oms/employees/shell/*` | **KEEP** | Create/Edit page components (`Step1`–`Step6`, `EmployeeStepContent`). To be reused in view mode for Record tabs (DV6). | `EmployeeForm.tsx` |
| `oms-prod-dev/lib/employees/form/progress-engine.ts` | **KEEP** | The authoritative UX1 validation and section completeness engine. Reused via a profile adapter function. | `EmployeeForm.tsx`, form tests |
| `oms-prod-dev/lib/employees/form/steps.ts` | **KEEP** | Metadata definitions for sections and steps. | `progress-engine.ts`, `EmployeeForm.tsx` |
| `oms-prod-dev/lib/employees/form/types.ts` | **KEEP** | Type definitions for form state and progress calculations. | `progress-engine.ts`, `EmployeeForm.tsx` |
| `oms-prod-dev/lib/employees/form/create-payload.ts` | **KEEP** | Payload generator for employee creation. | `EmployeeForm.tsx` |
| `oms-prod-dev/lib/api/employees.ts` | **KEEP** | Central frontend API client. Will be extended with `getEmployeeOverview` and `asOfVersion` parameter. | `EmployeeProfile.tsx`, `EmployeeForm.tsx`, `EmployeeHistoryTab.tsx`, `EmployeesWorkspace.tsx` |
| `oms-prod-dev/components/oms/employees/employee-store.ts` | **KEEP** | Type definitions for `EmployeeRecord`, `EmployeeStatus`, `EmploymentType`. | `EmployeeForm.tsx`, `EmployeesWorkspace.tsx` |
| `oms-prod-dev/components/oms/employees/employee-sections.ts` | **KEEP** | Tab configuration constants. | `EmployeeForm.tsx` |
| `oms-prod-dev/components/oms/employees/employee-hrms.ts` | **KEEP** | HRMS extra field mappings and types. | `EmployeeForm.tsx` |
| `oms-prod-dev/components/oms/employees/shell/SectionCardPlaceholder.tsx.pre-em9-history.bak` | **DELETE** | Dead backup file. | None |
| `oms-prod-dev/components/oms/employees/EmployeeForm.tsx.pre-em9.bak` | **DELETE** | Dead backup file. | None |
| `oms-prod-dev/components/oms/employees/EmployeesWorkspace.tsx.pre-em9.bak` | **DELETE** | Dead backup file. | None |

---

## 11. Questions the Spec Does Not Answer

1. **Proxy Route Forwarding for Overview:**  
   The Next.js route proxy `oms-prod-dev/app/api/workforce/employees/[[...path]]/route.ts` contains an explicit whitelist (`allowed()`). For 2-part paths, line 51 checks `["assignments", "org-context", "versions"].includes(path[1])`. The new `GET /workforce/employees/:id/overview` will return a `404 Employee endpoint not supported` from Next.js unless `allowed()` is updated to include `"overview"` and `"org-chart"`. The spec does not explicitly instruct editing `[[...path]]/route.ts`.
2. **Missing Details Dialog & Navigation Behavior:**  
   In DV5 TASK 1, "See all N missing details" opens a dialog with every gap grouped by section, and each item has a fix link (`employeeFixLink`). If the user clicks a fix link, does it redirect to `/app/employees/[id]/edit#section` in a new tab, open in the same tab, or open an inline drawer?
3. **Peers Definition When Manager Has Many Reports:**  
   Spec states: "up to 2 peers + '+N more peers'" on the card, and up to 4 peers in the `OrgPosition` payload. How should peers be ordered if there are 40 peers? (Alphabetical by full name is recommended).
4. **Header Scroll Compact Bar Sentinel Placement:**  
   Spec 4.1 specifies a compact sticky header that appears after the main header scrolls out via `IntersectionObserver`. What is the exact trigger sentinel? (A 1px invisible div immediately after the main header is standard).

---

## 12. Risks

1. **Backend Modular Boundary Violation:**  
   Spec rule 9 states: *"Backend: Controller → Service → Repository... other modules called only through their exported services, no table reads across modules."*  
   The overview endpoint requires organization data, approval routes, and leave summaries. If `employees` module directly queries `masters.tbl_Org_Unit` or `approval.tbl_Process_Definitions`, it violates architecture rules. Contributors must be registered via the contributor registry pattern.
2. **Missing Leave Module Backend:**  
   `leave-requests` is currently in an unmerged branch (`origin/leave-module`). Attempting to register the leave contributor (DVL) before `leave-requests` is merged into the mainline branch will block or cause compilation errors. The Leave card must cleanly handle the `NOT_CONNECTED` state.
3. **Timezone Discrepancies:**  
   The client standard requires `Asia/Dubai` (UTC+4), but the frontend currently formats dates using the browser's local timezone (`toLocaleDateString("en-GB")`). Users viewing records outside the UAE will see shifted dates/times unless a dedicated timezone-aware date formatter is introduced.
4. **RTL Class Regressions:**  
   There are currently 111 physical Tailwind classes in `components/oms/employees`. New files must strictly use logical classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`), and legacy classes must be guarded by automated CI lint scripts.

---

## 13. Dependency & Reuse Matrix

| Need | Exists? | Path | Reuse or Build |
|---|:---:|---|---|
| Overview API Endpoint (`GET /:id/overview`) | **No** | `oms-backend/src/modules/employees/directory/` | **Build** (DV1) |
| Org Chart Hierarchy Endpoint (`GET /:id/org-chart`) | **No** | `oms-backend/src/modules/employees/directory/` | **Build** (DV2) |
| Approval Route Description (`describeSteps`) | **No** | `oms-backend/src/modules/approval/` | **Build** (DV2) |
| Profile Read with `asOfVersion` | **Yes** | `oms-backend/src/modules/employees/directory/employee-read.service.ts:348` | **Reuse** |
| Contributor Registry Pattern | **Yes** | Pattern established in `ApprovalAdapterRegistry` (`oms-backend/src/modules/approval/adapters`) | **Build** for Employees overview (DV1) |
| Profile Completeness Engine | **Yes** | `oms-prod-dev/lib/employees/form/progress-engine.ts` | **Reuse** with adapter (DV3, DV5) |
| Profile-to-FormData Adapter | **No** | `oms-prod-dev/lib/employees/` | **Build** (DV3) |
| History Tab & Version Timeline | **Yes** | `oms-prod-dev/components/oms/employees/history/EmployeeHistoryTab.tsx` | **Reuse** (DV6, DV7) |
| D3 Org Tree Layout | **Yes** | `oms-prod-dev/lib/org-chart/tree-layout.ts` | **Reuse** for modal org chart (DV4) |
| Searchable Combobox | **Yes** | `oms-prod-dev/components/oms/employees/form-kit/SearchableCombobox.tsx` | **Reuse** for directory search (DV4) |
| UI Primitives (Card, Tabs, Avatar, Badge, Dialog) | **Yes** | `oms-prod-dev/components/ui/` | **Reuse** |
| EmptyState Component | **No** | `oms-prod-dev/components/ui/EmptyState.tsx` | **Build** shared component |
| Asia/Dubai Timezone Date Formatter | **No (Frontend)** | `oms-prod-dev/lib/date.ts` | **Build** shared helper using `date-fns-tz` |
| Next.js API Proxy for Overview | **No** | `oms-prod-dev/app/api/workforce/employees/[[...path]]/route.ts` | **Extend** `allowed()` list |

