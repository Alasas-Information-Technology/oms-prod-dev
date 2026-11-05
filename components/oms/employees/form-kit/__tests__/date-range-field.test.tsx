// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DateRangeField } from "..";

describe("DateRangeField Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <DateRangeField
        label="Date range"
        value={{ start: "2026-01-01", end: "2026-01-15" }}
        presets={[
          { label: "Today", start: new Date().toISOString(), end: new Date().toISOString() },
          { label: "This Week", start: new Date(new Date().setDate(1)).toISOString(), end: new Date().toISOString() },
        ]}
        onChange={() => {}}
        {...props}
      />
    );

  it("should have preset pills", () => {
    const { container } = renderComponent();
    const pills = container.querySelectorAll("button");
    expect(pills.length).toBeGreaterThan(0);
  });

  it("should have duration display", () => {
    const { container } = renderComponent();
    const duration = container.querySelector("p");
    expect(duration).toBeTruthy();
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
    expect(label).toHaveTextContent("Date range");
  });
});
