/** @vitest-environment jsdom */
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmployeesWorkspace } from "../EmployeesWorkspace";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  getEmployees: vi.fn(),
  getEmployeeKpis: vi.fn(),
  getEmployeeFilterOptions: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@/hooks/usePermission", () => ({
  usePermission: () => ({ can: () => false }),
}));

vi.mock("@/components/ui/layouts/page-bar-context", () => ({
  PageBarBreadcrumbs: () => null,
}));

vi.mock("@/lib/employee-documents/photo", () => ({
  photoUrl: () => "",
}));

vi.mock("@/lib/api/employees", async (original) => ({
  ...(await original<typeof import("@/lib/api/employees")>()),
  getEmployees: mocks.getEmployees,
  getEmployeeKpis: mocks.getEmployeeKpis,
  getEmployeeFilterOptions: mocks.getEmployeeFilterOptions,
}));

beforeEach(() => {
  Object.assign(globalThis, { React });
  vi.resetAllMocks();
  mocks.getEmployeeFilterOptions.mockResolvedValue({
    jobTitles: ["FM HELPDESK OPERATOR", "ELECTRICAL ENGINEER"],
    departments: ["Engineering & Sustainability"],
  });
  mocks.getEmployeeKpis.mockResolvedValue({
    ALL: 24,
    ACTIVE: 20,
    ON_LEAVE: 2,
    INACTIVE: 2,
  });
  mocks.getEmployees.mockResolvedValue({
    items: [
      {
        id: "emp-1",
        employeeId: "1079851",
        fullName: "Atul Chausariya",
        firstName: "Atul",
        lastName: "Chausariya",
        dateOfJoin: "2025-01-01",
        employmentType: "TEMPORARY",
        status: "ACTIVE",
        companyName: "DIEZ",
        designation: "FM HELPDESK OPERATOR",
        department: "Engineering & Sustainability",
        businessUnit: "Property Management",
        section: null,
        orgUnitId: null,
        location: "Dubai",
        siteCode: null,
        shift: null,
        outsourced: true,
        email: null,
        phone: null,
      },
    ],
    pagination: {
      page: 1,
      pageSize: 12,
      total: 24,
      totalPages: 2,
    },
  });
});

afterEach(cleanup);

describe("EmployeesWorkspace Outsourced Personnel layout", () => {
  it("renders the Outsourced Personnel header, count badge, department label, search bar, and card details", async () => {
    render(<EmployeesWorkspace />);

    expect(
      await screen.findByRole("heading", { name: "Outsourced Personnel" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Showing 1 of 24 outsourced personnel")).toBeInTheDocument();
    expect(screen.getByText("Engineering & Sustainability")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Search by name, ID, role or team..."),
    ).toBeInTheDocument();
    expect(screen.getByText("#1079851 · Outsourced")).toBeInTheDocument();
    expect(screen.getByText("Atul Chausariya")).toBeInTheDocument();
    expect(screen.getByText("FM HELPDESK OPERATOR")).toBeInTheDocument();
    expect(screen.getByText("Property Management · Engineering & Sustainability")).toBeInTheDocument();
    expect(screen.getByText("Dubai")).toBeInTheDocument();
    expect(screen.getByText("No email provided")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View Profile" }));
    expect(mocks.push).toHaveBeenCalledWith("/app/employees/emp-1");

    fireEvent.click(screen.getByRole("radio", { name: "Table View" }));
    await waitFor(() =>
      expect(screen.getByRole("columnheader", { name: "Employee Name" })).toBeInTheDocument(),
    );
  });

  it("renders Outsourced personnel pagination controls and requests the next page when clicked", async () => {
    render(<EmployeesWorkspace />);

    const pagination = await screen.findByRole("navigation", {
      name: "Outsourced personnel pagination",
    });

    expect(pagination).toBeInTheDocument();
    expect(screen.getByText("Showing 1–12 of 24 outsourced personnel")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    await waitFor(() =>
      expect(mocks.getEmployees).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2, pageSize: 12 }),
      ),
    );
  });
});
