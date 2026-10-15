# Requisition API Handoff Document (Frontend Integration Guide)

This document provides the canonical API handoff specification for connecting the frontend New Requisition flow (`oms-prod-dev/lib/requisition/`) to the production NestJS backend endpoints implemented in `oms-backend/src/modules/requisition/`.

---

## 1. Architectural Summary & Wire Conventions

1. **Monetary Integer Representation**:
   - All salaries, budgets, line estimates, and totals on the wire are **strictly integers in minor units** (fils: `1 AED = 100 fils`).
   - Never send or expect floats for currency fields.
2. **Idempotency**:
   - `POST /requisition/drafts/:id/submit` requires the `Idempotency-Key` header with a unique UUID. Replays with the same key return HTTP `200 OK` with the exact stored result without re-executing.
3. **Optimistic Locking**:
   - `PUT /requisition/drafts/:id` and `POST /requisition/drafts/:id/submit` require the current integer `version`. If the database version is higher, HTTP `409 Conflict` (`DRAFT_VERSION_CONFLICT`) is returned.
4. **Rate Limits**:
   - Autosave (`PUT /requisition/drafts/:id`): **60 req/min**.
   - Stateless Preview (`POST /requisition/preview`): **120 req/min**.
   - CRUD & Catalog: **100 req/min**.
   - Submit: **10 req/min**.
5. **Caching**:
   - Catalog endpoints return `Cache-Control: private, max-age=60` and `ETag`. Frontend should send `If-None-Match` to receive `304 Not Modified`.

---

## 2. Endpoint Specifications & Frontend Adapter Replacements

### 2.1 GET `/requisition/context`

- **Replaces**: Frontend static session lookups in `oms-prod-dev/lib/requisition/types.ts` (`Request.orgUnitId`, `fiscalYear`).
- **Description**: Returns the authenticated caller's organizational hierarchy, active fiscal year, and configuration settings.
- **Headers**: `Authorization: Bearer <JWT>`
- **Request Body**: *None*
- **Response** (`200 OK`):
```json
{
  "user": {
    "id": "1053433E-F36B-1410-85ED-009A959FB122",
    "displayName": "Mariam Al Mansoori",
    "email": "mariam.almansoori@diez.ae"
  },
  "organization": {
    "unitId": "3D00886F-9AC3-F111-A6A9-000D3AFC1378",
    "unitName": "Digital Security",
    "unitType": "DEPARTMENT",
    "departmentId": "3D00886F-9AC3-F111-A6A9-000D3AFC1378",
    "departmentName": "Digital Security",
    "sectionId": null,
    "sectionName": null
  },
  "fiscalYear": {
    "id": "9B00886F-9AC3-F111-A6A9-000D3AFC1399",
    "code": "FY2026",
    "name": "Fiscal Year 2026"
  },
  "settings": {
    "maxResources": 100,
    "maxMonths": 36,
    "draftRetentionDays": 60,
    "approvalIncludeFinance": true
  }
}
```
- **Error Codes**:
  - `401 UNAUTHORIZED`: Invalid or expired JWT token.
  - `403 FORBIDDEN`: Missing `REQUISITION:CREATE` permission.
  - `422 NO_ORG_UNIT`: User has no active organizational assignment.
- **UI Type Field Mapping**:
  - `response.organization.unitId` $\rightarrow$ `Request.orgUnitId`
  - `response.organization.departmentName` $\rightarrow$ `Request.departmentName`
  - `response.fiscalYear.code` $\rightarrow$ `Request.fiscalYear`
  - `response.settings.maxResources` $\rightarrow$ Input maximum for Line resources slider
  - `response.settings.maxMonths` $\rightarrow$ Input maximum for Line months slider

---

### 2.2 GET `/requisition/catalog/deployment-models`

- **Replaces**: `getDeploymentModels()` / `deploymentModels()` in `oms-prod-dev/lib/requisition/adapters.ts`.
- **Description**: Returns active deployment models with active S&G combinations.
- **Headers**: `Authorization: Bearer <JWT>`, optional `If-None-Match: W/"..."`
- **Response** (`200 OK` or `304 Not Modified`):
```json
[
  {
    "id": "E35F1243-5BCD-434E-9759-5BFBA92E24B3",
    "code": "ONS-REM",
    "name": "Onsite & Remote",
    "activeCombinationCount": 42
  }
]
```
- **UI Type Field Mapping**: Maps 1:1 to `DeploymentModelOption[]` (`id`, `code`, `name`, `activeCombinationCount`).

