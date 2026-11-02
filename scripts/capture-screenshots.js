const { chromium } = require("@playwright/test");
const { SignJWT } = require("jose");
const path = require("path");
const fs = require("fs");

async function generateToken() {
  const JWT_SECRET = new TextEncoder().encode(
    "6000576da50db77526e8258b4b29353405b3d0936678de321cf5c781b29a6b5eca007840ea28c5caddd1ec155174303d0251ab2000d7b4e9f904d419d569e94a"
  );
  return new SignJWT({
    userId: "usr-admin-test",
    username: "admin",
    email: "admin@diez.ae",
    userType: "INTERNAL",
    roles: ["SUPER_ADMIN"],
    permissions: ["*"],
    loginSessionId: "session-test-token",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("OMS")
    .setAudience("OMS_USERS")
    .setExpirationTime("24h")
    .sign(JWT_SECRET);
}

async function main() {
  const artifactDir =
    "/Users/aait/.gemini/antigravity-ide/brain/9924f250-fd66-4829-ab18-51ac4020fc98";
  if (!fs.existsSync(artifactDir)) {
    fs.mkdirSync(artifactDir, { recursive: true });
  }

  const token = await generateToken();
  console.log("Generated valid dev access token.");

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

    // Set valid access token cookie
    await context.addCookies([
      {
        name: "oms_access_token",
        value: token,
        domain: "localhost",
        path: "/",
      },
    ]);

    const page = await context.newPage();
    const targetUrl = "http://localhost:3000/app/employees/new";
    console.log(`Navigating to ${targetUrl} at ${vp.width}x${vp.height}...`);

    try {
      await page.goto(targetUrl, {
        waitUntil: "domcontentloaded",
        timeout: 20000,
      });
    } catch {
      console.log("DOM loaded timeout reached, proceeding...");
    }

    // Wait 2s for all client components to mount
    await page.waitForTimeout(2000);

    console.log(`Current page URL: ${page.url()}`);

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
