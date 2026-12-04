// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { listJobDescriptions, searchDesignations } from "@/lib/request-flow/api";
import JobDescriptionsSettingsPage from "./page";

vi.mock("@/lib/request-flow/api", () => ({
  getCatalog: vi.fn().mockResolvedValue({ functionalAreas: [] }),
  listJobDescriptions: vi.fn().mockResolvedValue({ items: [] }),
  readApiError: vi.fn(),
  searchDesignations: vi.fn(),
}));

it("lets users clear a search from the filters and keeps the results associated with their tab", async () => {
  render(<JobDescriptionsSettingsPage />);
  await screen.findByTestId("jd-table");

  const filters = screen.getByRole("group", { name: "Job description filters" });
  const search = within(filters).getByRole("searchbox", { name: "Search job descriptions" });
  fireEvent.change(search, { target: { value: "engineer" } });
  await waitFor(() => expect(listJobDescriptions).toHaveBeenLastCalledWith(
    expect.objectContaining({ q: "engineer", missing: false }),
  ));

  fireEvent.click(within(filters).getByRole("button", { name: "Clear filters" }));
  expect(search).toHaveValue("");
  await userEvent.click(screen.getByRole("tab", { name: "Missing" }));
  await waitFor(() => expect(listJobDescriptions).toHaveBeenLastCalledWith(
    expect.objectContaining({ q: undefined, missing: true }),
  ));
  expect(await screen.findByRole("tabpanel", { name: "Missing" })).toHaveTextContent("No missing combinations in use.");
});

it("ignores an earlier search that finishes after the filters are cleared", async () => {
  render(<JobDescriptionsSettingsPage />);
  await screen.findByTestId("jd-table");

  let finishSearch!: (value: Awaited<ReturnType<typeof listJobDescriptions>>) => void;
  vi.mocked(listJobDescriptions).mockImplementationOnce(() => new Promise(resolve => {
    finishSearch = resolve;
  }));
  const search = screen.getByRole("searchbox", { name: "Search job descriptions" });
  fireEvent.change(search, { target: { value: "engineer" } });
  await waitFor(() => expect(finishSearch).toBeDefined());
  await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  await screen.findByText("No job descriptions found.");

  await act(async () => finishSearch({
    total: 1, page: 1, pageSize: 20, missing: false,
    items: [{
      jdId: "old-search", title: "Stale result", summary: "", responsibilities: "", requirements: "",
      designationId: "d", designationCode: "ENG", designationName: "Engineer", jobFamilyId: "f", familyName: "Technology",
      versionNo: 1, isActive: true, rowVersion: "1", createdAt: "2026-11-30", modifiedAt: null,
    }],
  }));
  expect(screen.queryByText("Stale result")).toBeNull();
});

it("removes previous designation matches as soon as the search changes", async () => {
  vi.mocked(searchDesignations)
    .mockResolvedValueOnce([{ id: "engineer", code: "ENG", name: "Engineer", summary: null }])
    .mockResolvedValueOnce([]);

  render(<JobDescriptionsSettingsPage />);
  await screen.findByTestId("jd-table");
  await userEvent.click(screen.getByRole("button", { name: "Add job description" }));

  const drawer = within(await screen.findByRole("dialog", { name: "Add job description" }));
  const search = drawer.getByRole("textbox", { name: "Designation" });
  fireEvent.change(search, { target: { value: "engineer" } });
  expect(await drawer.findByRole("button", { name: "Engineer" })).toBeVisible();

  fireEvent.change(search, { target: { value: "writer" } });
  expect(drawer.queryByRole("button", { name: "Engineer" })).toBeNull();
  expect(drawer.getByText("Searching designations…")).toBeVisible();
  expect(await drawer.findByText("No matching designations. Try a different search.")).toBeVisible();
});
