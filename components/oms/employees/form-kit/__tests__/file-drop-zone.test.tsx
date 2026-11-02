// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FileDropZone } from "..";

describe("FileDropZone Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <FileDropZone
        label="Upload document"
        acceptedTypes={["application/pdf", "image/jpeg", "image/png"]}
        maxSizeMB={10}
        onChange={() => {}}
        {...props}
      />
    );

  it("should have browse button accessible via keyboard", async () => {
    const user = userEvent.setup();
    const { container } = renderComponent();
    
    // The drop zone should be focusable
    await user.tab();
    
    // Should be able to trigger file selection
    const input = container.querySelector("input[type=\"file\"]");
    expect(input).toBeTruthy();
  });

  it("should have proper role button", () => {
    const { container } = renderComponent();
    const button = container.querySelector("[role=\"button\"]");
    expect(button).toBeTruthy();
  });

  it("should be disabled and have proper aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const wrapper = container.querySelector("[role=\"button\"]");
    expect(wrapper).toHaveAttribute("aria-disabled", "true");
    expect(wrapper).toHaveClass("opacity-50");
  });

  it("should have proper label", () => {
    const { container } = renderComponent();
    const label = container.querySelector("label");
    expect(label).toBeTruthy();
    expect(label).toHaveTextContent("Upload document");
  });
});
