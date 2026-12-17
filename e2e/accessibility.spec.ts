import { expect, test } from '@playwright/test';
import { expectAccessible, logIn } from './support';

// Every main screen, checked by axe against WCAG 2.1 AA, in light and dark.
const staffPages = [
    '/dashboard',
    '/projects',
    '/projects/1',
    '/projects/1/deliverables/1',
    '/invoices',
    '/invoices/create',
    '/invoices/1',
    '/clients',
    '/team',
];
const clientPages = ['/dashboard', '/projects/1', '/projects/1/deliverables/1', '/invoices'];

test('sign-in and error pages', async ({ page }) => {
    await page.goto('/login');
    await expectAccessible(page);
    await page.goto('/register');
    await expectAccessible(page);
    await page.goto('/invitations/not-a-real-token');
    await expectAccessible(page);
});

for (const scheme of ['light', 'dark'] as const) {
    test(`agency screens (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await logIn(page, 'admin');
        for (const path of staffPages) {
            await page.goto(path);
            await page.waitForLoadState('networkidle');
            await expectAccessible(page);
        }
    });

    test(`client screens (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await logIn(page, 'client');
        for (const path of clientPages) {
            await page.goto(path);
            await page.waitForLoadState('networkidle');
            await expectAccessible(page);
        }
    });
}

test('dialogs', async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/team?invite=1');
    await expect(page.getByRole('dialog', { name: 'Invite someone' })).toBeVisible();
    await expectAccessible(page);

    await page.goto('/projects?new=1');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectAccessible(page);
});
