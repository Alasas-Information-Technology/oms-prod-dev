// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "@/components/ui/sonner";
import { RequisitionDraftsDialog } from "./RequisitionDraftsDialog";

// The dialog tests exercise loading behavior independently of the canvas animation.
vi.mock("@/components/ui/sonner", () => ({ toast: { success: vi.fn() } }));
vi.mock("@/components/ui/ai-orb", () => ({ default: () => null }));

const api = vi.hoisted(() => ({
  listDrafts: vi.fn(),
  discardDraft: vi.fn(),
}));

vi.mock("@/lib/request-flow/api", () => ({
  listOwnedRequisitionDrafts: api.listDrafts,
  discardDraft: api.discardDraft,
}));

const drafts = [
  {
    id: "recent",
    code: "REQ-RECENT",
    firstDesignation: "Engineer",
    lineCount: 1,
    updatedAt: "2026-11-17T12:00:00",
    expiresAt: null,
  },
  {
    id: "expiring",
    code: "REQ-EXPIRING",
    firstDesignation: null,
    lineCount: 1,
    updatedAt: "2026-10-01T12:00:00Z",
    expiresAt: "2026-11-25T12:00:00Z",
  },
  {
    id: "expired",
    code: "REQ-EXPIRED",
    firstDesignation: "Analyst",
    lineCount: 1,
    updatedAt: "2026-10-02T12:00:00Z",
    expiresAt: "2026-11-18T11:59:59Z",
  },
];

function openDialog() {
  const props = { open: true, onOpenChange: vi.fn(), onDraftsChange: vi.fn() };
  const view = render(<RequisitionDraftsDialog {...props} />);
  return { ...view, props };
}

beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-11-18T12:00:00Z"));
  api.listDrafts.mockReset().mockResolvedValue(drafts);
  api.discardDraft.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("RequisitionDraftsDialog", () => {
  it("combines search and activity filters, including the seven-day expiry boundary", async () => {
    openDialog();
    await screen.findByLabelText("Select REQ-RECENT");

    fireEvent.click(
      screen.getByRole("button", { name: "Updated in last 7 days" }),
    );
    expect(screen.getByLabelText("Select REQ-RECENT")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Select REQ-EXPIRING"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Expiring soon" }));
    expect(screen.getByLabelText("Select REQ-EXPIRING")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Select REQ-EXPIRED"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "All drafts" }));
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: " ENGINEER " },
    });
    expect(screen.getByLabelText("Select REQ-RECENT")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Select REQ-EXPIRING"),
    ).not.toBeInTheDocument();
  });

  it("deletes hidden selections and keeps failed deletions selected for retry", async () => {
    api.discardDraft
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("Unavailable"));
    const { props } = openDialog();
    fireEvent.click(await screen.findByLabelText("Select REQ-RECENT"));
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "REQ-EXPIRING" },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Select all 1 shown" }),
    );
    expect(
      screen.getByText("2 selected · 1 hidden by filters"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm deletion" }));

    await screen.findByText(
      "1 draft remains selected. You can retry deletion.",
    );
    expect(api.discardDraft.mock.calls).toEqual([["recent"], ["expiring"]]);
    expect(screen.getByLabelText("Select REQ-EXPIRING")).toBeChecked();
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(props.onDraftsChange).toHaveBeenCalledTimes(1);
  });

  it("blocks dismissal while deletion is pending and restores it afterward", async () => {
    let completeDeletion!: () => void;
    api.discardDraft.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        completeDeletion = resolve;
      }),
    );
    const { props } = openDialog();
    fireEvent.click(await screen.findByLabelText("Select REQ-RECENT"));
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm deletion" }));
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(props.onOpenChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled();

    completeDeletion();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("1 draft deleted"));
    await waitFor(() => expect(props.onDraftsChange).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("cancels confirmation with Escape or Cancel and restores focus", async () => {
    openDialog();
    fireEvent.click(await screen.findByLabelText("Select REQ-RECENT"));
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Delete selected" }),
      ).toHaveFocus(),
    );
    expect(
      screen.queryByRole("button", { name: "Confirm deletion" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Delete selected" }),
      ).toHaveFocus(),
    );
    expect(api.discardDraft).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Select REQ-RECENT")).toBeChecked();
  });

  it("retries failed loads and resets filters and selection when reopened", async () => {
    api.listDrafts
      .mockRejectedValueOnce(new Error("Unavailable"))
      .mockResolvedValue(drafts);
    const { props, rerender } = openDialog();
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    fireEvent.click(await screen.findByLabelText("Select REQ-RECENT"));
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Engineer" },
    });

    rerender(<RequisitionDraftsDialog {...props} open={false} />);
    rerender(<RequisitionDraftsDialog {...props} />);
    expect(
      await screen.findByLabelText("Select REQ-EXPIRING"),
    ).toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.getByLabelText("Select REQ-RECENT")).not.toBeChecked();
    expect(api.listDrafts).toHaveBeenCalledTimes(3);
  });
});
