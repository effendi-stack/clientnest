// Records the short demo video for the README and portfolio: a client opens a design,
// compares versions, pins feedback and approves it. Needs a running app with fresh data:
//   php artisan migrate:fresh --seed && npm run record-demo
// Writes storage/demo/demo.webm (convert it with ffmpeg, see the README).
import { chromium } from '@playwright/test';
import { mkdirSync, renameSync } from 'node:fs';

const app = process.env.APP ?? 'http://127.0.0.1:8010';
const size = { width: 1280, height: 800 };
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await chromium.launch();

// Sign in first, off camera.
const login = await browser.newContext();
const loginPage = await login.newPage();
await loginPage.goto(`${app}/login`);
await loginPage.getByLabel('Email address').fill('client@clientnest.test');
await loginPage.getByLabel('Password').fill('password');
await loginPage.getByRole('button', { name: 'Log in' }).click();
await loginPage.waitForURL(/dashboard/);
const storageState = await login.storageState();
await login.close();

mkdirSync('storage/demo', { recursive: true });
const context = await browser.newContext({ viewport: size, storageState, recordVideo: { dir: 'storage/demo', size } });

// Videos don't show the real pointer, so draw one that follows the mouse.
await context.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
        const dot = document.createElement('div');
        dot.style.cssText =
            'position:fixed;z-index:2147483647;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;' +
            'background:rgba(23,26,46,.35);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);pointer-events:none;' +
            'transition:transform .12s;left:-50px;top:-50px';
        document.body.appendChild(dot);
        const saved = sessionStorage.getItem('demo-pointer');
        if (saved) [dot.style.left, dot.style.top] = JSON.parse(saved);
        document.addEventListener('mousemove', (e) => {
            dot.style.left = `${e.clientX}px`;
            dot.style.top = `${e.clientY}px`;
            sessionStorage.setItem('demo-pointer', JSON.stringify([dot.style.left, dot.style.top]));
        });
        document.addEventListener('mousedown', () => (dot.style.transform = 'scale(.7)'));
        document.addEventListener('mouseup', () => (dot.style.transform = ''));
    });
});

const page = await context.newPage();
let pointer = { x: size.width / 2, y: size.height / 2 };

async function glideTo(x, y) {
    await page.mouse.move(x, y, { steps: 28 });
    pointer = { x, y };
    await pause(250);
}

async function click(locator, offset) {
    const box = await locator.boundingBox();
    const x = box.x + (offset ? offset.x : box.width / 2);
    const y = box.y + (offset ? offset.y : box.height / 2);
    await glideTo(x, y);
    await page.mouse.down();
    await pause(80);
    await page.mouse.up();
}

await page.goto(`${app}/dashboard`);
await page.waitForLoadState('networkidle');
await page.mouse.move(pointer.x, pointer.y);
await pause(1800);

// Open the design that's waiting for review.
await click(page.getByRole('link', { name: /Homepage redesign/ }).first());
await page.waitForURL(/projects\/1$/);
await pause(1400);
await click(
    page
        .getByRole('link', { name: /Homepage/ })
        .filter({ hasText: 'Waiting for review' })
        .first(),
);
await page.waitForURL(/deliverables/);
await page.waitForLoadState('networkidle');
await pause(1500);

// Compare with the first version, then back.
await click(page.getByRole('tab', { name: 'v1' }));
await pause(1600);
await click(page.getByRole('tab', { name: 'v2' }));
await pause(1200);

// Pin a comment on the coffee bag photo.
await click(page.getByRole('button', { name: /^Comment( C)?$/ }));
await pause(500);
const design = page.getByRole('img', { name: 'Homepage, version 2' });
const box = await design.boundingBox();
await click(design, { x: box.width * 0.72, y: box.height * 0.16 });
await pause(400);
await page.getByPlaceholder('What should change here?').pressSequentially('Love this photo. Could the bag be a little bigger?', { delay: 45 });
await pause(500);
await click(page.getByRole('button', { name: 'Pin comment' }));
await pause(1800);

// Approve it.
await click(page.getByRole('button', { name: 'Approve this version' }));
await pause(3200);

const video = page.video();
await context.close();
await browser.close();
renameSync(await video.path(), 'storage/demo/demo.webm');
console.log('saved storage/demo/demo.webm');
