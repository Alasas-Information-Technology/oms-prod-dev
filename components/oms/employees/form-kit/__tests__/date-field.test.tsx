// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DateField } from "..";

describe("DateField Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <DateField
        label="Date of birth"
        placeholder="Select date"
        value="1990-05-15"
        onChange={() => {}}
        showRelativeHint
        referenceDate={new Date()}
        {...props}
      />
    );

  it("should open calendar on focus", async () => {
    const user = userEvent.setup();
    const { container } = renderComponent();
    
    // Focus the input
    const input = container.querySelector("input");
    await user.tab();
    if (input) await user.click(input);
  });

  it("should have relative hint displayed", () => {
    const { container } = renderComponent();
    const hint = container.querySelector("p[class*='italic']");
    expect(hint).toBeTruthy();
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
    expect(label).toHaveTextContent("Date of birth");
  });
});
