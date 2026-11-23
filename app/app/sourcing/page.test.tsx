// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import SourcingCasesPage from "./page";
import { getCases } from "@/lib/sourcing/api";
import type { SourcingCasesResponse } from "@/lib/sourcing/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: { userId: "reviewer", permissions: ["SOURCING_VIEW_ALL"] }, isLoading: false }),
}));
vi.mock("@/lib/sourcing/api", () => ({ getCases: vi.fn() }));

it("loads the authorized scope once and keeps the previous view while a debounced search fetches", async () => {
  const response: SourcingCasesResponse = {
    counts: { TO_INVITE: 0, COLLECTING: 0, CVS_RECEIVED: 0, CLOSED: 0 },
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
  };
  const loadCases = vi.mocked(getCases);
  let finishSearch!: (value: SourcingCasesResponse) => void;
  loadCases.mockResolvedValueOnce(response).mockImplementationOnce(
    () => new Promise((resolve) => { finishSearch = resolve; })
  );
  const client = new QueryClient();
  render(<QueryClientProvider client={client}><SourcingCasesPage /></QueryClientProvider>);

  await screen.findByText(/Nothing to invite/);
  expect(loadCases).toHaveBeenCalledTimes(1);
  expect(loadCases.mock.calls[0][0].scope).toBe("all");
  const search = screen.getByRole("textbox", { name: "Search sourcing cases" });
  fireEvent.change(search, { target: { value: "Inter" } });
  fireEvent.change(search, { target: { value: "Interim" } });
  expect(loadCases).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(loadCases).toHaveBeenCalledTimes(2));
  expect(loadCases.mock.calls[1][0].q).toBe("Interim");
  expect(screen.getByText(/Nothing to invite/)).toBeVisible();
  finishSearch(response);
  await waitFor(() => expect(screen.queryByText(/Updating sourcing cases/)).toBeNull());
});
