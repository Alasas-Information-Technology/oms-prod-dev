// @vitest-environment jsdom
import React from "react";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { PortalAccessPanel } from "../PortalAccessPanel";
vi.mock("@/hooks/usePermission", () => ({
  usePermission: () => ({ user: null, can: (permission: string) => permission === "USER.INVITE" }),
}));
const mocks = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }));
vi.mock("@/lib/api/employees", () => ({
  getPortalAccess: mocks.get,
  sendPortalInvitation: mocks.send,
}));
const initial = {
  employeeId: "fixture",
  employeeCode: "FIXTURE",
  hasLogin: true,
  status: "NOT_ACTIVATED",
  invitationExpiresAt: null,
  invitationExpired: false,
  lastSignInAt: null,
  disabledReason: null,
  deliveryPending: false,
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.get.mockResolvedValue(initial);
});
afterEach(cleanup);
describe("Portal access", () => {
  it("does not send an invitation on display", async () => {
    render(<PortalAccessPanel employeeId="fixture" />);
    await screen.findByText("Not activated");
    expect(mocks.send).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Send invitation" }),
    ).toBeEnabled();
  });
  it("shows failed delivery and offers an explicit retry", async () => {
    mocks.send.mockResolvedValue({
      result: "INVITATION_FAILED",
      portalAccess: { ...initial, status: "INVITATION_FAILED" },
    });
    render(<PortalAccessPanel employeeId="fixture" />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Send invitation" }),
    );
    await screen.findByRole("button", { name: "Retry invitation" });
    expect(mocks.send).toHaveBeenCalledTimes(1);
  });
  it("shows a plain error when portal access is denied", async () => {
    mocks.get.mockRejectedValue(new Error("Forbidden"));
    render(<PortalAccessPanel employeeId="fixture" />);
    await screen.findByRole("alert");
    expect(
      screen.queryByRole("button", { name: "Send invitation" }),
    ).toBeNull();
  });
  it("shows active status without an invitation action", async () => {
    mocks.get.mockResolvedValue({ ...initial, status: "ACTIVE" });
    render(<PortalAccessPanel employeeId="fixture" />);
    await screen.findByText("Active");
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("reports an unsuccessful send without claiming success", async () => {
    mocks.send.mockRejectedValue(new Error("Network failure"));
    render(<PortalAccessPanel employeeId="fixture" />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Send invitation" }),
    );
    await screen.findByRole("alert");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Send invitation" }),
      ).toBeEnabled(),
    );
  });
});
