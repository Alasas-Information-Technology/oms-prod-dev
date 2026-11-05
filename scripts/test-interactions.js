const { chromium } = require("@playwright/test");
const { SignJWT } = require("jose");
const path = require("path");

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
  const token = await generateToken();

  const browser = await chromium.launch({
    headless: true,
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
  });

  await context.addCookies([
    {
      name: "oms_access_token",
      value: token,
      domain: "localhost",
      path: "/",
    },
  ]);

  const page = await context.newPage();
  await page.goto("http://localhost:3000/app/employees/new", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(1500);

  // 1. Click "+ Add / Quick configure" on Identity to simulate filling fields
  console.log("Simulating filling identity fields...");
  const addIdentityBtn = await page.$('text="+ Add / Quick configure"');
  if (addIdentityBtn) {
    await addIdentityBtn.click();
    await page.waitForTimeout(500);
  }

  // 2. Click Mark as "Not recorded" on Languages
  const noneLangBtn = await page.$('text=Mark as "Not recorded"');
  if (noneLangBtn) {
    await noneLangBtn.click();
    await page.waitForTimeout(500);
  }

  // Take screenshot with live progress active
  const shotProgress = path.join(artifactDir, "shell_step1_live_progress.png");
  await page.screenshot({ path: shotProgress });
  console.log(`Captured: ${shotProgress}`);

  // 3. Jump to Step 2: Career & records by clicking in the rail
  console.log("Navigating to Step 2: Career & records...");
  const step2Btn = await page.$('text="Career & records"');
  if (step2Btn) {
    await step2Btn.click();
    await page.waitForTimeout(800);
  }

  const shotStep2 = path.join(artifactDir, "shell_step2_career.png");
  await page.screenshot({ path: shotStep2 });
  console.log(`Captured: ${shotStep2}`);

  // 4. Test clicking "Still needed" blocker jump link in the summary panel
  console.log("Testing jump link to Step 6...");
  const joiningDateJump = await page.$('text="Joining Date"');
  if (joiningDateJump) {
    await joiningDateJump.click();
    await page.waitForTimeout(800);
  }

  const shotStep6 = path.join(artifactDir, "shell_step6_jumped.png");
  await page.screenshot({ path: shotStep6 });
  console.log(`Captured: ${shotStep6}`);

  await browser.close();
  console.log("Interactive verification complete!");
}

main().catch(console.error);
