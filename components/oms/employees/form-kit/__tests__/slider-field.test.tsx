// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SliderField } from "../SliderField";

describe("SliderField Keyboard & ARIA Behavior", () => {
  it("renders with label, unit, value badge, and slider role", () => {
    const { container } = render(
      <SliderField
        label="Height"
        value={175}
        unit="cm"
        min={100}
        max={220}
        onChange={() => {}}
      />
    );

    expect(screen.getByText("Height")).toBeInTheDocument();
    expect(screen.getByText("175 cm")).toBeInTheDocument();
    const slider = container.querySelector('[role="slider"]');
    expect(slider).toBeInTheDocument();
    expect(slider).toHaveAttribute("aria-valuemin", "100");
    expect(slider).toHaveAttribute("aria-valuemax", "220");
    expect(slider).toHaveAttribute("aria-valuenow", "175");
  });

  it("navigates slider with Arrow keys", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <SliderField
        label="Weight"
        value={70}
        unit="kg"
        min={40}
        max={160}
        onChange={onChange}
      />
    );

    const slider = container.querySelector('[role="slider"]') as HTMLInputElement;
    slider.focus();
    expect(slider).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith(71);

    await user.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenCalledWith(69);
  });

  it("handles Home and End keys", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <SliderField
        label="Height"
        value={170}
        min={100}
        max={220}
        onChange={onChange}
      />
    );

    const slider = container.querySelector('[role="slider"]') as HTMLInputElement;
    slider.focus();

    await user.keyboard("{Home}");
    expect(onChange).toHaveBeenCalledWith(100);

    await user.keyboard("{End}");
    expect(onChange).toHaveBeenCalledWith(220);
  });

  it("respects disabled state", () => {
    const { container } = render(
      <SliderField
        label="Height"
        value={170}
        disabled
        onChange={() => {}}
      />
    );

    const slider = container.querySelector('[role="slider"]');
    expect(slider).toBeDisabled();
    expect(slider).toHaveAttribute("aria-disabled", "true");
  });
});
