// @vitest-environment jsdom
import { render } from "@testing-library/react";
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
    const { getByRole } = renderComponent({ value: "4" });
    expect(getByRole("button", { name: "DIEZ Authority > Digital Services > Recruitment" })).toHaveTextContent(
      "DIEZ Authority > Digital Services > Recruitment"
    );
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
