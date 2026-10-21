const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ARTIFACTS_DIR = '/Users/aait/.gemini/antigravity-ide/brain/9b913ba2-b568-46e3-8ac3-c852773a9af7/screenshots';

if (!fs.existsSync(ARTIFACTS_DIR)) {
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
}

const PERSONAS = [
  { name: 'Mariam Al Mansoori', username: 'mariam.almansoori', role: 'Requestor' },
  { name: 'Fatima Al Marri', username: 'fatima.almarri', role: 'Section Head' },
  { name: 'Khalid Al Suwaidi', username: 'khalid.alsuwaidi', role: 'Head of Department' },
  { name: 'Aisha Al Nuaimi', username: 'aisha.alnuaimi', role: 'HR Specialist' },
  { name: 'Rashid Al Mansoori', username: 'rashid.almansoori', role: 'Finance Manager' }
];

async function doLogin(page, username, password) {
  console.log(`Navigating to http://localhost:3000/login for ${username}...`);
  await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('input[name="Username"]', { timeout: 15000 });
  await page.type('input[name="Username"]', username);
  await page.type('input[name="Password"]', password);
  console.log('Submitting login form...');
  await page.click('button[type="submit"]');

  // Wait for either navigation or alertdialog
  const condition = await page.waitForFunction(() => {
    if (!window.location.pathname.includes('/login')) return 'REDIRECTED';
    const dialogBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Sign Out Oldest'));
    if (dialogBtn) return 'DIALOG';
    return false;
  }, { timeout: 15000 }).catch(() => null);

  if (condition) {
    const val = await condition.jsonValue();
    if (val === 'DIALOG') {
      console.log('Dialog detected: clicking "Yes, Sign Out Oldest"...');
      await page.evaluate(() => {
        const dialogBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Sign Out Oldest'));
        if (dialogBtn) dialogBtn.click();
      });
    }
  }

  // Wait until we are no longer on /login
  await page.waitForFunction(() => !window.location.pathname.includes('/login'), { timeout: 20000 });
  console.log(`Successfully logged in as ${username}, current URL:`, page.url());
}

async function run() {
  console.log('Launching Chrome from:', CHROME_PATH);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,900']
  });

  const results = [];

  for (const persona of PERSONAS) {
    console.log(`\n========================================`);
    console.log(`Testing Persona: ${persona.name} (${persona.role}) [${persona.username}]`);
    console.log(`========================================`);

    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    const consoleLogs = [];
    const consoleErrors = [];

    page.on('console', msg => {
      const type = msg.type();
      const text = msg.text();
      consoleLogs.push(`[${type}] ${text}`);
      if (type === 'error' && !text.includes('favicon.ico') && !text.includes('404')) {
        consoleErrors.push(text);
      }
    });

    page.on('pageerror', err => {
      consoleErrors.push(err.toString());
    });

    try {
      // 1. Login
      await doLogin(page, persona.username, 'Demo@2026!');
      await sleep(2000);

      // 2. Test Notification Bell
      console.log('Testing header notification bell...');
      await page.waitForSelector('svg.lucide-bell', { timeout: 30000 });
      await sleep(2000);

      // Save bell closed screenshot
      const bellClosedScreenshot = path.join(ARTIFACTS_DIR, `${persona.username}_01_bell_closed.png`);
      await page.screenshot({ path: bellClosedScreenshot, fullPage: false });
      console.log('Saved bell closed screenshot:', bellClosedScreenshot);

      // Click the bell
      await page.evaluate(() => {
        const bellIcon = document.querySelector('svg.lucide-bell');
        if (bellIcon) {
          const btn = bellIcon.closest('button');
          if (btn) btn.click();
        }
      });
      await sleep(2500);

      const bellOpenScreenshot = path.join(ARTIFACTS_DIR, `${persona.username}_02_bell_open.png`);
      await page.screenshot({ path: bellOpenScreenshot, fullPage: false });
      console.log('Saved bell open screenshot:', bellOpenScreenshot);

      // Close bell dropdown
      await page.keyboard.press('Escape');
      await sleep(1000);

      // 3. Navigate to /app/approvals
      console.log('Navigating to http://localhost:3000/app/approvals...');
      await page.goto('http://localhost:3000/app/approvals', { waitUntil: 'domcontentloaded', timeout: 60000 });
      await sleep(4000); // allow data to fetch and render

      const approvalsScreenshot = path.join(ARTIFACTS_DIR, `${persona.username}_03_approvals_workspace.png`);
      await page.screenshot({ path: approvalsScreenshot, fullPage: false });
      console.log('Saved approvals workspace screenshot:', approvalsScreenshot);

      // 4. If Requestor or HOD, check /app/requests or request detail
      if (persona.role === 'Requestor' || persona.role === 'Head of Department') {
        console.log('Navigating to http://localhost:3000/app/requests...');
        await page.goto('http://localhost:3000/app/requests', { waitUntil: 'domcontentloaded', timeout: 60000 });
        await sleep(4000);

        const requestsListScreenshot = path.join(ARTIFACTS_DIR, `${persona.username}_04_requests_list.png`);
        await page.screenshot({ path: requestsListScreenshot, fullPage: false });
        console.log('Saved requests list screenshot:', requestsListScreenshot);

        // Click first row if present
        const hasRow = await page.evaluate(() => {
          const row = document.querySelector('table tbody tr');
          if (row) {
            row.click();
            return true;
          }
          return false;
        });

        if (hasRow) {
          console.log('Clicked request row, waiting for summary pane / detail...');
          await sleep(3500);
          const detailScreenshot = path.join(ARTIFACTS_DIR, `${persona.username}_05_request_detail_panel.png`);
          await page.screenshot({ path: detailScreenshot, fullPage: false });
          console.log('Saved request detail with ApprovalRoute / ApprovalPanel screenshot:', detailScreenshot);
        }
      }

      console.log(`Persona ${persona.name} completed successfully.`);
      console.log(`Console error count: ${consoleErrors.length}`);
      if (consoleErrors.length > 0) {
        console.log('Console errors:', consoleErrors);
      }

      results.push({
        persona: persona.name,
        role: persona.role,
        username: persona.username,
        success: true,
        consoleErrors
      });

    } catch (err) {
      console.error(`Error verifying persona ${persona.name}:`, err);
      const errorScreenshot = path.join(ARTIFACTS_DIR, `${persona.username}_error.png`);
      await page.screenshot({ path: errorScreenshot, fullPage: false }).catch(() => {});
      results.push({
        persona: persona.name,
        role: persona.role,
        username: persona.username,
        success: false,
        error: err.message,
        consoleErrors
      });
    } finally {
      await context.close();
    }
  }

  await browser.close();
  console.log('\n========================================');
  console.log('ALL PERSONAS VERIFICATION COMPLETE');
  console.log('========================================');
  console.log(JSON.stringify(results, null, 2));
}

run().catch(console.error);
