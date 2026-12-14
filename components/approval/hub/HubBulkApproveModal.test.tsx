// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { submitBulkDecision } from "@/lib/approval/api";
import type { HubInstanceRow } from "@/lib/approval/types";
import { HubBulkApproveModal } from "./HubBulkApproveModal";

vi.mock("@/lib/approval/api", () => ({ submitBulkDecision: vi.fn() }));

function item(id: string, allowedActions = ["APPROVE"]): HubInstanceRow {
  return {
    instanceId: id, subjectType: "REQUISITION_LINE", subjectId: id, title: `Line ${id}`,
    requester: { userId: "requester", name: "Requester" }, status: "ACTIVE", round: 1, waitingOn: [],
    submittedAt: "", ageDays: 1, overdue: false, myTask: { taskId: id, allowedActions },
    link: "/app/requests/fixture",
  };
}

it("keeps per-line results and retries only unconfirmed tasks with the original key and comment", async () => {
  const decide = vi.mocked(submitBulkDecision);
  decide.mockResolvedValueOnce({
    results: [{ taskId: "a", status: "OK" }, { taskId: "b", status: "TASK_CHANGED" }, { taskId: "d", status: "NOT_ALLOWED" }],
    succeeded: 1, failed: 2, total: 4,
  }).mockRejectedValueOnce(new Error("Response lost"))
    .mockResolvedValueOnce({ results: [{ taskId: "c", status: "OK" }], succeeded: 1, failed: 0, total: 1 });

  const onClose = vi.fn();
  render(<HubBulkApproveModal anchor={document.body} selectedItems={[item("a"), item("b"), item("c"), item("d"), item("e", ["REJECT"])]} onClose={onClose} onResults={vi.fn()} onRestoreFocus={vi.fn()} />);
  const dialog = screen.getByRole("alertdialog");
  fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "Checked" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Approve 4 tasks" }));

  expect(await within(dialog).findByText("Changed since selection")).toBeVisible();
  expect(within(dialog).getByText("Could not approve")).toBeVisible();
  expect(within(dialog).getByRole("link", { name: "Review line · Line b" })).toHaveAttribute("href", "/app/requests/fixture?review=1&lineId=b");
  expect(within(dialog).queryByText("Line e")).toBeNull();
  expect(onClose).not.toHaveBeenCalled();

  const [firstInput, key] = decide.mock.calls[0];
  expect(firstInput.taskIds).toEqual(["a", "b", "c", "d"]);
  expect(key).toBeTruthy();
  const retry = within(dialog).getByRole("button", { name: "Retry unconfirmed (1)" });
  fireEvent.click(retry);
  await within(dialog).findByRole("button", { name: "Retry unconfirmed (1)" });
  fireEvent.click(retry);

  expect(await within(dialog).findByText("2 approved · 2 need review · 0 unconfirmed")).toBeVisible();
  expect(decide.mock.calls.slice(1)).toEqual([
    [{ action: "APPROVE", comment: "Checked", taskIds: ["c"] }, key],
    [{ action: "APPROVE", comment: "Checked", taskIds: ["c"] }, key],
  ]);
});
