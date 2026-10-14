import { describe, it, expect } from "vitest";
import { canContinueBuilder } from "./RequestBuilder";

describe("RequestBuilder logic", () => {
  it("Continue is disabled ONLY when there is no line (on step 2)", () => {
    // Step 1: Always can continue to lines
    expect(canContinueBuilder(1, 0)).toBe(true);
    expect(canContinueBuilder(1, 1)).toBe(true);

    // Step 2: Depends on lines
    expect(canContinueBuilder(2, 0)).toBe(false);
    expect(canContinueBuilder(2, 1)).toBe(true);
    expect(canContinueBuilder(2, 5)).toBe(true);
  });
});
