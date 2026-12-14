// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useState } from "react";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/sonner";
import { ConfirmProvider, useConfirm } from "./use-confirm";

vi.mock("@/components/ui/sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), decision: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();

});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function DeleteButton({ onConfirm, successMessage }: { onConfirm: () => void | Promise<void | boolean>; successMessage?: string }) {
  const confirm = useConfirm();
  return <button onClick={confirm({
    title: "Delete this record?",
    description: "The record will be permanently removed.",
    confirmLabel: "Delete",
    variant: "destructive",
    successMessage,
  }, onConfirm)}>Delete record</button>;
}

it.each([
  ["desktop", [], "dialog"],
  ["narrow", ["(max-width: 47.999rem)"], "sheet"],
  ["touch tablet", ["(pointer: coarse)"], "sheet"],
] as const)("uses the right confirmation and restores focus on %s", async (_device, matches, presentation) => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: (matches as readonly string[]).includes(query) }));
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  render(<ConfirmProvider><DeleteButton onConfirm={onConfirm} /></ConfirmProvider>);
  const trigger = screen.getByRole("button", { name: "Delete record" });
  trigger.focus();
  await user.keyboard("{Enter}");

  const dialog = await screen.findByRole("alertdialog", {
    name: "Delete this record?",
    description: "The record will be permanently removed.",
  });
  expect(dialog).toHaveAttribute("data-presentation", presentation);
  expect(within(dialog).queryByTestId("confirmation-arrow")).not.toBeInTheDocument();
  expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(onConfirm).not.toHaveBeenCalled();

  await user.keyboard("{Enter}");
  await user.click(await screen.findByRole("button", { name: /^Delete$/ }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

it("returns focus to a clicked button that did not receive focus", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));

  function ControlledPrompt() {
    const [open, setOpen] = useState(false);
    return <>
      <button onClick={() => setOpen(true)}>Clear mapping</button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Clear this mapping?</AlertDialogTitle>
          <AlertDialogDescription>Child items will inherit from the nearest parent.</AlertDialogDescription>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </>;
  }

  render(<ConfirmProvider><ControlledPrompt /></ConfirmProvider>);
  const trigger = screen.getByRole("button", { name: "Clear mapping" });
  expect(trigger).not.toHaveFocus();
  fireEvent.click(trigger);
  expect(await screen.findByRole("alertdialog", { name: "Clear this mapping?" })).toHaveAttribute("data-presentation", "dialog");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
});

it("announces confirmed success only after the operation finishes", async () => {
  let finish!: () => void;
  const pending = new Promise<void>(resolve => { finish = resolve; });
  const user = userEvent.setup();
  render(<ConfirmProvider><DeleteButton onConfirm={() => pending} successMessage="Record deleted." /></ConfirmProvider>);
  await user.click(screen.getByRole("button", { name: "Delete record" }));
  const confirmClick = user.click(await screen.findByRole("button", { name: /^Delete$/ }));
  expect(toast.decision).not.toHaveBeenCalled();
  await act(async () => finish());
  await confirmClick;
  expect(toast.decision).toHaveBeenCalledWith("Record deleted.");
});

it("reports a rejected action without showing success", async () => {
  const user = userEvent.setup();
  render(<ConfirmProvider><DeleteButton onConfirm={async () => { throw new Error("Failed"); }} successMessage="Record deleted." /></ConfirmProvider>);
  await user.click(screen.getByRole("button", { name: "Delete record" }));
  await user.click(await screen.findByRole("button", { name: /^Delete$/ }));
  await waitFor(() => expect(toast.error).toHaveBeenCalled());
  expect(toast.decision).not.toHaveBeenCalled();
});
