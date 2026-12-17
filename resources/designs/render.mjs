// Renders the sample client websites in resources/designs/sites to the images the demo seeder uploads.
// Run with: npm run designs:render   (needs: npx playwright install chromium)
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../../database/seeders/designs');

// [page, versions, viewport width]
const designs = [
    ['kopi-hartal-home', [1, 2], 1440],
    ['kopi-hartal-order', [1], 1440],
    ['seri-wangi-home', [1, 2], 1440],
    ['gerak-deck', [1], 1600],
    ['kasut-lab-product', [1], 1440],
];

const browser = await chromium.launch();
const manifest = {};
await mkdir(out, { recursive: true });

for (const [name, versions, width] of designs) {
    for (const v of versions) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        const url = pathToFileURL(join(here, 'sites', `${name}.html`)).href + `?v=${v}`;
        await page.goto(url, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);

        // Where each data-pin element sits, as fractions of the full page, so seeded pins land on it.
        const pins = await page.evaluate(() => {
            const w = document.documentElement.scrollWidth;
            const h = document.documentElement.scrollHeight;
            const found = {};
            document.querySelectorAll('[data-pin]').forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.width === 0) return;
                found[el.dataset.pin] = [+((r.left + r.width / 2 + scrollX) / w).toFixed(4), +((r.top + r.height / 2 + scrollY) / h).toFixed(4)];
            });
            return found;
        });

        const file = `${name}-v${v}.jpg`;
        await page.screenshot({ path: join(out, file), fullPage: true, type: 'jpeg', quality: 84 });
        manifest[file] = pins;
        console.log(`rendered ${file}`, pins);
        await page.close();
    }
}

// The sign-in page shows the first screen of the Kopi Hartal homepage under review.
{
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(pathToFileURL(join(here, 'sites', 'kopi-hartal-home.html')).href + '?v=1', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await mkdir(join(here, '../../public/images'), { recursive: true });
    await page.screenshot({ path: join(here, '../../public/images/sign-in-proof.jpg'), type: 'jpeg', quality: 80 });
    console.log('rendered public/images/sign-in-proof.jpg');
    await page.close();
}

await writeFile(join(out, 'pins.json'), JSON.stringify(manifest, null, 2) + '\n');
await browser.close();
