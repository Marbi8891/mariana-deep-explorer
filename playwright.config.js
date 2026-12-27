import { defineConfig } from '@playwright/test';

/** Chromium con WebGL por software: funciona en servidores sin GPU. PW_CHROMIUM permite usar un navegador ya instalado. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 300_000,
  workers: 1, // el renderizado por software ocupa toda la CPU
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1100, height: 640 },
    screenshot: 'only-on-failure',
    launchOptions: { executablePath: process.env.PW_CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: [
    { command: 'npm run preview -- --port 4173 --strictPort --bypass-lock', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
    { command: 'npm run preview -- --outDir site --port 4174 --strictPort --bypass-lock', url: 'http://localhost:4174', reuseExistingServer: !process.env.CI },
  ],
});
