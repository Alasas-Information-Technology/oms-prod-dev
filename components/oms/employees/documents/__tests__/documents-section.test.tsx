/**
 * @vitest-environment jsdom
 */

import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { RequirementBanner } from "../RequirementBanner";
import { RequiredDocumentCards } from "../RequiredDocumentCards";
import { OtherDocumentsList } from "../OtherDocumentsList";
import { AddDocumentSheet } from "../AddDocumentSheet";
import { RemoveDocumentModal } from "../RemoveDocumentModal";
import { VersionsDrawer } from "../VersionsDrawer";
import { EmployeeDocumentsSection } from "../EmployeeDocumentsSection";
import { EmployeeDetailHeader } from "@/components/oms/employees/detail/EmployeeDetailHeader";
import { ToDoCard } from "@/components/oms/employees/detail/ToDoCard";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { assertAnalyzeResponse } from "@/lib/employee-documents/analyze-contract";

import type {
  AnalyzeResponse,
  DocumentType,
  EmployeeDocumentItem,
  EvaluatedRequirement,
} from "@/lib/employee-documents/types";

/**
 * Analyze responses come only from the contracts captured against the real
 * endpoint (scripts/capture-analyze-contracts.mjs).
 */
function capturedAnalysis(name: string): AnalyzeResponse {
  const raw = JSON.parse(
    readFileSync(join(process.cwd(), "test", "contracts", "analyze", `${name}.json`), "utf8")
  );
  return assertAnalyzeResponse(raw.body.data);
}

// ============================================================================
// FIXTURES
// ============================================================================

const mockDocumentTypes: DocumentType[] = [
  {
    id: "type-eid",
    typeCode: "EMIRATES_ID",
    displayName: "Emirates ID",
    category: "IDENTITY",
    folderSlug: "emirates-id",
    appliesTo: "ALL",
    requirementCode: "IDENTITY_CARD",
    requirementLevel: "MANDATORY",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 2,
    warnDays: 30,
    sensitive: false,
    encryptNumber: true,
    allowedContentTypes: ["image/jpeg", "image/png", "application/pdf"],
    maxSizeBytes: 10485760,
    sortOrder: 1,
    isSystem: true,
    isActive: true,
  },
  {
    id: "type-nid",
    typeCode: "NATIONAL_ID",
    displayName: "National ID",
    category: "IDENTITY",
    folderSlug: "national-id",
    appliesTo: "NON_NATIONAL",
    requirementCode: "IDENTITY_CARD",
    requirementLevel: "MANDATORY",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 2,
    warnDays: 30,
    sensitive: false,
    encryptNumber: true,
    allowedContentTypes: ["image/jpeg", "image/png", "application/pdf"],
    maxSizeBytes: 10485760,
    sortOrder: 2,
    isSystem: true,
    isActive: true,
  },
  {
    id: "type-passport",
    typeCode: "PASSPORT",
    displayName: "Passport",
    category: "PASSPORT",
    folderSlug: "passport",
    appliesTo: "ALL",
    requirementCode: "PASSPORT",
    requirementLevel: "MANDATORY",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 1,
    warnDays: 180,
    sensitive: false,
    encryptNumber: true,
    allowedContentTypes: ["image/jpeg", "image/png", "application/pdf"],
    maxSizeBytes: 10485760,
    sortOrder: 3,
    isSystem: true,
    isActive: true,
  },
  {
    id: "type-visa",
    typeCode: "RESIDENCE_VISA",
    displayName: "Residence Visa",
    category: "VISA",
    folderSlug: "residence-visa",
    appliesTo: "NON_NATIONAL",
    requirementCode: null,
    requirementLevel: "OPTIONAL",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 1,
    warnDays: 60,
    sensitive: true,
    encryptNumber: true,
    allowedContentTypes: ["image/jpeg", "image/png", "application/pdf"],
    maxSizeBytes: 10485760,
    sortOrder: 4,
    isSystem: true,
    isActive: true,
  },
];

