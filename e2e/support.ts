import AxeBuilder from '@axe-core/playwright';
import { expect, type Browser, type Page } from '@playwright/test';

/** Demo accounts from the seeder. All use the password "password". */
export const users = {
    admin: 'admin@clientnest.test', // Nadia, Studio Lantern admin
    member: 'member@clientnest.test', // Hafiz, team member
    client: 'client@clientnest.test', // Aisyah, Kopi Hartal
    outsider: 'weijie@riverside.test', // Wei Jie, another agency
} as const;

export async function logIn(page: Page, who: keyof typeof users) {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(users[who]);
    await page.getByLabel('Password').fill('password');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
}

/** A separate browser with its own cookies, signed in as someone else. */
export async function signedInPage(browser: Browser, who: keyof typeof users) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await logIn(page, who);
    return page;
}

/** Fails on any WCAG 2.1 A or AA problem axe can find on the page as it is now. */
export async function expectAccessible(page: Page) {
    // Let fade-ins finish first, or axe measures colours at half opacity. Endless ones (spinners) are skipped.
    await page.evaluate(() =>
        Promise.all(
            document
                .getAnimations()
                .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
                .map((a) => a.finished.catch(() => undefined)),
        ),
    );
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).join('\n  ')}`);
    expect(summary, `Accessibility problems on ${page.url()}`).toEqual([]);
}
