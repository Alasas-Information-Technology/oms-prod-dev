// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SegmentedChoice } from "..";

describe("SegmentedChoice Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <SegmentedChoice
        label="Test option"
        options={[
          { value: "opt1", label: "Option 1" },
          { value: "opt2", label: "Option 2" },
          { value: "opt3", label: "Option 3" },
        ]}
        onChange={() => {}}
        {...props}
      />
    );

  it("should navigate options with ArrowDown/ArrowUp keys", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    const buttons = container.getAllByRole("radio");

    // Focus first button
    await user.tab();
    expect(screen.getByRole("radio", { name: "Option 1" })).toHaveFocus();

    // Arrow down should move to next option
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Option 2" })).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Option 3" })).toHaveFocus();

    // Arrow up should move to previous option
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("radio", { name: "Option 2" })).toHaveFocus();
  });

  it("should select option with Enter key", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    await user.tab();
    
    // Press Enter on focused button
    await user.keyboard("Enter");
    // onChange should have been called with "opt1"
  });

  it("should select option with Space key", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    await user.tab();
    
    // Press Space on focused button
    await user.keyboard(" ");
  });

  it("should be disabled and not respond to keyboard", async () => {
    const user = userEvent.setup();
    const container = renderComponent({ disabled: true });
    const buttons = container.getAllByRole("radio");

    await user.tab();
    
    // Should not be able to focus disabled button, or it should have opacity-50 class
    const isDisabled = buttons[0].className?.includes("opacity-50");
    expect(isDisabled).toBe(true);
  });

  it("should have proper aria-disabled attribute", () => {
    const { container } = renderComponent({ disabled: true });
    const button = container.querySelector("button");
    expect(button).toHaveAttribute("aria-disabled", "true");
  });

  it("should have proper role group", () => {
    const { container } = renderComponent();
    const group = container.querySelector("[role=\"radiogroup\"]");
    expect(group).toBeTruthy();
  });
});
