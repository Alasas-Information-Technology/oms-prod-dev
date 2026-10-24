const { chromium } = require("@playwright/test");
const path = require("path");
const fs = require("fs");

async function main() {
  const artifactDir = "/Users/aait/.gemini/antigravity-ide/brain/9924f250-fd66-4829-ab18-51ac4020fc98";
  if (!fs.existsSync(artifactDir)) {
    fs.mkdirSync(artifactDir, { recursive: true });
  }

  const browser = await chromium.launch({
    headless: true,
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  });

  const viewports = [
    { name: "desktop_1280px", width: 1280, height: 900 },
    { name: "tablet_1024px", width: 1024, height: 800 },
    { name: "mobile_390px", width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    const targetUrl = "http://localhost:3000/app/employees/new?devBypass=true";
    console.log(`Navigating to ${targetUrl} at ${vp.width}x${vp.height}...`);
    try {
      await page.goto(targetUrl, {
        waitUntil: "networkidle",
        timeout: 20000,
      });
    } catch {
      console.log("Network idle timeout reached, proceeding to capture...");
    }

    await page.waitForTimeout(1000);

    const screenshotPath = path.join(artifactDir, `shell_${vp.name}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Captured: ${screenshotPath}`);

    await context.close();
  }

  await browser.close();
  console.log("All screenshots captured successfully.");
}

main().catch((err) => {
  console.error("Screenshot error:", err);
  process.exit(1);
});