const mockSavedDocuments: EmployeeDocumentItem[] = [
  {
    slotId: "slot-eid-1",
    documentId: "doc-eid-1",
    typeCode: "EMIRATES_ID",
    displayName: "Emirates ID",
    category: "IDENTITY",
    documentNumberMasked: "784-••••-•••••••-1",
    issueDate: "2022-01-01",
    expiryDate: "2027-01-01",
    expiryState: "VALID",
    daysRemaining: 300,
    versionNo: 1,
    versionCount: 1,
    dateSource: "EXTRACTED",
    fileId: "file-eid-1",
    fileName: "emirates_id_front_back.pdf",
    fileSize: 1250000,
    sensitive: false,
    subject: { kind: "EMPLOYEE" },
    updatedAt: "2024-01-10T10:00:00Z",
    updatedBy: "System Admin",
  },
  {
    slotId: "slot-visa-1",
    documentId: "doc-visa-1",
    typeCode: "RESIDENCE_VISA",
    displayName: "Residence Visa",
    category: "VISA",
    documentNumberMasked: "201/••••/•••••••",
    issueDate: "2024-02-01",
    expiryDate: "2026-02-01",
    expiryState: "EXPIRING",
    daysRemaining: 15,
    versionNo: 1,
    versionCount: 1,
    dateSource: "EXTRACTED",
    fileId: "file-visa-1",
    fileName: "visa.pdf",
    fileSize: 450000,
    sensitive: true,
    subject: { kind: "EMPLOYEE" },
    updatedAt: "2024-02-01T10:00:00Z",
    updatedBy: "HR Officer",
  },
];

const mockRequirements: EvaluatedRequirement[] = [
  {
    requirementCode: "IDENTITY_CARD",
    requirementLevel: "MANDATORY",
    displayName: "Emirates ID",
    state: "VALID",
    daysRemaining: 300,
    warnDays: 30,
    satisfiedByTypeCode: "EMIRATES_ID",
  },
  {
    requirementCode: "PASSPORT",
    requirementLevel: "MANDATORY",
    displayName: "Passport",
    state: "MISSING",
    daysRemaining: undefined,
    warnDays: 180,
  },
];

// Mock API module
vi.mock("@/lib/employee-documents/api", () => ({
  fetchDocumentTypes: vi.fn(async () => mockDocumentTypes),
  fetchEmployeeDocuments: vi.fn(async () => mockSavedDocuments),
  fetchEmployeeRequirements: vi.fn(async () => mockRequirements),
  fetchDocumentVersions: vi.fn(async () => [
    {
      versionNo: 1,
      documentNumberMasked: "784-••••-•••••••-1",
      issueDate: "2022-01-01",
      expiryDate: "2027-01-01",
      fileId: "file-eid-1",
      fileName: "emirates_id_v1.pdf",
      fileSize: 1250000,
      uploadedAt: "2024-01-10T10:00:00Z",
      uploadedBy: "System Admin",
      dateSource: "EXTRACTED",
      isCurrent: true,
    },
  ]),
  stageEmployeeFile: vi.fn(async () => ({
    stagingId: "stg-test-123",
    fileName: "passport_scan.jpg",
    fileSizeBytes: 1048576,
    sha256: "abc123hash",
    purpose: "DOCUMENT",
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  })),
  // Captured from the real endpoint, never hand-written.
  analyzeStagedFile: vi.fn(async () => capturedAnalysis("emirates-id-front")),
  deleteStagedFile: vi.fn(async () => {}),
  commitEmployeeDocument: vi.fn(async () => mockSavedDocuments[0]),
  correctDocumentDetails: vi.fn(async () => mockSavedDocuments[0]),
  endEmployeeDocument: vi.fn(async () => {
    const error: any = new Error("Mandatory document required");
    error.response = {
      data: {
        code: "MANDATORY_DOCUMENT_REQUIRED",
        message: "This mandatory document is required and cannot be removed without a replacement.",
      },
    };
    throw error;
  }),
  getDocumentDownloadUrl: vi.fn(
    (empId, fileId) => `/api/workforce/employee-files/raw/${fileId}?download=true`
  ),
  getFileDownloadUrl: vi.fn(
    (fileId) => `/api/workforce/employee-files/raw/${fileId}?download=true`
  ),
  getFilePreviewUrl: vi.fn(
    (fileId) => `/api/workforce/employee-files/raw/${fileId}`
  ),
}));