---

### 2.3 GET `/requisition/catalog/categories?deploymentId=`

- **Replaces**: `getCategories(deploymentId)` / `categories(deploymentId)` in `oms-prod-dev/lib/requisition/adapters.ts`.
- **Query Parameters**: `deploymentId` (UUID, required).
- **Response** (`200 OK` or `304 Not Modified`):
```json
[
  {
    "id": "A725A3F8-DA2F-4640-A79A-05AC305EAC28",
    "code": "TECH",
    "name": "Technology & Engineering",
    "activeCombinationCount": 18
  }
]
```
- **UI Type Field Mapping**: Maps 1:1 to `CategoryOption[]` (`id`, `code`, `name`).

---

### 2.4 GET `/requisition/catalog/designations?deploymentId=&categoryId=`

- **Replaces**: `getDesignations(deploymentId, categoryId)` / `designations(...)` in `oms-prod-dev/lib/requisition/adapters.ts`.
- **Query Parameters**: `deploymentId` (UUID), `categoryId` (UUID).
- **Response** (`200 OK` or `304 Not Modified`):
```json
[
  {
    "id": "85AC0E70-95F5-45BC-A628-94393DF6570E",
    "code": "SWE-SR",
    "name": "Senior Software Engineer",
    "activeCombinationCount": 6
  }
]
```
- **UI Type Field Mapping**: Maps 1:1 to `DesignationOption[]` (`id`, `code`, `name`).

---

### 2.5 GET `/requisition/catalog/grades?deploymentId=&categoryId=&designationId=`

- **Replaces**: `getGrades(deploymentId, categoryId, designationId)` in `oms-prod-dev/lib/requisition/adapters.ts`.
- **Query Parameters**: `deploymentId`, `categoryId`, `designationId` (all UUID).
- **Response** (`200 OK` or `304 Not Modified`):
```json
[
  {
    "id": "1DAF955E-370B-4866-B0EA-4E910EA76374",
    "code": "G08",
    "minSalary": 2500000,
    "maxSalary": 3200000,
    "midpointSalary": 2850000
  }
]
```
- **UI Type Field Mapping**:
  - `id` $\rightarrow$ `GradeOption.id`
  - `code` $\rightarrow$ `GradeOption.code`
  - `minSalary` $\rightarrow$ `GradeOption.band.min` (fils)
  - `maxSalary` $\rightarrow$ `GradeOption.band.max` (fils)
  - `midpointSalary` $\rightarrow$ `GradeOption.band.midpoint` (fils)

---

### 2.6 POST `/requisition/drafts`

- **Replaces**: `localDraftRepository.create(...)` in `oms-prod-dev/lib/requisition/repository.ts`.
- **Description**: Creates a blank draft document in SQL Server when the wizard opens. Generates standard code (`REQ-YYYY-NNNN`).
- **Request Body** (optional):
```json
{
  "justification": "Initial justification for security engineering roles",
  "dateCreated": "2026-10-15"
}
```
- **Response** (`201 Created`):
```json
{
  "id": "F2519F30-B18F-4228-B4C1-420E49E0D4C5",
  "code": "REQ-2026-0005",
  "status": "DRAFT",
  "version": 1,
  "updatedAt": "2026-10-15T07:45:00.000Z",
  "expiresAt": "2026-12-14T07:45:00.000Z",
  "dateCreated": "2026-10-15",
  "justification": null,
  "lines": [],
  "summary": {
    "total": 0,
    "resources": 0,
    "lines": 0,
    "costedLines": 0,
    "excludedLines": 0,
    "highestLine": 0
  }
}
```
- **UI Type Field Mapping**: Populates initial state for `Request` in the React store.

---

### 2.7 GET `/requisition/drafts`

- **Replaces**: `localDraftRepository.list(...)` in `oms-prod-dev/lib/requisition/repository.ts`.
- **Description**: Returns all unexpired drafts owned by caller. Empty drafts (no lines and no justification) are filtered out.
- **Response** (`200 OK`):
```json
[
  {
    "id": "F2519F30-B18F-4228-B4C1-420E49E0D4C5",
    "code": "REQ-2026-0005",
    "firstDesignation": "Senior Software Engineer",
    "lineCount": 2,
    "updatedAt": "2026-10-15T07:45:00.000Z",
    "expiresAt": "2026-12-14T07:45:00.000Z"
  }
]
```
- **UI Type Field Mapping**: Drives the "Resume Draft" modal and draft picker.

