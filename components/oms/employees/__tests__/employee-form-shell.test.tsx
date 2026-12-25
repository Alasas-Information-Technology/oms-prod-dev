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

import { EmployeeFormShell } from "../shell/EmployeeFormShell";

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn();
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
    fireEvent.click(screen.getByRole("button", { name: /Next: Personal details/i }));
    expect(screen.getByText("Section 2 of 5")).toBeInTheDocument();
    expect(screen.getByLabelText(/Nationality/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Date of birth/)).toBeInTheDocument();
    expect(screen.getByText("170 cm")).toBeInTheDocument();
    expect(screen.getByText("70 kg")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Next: Contact & Address/i }));
    expect(screen.getByText("Section 3 of 5")).toBeInTheDocument();
    expect(screen.getByTestId("field-workEmail")).toBeInTheDocument();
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
    expect(screen.getByLabelText("Notes")).toBeInTheDocument();

    // Footer controls
    expect(screen.getByTestId("continue-btn")).toHaveTextContent(
      "Continue to Career & records",
    );
    expect(screen.getByTestId("create-btn")).toHaveTextContent("Create Employee");
  });
});
