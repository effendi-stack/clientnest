// Takes the screenshots used on the landing page and in the README, from a running
// copy of the app with fresh demo data:
//   php artisan migrate:fresh --seed && npm run screenshots
// Set APP=http://host:port if the app isn't on http://127.0.0.1:8010.
import { chromium, devices } from '@playwright/test';

const app = process.env.APP ?? 'http://127.0.0.1:8010';
const out = 'public/images/screens';

const browser = await chromium.launch();

async function signedIn(email, options = {}) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, ...options });
    const page = await context.newPage();
    await page.goto(`${app}/login`);
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password').fill('password');
    await page.getByRole('button', { name: 'Log in' }).click();
    await page.waitForURL(/dashboard/);
    return page;
}

async function shoot(page, path, name) {
    await page.goto(app + path);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 82 });
    console.log(`saved ${out}/${name}.jpg`);
}

const client = await signedIn('client@clientnest.test');
await shoot(client, '/projects/1/deliverables/1', 'review');

const admin = await signedIn('admin@clientnest.test');
await shoot(admin, '/dashboard', 'dashboard');
await shoot(admin, '/invoices/1', 'invoice');
await shoot(admin, '/projects/1', 'project');

const phone = await signedIn('client@clientnest.test', { ...devices['iPhone 13'], deviceScaleFactor: 2 });
await shoot(phone, '/projects/1/deliverables/1', 'review-phone');

await browser.close();
