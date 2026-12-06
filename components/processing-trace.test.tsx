import { render } from "@testing-library/react";
import { ProcessingTrace } from "./processing-trace";

describe("ProcessingTrace", () => {
  it("renders workflow steps in order", () => {
    const items = [
      { text: "First thing", delay: 0 },
      { text: "Second thing", delay: 100 },
    ];

    const { container } = render(
      <ProcessingTrace items={items} className="max-w-xs" />,
    );

    const textNodes = Array.from(
      container.querySelectorAll("[role=list] li span"),
    ).map((node) => (node as HTMLElement).textContent?.trim());

    expect(textNodes).toEqual(["First thing", "Second thing"]);
  });
});
