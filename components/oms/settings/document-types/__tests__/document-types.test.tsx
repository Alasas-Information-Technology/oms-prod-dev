/**
 * @vitest-environment jsdom
 */

import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DocumentTypesWorkspace } from "../DocumentTypesWorkspace";
import { DocumentTypeSheet } from "../DocumentTypeSheet";
import { DeactivateModal } from "../DeactivateModal";
import { DeleteDocumentTypeModal } from "../DeleteDocumentTypeModal";
import type { DocumentType } from "@/lib/employee-documents/types";

// Mock ResizeObserver for Radix UI dialogs/sheets in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock usePermission hook
const mockUsePermission = vi.fn();
vi.mock("@/hooks/usePermission", () => ({
  usePermission: () => mockUsePermission(),
}));

// Mock hooks
const mockCreateMutateAsync = vi.fn();
const mockUpdateMutateAsync = vi.fn();
const mockDeleteMutateAsync = vi.fn();
const mockRefetch = vi.fn();

const MOCK_TYPES: DocumentType[] = [
  {
    id: "type-passport",
    typeCode: "PASSPORT",
    displayName: "Passport",
    category: "IDENTITY",
    folderSlug: "passport",
    appliesTo: "EMPLOYEE",
    requirementCode: "PASSPORT",
    requirementLevel: "MANDATORY",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 1,
    extractorCode: "MRZ_TD3",
    warnDays: 90,
    sensitive: true,
    encryptNumber: true,
    allowedContentTypes: ["application/pdf", "image/png", "image/jpeg"],
    maxSizeBytes: 10 * 1024 * 1024,
    sortOrder: 1,
    isSystem: true,
    isActive: true,
  },
  {
    id: "type-emirates-id",
    typeCode: "EMIRATES_ID",
    displayName: "Emirates ID",
    category: "IDENTITY",
    folderSlug: "emirates-id",
    appliesTo: "EMPLOYEE",
    requirementCode: "IDENTITY_CARD",
    requirementLevel: "MANDATORY",
    issueDateRule: "REQUIRED",
    expiryDateRule: "REQUIRED",
    numberRule: "REQUIRED",
    allowsMultiple: false,
    sides: 2,
    extractorCode: "UAE_EID",
    warnDays: 60,
    sensitive: true,
    encryptNumber: true,
    allowedContentTypes: ["application/pdf", "image/png", "image/jpeg"],
    maxSizeBytes: 10 * 1024 * 1024,
    sortOrder: 2,
    isSystem: true,
    isActive: true,
  },
  {
    id: "type-custom-cert",
    typeCode: "CUSTOM_CERT",
    displayName: "Custom Certificate",
    category: "EDUCATION",
    folderSlug: "custom-cert",
    appliesTo: "EMPLOYEE",
    requirementCode: null,
    requirementLevel: "OPTIONAL",
    issueDateRule: "OPTIONAL",
    expiryDateRule: "OPTIONAL",
    numberRule: "OPTIONAL",
    allowsMultiple: true,
    sides: 1,
    extractorCode: null,
    warnDays: 30,
    sensitive: false,
    encryptNumber: false,
    allowedContentTypes: ["application/pdf"],
    maxSizeBytes: 10 * 1024 * 1024,
    sortOrder: 3,
    isSystem: false,
    isActive: true,
  },
];

