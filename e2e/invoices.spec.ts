import { expect, test } from '@playwright/test';
import { logIn, signedInPage } from './support';

test('the team bills a client, the client sees it, and it is marked paid', async ({ page, browser }) => {
    await logIn(page, 'admin');
    await page.goto('/invoices/create');

    await page.getByRole('combobox', { name: 'Project' }).click();
    await page.getByRole('option', { name: /^Homepage redesign/ }).click();
    await page.getByLabel('Line 1 description').fill('Homepage design, two rounds of changes');
    await page.getByLabel('Line 1 quantity').fill('2');
    await page.getByLabel('Line 1 unit price in ringgit').fill('1500');

    await expect(page.getByRole('status', { name: 'Line 1 amount' })).toHaveText(/RM\s3,000\.00/);
    await page.getByRole('checkbox', { name: 'Add 8% SST' }).check();

    // 2 × RM 1,500 plus 8% SST, worked out as you type.
    await expect(page.getByText(/RM\s3,240\.00/).first()).toBeVisible();

    await page.getByRole('button', { name: 'Save and send' }).click();

    // Numbers are only given out when an invoice is sent, with no gaps.
    await expect(page.getByRole('heading', { name: 'INV-0014' })).toBeVisible();
    await expect(page.getByText('Sent', { exact: true }).first()).toBeVisible();

    const client = await signedInPage(browser, 'client');
    await client.goto('/invoices');
    await expect(client.getByRole('link', { name: /INV-0014/ })).toBeVisible();
    await client.context().close();

    await page.getByRole('button', { name: 'Mark as paid' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Mark as paid' }).click();
    await expect(page.getByText('Paid', { exact: true }).first()).toBeVisible();
});
