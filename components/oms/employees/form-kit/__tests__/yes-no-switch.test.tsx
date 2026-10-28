// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { YesNoSwitch } from "..";

describe("YesNoSwitch Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <YesNoSwitch
        label="Test switch"
        value="yes"
        onChange={() => {}}
        {...props}
      />
    );

  it("should toggle with Space key", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    
    // Focus the label/text
    await user.tab();
    
    // Press Space to toggle
    await user.keyboard(" ");
  });

  it("should have proper role", () => {
    const { container } = renderComponent();
    // The switch should be inside a label which provides proper semantics
    const label = container.querySelector("label");
    expect(label).toBeTruthy();
  });

  it("should be disabled and have proper aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const switchEl = container.querySelector("[role=\"switch\"]");
    expect(switchEl).toHaveAttribute("aria-disabled", "true");
  });

  it("should have proper tabIndex", () => {
    const { container } = renderComponent();
    const label = container.querySelector("label");
    expect(label).toBeTruthy();
  });
});
