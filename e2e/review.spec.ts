import { expect, test } from '@playwright/test';
import { logIn, signedInPage } from './support';

test.describe('Design review', () => {
    test('a client pins a comment on the design and the team sees it live', async ({ page, browser }) => {
        // The team member has the same design open in another browser.
        const team = await signedInPage(browser, 'admin');
        await team.goto('/projects/1/deliverables/1');
        await expect(team.getByRole('heading', { name: 'Homepage', level: 1 })).toBeVisible();

        await logIn(page, 'client');
        await page.goto('/projects/1/deliverables/1');

        // Both people show up in each other's "also viewing" list.
        await expect(page.getByLabel(/Also viewing: .*Nadia Hassan/)).toBeVisible();

        await page.getByRole('button', { name: /^Comment( C)?$/ }).click();
        await page.getByRole('img', { name: 'Homepage, version 2' }).click({ position: { x: 120, y: 260 } });
        await page.getByPlaceholder('What should change here?').fill('Can the bag photo be a little bigger?');
        await page.getByRole('button', { name: 'Pin comment' }).click();

        await expect(page.getByText('Can the bag photo be a little bigger?')).toBeVisible();
        // No reload: the comment arrives over the websocket.
        await expect(team.getByText('Can the bag photo be a little bigger?').first()).toBeVisible();
        await expect(team.getByRole('button', { name: /Comment 2 by Aisyah Rahman/ })).toBeVisible();

        await team.context().close();
    });

    test('asking for changes needs a note', async ({ page }) => {
        await logIn(page, 'client');
        await page.goto('/projects/1/deliverables/1');

        await page.getByRole('button', { name: 'Request changes' }).click();
        await page.getByRole('button', { name: 'Send to the team' }).click();
        await expect(page.getByText('Tell the team what to change, so the next version gets it right.')).toBeVisible();
        await page.getByRole('button', { name: 'Cancel' }).click();
        await expect(page.getByRole('button', { name: 'Approve this version' })).toBeVisible();
    });
    test('a client approves a version and it is stamped', async ({ page }) => {
        await logIn(page, 'client');
        await page.goto('/projects/1/deliverables/1');

        await page.getByRole('button', { name: 'Approve this version' }).click();

        await expect(page.getByText('Approved', { exact: true }).first()).toBeVisible();
        await expect(page.getByText(/approved v2/)).toBeVisible();
        await expect(page.getByRole('button', { name: 'Approve this version' })).toBeHidden();
    });
});
