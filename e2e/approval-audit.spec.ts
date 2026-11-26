import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { statePath, viewerStatePath } from "./approval-configuration.setup";
import type { ProcessDetail, ProcessSummary } from "../lib/approval-config/types";

const list = "/app/settings/approvals";
const settings = "/app/settings/requisitions";
const desktop = { width: 1440, height: 960 };
const mobile = { width: 390, height: 844 };

test.use({ viewport: desktop, reducedMotion: "reduce" });
test.setTimeout(60000);

async function data<T>(page: Page, path: string, method: "GET" | "POST" | "DELETE" = "GET", body?: unknown) {
  const response = await page.request.fetch(`/api/approval/config/${path}`, { method, data: body });
  if (!response.ok()) {
    const error = await response.json();
    throw new Error(`${method} ${path} returned HTTP ${response.status()}: ${JSON.stringify({ code: error.code, message: error.message })}`);
  }
  return (response.status() === 204 ? undefined : await response.json()) as T;
}

async function sandbox(page: Page): Promise<ProcessSummary> {
  const found = (await data<ProcessSummary[]>(page, "processes")).find(({ code }) => code === "ZZ_E2E_SANDBOX");
  if (!found?.live) throw new Error("The approval suite must seed a published ZZ_E2E_SANDBOX before this audit.");
  return found;
}

async function auditLayout(page: Page, name: string) {
  for (const size of [desktop, mobile]) {
    await page.setViewportSize(size);
    const metrics = await page.evaluate(() => ({
      viewport: innerWidth, scroll: document.scrollingElement?.scrollWidth,
      animated: document.getAnimations().filter((item) => item.playState === "running").map((item) => item.constructor.name),
    }));
    expect.soft(metrics.scroll, `${name} at ${size.width}px document width`).toBe(metrics.viewport);
    expect.soft(metrics.animated, `${name} at ${size.width}px running animations`).toEqual([]);
  }
  await page.setViewportSize(desktop);
}

async function auditAxe(page: Page, name: string, dialog = false) {
  const axe = new AxeBuilder({ page }).include(dialog ? '[role="dialog"]' : "#main-content");
  const { violations } = await axe.analyze();
  const results = violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(({ target }) => target) }));
  console.log(`AXE ${name}: ${JSON.stringify(results)}`);
  expect.soft(results.filter(({ impact }) => impact === "serious" || impact === "critical"), name).toEqual([]);
}

async function openSettings(page: Page) {
  await page.goto(settings);
  await expect(page.getByRole("button", { name: "View history" })).toBeVisible();
}
async function openList(page: Page, name: string) {
  await page.goto(list);
  await expect(page.getByRole("table").getByRole("link", { name, exact: true })).toBeVisible();
}

test("F-9/F-10: draft keyboard flow, axe, responsive layout and reduced motion", async ({ browser }) => {
  test.skip(process.env.E2E_APPROVAL_VIEWER_ONLY === "1");
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, storageState: statePath, viewport: desktop, reducedMotion: "reduce" });
  const page = await context.newPage();
  let processPath = "";
  const discard = async () => {
    if (!processPath) return;
    const { draft } = await data<ProcessDetail>(page, processPath);
    if (draft) await data(page, `${processPath}/draft?revision=${draft.revision}`, "DELETE");
  };
  try {
    const process = await sandbox(page);
    processPath = `processes/${process.processId}`;
    await discard();
    const prepared = await data<ProcessDetail>(page, `${processPath}/draft`, "POST", { fromVersionNo: null });
    if (!prepared.draft || prepared.draft.definition.steps.length < 2) throw new Error("The sandbox needs a draft with at least two steps.");

    await openSettings(page);
    await auditLayout(page, "Requisition settings");
    await auditAxe(page, "Requisition settings");
    await page.getByRole("button", { name: "View history" }).click();
    await auditLayout(page, "Requisition settings history dialog");
    await page.keyboard.press("Escape");

    await openList(page, process.name);
    await auditLayout(page, "Approval configuration");
    await auditAxe(page, "Approval configuration");

    await page.goto(`${list}/${process.processId}`);
    const rail = page.getByRole("list", { name: "Route" });
    await expect(rail).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Kind of approver" })).toBeVisible();
    await auditLayout(page, "Draft editor");
    await auditAxe(page, "Draft editor");
    const first = prepared.draft.definition.steps[0];
    const step = rail.getByRole("button").filter({ hasText: first.name }).first();
    await step.press("Enter");
    await expect(step).toHaveAttribute("aria-pressed", "true");
    const resolver = page.getByRole("combobox", { name: "Kind of approver" });
    const previousResolver = await resolver.innerText();
    await resolver.press("Enter");
    await page.getByRole("option").filter({ hasNotText: previousResolver.trim() }).first().press("Enter");
    await expect(resolver).not.toHaveText(previousResolver);
    await page.getByRole("button", { name: "Move", exact: true }).press("Enter");
    const move = page.getByRole("dialog", { name: /^Move / });
    await move.getByRole("radio").last().press("Space");
    await move.getByRole("button", { name: "Move", exact: true }).press("Enter");
    await expect(move).toBeHidden();

    const review = page.getByRole("button", { name: /^Review and publish/ });
    await review.press("Enter");
    const publish = page.getByRole("dialog", { name: /Publish version|Review and publish/i });
    await expect(publish).toBeVisible();
    await auditLayout(page, "Publish dialog");
    await auditAxe(page, "Publish dialog", true);
    await page.keyboard.press("Escape");
    await expect(publish).toBeHidden();
    await expect(review).toBeFocused();

    await page.getByRole("tab", { name: "History" }).press("Enter");
    await expect(page.getByRole("table")).toBeVisible();
    await auditLayout(page, "Approval history");
    await auditAxe(page, "Approval history");
    await page.getByRole("tab", { name: "Rules" }).press("Enter");
    await expect(page.getByRole("region", { name: "Rules" })).toBeVisible();
    await auditLayout(page, "Approval rules");
    await page.screenshot({ path: "docs/evidence/approval-config/approval-rules.png" });
    await page.getByRole("tab", { name: "Used for" }).press("Enter");
    await expect(page.getByRole("region", { name: "Used for" })).toBeVisible();
    await auditLayout(page, "Approval bindings");

    await page.getByRole("tab", { name: "Route" }).press("Enter");
    await page.setViewportSize(mobile);
    const closeStep = page.getByRole("dialog").getByRole("button", { name: "Close", exact: true });
    if (await closeStep.isVisible()) await closeStep.press("Escape");
    await step.press("Enter");
    const mobileStep = page.getByRole("dialog", { name: first.name, exact: true });
    await expect(mobileStep).toBeVisible();
    await expect(mobileStep).toHaveCSS("height", `${mobile.height}px`);
    await expect(page.evaluate(() => document.scrollingElement?.scrollWidth)).toBe(mobile.width);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Test this route", exact: true }).press("Enter");
    const testPanel = page.getByRole("dialog", { name: "Test this route" });
    await expect(testPanel).toBeVisible();
    await expect(testPanel).toHaveCSS("height", `${mobile.height}px`);
    await expect(page.evaluate(() => document.scrollingElement?.scrollWidth)).toBe(mobile.width);
    await page.screenshot({ path: "docs/evidence/approval-config/route-test-mobile.png" });
  } finally {
    try { await discard(); } finally { await context.close(); }
  }
});

