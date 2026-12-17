import { expect, test } from '@playwright/test';
import { logIn } from './support';

// On a phone nothing should scroll sideways, and the review screen should still work.
const pages = [
    '/dashboard',
    '/projects',
    '/projects/1',
    '/projects/1/deliverables/1',
    '/invoices',
    '/invoices/1',
    '/invoices/create',
    '/clients',
    '/team',
];

test('no screen is wider than the phone', async ({ page }) => {
    await logIn(page, 'admin');
    for (const path of pages) {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    }
});

test('the sidebar opens as a menu', async ({ page }) => {
    await logIn(page, 'client');
    await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
    await page.getByRole('link', { name: 'Invoices' }).click();
    await expect(page).toHaveURL(/\/invoices$/);
});
