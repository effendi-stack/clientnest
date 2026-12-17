import { expect, test } from '@playwright/test';
import { expectAccessible } from './support';

test('visitors can read what ClientNest is and try it in one click', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /Clients point at the work/ })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Try it as the agency' }).first().click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: /Nadia/ })).toBeVisible();
});

test('the landing page fits a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
});
