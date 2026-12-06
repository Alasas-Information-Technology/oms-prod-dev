/**
 * Guards the "Done" criteria for the employee form redesign:
 * no step may render placeholder copy or stub buttons.
 *
 * The test greps the application source for the two stub phrases used by the
 * retired placeholder cards and fails if either reappears.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// __tests__ -> form -> employees -> lib -> project root
const ROOT = path.resolve(__dirname, "../../../..");
const SCAN_DIRS = ["app", "components", "lib", "e2e"];
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);
const PHRASES = ["will render here", "Quick configure"];

/**
 * Modules that legitimately belong to other features and are not part of the
 * employee form. They are excluded from this check on purpose.
 */
const ALLOWLIST = [
  // Clarifications module: a separate feature with its own placeholder screen.
  path.join("components", "oms", "clarifications", "ClarificationShell.tsx"),
  // This guard itself, which has to name the forbidden phrases.
  path.join("lib", "employees", "form", "__tests__", "no-placeholders.test.ts"),
];

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      walk(full, out);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

describe("no placeholder or stub copy in the codebase", () => {
  it("never contains 'will render here' or 'Quick configure'", () => {
    const offenders: string[] = [];

    for (const scanDir of SCAN_DIRS) {
      const base = path.join(ROOT, scanDir);
      for (const file of walk(base)) {
        const rel = path.relative(ROOT, file);
        if (ALLOWLIST.includes(rel)) continue;
        const contents = readFileSync(file, "utf8").toLowerCase();
        for (const phrase of PHRASES) {
          if (contents.includes(phrase.toLowerCase())) {
            offenders.push(`${rel} -> "${phrase}"`);
          }
        }
      }
    }

    expect(
      offenders,
      `Placeholder/stub copy found:\n${offenders.join("\n")}`
    ).toEqual([]);
  });
});
