// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { getFunctionalAreaUnits, setUnitFunctionalArea } from "@/lib/request-flow/api";
import type { FunctionalAreaTreeNode } from "@/lib/request-flow/types";
import FunctionalAreasSettingsPage from "./page";

vi.mock("@/lib/request-flow/api", () => ({
  getCatalog: vi.fn().mockResolvedValue({
    functionalAreas: [{ id: "engineering", name: "Engineering" }],
  }),
  getFunctionalAreaUnits: vi.fn(),
  readApiError: vi.fn(),
  setUnitFunctionalArea: vi.fn(),
}));

it("keeps the hierarchy visible while refreshing a mapping", async () => {
  const section: FunctionalAreaTreeNode = {
    orgUnitId: "section", name: "Projects", typeText: "Section", own: null,
    inherited: { jobFamilyId: "engineering", name: "Engineering", fromUnitName: "Operations" },
    children: [],
  };
  const department: FunctionalAreaTreeNode = {
    orgUnitId: "dept", name: "Operations", typeText: "Department", inherited: null,
    own: { jobFamilyId: "engineering", name: "Engineering" },
    children: [section],
  };

  let finishRefresh!: (value: { units: FunctionalAreaTreeNode[] }) => void;
  vi.mocked(getFunctionalAreaUnits)
    .mockResolvedValueOnce({ units: [department] })
    .mockImplementationOnce(() => new Promise(resolve => { finishRefresh = resolve; }));
  vi.mocked(setUnitFunctionalArea).mockResolvedValue({ orgUnitId: "dept", jobFamilyId: null });

  render(<FunctionalAreasSettingsPage />);
  await userEvent.click(await screen.findByRole("button", { name: "Clear functional area for Operations" }));

  expect(setUnitFunctionalArea).toHaveBeenCalledWith("dept", null);
  expect(screen.getByText("Updating functional area for Operations")).toBeInTheDocument();
  expect(screen.getByTestId("fa-unit-status-section")).toHaveTextContent("From Operations: Engineering");
  expect(screen.getByRole("combobox", { name: "Functional area for Projects" })).toBeDisabled();
  await act(async () => finishRefresh({ units: [{ ...department, own: null, children: [{ ...section, inherited: null }] }] }));

  expect(screen.getByTestId("fa-unit-status-section")).toHaveTextContent("No functional area mapped");
  expect(screen.getByRole("combobox", { name: "Functional area for Projects" })).toBeEnabled();
});