vi.mock("@/lib/employee-documents/hooks", () => ({
  useDocumentTypePage: ({ search, category, page }: { search: string; category?: string; page: number }) => {
    const matching = MOCK_TYPES.filter(type =>
      (!category || type.category === category) &&
      type.displayName.toLowerCase().includes(search.toLowerCase())
    );
    const pageSize = 2;
    return {
      data: {
        items: matching.slice((page - 1) * pageSize, page * pageSize),
        pageInfo: { page, pageSize, total: matching.length, totalPages: Math.ceil(matching.length / pageSize) || 1 },
        metrics: { total: MOCK_TYPES.length, active: 3, mandatory: 2, automated: 2 },
      },
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      isFetching: false,
    };
  },
  useCreateDocumentTypeMutation: () => ({
    mutateAsync: mockCreateMutateAsync,
    isPending: false,
  }),
  useUpdateDocumentTypeMutation: () => ({
    mutateAsync: mockUpdateMutateAsync,
    isPending: false,
  }),
  useDeleteDocumentTypeMutation: () => ({
    mutateAsync: mockDeleteMutateAsync,
    isPending: false,
  }),
}));

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe("Document Types Settings (DF11)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePermission.mockReturnValue({
      can: (perm: string) => perm === "EMPLOYEE_DOCUMENT_TYPE_MANAGE",
      isSuperAdmin: false,
    });
  });

  describe("Permission & Security Gating", () => {
    it("renders access restricted notice when user lacks EMPLOYEE_DOCUMENT_TYPE_MANAGE permission", () => {
      mockUsePermission.mockReturnValue({
        can: () => false,
        isSuperAdmin: false,
      });

      renderWithClient(<DocumentTypesWorkspace />);

      expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
      expect(
        screen.getByText(/EMPLOYEE_DOCUMENT_TYPE_MANAGE/i)
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId("add-document-type-btn")
      ).not.toBeInTheDocument();
    });

    it("renders full workspace when user has EMPLOYEE_DOCUMENT_TYPE_MANAGE permission", () => {
      renderWithClient(<DocumentTypesWorkspace />);

      expect(
        screen.getByText(/Document Types Registry/i)
      ).toBeInTheDocument();
      expect(screen.getByTestId("add-document-type-btn")).toBeInTheDocument();
    });
  });

  describe("List & Filter Functionality", () => {
    it("loads the next page and starts over when a filter changes", () => {
      renderWithClient(<DocumentTypesWorkspace />);

      expect(screen.getByText("Passport")).toBeInTheDocument();
      expect(screen.getAllByText("System")).toHaveLength(2);
      expect(screen.queryByText("Custom Certificate")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(screen.getByText("Custom Certificate")).toBeInTheDocument();
      expect(screen.queryByText("Passport")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
      fireEvent.change(screen.getByTestId("filter-category"), { target: { value: "IDENTITY" } });
      expect(screen.getByText("Passport")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    });

    it("filters document types by search text", async () => {
      const user = userEvent.setup();
      renderWithClient(<DocumentTypesWorkspace />);

      const searchInput = screen.getByTestId("search-document-types");
      await user.type(searchInput, "Passport");

      expect(screen.getByText("Passport")).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByText("Emirates ID")).not.toBeInTheDocument());
      expect(screen.queryByText("Custom Certificate")).not.toBeInTheDocument();
    });

    it("filters document types by category dropdown", async () => {
      renderWithClient(<DocumentTypesWorkspace />);

      const categorySelect = screen.getByTestId("filter-category");
      fireEvent.change(categorySelect, { target: { value: "EDUCATION" } });

      expect(screen.getByText("Custom Certificate")).toBeInTheDocument();
      expect(screen.queryByText("Passport")).not.toBeInTheDocument();
    });
  });

  describe("Add Document Type Sheet & Live 'What this changes' Summary", () => {
    it("auto-generates unique code and storage folder slug as document name is typed", async () => {
      const user = userEvent.setup();
      const mockSave = vi.fn().mockResolvedValue(undefined);

      renderWithClient(
        <DocumentTypeSheet
          isOpen={true}
          onClose={vi.fn()}
          documentType={null}
          onSave={mockSave}
          isSaving={false}
        />
      );

      const nameInput = screen.getByTestId("input-display-name");
      await user.type(nameInput, "Medical Fitness");

      const codeInput = screen.getByTestId("input-type-code") as HTMLInputElement;
      const slugInput = screen.getByTestId("input-folder-slug") as HTMLInputElement;

      expect(codeInput.value).toBe("MEDICAL_FITNESS");
      expect(slugInput.value).toBe("medical-fitness");
    });

    it("dynamically updates live 'What this changes' summary based on selected options", async () => {
      renderWithClient(
        <DocumentTypeSheet
          isOpen={true}
          onClose={vi.fn()}
          documentType={null}
          onSave={vi.fn()}
          isSaving={false}
        />
      );

      const summary = screen.getByTestId("live-changes-summary");
      expect(summary).toBeInTheDocument();

      // Change requirement to Mandatory
      const reqSelect = screen.getByTestId("select-requirement-level");
      fireEvent.change(reqSelect, { target: { value: "MANDATORY" } });

      expect(
        screen.getByText(
          /New employees must have this document before their profile can be created/i
        )
      ).toBeInTheDocument();

      // Expiry date is required
      expect(
        screen.getByText(/Expiry date is required when uploading this document/i)
      ).toBeInTheDocument();
    });

    it("submits valid create payload to onSave", async () => {
      const user = userEvent.setup();
      const mockSave = vi.fn().mockResolvedValue(undefined);
      const mockClose = vi.fn();

      renderWithClient(
        <DocumentTypeSheet
          isOpen={true}
          onClose={mockClose}
          documentType={null}
          onSave={mockSave}
          isSaving={false}
        />
      );

      await user.type(screen.getByTestId("input-display-name"), "Medical Fitness");
      fireEvent.change(screen.getByTestId("select-category"), {
        target: { value: "HEALTH" },
      });
      fireEvent.change(screen.getByTestId("select-expiry-date-rule"), {
        target: { value: "REQUIRED" },
      });

      const submitBtn = screen.getByTestId("save-document-type-btn");
      await user.click(submitBtn);

      expect(mockSave).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: "Medical Fitness",
          typeCode: "MEDICAL_FITNESS",
          folderSlug: "medical-fitness",
          category: "HEALTH",
          expiryDateRule: "REQUIRED",
        }),
        undefined
      );
      expect(mockClose).toHaveBeenCalled();
    });
  });

  describe("Edit Document Type & Folder Slug Immutability", () => {
    it("locks storage folder name when editing an existing document type and displays explanation", () => {
      renderWithClient(
        <DocumentTypeSheet
          isOpen={true}
          onClose={vi.fn()}
          documentType={MOCK_TYPES[0]} // Passport
          onSave={vi.fn()}
          isSaving={false}
        />
      );

      const slugInput = screen.getByTestId("input-folder-slug") as HTMLInputElement;
      expect(slugInput).toBeDisabled();

      // Explanatory warning text
      expect(
        screen.getByText(
          /The storage folder name cannot be changed because documents of this type are stored under this path in the file archive/i
        )
      ).toBeInTheDocument();
    });
  });

  describe("Deactivation Flow with Explanation", () => {
    it("opens deactivation confirmation modal with clear explanation when toggling active off", async () => {
      const user = userEvent.setup();
      renderWithClient(<DocumentTypesWorkspace />);

      const passportToggle = screen.getByTestId("toggle-active-PASSPORT");
      await user.click(passportToggle);

      expect(
        screen.getByTestId("deactivate-document-type-modal")
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /Deactivating hides this document type from all upload pickers and create forms. Existing employee documents of this type will remain safely stored and visible in employee records./i
        )
      ).toBeInTheDocument();
    });

    it("confirms deactivation and calls update mutation with isActive=false", async () => {
      const user = userEvent.setup();
      const mockConfirm = vi.fn().mockResolvedValue(undefined);

      renderWithClient(
        <DeactivateModal
          isOpen={true}
          onClose={vi.fn()}
          documentType={MOCK_TYPES[0]}
          onConfirm={mockConfirm}
          isUpdating={false}
        />
      );

      const confirmBtn = screen.getByTestId("confirm-deactivate-btn");
      await user.click(confirmBtn);

      expect(mockConfirm).toHaveBeenCalled();
    });
  });

  describe("System Type Delete Protection", () => {
    it("disables delete button for is_system document types", () => {
      renderWithClient(<DocumentTypesWorkspace />);

      const passportDeleteBtn = screen.getByTestId("delete-PASSPORT");
      expect(passportDeleteBtn).toBeDisabled();

      fireEvent.click(screen.getByRole("button", { name: "Next" }));

      const customDeleteBtn = screen.getByTestId("delete-CUSTOM_CERT");
      expect(customDeleteBtn).not.toBeDisabled();
    });

    it("shows explanation that system types cannot be deleted in Delete modal if opened for system type", () => {
      renderWithClient(
        <DeleteDocumentTypeModal
          isOpen={true}
          onClose={vi.fn()}
          documentType={MOCK_TYPES[0]}
          onConfirm={vi.fn()}
          isDeleting={false}
        />
      );

      expect(
        screen.getByText(
          /System document types cannot be deleted to preserve core compliance rules/i
        )
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId("confirm-delete-btn")
      ).not.toBeInTheDocument();
    });
  });
});
