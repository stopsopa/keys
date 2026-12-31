/**
 * Vite builds to dist/: the homepage (index.html) and the React demos (demo/react/*.html, multi page -
 * every demo is a real html file).
 *
 * Vanilla demos (demo/vanilla) and the library (keys/) are NOT processed by vite build: they are served
 * as they are, with *.js transpiled next to *.ts by tsconfig.build.json. See PLAN.md sections 7 and 8.
 *
 * In dev mode (xx dev) vite serves the whole root of the project, so vanilla pages work there too.
 *
 * Ports come from .env: this config has to be loaded by node started with --env-file=.env (pnpm dev, pnpm build).
 */
import fs from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const port = Number(process.env.DEV_PORT);

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`vite.config.ts error: env var DEV_PORT=>${process.env.DEV_PORT}< is not a port, see .env`);
}

const reactDir = path.resolve(import.meta.dirname, "demo/react");

// every html file in demo/react is an entry: adding a demo doesn't need a change here
const reactPages = fs
  .readdirSync(reactDir)
  .filter((name) => name.endsWith(".html"))
  .map((name) => `demo/react/${name}`);

export default defineConfig({
  base: "./",
  plugins: [react()],
  server: {
    port,
    strictPort: true,
    watch: {
      // __linked/ holds symlinks to other repositories: the watcher follows symlinks, without this it crawls all of them
      ignored: ["**/__linked/**", "**/dist/**", "**/var/**", "**/build/**", "**/cdn/**"],
    },
  },
  optimizeDeps: {
    entries: reactPages,
  },
  build: {
    rollupOptions: {
      input: ["index.html", ...reactPages],
    },
  },
});
