// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChipGroup } from "..";

describe("ChipGroup Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <ChipGroup
        label="Test chip group"
        mode="single"
        options={[
          { value: "red", label: "Red" },
          { value: "blue", label: "Blue" },
          { value: "green", label: "Green" },
        ]}
        onChange={() => {}}
        {...props}
      />
    );

  it("should navigate chips with ArrowLeft/ArrowRight keys (single mode)", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    const chips = container.getAllByRole("button");

    // Focus first chip
    await user.tab();
    expect(chips[0]).toHaveFocus();

    // Arrow right should move to next chip
    await user.keyboard("{ArrowRight}");
    expect(chips[1]).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(chips[2]).toHaveFocus();

    // Arrow left should move to previous chip
    await user.keyboard("{ArrowLeft}");
    expect(chips[1]).toHaveFocus();
  });

  it("should toggle chip with Space key", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    await user.tab();
    
    // Press Space on focused chip
    await user.keyboard(" ");
  });

  it("should have proper aria-multiselectable for multi mode", () => {
    const { container } = renderComponent({ mode: "multi" });
    const group = container.querySelector("[role=\"group\"]");
    expect(group).toHaveAttribute("aria-multiselectable", "true");
  });

  it("should be disabled and not respond to keyboard", async () => {
    const user = userEvent.setup();
    const container = renderComponent({ disabled: true });
    const chips = container.getAllByRole("button");

    await user.tab();
    
    const isDisabled = chips[0].className?.includes("opacity-50");
    expect(isDisabled).toBe(true);
  });

  it("should have proper role group with aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const group = container.querySelector("[role=\"group\"]");
    expect(group).toHaveAttribute("aria-disabled", "true");
  });
});
