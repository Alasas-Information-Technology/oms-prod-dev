# Requisition V4 Discovery

### a) Route to Component Map

| Route | Page File | Main Component |
| :--- | :--- | :--- |
| `/app/requests` | `app/app/requests/page.tsx` | `<RequestsList />` |
| `/app/requests/mine` | `app/app/requests/mine/page.tsx` | `<RequestsList />` |
| `/app/requests/new` | `app/app/requests/new/page.tsx` | `<RequestBuilder />` |
| `/app/requests/mine/new` | `app/app/requests/mine/new/page.tsx` | `<RequestBuilder />` |
| `/app/requests/{requestId}` | `app/app/requests/[id]/page.tsx` | `<RequestDetail />` |
| `/app/approvals` | `app/app/approvals/page.tsx` | `<ApprovalsWorkspace />` |
| `/app/approvals/{requestId}`| `app/app/approvals/[id]/page.tsx`| `<ApprovalsWorkspace />` |
| `/app/hr-review` | `app/app/hr-review/page.tsx` | `<HrReviewWorkspace />` |
| `/app/hr-review/{requestId}/send-back` | `app/app/hr-review/[requestId]/send-back/page.tsx` | `<HrSendBackWorkspace />` |

### b) The Two Data Layers

**1. `components/oms/requests/request.types.ts` & `mappers.ts`**
- **Types Defined:** `OmsRequest`, `RequestLine`, legacy Requisition status strings.
- **Components using it:** `RequestWorkspace`, `RequestsTable`, `PostHrDocumentPack`, `PortfolioSnapshot`, `RequestExpandedDetails`.
- **Tests covering it:** None.
- **What it does:** Acts as an adapter mapping generic `OmsRequest` shapes to older UI list screens.

**2. `components/oms/requests/foundation/requisition.*`**
- **Types Defined:** `RequisitionDetail`, `LineStatus`, `FundingRoute`, `CandidateRoute`, `ApprovalGateMode`.
- **Components using it:** `RequestsList`, `RequestBuilder`, `RequestDetail`, `ApprovalsWorkspace`, `HrReviewWorkspace`.
- **Tests covering it:** `requisition-foundation.test.ts`.
- **What it does:** Provides strict types for the exact specific state machines, budget figures in fils, and precise route branching rules required by the v4 spec.

**Recommendation:** **Keep the `foundation` layer.** It is tested, strongly typed for the strict monetary and approval logic demanded by the v4 spec, whereas the older layer relies on generic, untested mappers.

### c) UI Component Availability

- **ReapprovalRoute:** Exists (`import { ReapprovalRoute } from "@/components/oms/clarification/ReapprovalRoute"`).
- **Fund-state pill:** Exists (`import { FundStateBadge } from "@/components/oms/budget/FundStateBadge"`).
- **4px progress rail:** Exists (`import { InterviewProgressRail } from "@/components/oms/interviews/rail/InterviewProgressRail"`).
- **Amount:** Exists (`import { Amount } from "@/components/oms/budget/Amount"`).
- **AttachmentList:** Exists (`import { AttachmentList } from "@/components/oms/clarification/AttachmentList"`).
- **lib/money.ts:** Exists (`import { formatAmount } from "@/lib/money"`).
- **Drawer/Sheet:** Exists (`import { Sheet } from "@/components/ui/sheet"`).
- **Tabs:** Exists (`import { Tabs } from "@/components/ui/tabs"`).
- **Badge/Status chip:** Exists (`import { Badge } from "@/components/ui/badge"`).
- **Table:** Exists (`import { DataTable } from "@/components/shared/DataTable"`).
- **Empty state:** **Does not exist** as a standalone reusable component (e.g. `EmptyState.tsx`); must be built per page or extracted from older screens.

### d) Icon Library

The project uses **lucide-react**.

### e) Mock Budget Figures

Mock budget figures come from `src/lib/demo-data/org.ts` via the `BUDGET_LINES` constant.
**Match with `tbl_Budget_Balance`:** They **do not fully match**. The mock data uses `allocated`, `committed`, `spent`, and `available`. It is missing the `reserved` and `locked` states defined in `tbl_Budget_Balance` (and needed by section 3.13 of the spec).

### f) Usage of Legacy Workspace/Dialog Components

- `NewRequisitionDialog.tsx`: Still used in `app/app/dashboard/page.tsx` (the main dashboard).
- `CreateRequisitionWorkspace.tsx`: **Not used anywhere** in the current active routes (it is orphaned dead code).

### g) Conflicts Between the Spec and What Exists

1. The spec requires budget tracking of `reserved` and `locked` statuses upon approval (3.13), but the current mock data (`BUDGET_LINES`) doesn't support these states yet.
2. The spec (3.11) parameterizes `autoCloseDays`, `amberDays`, and `redDays`, but no such configuration file or mechanism currently exists for requisition-specific variables.

### h) WORK LOCATION and DOCUMENT TYPE Masters

- **WORK LOCATION:** Not found anywhere in the repository. There is no mock data, type, or page corresponding to a work location master.
- **DOCUMENT TYPE:** Found a mock named `TEMPORARY_DOCUMENT_TYPES` inside `components/oms/requests/temporary-lookups.ts`. It does not have an API endpoint or table structure defined.

### i) Identifying a "Section" Level Org Unit

The mock data (`src/lib/demo-data/org.ts`) supports `ORGANIZATION`, `BUSINESS_UNIT`, and `DEPARTMENT` types. **There is no `SECTION` type** defined in the current mock data to let us determine if an `OrgUnit` marks a "section" level.

### j) Existing Settings Mechanism for Section 3.11

There is an existing settings module (`app/app/administration/settings` utilizing `tbl_Security_Settings` and `lib/types/security-settings.types.ts`). However, since `tbl_Security_Settings` is strictly for security configuration, mixing requisition business logic (like SLA days) into it would be an architectural mismatch. A separate configuration table or static config module is needed.

---

### Questions for DIEZ

1. Since there is no master for `WORK_LOCATION`, what mock values should we use for work locations in the meantime?
2. The current `OrgUnit` mock data does not include a `SECTION` type. How should we identify if a requestor sits in a section without this type?
3. The mock `BUDGET_LINES` data is missing `reserved` and `locked` values required by section 3.13 of the spec. Should we modify the mock data structure to include these?
4. `CreateRequisitionWorkspace.tsx` is completely orphaned. Should we delete it now?
5. Given that `tbl_Security_Settings` is for security purposes, should we create a new `requisition.tbl_Requisition_Settings` table, or handle the Section 3.11 values strictly in a static configuration file for this mock build?
