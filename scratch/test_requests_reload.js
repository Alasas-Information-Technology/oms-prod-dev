const puppeteer = require('puppeteer-core');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function doLogin(page, username, password) {
  console.log(`Navigating to http://localhost:3000/login for ${username}...`);
  await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('input[name="Username"]', { timeout: 15000 });
  await page.type('input[name="Username"]', username);
  await page.type('input[name="Password"]', password);
  console.log('Submitting login form...');
  await page.click('button[type="submit"]');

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

  await page.waitForFunction(() => !window.location.pathname.includes('/login'), { timeout: 20000 });
  console.log(`Successfully logged in as ${username}, current URL:`, page.url());
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.error('PAGE ERROR:', err.toString()));
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) {
      console.log('MAIN FRAME NAVIGATED TO:', frame.url());
    }
  });

  await doLogin(page, 'mariam.almansoori', 'Demo@2026!');

  console.log('\n--- NAVIGATING TO /app/requests ---');
  await page.goto('http://localhost:3000/app/requests', { waitUntil: 'domcontentloaded' });

  console.log('\n--- OBSERVING FOR 15 SECONDS ---');
  for (let i = 1; i <= 15; i++) {
    await sleep(1000);
    console.log(`Second ${i}, URL: ${page.url()}`);
  }

  await browser.close();
})();
