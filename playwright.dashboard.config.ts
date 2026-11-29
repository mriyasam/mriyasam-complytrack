import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/dashboard",
  workers: 1,
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: [
    {
      command: "node scripts/mock-supabase.mjs",
      url: "http://127.0.0.1:4555/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
      url: "http://127.0.0.1:3100/login",
      reuseExistingServer: false,
      env: {
        NEXT_TEST_DIST_DIR: ".next-dashboard-tests",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:4555",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local-test-publishable-key",
        APP_ORIGIN: "http://127.0.0.1:3100",
      },
    },
  ],
});
