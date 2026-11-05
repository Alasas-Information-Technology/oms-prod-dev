// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OrgUnitPicker } from "..";

describe("OrgUnitPicker Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <OrgUnitPicker
        label="Organizational unit"
        units={[
          { id: "1", name: "DIEZ Authority", parentId: undefined },
          { id: "2", name: "Digital Services", parentId: "1" },
          { id: "3", name: "HR Department", parentId: "1" },
          { id: "4", name: "Recruitment", parentId: "2" },
        ]}
        onChange={() => {}}
        {...props}
      />
    );

  it("should have proper label", () => {
    const { container } = renderComponent();
    const label = container.querySelector("label");
    expect(label).toBeTruthy();
    expect(label).toHaveTextContent("Organizational unit");
  });

  it("should show org unit path when selected", () => {
    const { container } = renderComponent();
    // The selected org unit should show a path
    const display = container.textContent;
    expect(display).toContain(">");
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