test("F-11: viewer sees published route and settings with no edit or save controls", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, storageState: viewerStatePath, viewport: desktop, reducedMotion: "reduce" });
  const page = await context.newPage();
  const settingsPage = await context.newPage();
  for (const surface of [page, settingsPage]) {
    surface.on("pageerror", (error) => console.log(`VIEWER browser error: ${error.name}`));
    surface.on("requestfailed", (request) => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith("/api/") || path.startsWith("/_next/")) console.log(`VIEWER request failed: ${path} ${request.failure()?.errorText}`);
    });
    surface.on("response", async (response) => {
      const path = new URL(response.url()).pathname;
      if (!response.ok() && (path.startsWith("/api/approval/config/") || path === "/api/requisition/settings")) {
        const error = await response.json().catch(() => null);
        console.log(`VIEWER ${response.request().method()} ${path}: ${response.status()} ${JSON.stringify({
          code: error?.code, message: error?.message,
        })}`);
      }
    });
  }
  try {
    const verifySettings = async () => {
      await openSettings(settingsPage);
      await expect(settingsPage.getByRole("region", { name: "Unsaved settings changes" })).toHaveCount(0);
      await expect(settingsPage.getByRole("spinbutton")).toHaveCount(0);
      await auditLayout(settingsPage, "Viewer requisition settings");
      await auditAxe(settingsPage, "Viewer requisition settings");
    };
    const verifyApprovals = async () => {
      await page.goto(list);
      await expect(page.getByRole("table")).toBeVisible();
      await expect(page.getByRole("button", { name: "New approval process" })).toHaveCount(0);
      await auditLayout(page, "Viewer approval configuration");
      await auditAxe(page, "Viewer approval configuration");

      const process = await sandbox(page);
      await page.goto(`${list}/${process.processId}`);
      const rail = page.getByRole("list", { name: "Route" });
      await expect(rail).toBeVisible();
      await expect(page.getByText("Who approves", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Edit route" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /^Review and publish/ })).toHaveCount(0);
      await expect(page.getByRole("spinbutton")).toHaveCount(0);
      await auditLayout(page, "Viewer approval editor");
      await auditAxe(page, "Viewer approval editor");
      await page.getByRole("tab", { name: "History" }).click();
      await expect(page.getByRole("table")).toBeVisible();
      await auditLayout(page, "Viewer approval history");
      await auditAxe(page, "Viewer approval history");
    };
    const outcomes = await Promise.allSettled([verifySettings(), verifyApprovals()]);
    for (const [index, outcome] of outcomes.entries()) {
      if (outcome.status !== "rejected") continue;
      const surface = index === 0 ? settingsPage : page;
      const endpoint = index === 0 ? "/api/requisition/settings" : "/api/approval/config/processes";
      const response = await surface.request.get(endpoint, { timeout: 5000 }).catch(() => undefined);
      const error = response && !response.ok() ? await response.json().catch(() => null) : undefined;
      console.log(`VIEWER check did not finish: ${endpoint} returned ${response?.status() ?? "no response"} ${JSON.stringify({ code: error?.code, message: error?.message })}`);
    }
    for (const outcome of outcomes) if (outcome.status === "rejected") throw outcome.reason;
  } finally { await context.close(); }
});
