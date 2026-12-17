import { expect, test } from '@playwright/test';
import { logIn } from './support';

test('signed-out visitors are sent to log in', async ({ page }) => {
    await page.goto('/projects/1');
    await expect(page).toHaveURL(/\/login$/);
});

test('clients only see their own projects, and none of the agency pages', async ({ page }) => {
    await logIn(page, 'client');

    await page.goto('/projects');
    await expect(page.getByRole('link', { name: /Homepage redesign/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /E-commerce revamp/ })).toBeHidden();
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Clients' })).toBeHidden();

    const response = await page.goto('/clients');
    expect(response?.status()).toBe(403);
    await expect(page.getByText('Error 403')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to dashboard' })).toBeVisible();
});

test('another agency gets a 404, not even a hint the project exists', async ({ page }) => {
    await logIn(page, 'outsider');
    const response = await page.goto('/projects/1');
    expect(response?.status()).toBe(404);
    await expect(page.getByText('Error 404')).toBeVisible();
});
