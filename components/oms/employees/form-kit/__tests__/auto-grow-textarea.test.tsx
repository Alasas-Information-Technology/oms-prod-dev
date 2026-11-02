// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AutoGrowTextarea } from "..";

describe("AutoGrowTextarea Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <AutoGrowTextarea
        label="Notes"
        defaultValue="This is a test note that should grow as you type."
        onChange={() => {}}
        maxRows={10}
        minRows={3}
        {...props}
      />
    );

  it("should grow as text is typed", async () => {
    const user = userEvent.setup();
    const { container } = renderComponent();
    
    // Focus the textarea
    const textarea = container.querySelector("textarea");
    await user.tab();
    
    // Type multiple lines
    await user.type(textarea!, "{Enter}Line 1{Enter}Line 2{Enter}Line 3");
    
    // Textarea should have grown
    expect(textarea).toBeTruthy();
    expect(textarea?.rows).toBeGreaterThan(3);
  });

  it("should have proper label", () => {
    const { container } = renderComponent();
    const label = container.querySelector("label");
    expect(label).toBeTruthy();
    expect(label).toHaveTextContent("Notes");
  });

  it("should be disabled and have proper aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const textarea = container.querySelector("textarea");
    expect(textarea).toHaveAttribute("aria-disabled", "true");
    expect(textarea).toHaveClass("opacity-50");
  });
});
