// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  getEmployeeLookups: vi.fn(),
  checkWorkEmail: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/components/ui/layouts/page-bar-context", () => ({
  PageBarBreadcrumbs: () => null,
}));

vi.mock("@/lib/api/employees", () => ({
  getEmployeeLookups: mocks.getEmployeeLookups,
  checkWorkEmail: mocks.checkWorkEmail,
}));

import { EmployeeFormShell, resolveErrorFieldTarget } from "../shell/EmployeeFormShell";

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  mocks.getEmployeeLookups.mockResolvedValue({
    departments: [],
    designations: [],
    grades: [],
    vendors: [],
    managers: [],
    units: [],
  });
  mocks.checkWorkEmail.mockResolvedValue({ available: true });
});

afterEach(cleanup);

describe("EmployeeFormShell new employee layout and Step 1 tabs", () => {
  it("renders the two-column onboarding layout with rail summary, required pills, and Step 1 Identity tab", async () => {
    render(<EmployeeFormShell mode="create" />);

    expect(await screen.findByText("New Employee")).toBeInTheDocument();
    expect(screen.getByText("Unassigned EMP#")).toBeInTheDocument();
    expect(screen.getByTestId("rail-ready-pill")).toHaveTextContent("/ 20 ready");
    expect(screen.getByText("Current")).toBeInTheDocument();
    expect(screen.getByTestId("step-1-heading")).toHaveTextContent("Identity & contact");
    expect(screen.getByText("Section 1 of 5")).toBeInTheDocument();
    expect(screen.getByTestId("step-required-strip")).toBeInTheDocument();

    // Next & Continue are disabled while required fields are empty
    expect(screen.getByRole("button", { name: /Next: Personal details/i })).toBeDisabled();
    expect(screen.getByTestId("continue-btn")).toBeDisabled();

    // Auto-fill and name preview in Identity tab
    fireEvent.click(screen.getByRole("button", { name: "Auto-fill" }));
    const empIdInput = screen.getByTestId("field-employeeId") as HTMLInputElement;
    expect(empIdInput.value).toMatch(/^EMP-\d{4}-\d{4}$/);

    fireEvent.click(screen.getByRole("radio", { name: "Mr" }));
    expect((screen.getByTestId("field-firstName") as HTMLInputElement).value).toBe("");
    expect((screen.getByTestId("field-lastName") as HTMLInputElement).value).toBe("");

    fireEvent.change(screen.getByTestId("field-firstName"), {
      target: { value: "Aarav Nair" },
    });
    expect((screen.getByTestId("field-firstName") as HTMLInputElement).value).toBe("Aarav Nair");
    expect((screen.getByTestId("field-lastName") as HTMLInputElement).value).toBe("");

    fireEvent.change(screen.getByTestId("field-lastName"), {
      target: { value: "Menon" },
    });

    expect(screen.getByText("Mr Aarav Nair Menon")).toBeInTheDocument();
    expect(screen.getByText("Aarav Nair Menon")).toBeInTheDocument();

    // Navigate through all 5 tabs of Step 1
    const nextPersonalBtn = screen.getByRole("button", { name: /Next: Personal details/i });
    expect(nextPersonalBtn).toBeEnabled();
    fireEvent.click(nextPersonalBtn);
    expect(screen.getByText("Section 2 of 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next: Contact & Address/i })).toBeDisabled();

    // Fill required Personal fields (Nationality, Date of birth, Gender)
    fireEvent.click(screen.getByRole("combobox", { name: "Nationality" }));
    fireEvent.click(screen.getByRole("option", { name: "India" }));
    fireEvent.change(screen.getByTestId("field-dateOfBirth"), {
      target: { value: "1992-08-14" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Male" }));
    expect(screen.getByText("170 cm")).toBeInTheDocument();
    expect(screen.getByText("70 kg")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Next: Contact & Address/i }));
    expect(screen.getByText("Section 3 of 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next: Languages/i })).toBeDisabled();
    fireEvent.change(screen.getByTestId("field-workEmail"), {
      target: { value: "aarav.menon@company.com" },
    });
    expect(screen.getByTestId("account-preview-card")).toBeInTheDocument();
    expect(screen.getByTestId("preview-account-status")).toHaveTextContent("INVITED");
    fireEvent.click(screen.getByLabelText("Send 7-day activation link"));
    expect(screen.getByTestId("preview-account-status")).toHaveTextContent("NOT_ACTIVATED");

    fireEvent.click(screen.getByRole("button", { name: /Next: Languages/i }));
    expect(screen.getByText("Section 4 of 5")).toBeInTheDocument();
    expect(screen.getByText("No languages recorded")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: 'Mark "Not recorded"' }));
    expect(screen.getByText('Marked "Not recorded"')).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Next: More details/i }));
    expect(screen.getByText("Section 5 of 5")).toBeInTheDocument();
    expect(screen.getByLabelText("Region of birth")).toBeInTheDocument();
    const dateOfDeathInput = screen.getByTestId("field-dateOfDeath") as HTMLInputElement;
    expect(dateOfDeathInput).toBeEnabled();
    fireEvent.change(dateOfDeathInput, { target: { value: "2024-01-10" } });
    expect(dateOfDeathInput.value).toBe("2024-01-10");
    expect(screen.getByLabelText("Notes")).toBeInTheDocument();

    // Footer controls & last substep Next Step button
    expect(screen.getByTestId("continue-btn")).toBeEnabled();
    expect(screen.getByTestId("continue-btn")).toHaveTextContent(
      "Continue to Career & records",
    );
    expect(screen.getByTestId("create-btn")).toHaveTextContent("Create Employee");

    fireEvent.click(screen.getByRole("button", { name: /Next: Career & records/i }));
    expect(screen.getByTestId("step-2-heading")).toHaveTextContent("Career & records");

    // Step 2: Qualification -> Experience -> Skills -> Awards -> Disciplinary
    expect(
      screen.getByText(/No qualification recorded\. Add an entry or choose/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Missing required")).toBeInTheDocument();
    const step2RequiredStrip = screen.getByTestId("step-required-strip");
    expect(step2RequiredStrip).toHaveTextContent("6 remaining");
    expect(step2RequiredStrip).toHaveTextContent("Degree / Certificate");
    expect(step2RequiredStrip).toHaveTextContent("Institution");
    expect(step2RequiredStrip).not.toHaveTextContent("Joining Date");
    expect(screen.queryByRole("button", { name: "Save entry" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Next: Experience/i })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: /Add qualification/i }));
    expect(screen.getByRole("button", { name: "Save entry" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Degree \/ Certificate/i), {
      target: { value: "B.Sc. Computer Science" },
    });
    expect(step2RequiredStrip).toHaveTextContent("5 remaining");
    expect(step2RequiredStrip).not.toHaveTextContent("Degree / Certificate");
    expect(screen.getByRole("button", { name: /Next: Experience/i })).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Institution/i), {
      target: { value: "Dubai University" },
    });
    expect(step2RequiredStrip).toHaveTextContent("4 remaining");
    expect(step2RequiredStrip).not.toHaveTextContent("Institution");
    const saveEntryBtn = screen.getByRole("button", { name: "Save entry" });
    expect(saveEntryBtn).toBeEnabled();
    fireEvent.click(saveEntryBtn);
    expect(screen.getByText("B.Sc. Computer Science")).toBeInTheDocument();
    expect(step2RequiredStrip).toHaveTextContent("4 remaining");

    fireEvent.click(screen.getByRole("button", { name: /Next: Experience/i }));
    expect(screen.getByText("Section 2 of 5")).toBeInTheDocument();
    expect(screen.queryByText(/Passout Year/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add experience/i }));
    fireEvent.change(screen.getByLabelText(/Company name/i), {
      target: { value: "DIEZ Operations" },
    });
    fireEvent.change(screen.getByLabelText(/Designation \/ Role/i), {
      target: { value: "Senior Operations Lead" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save entry" }));
    expect(screen.getByText("Senior Operations Lead")).toBeInTheDocument();
    expect(screen.getByText("DIEZ Operations")).toBeInTheDocument();
    expect(screen.getByText(/End : Present/i)).toBeInTheDocument();
    expect(screen.queryByText(/Passout Year/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Skills/i }));
    expect(screen.getByText("Section 3 of 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Awards/i }));
    expect(screen.getByText("Section 4 of 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Disciplinary/i }));
    expect(screen.getByText("Section 5 of 5")).toBeInTheDocument();
    expect(screen.getByText(/disciplinary-records/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Family & sponsorship/i }));
    expect(screen.getByTestId("step-3-heading")).toHaveTextContent("Family & sponsorship");
    const step3RequiredStrip = screen.getByTestId("step-required-strip");
    expect(step3RequiredStrip).toHaveTextContent("1 remaining");
    expect(step3RequiredStrip).toHaveTextContent("Full name");
    expect(screen.queryByLabelText(/Full name/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add family member/i }));
    fireEvent.change(screen.getByLabelText(/Full name/i), {
      target: { value: "Amina Al-Mansoor" },
    });
    expect(step3RequiredStrip).toHaveTextContent("0 remaining");
    fireEvent.click(screen.getByRole("button", { name: "Save entry" }));
    expect(screen.getByText("Amina Al-Mansoor")).toBeInTheDocument();
    expect(screen.getByText("Spouse")).toBeInTheDocument();
    expect(screen.getByText(/DOB : ----/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Sponsorship/i }));
    expect(screen.getByText("Section 2 of 3")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Sponsor type/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add sponsorship/i }));
    expect(screen.getByLabelText(/Sponsor type/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Visa \/ Permit number/i), {
      target: { value: "201/2026/1234567" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save entry" }));
    expect(screen.getByText("Company Sponsored")).toBeInTheDocument();
    expect(screen.getByText(/Visa \/ Permit : 201\/2026\/1234567/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Religious leave/i }));
    expect(screen.getByText("Section 3 of 3")).toBeInTheDocument();
    expect(screen.getByLabelText(/Religious leave details/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save details" })).toBeInTheDocument();

    // Step 5: Benefits, housing & assets
    fireEvent.click(screen.getByRole("button", { name: /Benefits, housing & assets/i }));
    expect(screen.getByTestId("step-5-heading")).toHaveTextContent("Benefits, housing & assets");
    expect(screen.getByText("Section 1 of 3")).toBeInTheDocument();
    const step5RequiredStrip = screen.getByTestId("step-required-strip");
    expect(step5RequiredStrip).toHaveTextContent("1 remaining");
    expect(step5RequiredStrip).toHaveTextContent("Benefit");
    expect(screen.queryByRole("group", { name: "Add Benefit Entry" })).not.toBeInTheDocument();

    // Clicking the required pill keeps us on Benefits and opens/targets the add flow
    fireEvent.click(step5RequiredStrip.querySelector("button")!);
    expect(screen.getByText("Section 1 of 3")).toBeInTheDocument();

    // Open Add Benefit Entry form, fill required Benefit field, and save
    fireEvent.click(screen.getByRole("button", { name: /Add benefit/i }));
    expect(screen.getByRole("group", { name: "Add Benefit Entry" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save entry" })).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText("e.g. Air ticket"), {
      target: { value: "Air ticket" },
    });
    fireEvent.change(screen.getByLabelText(/Amount \(AED\)/i), {
      target: { value: "2,800" },
    });
    expect(step5RequiredStrip).toHaveTextContent("0 remaining");
    fireEvent.click(screen.getByRole("button", { name: "Save entry" }));
    expect(screen.getByText("Recorded Benefits")).toBeInTheDocument();
    expect(screen.getByText("AED 2,800")).toBeInTheDocument();

    // Navigate Tenancy -> Assets
    fireEvent.click(screen.getByRole("button", { name: /Next: Tenancy/i }));
    expect(screen.getByText("Section 2 of 3")).toBeInTheDocument();
    expect(screen.getByLabelText(/Name in contract/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Next: Assets/i }));
    expect(screen.getByText("Section 3 of 3")).toBeInTheDocument();
    expect(screen.getByLabelText(/Vehicle number/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /None assigned/i })).toBeInTheDocument();

    // Step 6: Job & approval (Employment -> Placement -> Work setup -> Contract -> Approvals)
    fireEvent.click(screen.getByRole("button", { name: /Next: Job & approval/i }));
    expect(screen.getByTestId("step-6-heading")).toHaveTextContent("Job & approval");
    const joinInput = screen.getByTestId("field-dateOfJoin") as HTMLInputElement;
    expect(joinInput).toBeInTheDocument();
    fireEvent.change(joinInput, { target: { value: "2026-02-01" } });
    expect(joinInput.value).toBe("2026-02-01");
    expect(screen.getByRole("button", { name: /Save & Next: Placement/i })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "PERMANENT" }));
    fireEvent.change(screen.getByTestId("field-companyName"), {
      target: { value: "DIEZ Operations LLC" },
    });
    fireEvent.change(screen.getByTestId("field-offerLetter"), {
      target: { value: "OFR-2026-0419" },
    });
    const nextPlacementBtn = screen.getByRole("button", { name: /Save & Next: Placement/i });
    expect(nextPlacementBtn).toBeEnabled();
    fireEvent.click(nextPlacementBtn);
    expect(screen.getByText("Section 2 of 5")).toBeInTheDocument();
    expect(screen.getByLabelText(/Cost centre/i)).toBeInTheDocument();

    // Jump to Contract & Approvals tabs
    fireEvent.click(screen.getByRole("tab", { name: /Contract/i }));
    expect(screen.getByText("Section 4 of 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+6 months" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Save & Next: Approvals/i }));
    expect(screen.getByText("Section 5 of 5")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "New approval right" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add approval right/i }));
    expect(screen.getByRole("group", { name: "New approval right" })).toBeInTheDocument();
    expect(screen.getByText(/Competent \(3\/5\)/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save approval settings" })).toBeInTheDocument();
  });

  it("resolves create-employee errors to the matching step, section, and fieldKey", () => {
    expect(
      resolveErrorFieldTarget({ field: "workEmail" }, "Validation failed"),
    ).toEqual({
      stepId: 1,
      sectionId: "contact",
      fieldKey: "workEmail",
      label: "Work Email",
    });

    expect(
      resolveErrorFieldTarget(
        new Error("Employee number already exists"),
        "Employee number already exists",
      ),
    ).toEqual({
      stepId: 1,
      sectionId: "identity",
      fieldKey: "employeeId",
      label: "Employee Number",
    });

    expect(
      resolveErrorFieldTarget(
        new Error("Joining date is required"),
        "Joining date is required",
      ),
    ).toEqual({
      stepId: 6,
      sectionId: "employment",
      fieldKey: "dateOfJoin",
      label: "Joining Date",
    });
  });
});
