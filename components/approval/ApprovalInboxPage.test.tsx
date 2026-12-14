// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

it("offers one review link per line and exposes the overdue filter in the toolbar", async () => {
  params = new URLSearchParams();
  reviewer = "queue-reviewer";
  vi.mocked(getHubSummary).mockResolvedValue({
    counts: { mine: 2, progress: 2, completed: 1, raised: 0 },
    kpis: { waitingForMe: 2, overdue: 1, inProgress: 2, approvedThisMonth: 1, rejectedThisMonth: 0, avgTurnaroundDays: 1 },
  });
  const parent = { type: "REQUISITION", id: "parent", code: "REQ-TEST" };
  const items = ["one", "two"].map(subjectId => ({
    instanceId: subjectId, subjectType: "REQUISITION_LINE", subjectId, parent,
    title: `Role ${subjectId}`, requester: { userId: "requester", name: "Requester" },
    status: "ACTIVE", round: 1, waitingOn: [], submittedAt: "", ageDays: 1, overdue: subjectId === "two",
    myTask: { taskId: subjectId, allowedActions: subjectId === "one" ? ["APPROVE"] : ["SEND_BACK"] },
    link: "/app/requests/parent?source=queue#detail",
  }));
  vi.mocked(getHubInstances).mockResolvedValue({
    items, groups: [{ parent, items, totalLines: 2, waitingForMe: 2 }], page: 1, pageSize: 20, total: 2,
  });
  render(<QueryClientProvider client={new QueryClient()}><ApprovalInboxPage /></QueryClientProvider>);
  const rows = await screen.findAllByRole("article");
  expect(rows.map(row => within(row).getAllByRole("link").map(link => link.getAttribute("href")))).toEqual([
    ["/app/requests/parent?source=queue&review=1&lineId=one#detail"],
    ["/app/requests/parent?source=queue&review=1&lineId=two#detail"],
  ]);
  expect(within(rows[1]).queryByRole("checkbox")).toBeNull();
  const summary = within(screen.getByRole("complementary", { name: "Approval summary" }));
  expect(await summary.findByText("Approved this month")).toBeVisible();
  expect(summary.queryByRole("button")).toBeNull();
  const toolbar = within(screen.getByRole("group", { name: "Approval filters and refresh" }));
  const overdue = toolbar.getByRole("button", { name: "Overdue only" });
  expect(overdue).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(overdue);
  expect(new URLSearchParams(window.location.search).get("overdue")).toBe("true");
});