// Mock permissions
let mockUserPermissions = [
  "EMPLOYEE_DOCUMENT_MANAGE",
  "EMPLOYEE_SENSITIVE_VIEW",
  "EMPLOYEE_UPDATE",
];

vi.mock("@/hooks/usePermission", () => ({
  usePermission: () => ({
    can: (perm: string) => mockUserPermissions.includes(perm),
    role: "ADMIN",
  }),
}));

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: Infinity,
      },
    },
  });
}

function renderWithClient(ui: React.ReactElement) {
  const queryClient = createTestQueryClient();
  return {
    ...render(
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    ),
    queryClient,
  };
}

describe("Employee Documents Frontend Modules (DF9)", () => {
  beforeEach(() => {
    mockUserPermissions = [
      "EMPLOYEE_DOCUMENT_MANAGE",
      "EMPLOYEE_SENSITIVE_VIEW",
      "EMPLOYEE_UPDATE",
    ];
  });

  // ==========================================================================
  // TASK 1: RequirementBanner
  // ==========================================================================
  describe("RequirementBanner", () => {
    it("renders nothing when all requirements are satisfied and valid", () => {
      const allValidReqs: EvaluatedRequirement[] = [
        {
          requirementCode: "IDENTITY_CARD",
          requirementLevel: "MANDATORY",
          displayName: "Emirates ID",
          state: "VALID",
          daysRemaining: 120,
          warnDays: 30,
        },
      ];

      const { container } = render(
        <RequirementBanner requirements={allValidReqs} onAddRequirement={() => {}} />
      );
      expect(container.firstChild).toBeNull();
    });

    it("renders danger alert when a mandatory document is expired", () => {
      const expiredReqs: EvaluatedRequirement[] = [
        {
          requirementCode: "IDENTITY_CARD",
          requirementLevel: "MANDATORY",
          displayName: "Emirates ID",
          state: "EXPIRED",
          daysRemaining: -5,
          warnDays: 30,
          satisfiedByTypeCode: "EMIRATES_ID",
        },
      ];

      const onAdd = vi.fn();
      render(<RequirementBanner requirements={expiredReqs} onAddRequirement={onAdd} />);

      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByText("Emirates ID has expired")).toBeInTheDocument();

      const actionBtn = screen.getByRole("button", { name: /Replace Emirates ID/i });
      fireEvent.click(actionBtn);
      expect(onAdd).toHaveBeenCalledWith("EMIRATES_ID");
    });

    it("renders warning alert when a mandatory document is missing", () => {
      const missingReqs: EvaluatedRequirement[] = [
        {
          requirementCode: "PASSPORT",
          requirementLevel: "MANDATORY",
          displayName: "Passport",
          state: "MISSING",
          warnDays: 180,
        },
      ];

      const onAdd = vi.fn();
      render(<RequirementBanner requirements={missingReqs} onAddRequirement={onAdd} />);

      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByText(/1 required document is missing\. Add Passport\./i)).toBeInTheDocument();

      const actionBtn = screen.getByRole("button", { name: /Add Passport/i });
      fireEvent.click(actionBtn);
      expect(onAdd).toHaveBeenCalledWith("PASSPORT");
    });

    it("renders warning alert when a document is expiring inside its window", () => {
      const expiringReqs: EvaluatedRequirement[] = [
        {
          requirementCode: "PASSPORT",
          requirementLevel: "MANDATORY",
          displayName: "Passport",
          state: "EXPIRING",
          daysRemaining: 25,
          warnDays: 180,
          satisfiedByTypeCode: "PASSPORT",
        },
      ];

      render(<RequirementBanner requirements={expiringReqs} onAddRequirement={() => {}} />);
      expect(screen.getByText(/Passport is expiring in 25 days/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Replace Passport/i })).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // TASK 1: RequiredDocumentCards
  // ==========================================================================
  describe("RequiredDocumentCards", () => {
    it("renders segmented control for identity card toggling Emirates ID and National ID", () => {
      const onUpload = vi.fn();
      render(
        <RequiredDocumentCards
          registryTypes={mockDocumentTypes}
          documents={[]}
          requirements={mockRequirements}
          onUpload={onUpload}
          onView={() => {}}
          onReplace={() => {}}
          onVersions={() => {}}
          onCorrectDetails={() => {}}
          onRemove={() => {}}
        />
      );

      const eidTab = screen.getByRole("tab", { name: "Emirates ID" });
      const nidTab = screen.getByRole("tab", { name: "National ID" });
      expect(eidTab).toBeInTheDocument();
      expect(nidTab).toBeInTheDocument();

      fireEvent.click(nidTab);
      expect(nidTab).toHaveAttribute("aria-selected", "true");
      expect(onUpload).toHaveBeenCalledWith("NATIONAL_ID");
    });

    it("renders empty state with 'Choose file' button and 2-side guidance for Emirates ID", () => {
      const onUpload = vi.fn();
      render(
        <RequiredDocumentCards
          registryTypes={mockDocumentTypes}
          documents={[]}
          requirements={mockRequirements}
          onUpload={onUpload}
          onView={() => {}}
          onReplace={() => {}}
          onVersions={() => {}}
          onCorrectDetails={() => {}}
          onRemove={() => {}}
        />
      );

      expect(screen.getByText("No Emirates ID uploaded")).toBeInTheDocument();
      expect(screen.getByText(/Front and Back \(optional\) supported\./i)).toBeInTheDocument();

      const chooseButtons = screen.getAllByRole("button", { name: /Choose file/i });
      expect(chooseButtons.length).toBe(2);

      fireEvent.click(chooseButtons[0]);
      expect(onUpload).toHaveBeenCalledWith("EMIRATES_ID");
    });

    it("renders filled state with masked document number, validity dates, reading tag, and actions", () => {
      const onView = vi.fn();
      const onReplace = vi.fn();
      const onVersions = vi.fn();

      render(
        <RequiredDocumentCards
          registryTypes={mockDocumentTypes}
          documents={mockSavedDocuments}
          requirements={mockRequirements}
          onUpload={() => {}}
          onView={onView}
          onReplace={onReplace}
          onVersions={onVersions}
          onCorrectDetails={() => {}}
          onRemove={() => {}}
        />
      );

      expect(screen.getByText("784-••••-•••••••-1")).toBeInTheDocument();
      expect(screen.getByText("Read from the machine-readable zone ✓")).toBeInTheDocument();

      const viewBtn = screen.getByRole("button", { name: "View" });
      fireEvent.click(viewBtn);
      expect(onView).toHaveBeenCalledWith(mockSavedDocuments[0]);

      const replaceBtn = screen.getByRole("button", { name: "Replace" });
      fireEvent.click(replaceBtn);
      expect(onReplace).toHaveBeenCalledWith(mockSavedDocuments[0]);

      const versionsBtn = screen.getByRole("button", { name: "Versions" });
      fireEvent.click(versionsBtn);
      expect(onVersions).toHaveBeenCalledWith(mockSavedDocuments[0]);
    });

    it("hides Add and Replace action buttons when canManage is false", () => {
      render(
        <RequiredDocumentCards
          registryTypes={mockDocumentTypes}
          documents={mockSavedDocuments}
          requirements={mockRequirements}
          canManage={false}
          onUpload={() => {}}
          onView={() => {}}
          onReplace={() => {}}
          onVersions={() => {}}
          onCorrectDetails={() => {}}
          onRemove={() => {}}
        />
      );

      expect(screen.queryByRole("button", { name: "Replace" })).toBeNull();
      expect(screen.getByRole("button", { name: "View" })).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // TASK 1: OtherDocumentsList
  // ==========================================================================
  describe("OtherDocumentsList", () => {
    it("renders filter bar with Person, Status, and Search filters", () => {
      render(
        <OtherDocumentsList
          documents={mockSavedDocuments}
          registryTypes={mockDocumentTypes}
          familyMembers={[{ key: "fam-1", name: "Spouse" }]}
          onAddDocument={() => {}}
          onView={() => {}}
          onReplace={() => {}}
          onVersions={() => {}}
          onCorrectDetails={() => {}}
          onRemove={() => {}}
        />
      );

      expect(screen.getByPlaceholderText(/Search documents\.\.\./i)).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Employee" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Spouse" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "All" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Expiring" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Expired" })).toBeInTheDocument();
    });

    it("filters documents by search query", async () => {
      const user = userEvent.setup();
      render(
        <OtherDocumentsList
          documents={mockSavedDocuments}
          registryTypes={mockDocumentTypes}
          onAddDocument={() => {}}
          onView={() => {}}
          onReplace={() => {}}
          onVersions={() => {}}
          onCorrectDetails={() => {}}
          onRemove={() => {}}
        />
      );

      const searchInput = screen.getByPlaceholderText(/Search documents\.\.\./i);
      await user.type(searchInput, "Nonexistent");

      expect(screen.getByText("No other documents found")).toBeInTheDocument();
    });

    it("renders sensitive documents locked when canViewSensitive is false", () => {
      render(
        <OtherDocumentsList
          documents={mockSavedDocuments}
          registryTypes={mockDocumentTypes}
          canViewSensitive={false}
          onAddDocument={() => {}}
          onView={() => {}}
          onReplace={() => {}}
          onVersions={() => {}}
          onCorrectDetails={() => {}}
          onRemove={() => {}}
        />
      );

      expect(screen.getByText("Restricted")).toBeInTheDocument();
      expect(screen.getByText("Locked")).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // TASK 2: AddDocumentSheet
  // ==========================================================================
  describe("AddDocumentSheet", () => {
    it("renders the 4-stage indicator (Upload, Security check, Reading, Review)", () => {
      render(
        <AddDocumentSheet
          isOpen={true}
          onClose={() => {}}
          mode="create"
          registryTypes={mockDocumentTypes}
          onSaved={() => {}}
        />
      );

      expect(screen.getByText("Upload")).toBeInTheDocument();
      expect(screen.getByText("Security check")).toBeInTheDocument();
      expect(screen.getByText("Reading")).toBeInTheDocument();
      expect(screen.getByText("Review")).toBeInTheDocument();
    });

    it("renders document type select and Choose file button in initial upload stage", () => {
      render(
        <AddDocumentSheet
          isOpen={true}
          onClose={() => {}}
          mode="create"
          registryTypes={mockDocumentTypes}
          preselectedTypeCode="PASSPORT"
          onSaved={() => {}}
        />
      );

      expect(screen.getByText(/Passport \(Required\)/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Choose file/i })).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // TASK 3: RemoveDocumentModal & Mandatory Guard Message
  // ==========================================================================
  describe("RemoveDocumentModal", () => {
    it("renders confirmation details and refuses removal if mandatory guard is triggered", async () => {
      render(
        <RemoveDocumentModal
          isOpen={true}
          onClose={() => {}}
          document={mockSavedDocuments[0]}
          employeeId="emp-101"
          onRemoved={() => {}}
        />
      );

      expect(screen.getByText(/Remove Emirates ID\?/i)).toBeInTheDocument();

      const removeBtn = screen.getByRole("button", { name: /Remove document/i });
      fireEvent.click(removeBtn);

      await waitFor(() => {
        expect(
          screen.getByText(/This mandatory document is required and cannot be removed without a replacement\./i)
        ).toBeInTheDocument();
      });
    });
  });

  // ==========================================================================
  // TASK 3: VersionsDrawer
  // ==========================================================================
  describe("VersionsDrawer", () => {
    it("displays version history with version numbers, dates in Asia/Dubai, and actions", async () => {
      renderWithClient(
        <VersionsDrawer
          isOpen={true}
          onClose={() => {}}
          document={mockSavedDocuments[0]}
          employeeId="emp-101"
          onViewVersion={() => {}}
        />
      );

      expect(screen.getByText("Version History")).toBeInTheDocument();
      expect(screen.getByText(/Emirates ID · 784-••••-•••••••-1/i)).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText("Version 1")).toBeInTheDocument();
      });

      expect(screen.getByText("System Admin")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /View/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Download/i })).toBeInTheDocument();
      expect(
        screen.getByText(/Versions are immutable audit records\./i)
      ).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // TASK 4: Create wizard mode & 7-Day TTL Expiry Alert
  // ==========================================================================
  describe("EmployeeDocumentsSection in Create Mode", () => {
    it("displays 7-day TTL expiration warning for draft documents older than 7 days", async () => {
      const eightDaysAgo = new Date(Date.now() - 8 * 86400000).toISOString();
      const expiredDraft = {
        slotId: "draft-1",
        fileId: "stg-expired-1",
        typeCode: "PASSPORT",
        displayName: "Passport",
        createdAt: eightDaysAgo,
        category: "PASSPORT",
        issueDate: null,
        expiryDate: null,
        expiryState: "EXPIRED" as const,
        versionNo: 1,
        versionCount: 1,
        dateSource: "MANUAL" as const,
        sensitive: false,
        subject: { kind: "EMPLOYEE" as const },
      };

      renderWithClient(
        <EmployeeDocumentsSection
          mode="create"
          draftDocuments={[expiredDraft]}
        />
      );

      await waitFor(() => {
        expect(
          screen.getByText(/This file was removed after 7 days\. Add it again before completing employee creation\./i)
        ).toBeInTheDocument();
      });
    });
  });

  // ==========================================================================
  // TASK 5: Detail Page Header Chip & To-Do Card Integration
  // ==========================================================================
  describe("EmployeeDetailHeader & ToDoCard Integration", () => {
    it("renders warning chip in EmployeeDetailHeader when mandatory document is expiring", async () => {
      const expiringReq: EvaluatedRequirement = {
        requirementCode: "PASSPORT",
        requirementLevel: "MANDATORY",
        displayName: "Passport",
        state: "EXPIRING",
        daysRemaining: 15,
        warnDays: 180,
      };

      const api = await import("@/lib/employee-documents/api");
      vi.mocked(api.fetchEmployeeRequirements).mockResolvedValueOnce([expiringReq]);

      renderWithClient(
        <EmployeeDetailHeader
          profile={{
            employee: {
              id: "emp-101",
              employeeId: "EMP-001",
              fullName: "Ahmed Al Mansoori",
              firstName: "Ahmed",
              lastName: "Al Mansoori",
              status: "ACTIVE",
              designation: "Senior Engineer",
              department: "Technology",
            },
          } as any}
          employeeId="emp-101"
          canEdit={true}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Passport expires in 15d/i)).toBeInTheDocument();
      });
    });

    it("triggers onOpenDocumentAdd in ToDoCard for missing mandatory document gap", () => {
      const onOpenDocumentAdd = vi.fn();
      const completeness = {
        completedCount: 16,
        totalCount: 18,
        percentage: 88,
        remainingCount: 2,
        tabs: {} as any,
        missingItems: [
          {
            sectionKey: "documents",
            fieldKey: "identityCard",
            label: "Identity Card (Emirates ID)",
            tabKey: "documents" as const,
            severity: "critical" as const,
            actionWord: "Add",
          },
        ],
      };

      render(
        <ToDoCard
          completeness={completeness}
          employeeId="emp-101"
          canEdit={true}
          onNavigateTab={() => {}}
          onOpenDocumentAdd={onOpenDocumentAdd}
        />
      );

      const addBtn = screen.getByRole("button", { name: "Add Identity Card (Emirates ID)" });
      fireEvent.click(addBtn);

      expect(onOpenDocumentAdd).toHaveBeenCalledWith("EMIRATES_ID");
    });
  });
});
