// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EntityPicker } from "..";

describe("EntityPicker Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <EntityPicker
        label="Designation/Grade"
        entities={[
          { id: "1", label: "Senior Specialist", type: "designation", context: "Digital Services" },
          { id: "2", label: "Grade 7", type: "grade" },
          { id: "3", label: "Acme Consulting", type: "vendor", context: "Vendor since 2024" },
          { id: "4", label: "Layla Hassan", type: "manager" },
        ]}
        onChange={() => {}}
        {...props}
      />
    );

  it("should have proper label", () => {
    const { container } = renderComponent();
    const label = container.querySelector("label");
    expect(label).toBeTruthy();
    expect(label).toHaveTextContent("Designation/Grade");
  });

  it("should display context line for entities", () => {
    const { container } = renderComponent();
    const text = container.textContent;
    // Should show context lines
    expect(text).toContain("Digital Services");
    expect(text).toContain("since 2024");
  });

  it("should be disabled and have proper aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const wrapper = container.querySelector("[role=\"button\"]");
    expect(wrapper).toHaveAttribute("aria-disabled", "true");
  });

  it("should have proper role", () => {
    const { container } = renderComponent();
    const button = container.querySelector("[role=\"button\"]");
    expect(button).toBeTruthy();
  });
});
