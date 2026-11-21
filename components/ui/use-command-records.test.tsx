// @vitest-environment jsdom

import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getEmployees } from "@/lib/api/employees";
import { orgUnitsApi } from "@/lib/api/organization";
import { requestsApi } from "@/lib/requisition/requests-api";
import { useCommandRecords } from "./use-command-records";

const access = vi.hoisted(() => ({
  user: { userId: "tester", roles: ["SUPER_ADMIN"], permissions: ["*"] },
  isSuperAdmin: true,
}));

vi.mock("@/hooks/usePermission", () => ({
  usePermission: () => ({ ...access, permissions: access.user.permissions }),
}));
vi.mock("@/lib/api/employees", () => ({ getEmployees: vi.fn() }));
vi.mock("@/lib/api/organization", () => ({ orgUnitsApi: { getUnits: vi.fn() } }));
vi.mock("@/lib/requisition/requests-api", () => ({ requestsApi: { list: vi.fn() } }));

describe("command center record search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(orgUnitsApi.getUnits).mockResolvedValue({ data: [], total: 0, page: 1, pageSize: 8, totalPages: 0 });
    access.user = { userId: "tester", roles: ["SUPER_ADMIN"], permissions: ["*"] };
    access.isSuperAdmin = true;
  });

  it("finds and deduplicates records across requisition statuses and employee search", async () => {
    vi.mocked(getEmployees).mockResolvedValue({
      items: [{ id: "p1", employeeId: "E100", fullName: "Alex River" }],
    } as Awaited<ReturnType<typeof getEmployees>>);
    vi.mocked(requestsApi.list).mockImplementation(async ({ tab }) => ({
      items: tab === "IN_PROCESS" ? [] : [
        { id: "r1", requestNo: "REQ-100", title: "River project", allowedActions: ["VIEW"] },
      ],
    }) as Awaited<ReturnType<typeof requestsApi.list>>);

    const { result } = renderHook(() => useCommandRecords(" River ", true));
    await waitFor(() => expect(result.current.records).toEqual([
      { id: "p1", category: "People", title: "Alex River", detail: "E100", href: "/app/employees/p1" },
      { id: "r1", category: "Requests", title: "River project", detail: "REQ-100", href: "/app/requests/r1" },
    ]));
    expect(requestsApi.list).toHaveBeenCalledWith(
      expect.objectContaining({ q: "River", tab: "APPROVED" }), expect.any(AbortSignal)
    );
  });

  it("cancels the previous search and keeps available results when a source fails", async () => {
    vi.mocked(getEmployees).mockImplementation(({ search }) => search === "First"
      ? new Promise(() => {})
      : Promise.reject(new Error("Directory unavailable")));
    vi.mocked(requestsApi.list).mockResolvedValue({
      items: [{ id: "r2", requestNo: "REQ-200", title: "Next request" }],
    } as Awaited<ReturnType<typeof requestsApi.list>>);

    const { rerender, result } = renderHook(({ query }) => useCommandRecords(query, true), {
      initialProps: { query: "First" },
    });
    await waitFor(() => expect(getEmployees).toHaveBeenCalled());
    const signal = vi.mocked(getEmployees).mock.calls[0][1];
    rerender({ query: "Next" });

    expect(signal?.aborted).toBe(true);
    expect(result.current).toEqual({ records: [], pending: true, partialFailure: false });
    await waitFor(() => expect(result.current).toEqual({
      records: [{
        id: "r2", category: "Requests", title: "Next request", detail: "REQ-200", href: "/app/requests/r2",
      }],
      pending: false,
      partialFailure: true,
    }));
  });

  it("finds permitted vendors and organization units without fetching an unfiltered directory", async () => {
    vi.mocked(getEmployees).mockResolvedValue({
      items: [],
    } as unknown as Awaited<ReturnType<typeof getEmployees>>);
    vi.mocked(requestsApi.list).mockResolvedValue({
      items: [],
    } as unknown as Awaited<ReturnType<typeof requestsApi.list>>);
    vi.mocked(orgUnitsApi.getUnits).mockResolvedValue({
      data: [{ orgUnitId: "unit-1", name: "Falcon Operations", code: "FO" }],
    } as Awaited<ReturnType<typeof orgUnitsApi.getUnits>>);

    const { result } = renderHook(() => useCommandRecords("Falcon", true));
    await waitFor(() => expect(result.current.records).toEqual(expect.arrayContaining([
      { category: "Vendors", id: "ven-falcon", title: "Falcon Tech Resourcing", detail: "FALCON_TECH", href: "/app/vendors/ven-falcon" },
      { category: "Organization", id: "unit-1", title: "Falcon Operations", detail: "FO", href: "/app/administration/master-data/organization/unit-1" },
    ])));
    expect(orgUnitsApi.getUnits).toHaveBeenCalledWith({ search: "Falcon", pageSize: 8, isActive: true }, expect.any(AbortSignal));
  });

  it("links a blind candidate by reference without displaying their identity", async () => {
    vi.mocked(getEmployees).mockResolvedValue({
      items: [],
    } as unknown as Awaited<ReturnType<typeof getEmployees>>);
    vi.mocked(requestsApi.list).mockResolvedValue({
      items: [],
    } as unknown as Awaited<ReturnType<typeof requestsApi.list>>);

    const { result } = renderHook(() => useCommandRecords("C-014", true));
    await waitFor(() => expect(result.current.records).toContainEqual({
      id: "C-014",
      category: "Candidates",
      title: "Candidate C-014",
      detail: "OMS-2026-0148",
      href: "/app/candidates?requisitionId=OMS-2026-0148&candidate=C-014",
    }));
  });

  it("does not request records when the user lacks access", () => {
    access.user = { userId: "tester", roles: [], permissions: [] };
    access.isSuperAdmin = false;
    const { result } = renderHook(() => useCommandRecords("River", true));
    expect(result.current).toEqual({ records: [], pending: false, partialFailure: false });
    expect(getEmployees).not.toHaveBeenCalled();
    expect(requestsApi.list).not.toHaveBeenCalled();
  });
});
