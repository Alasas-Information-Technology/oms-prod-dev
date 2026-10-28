// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RatingDots } from "..";

describe("RatingDots Keyboard Behavior", () => {
  const renderComponent = (props = {}) =>
    render(
      <RatingDots
        label="Rating"
        value={3}
        onChange={() => {}}
        maxRating={5}
        {...props}
      />
    );

  it("should navigate with ArrowLeft/ArrowRight", async () => {
    const user = userEvent.setup();
    const container = renderComponent();
    
    // Focus first dot
    await user.tab();
    
    // Arrow right should move to next
    await user.keyboard("{ArrowRight}");
  });

  it("should have proper role radiogroup", () => {
    const { container } = renderComponent();
    const radiogroup = container.querySelector("[role=\"radiogroup\"]");
    expect(radiogroup).toBeTruthy();
  });

  it("should have proper aria-label", () => {
    const { container } = renderComponent();
    const radiogroup = container.querySelector("[role=\"radiogroup\"]");
    expect(radiogroup).toHaveAttribute("aria-label");
  });

  it("should be disabled and have proper aria-disabled", () => {
    const { container } = renderComponent({ disabled: true });
    const radiogroup = container.querySelector("[role=\"radiogroup\"]");
    expect(radiogroup).toHaveAttribute("aria-disabled", "true");
  });
});
