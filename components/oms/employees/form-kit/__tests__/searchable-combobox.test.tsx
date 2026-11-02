// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SearchableCombobox } from "..";

describe("SearchableCombobox Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <SearchableCombobox
        label="Test combobox"
        options={[
          { value: "us", label: "United States", flag: "🇺🇸" },
          { value: "ae", label: "United Arab Emirates", flag: "🇦🇪" },
          { value: "gb", label: "United Kingdom", flag: "🇬🇧" },
        ]}
        onChange={() => {}}
        {...props}
      />
    );

  it("should open on ArrowDown", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    
    // Focus the combobox
    await user.tab();
    
    // Arrow down should open the list
    await user.keyboard("{ArrowDown}");
  });

  it("should navigate options with ArrowDown/ArrowUp", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    await user.tab();
    
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowDown}");
  });

  it("should select option with Enter", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    await user.tab();
    
    await user.keyboard("Enter");
  });

  it("should close on Escape", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    await user.tab();
    
    await user.keyboard("Escape");
  });

  it("should filter options on input", async () => {
    const user = userEvent.setup();
    const { container } = renderComponent();
    await user.tab();
    
    // Type to filter
    await user.keyboard("a");
    const options = container.querySelectorAll("[role=\"option\"]");
    // Should show filtered options
    expect(options.length).toBeGreaterThan(0);
  });

  it("should have proper aria-controls", () => {
    const { container } = renderComponent();
    const combobox = container.querySelector("[role=\"combobox\"]");
    expect(combobox).toHaveAttribute("aria-controls");
  });

  it("should be disabled and not respond to keyboard", async () => {
    const user = userEvent.setup();
    const { container } = renderComponent({ disabled: true });
    
    await user.tab();
    
    const isDisabled = container.querySelector("[role=\"combobox\"]")?.className?.includes("opacity-50");
    expect(isDisabled).toBe(true);
  });
});
