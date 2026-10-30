// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MonthYearField } from "..";

describe("MonthYearField Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <MonthYearField
        label="Join date"
        placeholder="Month/Year"
        value={{ month: 1, year: 2026 }}
        onChange={() => {}}
        {...props}
      />
    );

  it("should open on click", async () => {
    const user = userEvent.setup();
    const { container } = renderComponent();
    
    // Focus and open
    const label = container.querySelector("label");
    await user.tab();
  });

  it("should have proper label", () => {
    const { container } = renderComponent();
    const label = container.querySelector("label");
    expect(label).toBeTruthy();
    expect(label).toHaveTextContent("Join date");
  });

  it("should be disabled and have proper aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const wrapper = container.querySelector("[role=\"button\"]");
    expect(wrapper).toHaveAttribute("aria-disabled", "true");
  });
});
