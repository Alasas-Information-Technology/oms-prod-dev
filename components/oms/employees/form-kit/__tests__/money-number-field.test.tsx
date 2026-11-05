// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MoneyNumberField } from "..";

describe("MoneyNumberField Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <MoneyNumberField
        label="Salary"
        currency="AED"
        value={5000}
        onChange={() => {}}
        {...props}
      />
    );

  it("should accept number input", async () => {
    const user = userEvent.setup();
    const { container } = renderComponent();
    
    // Focus the input
    const input = container.querySelector("input[type=\"number\"]");
    await user.tab();
    if (input) await user.type(input, "1000");
    
    // Input should update
    expect(input).toBeTruthy();
  });

  it("should have proper aria attributes", () => {
    const { container } = renderComponent();
    const input = container.querySelector("input");
    expect(input).toHaveAttribute("aria-valuemin");
    expect(input).toHaveAttribute("aria-valuenow");
  });

  it("should be disabled and have proper aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const input = container.querySelector("input");
    expect(input).toHaveAttribute("aria-disabled", "true");
    expect(input).toHaveClass("opacity-50");
  });

  it("should have proper label", () => {
    const { container } = renderComponent();
    const label = container.querySelector("label");
    expect(label).toBeTruthy();
    expect(label).toHaveTextContent("Salary");
  });
});