---

### 2.8 GET `/requisition/drafts/:id`

- **Replaces**: `localDraftRepository.getById(...)` in `oms-prod-dev/lib/requisition/repository.ts`.
- **Description**: Fetches draft document, recomputing derived line costs and checking availability against active combinations.
- **Response** (`200 OK`): Matches `DraftDocumentResponseDto`.
- **Error Codes**: `404 DRAFT_NOT_FOUND` (if draft doesn't exist or caller does not own it).

---

### 2.9 PUT `/requisition/drafts/:id` (Autosave)

- **Replaces**: `localDraftRepository.save(...)` in `oms-prod-dev/lib/requisition/repository.ts`.
- **Description**: Debounced autosave (rate limit: 60/min). Deletes lines omitted from payload, upserts lines and multi-select grades, recalculates snapshots and summary.
- **Request Body**:
```json
{
  "version": 1,
  "dateCreated": "2026-10-15",
  "justification": "Headcount for Core Backend API migration",
  "lines": [
    {
      "id": "A7B6C5D4-E3F2-4A1B-8C9D-0E1F2A3B4C5D",
      "lineNo": 1,
      "deploymentId": "E35F1243-5BCD-434E-9759-5BFBA92E24B3",
      "resources": 2,
      "categoryId": "A725A3F8-DA2F-4640-A79A-05AC305EAC28",
      "designationId": "85AC0E70-95F5-45BC-A628-94393DF6570E",
      "months": 12,
      "gradeIds": ["1DAF955E-370B-4866-B0EA-4E910EA76374"]
    }
  ]
}
```
- **Response** (`200 OK`):
```json
{
  "id": "F2519F30-B18F-4228-B4C1-420E49E0D4C5",
  "code": "REQ-2026-0005",
  "status": "DRAFT",
  "version": 2,
  "updatedAt": "2026-10-15T07:46:12.000Z",
  "expiresAt": "2026-12-14T07:46:12.000Z",
  "dateCreated": "2026-10-15",
  "justification": "Headcount for Core Backend API migration",
  "lines": [
    {
      "id": "A7B6C5D4-E3F2-4A1B-8C9D-0E1F2A3B4C5D",
      "lineNo": 1,
      "deploymentId": "E35F1243-5BCD-434E-9759-5BFBA92E24B3",
      "resources": 2,
      "categoryId": "A725A3F8-DA2F-4640-A79A-05AC305EAC28",
      "designationId": "85AC0E70-95F5-45BC-A628-94393DF6570E",
      "gradeIds": ["1DAF955E-370B-4866-B0EA-4E910EA76374"],
      "months": 12,
      "maxSalary": 3200000,
      "maxSalaryGradeId": "1DAF955E-370B-4866-B0EA-4E910EA76374",
      "cost": 76800000,
      "missing": [],
      "availability": "OK",
      "budgetStatus": "UNALLOCATED"
    }
  ],
  "summary": {
    "total": 76800000,
    "resources": 2,
    "lines": 1,
    "costedLines": 1,
    "excludedLines": 0,
    "highestLine": 76800000
  }
}
```
- **Error Codes**:
  - `400 DATE_IN_FUTURE`: Requisition date cannot be in the future.
  - `404 DRAFT_NOT_FOUND`: Draft ID does not exist or belongs to another user.
  - `409 DRAFT_VERSION_CONFLICT`: Optimistic lock conflict. UI must notify user and reload draft.
  - `409 NOT_A_DRAFT`: Attempted to autosave a requisition that is already `SUBMITTED`.

---

### 2.10 POST `/requisition/drafts/:id/validate`

- **Replaces**: Frontend-only validation checks in `oms-prod-dev/lib/requisition/services.ts`.
- **Description**: Executes the canonical 10-rule validation list (Section 5.3) against database state.
- **Response** (`200 OK`):
```json
{
  "ready": false,
  "issues": [
    {
      "step": "DETAILS",
      "field": "justification",
      "code": "REQUIRED",
      "message": "Enter a business justification."
    },
    {
      "step": "LINES",
      "lineId": "A7B6C5D4-E3F2-4A1B-8C9D-0E1F2A3B4C5D",
      "field": "gradeIds",
      "code": "REQUIRED",
      "message": "Choose at least one salary range for line 1."
    }
  ]
}
```
- **UI Type Field Mapping**: Binds to review tab error list and step error badges.

---

### 2.11 DELETE `/requisition/drafts/:id`

- **Replaces**: `localDraftRepository.discard(...)` in `oms-prod-dev/lib/requisition/repository.ts`.
- **Description**: Hard deletes the draft and associated lines and grades.
- **Response** (`200 OK`): `{ "success": true, "message": "Draft discarded." }`.

---

### 2.12 POST `/requisition/preview` (Stateless Preview)

- **Replaces**: `budgetPreview()` and `estimate()` in `oms-prod-dev/lib/requisition/services.ts`.
- **Description**: Stateless pure calculation. Recomputes band maxes, line costs, totals, percentage shares, and organizational route resolution. Rate limited to 120/min.
- **Request Body**:
```json
{
  "lines": [
    {
      "id": "A7B6C5D4-E3F2-4A1B-8C9D-0E1F2A3B4C5D",
      "lineNo": 1,
      "deploymentId": "E35F1243-5BCD-434E-9759-5BFBA92E24B3",
      "resources": 2,
      "categoryId": "A725A3F8-DA2F-4640-A79A-05AC305EAC28",
      "designationId": "85AC0E70-95F5-45BC-A628-94393DF6570E",
      "months": 12,
      "gradeIds": ["1DAF955E-370B-4866-B0EA-4E910EA76374"]
    }
  ]
}
```
- **Response** (`200 OK`):
```json
{
  "lines": [
    {
      "id": "A7B6C5D4-E3F2-4A1B-8C9D-0E1F2A3B4C5D",
      "maxSalary": 3200000,
      "maxSalaryGradeId": "1DAF955E-370B-4866-B0EA-4E910EA76374",
      "working": {
        "resources": 2,
        "maxSalary": 3200000,
        "months": 12
      },
      "cost": 76800000,
      "missing": [],
      "share": 100.0
    }
  ],
  "summary": {
    "total": 76800000,
    "resources": 2,
    "lines": 1,
    "costedLines": 1,
    "excludedLines": 0,
    "highestLine": 76800000
  },
  "route": [
    {
      "step": 1,
      "type": "SECTION_HEAD",
      "state": "SKIPPED",
      "skippedReason": "NOT_REQUIRED",
      "orgUnit": null,
      "approver": null
    },
    {
      "step": 2,
      "type": "DEPARTMENT_HEAD",
      "state": "PENDING",
      "skippedReason": null,
      "orgUnit": { "id": "3D00886F-9AC3-F111-A6A9-000D3AFC1378", "name": "Digital Security" },
      "approver": { "id": "1053433E-F36B-1410-85ED-009A959FB122", "name": "Layla Hassan" }
    },
    {
      "step": 3,
      "type": "VP",
      "state": "QUEUED",
      "skippedReason": null,
      "orgUnit": { "id": "4D00886F-9AC3-F111-A6A9-000D3AFC1379", "name": "Technology Directorate" },
      "approver": { "id": "2053433E-F36B-1410-85ED-009A959FB123", "name": "Ahmed Al Qasimi" }
    },
    {
      "step": 4,
      "type": "ORG_PRESIDENT",
      "state": "QUEUED",
      "skippedReason": null,
      "orgUnit": { "id": "5D00886F-9AC3-F111-A6A9-000D3AFC1380", "name": "DIEZ Executive" },
      "approver": { "id": "3053433E-F36B-1410-85ED-009A959FB124", "name": "H.E. Mohammed Al Zarooni" }
    },
    {
      "step": 5,
      "type": "HR",
      "state": "QUEUED",
      "skippedReason": null,
      "orgUnit": null,
      "approver": { "id": "4053433E-F36B-1410-85ED-009A959FB125", "name": "Saeed Al Falasi" }
    },
    {
      "step": 6,
      "type": "FINANCE",
      "state": "QUEUED",
      "skippedReason": null,
      "orgUnit": null,
      "approver": { "id": "5053433E-F36B-1410-85ED-009A959FB126", "name": "Fatima Al Suwaidi" }
    },
    {
      "step": 7,
      "type": "PROCUREMENT",
      "state": "UPCOMING",
      "skippedReason": null,
      "orgUnit": null,
      "approver": null
    }
  ]
}
```

---

### 2.13 POST `/requisition/drafts/:id/submit` (Transactional Submit)

- **Replaces**: `submitRequisition(request, idempotencyKey)` in `oms-prod-dev/lib/requisition/adapters.ts`.
- **Description**: Atomically transitions the draft to `SUBMITTED`, snapshots frozen costs, and inserts approval rows matching the resolved route for each line.
- **Headers**:
  - `Authorization: Bearer <JWT>`
  - `Idempotency-Key: <UUID>` (**required**)
- **Request Body**:
```json
{
  "version": 2,
  "expectedTotal": 76800000
}
```
- **Response** (`201 Created` on first submit, `200 OK` on replay):
```json
{
  "requisitionId": "F2519F30-B18F-4228-B4C1-420E49E0D4C5",
  "code": "REQ-2026-0005",
  "status": "SUBMITTED",
  "total": 76800000,
  "lines": [
    {
      "id": "A7B6C5D4-E3F2-4A1B-8C9D-0E1F2A3B4C5D",
      "status": "WITH_APPROVER",
      "budgetStatus": "UNALLOCATED",
      "cost": 76800000
    }
  ],
  "route": [
    {
      "step": 1,
      "type": "SECTION_HEAD",
      "state": "SKIPPED",
      "skippedReason": "NOT_REQUIRED",
      "orgUnit": null,
      "approver": null
    },
    {
      "step": 2,
      "type": "DEPARTMENT_HEAD",
      "state": "PENDING",
      "skippedReason": null,
      "orgUnit": { "id": "3D00886F-9AC3-F111-A6A9-000D3AFC1378", "name": "Digital Security" },
      "approver": { "id": "1053433E-F36B-1410-85ED-009A959FB122", "name": "Layla Hassan" }
    },
    {
      "step": 3,
      "type": "VP",
      "state": "QUEUED",
      "skippedReason": null,
      "orgUnit": { "id": "4D00886F-9AC3-F111-A6A9-000D3AFC1379", "name": "Technology Directorate" },
      "approver": { "id": "2053433E-F36B-1410-85ED-009A959FB123", "name": "Ahmed Al Qasimi" }
    },
    {
      "step": 4,
      "type": "ORG_PRESIDENT",
      "state": "QUEUED",
      "skippedReason": null,
      "orgUnit": { "id": "5D00886F-9AC3-F111-A6A9-000D3AFC1380", "name": "DIEZ Executive" },
      "approver": { "id": "3053433E-F36B-1410-85ED-009A959FB124", "name": "H.E. Mohammed Al Zarooni" }
    },
    {
      "step": 5,
      "type": "HR",
      "state": "QUEUED",
      "skippedReason": null,
      "orgUnit": null,
      "approver": { "id": "4053433E-F36B-1410-85ED-009A959FB125", "name": "Saeed Al Falasi" }
    },
    {
      "step": 6,
      "type": "FINANCE",
      "state": "QUEUED",
      "skippedReason": null,
      "orgUnit": null,
      "approver": { "id": "5053433E-F36B-1410-85ED-009A959FB126", "name": "Fatima Al Suwaidi" }
    },
    {
      "step": 7,
      "type": "PROCUREMENT",
      "state": "UPCOMING",
      "skippedReason": null,
      "orgUnit": null,
      "approver": null
    }
  ]
}
```
- **Error Codes**:
  - `400 IDEMPOTENCY_KEY_REQUIRED`: Header missing.
  - `400 INVALID_PARAMETERS`: Idempotency key is not a valid UUID.
  - `404 DRAFT_NOT_FOUND`: Draft not found or owned by another user.
  - `409 DRAFT_VERSION_CONFLICT`: Version mismatch with database.
  - `409 ESTIMATE_CHANGED`: Master salary band changed since review. Returns fresh preview in body; nothing saved.
  - `409 ALREADY_SUBMITTED`: Draft already submitted with a different idempotency key.
  - `409 NOT_A_DRAFT`: Draft is not in `DRAFT` status.
  - `422 VALIDATION_FAILED`: Section 5.3 validation failed at time of submit.
  - `422 ROUTE_UNRESOLVED`: Org chart missing required approver head.
  - `422 COMBINATION_NOT_AVAILABLE`: Selected role combination deactivated or deleted.

---

## 3. Error Code Catalog & User-Facing Text

| HTTP Status | Error Code | Meaning / User-Facing Resolution |
| :--- | :--- | :--- |
| `400` | `IDEMPOTENCY_KEY_REQUIRED` | Submission header missing. Client should generate UUID. |
| `400` | `INVALID_PARAMETERS` | One or more parameters are malformed. |
| `400` | `DATE_IN_FUTURE` | Requisition creation date cannot be set in the future. |
| `404` | `DRAFT_NOT_FOUND` | Draft does not exist or caller does not own it. |
| `409` | `DRAFT_VERSION_CONFLICT` | "This draft was modified in another window. Refreshing latest changes..." |
| `409` | `ESTIMATE_CHANGED` | "Salary bands updated while drafting. Review latest estimate before submitting." |
| `409` | `ALREADY_SUBMITTED` | "This requisition has already been submitted for approval." |
| `409` | `NOT_A_DRAFT` | "Action only permitted on draft requisitions." |
| `422` | `NO_ORG_UNIT` | "Your account is not assigned to an active organization unit. Contact HR." |
| `422` | `VALIDATION_FAILED` | See detailed validation issues list for specific line/field errors. |
| `422` | `ROUTE_UNRESOLVED` | "Approval hierarchy is incomplete for your department. Contact OMS Administrator." |
| `422` | `COMBINATION_NOT_AVAILABLE` | "One or more selected role combinations are no longer active in Salary & Grade masters." |

---

## 4. Frontend Field Mapping Reference

| Frontend NR1 Field (`lib/requisition/types.ts`) | Backend Requisition Field (`oms-backend/src/modules/requisition/`) | Type | Unit |
| :--- | :--- | :--- | :--- |
| `Request.id` | `DraftDocumentResponseDto.id` | `UUID` | — |
| `Request.code` | `DraftDocumentResponseDto.code` | `string` | e.g. `REQ-2026-0005` |
| `Request.status` | `DraftDocumentResponseDto.status` | `enum` | `'DRAFT' \| 'SUBMITTED'` |
| `Request.version` | `DraftDocumentResponseDto.version` | `integer` | 1, 2, ... |
| `Request.justification` | `DraftDocumentResponseDto.justification` | `string \| null` | Up to 500 chars |
| `Line.id` | `DraftLineResponseDto.id` | `UUID` | Client-generated UUID |
| `Line.lineNo` | `DraftLineResponseDto.lineNo` | `integer` | 1, 2, 3... |
| `Line.deploymentId` | `DraftLineResponseDto.deploymentId` | `UUID` | Masters deployment ID |
| `Line.resources` | `DraftLineResponseDto.resources` | `integer` | 1 to 100 |
| `Line.categoryId` | `DraftLineResponseDto.categoryId` | `UUID` | Masters category ID |
| `Line.designationId` | `DraftLineResponseDto.designationId` | `UUID` | Masters designation ID |
| `Line.gradeIds` | `DraftLineResponseDto.gradeIds` | `UUID[]` | Multi-select Grade UUIDs |
| `Line.months` | `DraftLineResponseDto.months` | `integer` | 1 to 36 |
| `Line.maxSalary` | `DraftLineResponseDto.maxSalary` | `integer` | **Minor units (fils)** |
| `Line.maxSalaryGradeId` | `DraftLineResponseDto.maxSalaryGradeId` | `UUID` | Grade that sets max |
| `Line.cost` | `DraftLineResponseDto.cost` | `integer` | **Minor units (fils)** |
| `Line.missing` | `DraftLineResponseDto.missing` | `string[]` | e.g. `['SALARY_RANGE']` |
| `Line.availability` | `DraftLineResponseDto.availability` | `enum` | `'OK' \| 'NO_LONGER_AVAILABLE'` |
| `summary.total` | `RequisitionSummaryDto.total` | `integer` | **Minor units (fils)** |
| `summary.resources` | `RequisitionSummaryDto.resources` | `integer` | Total headcount |
| `summary.lines` | `RequisitionSummaryDto.lines` | `integer` | Line count |
| `summary.costedLines` | `RequisitionSummaryDto.costedLines` | `integer` | Lines with calculated cost |
