import { test, expect } from "@playwright/test";
import { audit, create, disposable } from "./vendor-master.helpers";

test("F-VM1 create, edit and history", async ({ browser }) =>
  disposable(browser, async (page, name, email) => {
    const path = await create(page, name, email);
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Address").fill(name);
    await dialog.getByLabel("Reason").fill(name);
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole("tab", { name: "History" }).click();
    await expect(
      page.getByRole("tabpanel").getByText(name, { exact: true }).first(),
    ).toBeVisible();
    await audit(page);
    test.skip(!process.env.MASTER_HR, "DEFERRED view-only login");
    const reader = await browser.newPage({
      storageState: process.env.MASTER_HR,
    });
    try {
      await reader.goto(path);
      await expect(reader.getByRole("heading", { name })).toBeVisible();
      await expect(
        reader.getByRole("button", { name: "Edit", exact: true }),
      ).toHaveCount(0);
    } finally {
      await reader.close();
    }
  }));
