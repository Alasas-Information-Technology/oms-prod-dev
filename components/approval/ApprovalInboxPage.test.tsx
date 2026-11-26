// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { ApprovalInboxPage } from "./ApprovalInboxPage";
import { getHubInstances, getHubSummary } from "@/lib/approval/api";

let reviewer = "reviewer";
let params = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/app/approvals",
  useSearchParams: () => params,
}));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: { userId: reviewer } }) }));
vi.mock("@/lib/approval/api", () => ({ getHubInstances: vi.fn(), getHubSummary: vi.fn() }));
vi.mock("./hub/HubEmptyState", () => ({ HubEmptyState: () => <p>Queue is empty</p> }));

it("renders the queue before its summary and retains the queue during a filter request", async () => {
  vi.mocked(getHubSummary).mockReturnValue(new Promise(() => {}));
  vi.mocked(getHubInstances)
    .mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 })
    .mockReturnValueOnce(new Promise(() => {}));
  const client = new QueryClient();
  const page = () => <QueryClientProvider client={client}><ApprovalInboxPage /></QueryClientProvider>;
  const view = render(page());
  await screen.findByText("Queue is empty");
  params = new URLSearchParams("overdue=true");
  view.rerender(page());
  await waitFor(() => expect(getHubInstances).toHaveBeenCalledTimes(2));
  expect(screen.getByText("Queue is empty")).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("Updating Needs my action");
  expect(getHubSummary).toHaveBeenCalledTimes(1);
  expect(getHubSummary).toHaveBeenCalledWith(undefined, expect.anything());
});

it("clears the previous account's queue while loading the next reviewer", async () => {
  params = new URLSearchParams();
  reviewer = "first";
  const row = {
    instanceId: "one", subjectType: "REQUISITION", subjectId: "one", title: "First reviewer's request",
    requester: { userId: "requester", name: "Requester" }, status: "ACTIVE", round: 1, waitingOn: [],
    submittedAt: "2026-11-25", ageDays: 1, overdue: false, myTask: null, link: "/app/requests/one",
  };
  vi.mocked(getHubInstances).mockResolvedValueOnce({ items: [row], total: 1, page: 1, pageSize: 20 })
    .mockReturnValueOnce(new Promise(() => {}));
  const client = new QueryClient();
  const page = () => <QueryClientProvider client={client}><ApprovalInboxPage /></QueryClientProvider>;
  const view = render(page());
  await screen.findByText(row.title);
  reviewer = "second";
  view.rerender(page());
  expect(screen.queryByText(row.title)).toBeNull();
});
