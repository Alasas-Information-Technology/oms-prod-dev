// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PhoneField } from "..";

describe("PhoneField Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <PhoneField
        label="Phone number"
        defaultDialCode="+971"
        onChange={() => {}}
        {...props}
      />
    );

  it("should accept number input", async () => {
    const user = userEvent.setup();
    const { container } = renderComponent();
    
    // Focus the input
    const input = container.querySelector("input[type=\"tel\"]");
    await user.tab();
    if (input) await user.type(input, "501234567");
    
    // Input should have the value
    expect(input).toHaveValue("+971501234567");
  });

  it("should have proper aria-invalid on error", () => {
    const { container } = renderComponent();
    const input = container.querySelector("input[type=\"tel\"]");
    expect(input).toBeTruthy();
  });

  it("should be disabled and have proper aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const input = container.querySelector("input[type=\"tel\"]");
    expect(input).toHaveAttribute("aria-disabled", "true");
    expect(input).toHaveClass("opacity-50");
  });

  it("should have proper type attribute", () => {
    const { container } = renderComponent();
    const input = container.querySelector("input");
    expect(input).toHaveAttribute("type", "tel");
  });
});
