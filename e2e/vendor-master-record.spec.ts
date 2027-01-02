import { expect, test } from "@playwright/test";
import {
  acceptAll,
  audit,
  create,
  disposable,
  temporary,
} from "./vendor-master.helpers";

test("F-VM2 documents and accounts", async ({ browser }) =>
  disposable(browser, async (page, name, email) => {
    const file = process.env.E2E_DOCUMENT_FILE;
    test.skip(
      !file || !process.env.E2E_TEMP_USER || !process.env.E2E_TEMP_PASSWORD,
      "DEFERRED document or account data",
    );
    await create(page, name, email, true);
    const rows = page.getByRole("tabpanel").locator("article");
    await expect(rows.first()).toBeVisible();
    for (const row of await rows.all()) {
      await row.getByText("Upload for the vendor").click();
      await row.locator("input[type=file]").setInputFiles(file!);
      const expiry = row.getByLabel("Expiry date", { exact: true });
      if (await expiry.count())
        await expiry.fill(
          new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
        );
      await row.getByRole("button", { name: "Upload", exact: true }).click();
      await expect(
        row.getByRole("button", { name: "Accept", exact: true }),
      ).toBeVisible();
    }
    await acceptAll(page);
    await audit(page);
    await temporary(page, browser, name + "-direct", true);
    await page.reload();
    const direct = page
      .getByRole("article")
      .filter({ hasText: name + "-direct" });
    await direct.getByRole("button", { name: "Remove administrator" }).click();
    await expect(page.getByText(/last active administrator/)).toBeVisible();
    await audit(page);
  }));
