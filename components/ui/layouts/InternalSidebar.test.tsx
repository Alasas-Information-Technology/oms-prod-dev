// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getInboxCounts } from "@/lib/approval";
import { requestsApi } from "@/lib/requisition/requests-api";
import { getReviewList } from "@/lib/vendor-compliance/api";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useIsMobile } from "@/components/ui/use-mobile";
import { InternalSidebar } from "./InternalSidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/requests" }));
vi.mock("@/components/ui/use-mobile", () => ({ useIsMobile: vi.fn() }));
vi.mock("@/context/AuthContext", () => {
  const user = { userId: "test-user", roles: ["SUPER_ADMIN"] };
  return { useAuth: () => ({ user }) };
});
vi.mock("@/lib/approval", () => ({ getInboxCounts: vi.fn() }));
vi.mock("@/lib/requisition/requests-api", () => ({ requestsApi: { getOpenCount: vi.fn() } }));
vi.mock("@/lib/vendor-compliance/api", () => ({ getReviewList: vi.fn() }));
vi.mock("./AccountDropdown", () => ({ default: () => null }));
vi.mock("./InternalHeader", () => ({ InternalHeaderUtilities: () => null }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useIsMobile).mockReturnValue(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderCollapsedSidebar() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });
  render(
    <QueryClientProvider client={queryClient}>
      <SidebarProvider defaultOpen={false}>
        <SidebarTrigger />
        <InternalSidebar />
      </SidebarProvider>
    </QueryClientProvider>,
  );

  return screen.getByRole("button", { name: "Toggle Sidebar" });
}

it("loads badges only when their navigation rows are shown and reuses fresh counts", async () => {
  vi.mocked(getInboxCounts).mockResolvedValue({ pending: 2, overdue: 0, delegated: 0 });
  vi.mocked(requestsApi.getOpenCount).mockResolvedValue({ count: 3 });
  vi.mocked(getReviewList).mockResolvedValue({ items: [], total: 0, counts: { WAITING: 4, REJECTED: 0, EXPIRING: 0 } });
  const toggle = renderCollapsedSidebar();
  expect(getInboxCounts).not.toHaveBeenCalled();
  expect(requestsApi.getOpenCount).not.toHaveBeenCalled();
  expect(getReviewList).not.toHaveBeenCalled();

  fireEvent.click(toggle);
  const approvals = screen.getByRole("link", { name: "Approvals" });
  await within(approvals).findByText("2");
  await screen.findByTestId("my-requests-nav-badge");
  expect(getReviewList).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Vendors" }));
  const vendorDocuments = screen.getByRole("link", { name: /Vendor documents to check/ });
  await within(vendorDocuments).findByText("4");

  fireEvent.click(toggle);
  expect(screen.queryByTestId("my-requests-nav-badge")).toBeNull();
  fireEvent.click(toggle);
  await within(screen.getByRole("link", { name: "Approvals" })).findByText("2");
  expect(screen.getByTestId("my-requests-nav-badge")).toHaveTextContent("3");
  expect(screen.getByRole("link", { name: /Vendor documents to check/ })).toHaveTextContent("4");
  expect(getInboxCounts).toHaveBeenCalledTimes(1);
  expect(requestsApi.getOpenCount).toHaveBeenCalledTimes(1);
  expect(getReviewList).toHaveBeenCalledTimes(1);
});

it("cancels pending count requests when their navigation rows become hidden", () => {
  const pending = new Promise<never>(() => {});
  vi.mocked(getInboxCounts).mockReturnValue(pending);
  vi.mocked(requestsApi.getOpenCount).mockReturnValue(pending);
  vi.mocked(getReviewList).mockReturnValue(pending);
  const toggle = renderCollapsedSidebar();
  fireEvent.click(toggle);

  const approvalsSignal = vi.mocked(getInboxCounts).mock.lastCall?.[0];
  const requestsSignal = vi.mocked(requestsApi.getOpenCount).mock.lastCall?.[0];
  expect(approvalsSignal?.aborted).toBe(false);
  expect(requestsSignal?.aborted).toBe(false);

  const vendors = screen.getByRole("button", { name: "Vendors" });
  fireEvent.click(vendors);
  const vendorSignal = vi.mocked(getReviewList).mock.lastCall?.[2];
  expect(vendorSignal?.aborted).toBe(false);

  fireEvent.click(vendors);
  expect(vendorSignal?.aborted).toBe(true);
  expect(approvalsSignal?.aborted).toBe(false);
  expect(requestsSignal?.aborted).toBe(false);

  fireEvent.click(toggle);
  expect(approvalsSignal?.aborted).toBe(true);
  expect(requestsSignal?.aborted).toBe(true);
});

it("waits for the mobile drawer to open and cancels a pending count when it closes", () => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.mocked(useIsMobile).mockReturnValue(true);
  const pending = new Promise<never>(() => {});
  vi.mocked(getInboxCounts).mockReturnValue(pending);
  vi.mocked(requestsApi.getOpenCount).mockReturnValue(pending);
  const toggle = renderCollapsedSidebar();
  expect(getInboxCounts).not.toHaveBeenCalled();

  fireEvent.click(toggle);
  const drawer = screen.getByRole("dialog", { name: "Sidebar" });
  const approvalsSignal = vi.mocked(getInboxCounts).mock.lastCall?.[0];
  expect(approvalsSignal?.aborted).toBe(false);

  fireEvent.click(within(drawer).getByRole("button", { name: "Close navigation" }));
  expect(approvalsSignal?.aborted).toBe(true);
});
