/**
 * Static server of the built site, exactly as GitHub Pages will serve it - without touching the sources.
 *
 * Pages get: repository + content of dist/ copied over it (PLAN.md section 8). Here the same result is
 * achieved by answering from dist/ first and from the root of the project when the file is not there.
 * No transformations, no SPA fallback, no directory listing. Used by Playwright (playwright.config.ts).
 *
 *   xx build                                   first: dist/ and transpiled *.js have to exist
 *   node --env-file=.env scripts/serve.ts      http://localhost:<E2E_PORT>/
 *   pnpm serve                                 the same
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

const port = Number(process.env.E2E_PORT);

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`scripts/serve.ts error: env var E2E_PORT=>${process.env.E2E_PORT}< is not a port, see .env`);
}

if (!fs.existsSync(path.join(root, "dist", "index.html"))) {
  throw new Error(`scripts/serve.ts error: dist/index.html doesn't exist, run: xx build`);
}

// first segment of the url: not published (removed by .github/clean.sh or skipped by the upload of the artifact)
const hidden = new Set(["node_modules", "dist", "__linked", "var", ".git", ".github", ".env"]);

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

function find(pathname: string): string | null {
  const relative = path.normalize(pathname).replace(/^[/\\]+/, "");

  if (relative.startsWith("..") || hidden.has(relative.split(path.sep)[0])) {
    return null;
  }

  for (const base of [path.join(root, "dist"), root]) {
    let file = path.join(base, relative);

    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      file = path.join(file, "index.html");
    }

    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      return file;
    }
  }

  return null;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");

  const file = find(decodeURIComponent(url.pathname));

  if (file) {
    res.writeHead(200, {
      "content-type": types[path.extname(file)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });

    fs.createReadStream(file).pipe(res);
  } else {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });

    res.end(`404: ${url.pathname}`);
  }
});

server.listen(port, "localhost", () => {
  console.log(`scripts/serve.ts: http://localhost:${port}/  (dist/ over ${root})`);
});
