/**
 * e2e tests run against the BUILT site served by scripts/serve.ts - the same files under the same urls
 * as on GitHub Pages (PLAN.md section 8), so vanilla pages are tested as shipped (native ESM, no dev server).
 * Build first: xx build
 *
 *   pnpm e2e                          headless: CI and AI agents, always
 *   xx e2e                            headed: human watching locally
 *   pnpm e2e static.e2e.ts -g "react"  arguments go to playwright
 *
 * Port comes from .env (E2E_PORT): playwright has to be started with node --env-file=.env (pnpm e2e does it).
 */
import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT);

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`playwright.config.ts error: env var E2E_PORT=>${process.env.E2E_PORT}< is not a port, see .env`);
}

const baseURL = `http://localhost:${port}/`;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node --env-file=.env scripts/serve.ts",
    url: baseURL,
    reuseExistingServer: false,
  },
});
