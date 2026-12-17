import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 8020);

/**
 * Browser tests run against their own copy of the app (bin/e2e-server) with a
 * fresh copy of the demo data. They share that data, so they run one at a time.
 * Build the frontend first: npm run build && npm run test:e2e
 */
export default defineConfig({
    testDir: './e2e',
    fullyParallel: false,
    workers: 1,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: `http://127.0.0.1:${port}`,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /mobile\.spec/ },
        { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: /mobile\.spec/ },
    ],
    webServer: [
        {
            command: 'bash bin/e2e-server',
            url: `http://127.0.0.1:${port}/login`,
            env: { E2E_PORT: String(port) },
            reuseExistingServer: false,
            timeout: 120_000,
            stdout: 'ignore',
        },
        {
            // Live comments need the websocket server. Reuses one that's already running.
            command: 'bash bin/e2e-server reverb',
            port: 8081,
            reuseExistingServer: true,
            timeout: 30_000,
        },
    ],
});
