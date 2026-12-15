import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const id = process.env.E2E_DEPARTMENT_VENDOR_GROUP_ID;
const vendorId = process.env.E2E_DEPARTMENT_AVAILABLE_VENDOR_ID;
const evidence = "docs/evidence/vendor-portal";
let department: string;
let vendor: string;

test.skip(!id || !vendorId, "An isolated ZZ_E2E department and available vendor are required.");

test.beforeAll(async ({ request }) => {
  const list = await request.get("/api/vendor-groups/departments");
  expect(list.ok()).toBeTruthy();
  const { items } = await list.json();
  const row = items.find((item: { orgUnitId: string }) => item.orgUnitId === id);
  expect(row?.code).toMatch(/^ZZ_E2E/i);
  department = row.name;
  const available = await request.get(`/api/vendor-groups/departments/${id}/available?q=ZZ_E2E`);
  expect(available.ok()).toBeTruthy();
  const choices = (await available.json()).items;
  const choice = choices.find((item: { vendorId: string }) => item.vendorId === vendorId);
  expect(choice?.code).toMatch(/^ZZ_E2E/i);
  vendor = choice.name;
});

test("F10-1 adds and removes a department vendor with history", async ({ page, request }) => {
  const endpoint = `/api/vendor-groups/departments/${id}`;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app/settings/department-vendors");
  await page.getByRole("navigation", { name: "Departments" }).getByRole("button", { name: new RegExp(department.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).click();
  try {
    await page.getByRole("button", { name: "Add vendors" }).click();
    await page.getByLabel("Search vendors").fill(vendor);
    await page.getByRole("checkbox", { name: new RegExp(vendor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).check();
    await page.getByRole("button", { name: "Add selected (1)" }).click();
    await page.getByLabel("Reason", { exact: true }).fill("Verify fixture addition");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Verify fixture addition", { exact: true })).toBeVisible();
    await page.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Remove", exact: true }) }).filter({ hasText: vendor }).getByRole("button", { name: "Remove", exact: true }).click();
    await page.getByLabel("Reason", { exact: true }).fill("Verify fixture removal");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Verify fixture removal", { exact: true })).toBeVisible();
    await mkdir(evidence, { recursive: true });
    await page.locator("main").getByRole("heading", { name: department, exact: true }).locator("..").locator("..").screenshot({ path: `${evidence}/department-vendors-390.png`, mask: [page.getByText(vendor, { exact: false }), page.getByRole("list").last()] });
  } finally {
    const current = await request.get(endpoint);
    expect(current.ok()).toBeTruthy();
    if ((await current.json()).vendors.some((item: { vendorId: string }) => item.vendorId === vendorId)) {
      expect((await request.put(endpoint, { data: { add: [], remove: [vendorId], reason: "Restore fixture membership" } })).ok()).toBeTruthy();
    }
  }
});
