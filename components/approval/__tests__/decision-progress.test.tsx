/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DecisionPanel } from "../DecisionPanel";

const mocks = vi.hoisted(() => ({
  submit: vi.fn(),
  bulk: vi.fn(),
  loading: vi.fn(() => "decision"),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/lib/approval/api", () => ({
  submitDecision: mocks.submit,
  submitBulkDecision: mocks.bulk,
  TaskConflictError: class extends Error {},
}));

vi.mock("sonner", () => ({
  toast: { loading: mocks.loading, success: mocks.success, error: mocks.error },
}));

const task = { taskId: "task", version: 2, allowedActions: ["APPROVE"] };

it("keeps one toast from pending through a saved approval", async () => {
  let finish!: () => void;
  mocks.submit.mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
  const complete = vi.fn();
  const view = render(<DecisionPanel compact myTask={task} onDecisionComplete={complete} />);
  fireEvent.click(screen.getByRole("button", { name: "Approve" }));

  expect(mocks.loading).toHaveBeenCalledWith("Saving approval…");
  expect(mocks.success).not.toHaveBeenCalled();
  expect(mocks.submit).toHaveBeenCalledWith("task", expect.objectContaining({ expectedVersion: 2 }));
  finish();

  await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Successfully approved!", { id: "decision" }));
  expect(complete).toHaveBeenCalledOnce();
  view.unmount();
});

it("reports partial bulk approval using the actual task results", async () => {
  mocks.bulk.mockResolvedValueOnce({
    results: [{ status: "OK" }, { status: "TASK_CHANGED" }],
    summary: { succeeded: 1, failed: 1, total: 2 },
  });
  const view = render(<DecisionPanel compact myTask={task} multiLines={[
    { taskId: "task", title: "First line" },
    { taskId: "other", title: "Second line" },
  ]} />);
  fireEvent.click(screen.getByRole("button", { name: /approve/i }));
  await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("1 of 2 approvals saved.", { id: "decision" }));
  view.unmount();
});

it("updates the pending toast and refreshes after a conflict", async () => {
  mocks.submit.mockRejectedValueOnce({ response: { status: 409 } });
  const refresh = vi.fn();
  const view = render(<DecisionPanel compact myTask={task} onConflictReload={refresh} />);
  fireEvent.click(screen.getByRole("button", { name: "Approve" }));

  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining("Task changed"), { id: "decision" });
  view.unmount();
});
