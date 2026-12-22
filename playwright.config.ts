import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  // Software rendering is CPU-bound: one worker keeps about two cores busy.
  workers: 3,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4179', viewport: { width: 1280, height: 800 },
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: { command: 'npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4179 --strictPort --bypass-lock', port: 4179, reuseExistingServer: false },
});
