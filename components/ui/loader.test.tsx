// @vitest-environment jsdom

import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Loader, type LoaderVariant } from "./loader";
import SidebarInsetLoader from "./sidebarinsetloader";

const motionPreference = vi.hoisted(() => ({ reduced: false }));
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: () => motionPreference.reduced,
}));

const variants: LoaderVariant[] = [
  "spinner",
  "dots",
  "bars",
  "dot-matrix",
  "dither",
  "ascii",
  "ascii-line",
  "ascii-braille",
  "ascii-blocks",
  "ascii-bounce",
  "morph",
  "comet",
  "scramble",
  "metaballs",
  "newton",
  "helix",
  "percent",
];

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  motionPreference.reduced = false;
});

describe("Loader", () => {
  it.each(variants)(
    "renders %s with one accessible loading status",
    (variant) => {
      render(<Loader variant={variant} label="Loading requests" />);
      const status = screen.getByRole("status", { name: "Loading requests" });
      expect(status).toHaveTextContent("Loading requests");
      expect(
        status.querySelector('[aria-hidden="true"]')?.firstElementChild,
      ).not.toBeNull();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    },
  );

  it.each(["spinner", "morph", "metaballs"] as const)(
    "does not render linearGradient elements and uses currentColor on %s",
    (variant) => {
      const { container } = render(<Loader variant={variant} />);
      expect(container.querySelectorAll("linearGradient")).toHaveLength(0);
      expect(
        container.querySelector('[stroke="currentColor"], [fill="currentColor"]'),
      ).not.toBeNull();
    },
  );

  it("applies primary color outside buttons and inherits color inside buttons", () => {
    const { container: standalone } = render(<Loader />);
    const loaderStandalone = standalone.querySelector('[data-slot="loader"]');
    expect(loaderStandalone?.className).toContain("text-primary");
    expect(loaderStandalone?.className).toContain("[button_&]:text-inherit");

    const { container: insideButton } = render(
      <button type="button">
        <Loader />
      </button>,
    );
    const loaderButton = insideButton.querySelector('[data-slot="loader"]');
    expect(loaderButton?.className).toContain("text-primary");
    expect(loaderButton?.className).toContain("[button_&]:text-inherit");
  });

  it("supports decorative use inside a parent loading status", () => {
    render(<Loader decorative />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("cycles ASCII frames and clears its timer on unmount", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Loader variant="ascii-line" speed={1} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("|");
    act(() => vi.advanceTimersByTime(250));
    expect(status).toHaveTextContent("/");
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps the scramble text static with reduced motion", () => {
    vi.useFakeTimers();
    motionPreference.reduced = true;
    render(<Loader variant="scramble" />);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("status")).toHaveTextContent("LOADING");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("uses safe defaults for invalid dimensions and timing", () => {
    render(<Loader size={NaN} speed={0} />);
    expect(screen.getByRole("status").querySelector("svg")).toHaveAttribute(
      "width",
      "32",
    );
  });

  it("renders the shared loader in the workspace wrapper without nested statuses", () => {
    const { container } = render(
      <SidebarInsetLoader variant="grid" label="Loading workspace" />,
    );
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(container.querySelector('[data-slot="loader"]')).toBeInTheDocument();
  });

  it("preserves determinate workspace progress", () => {
    render(<SidebarInsetLoader variant="progress" progress={120} />);
    expect(screen.getByText("100%")).toBeInTheDocument();
  });
});
