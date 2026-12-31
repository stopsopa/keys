# Suggested changes to PLAN.md

Ordered by impact. Each point: problem → solution.

Reviewed points (accepted, changed, parked) are moved from here to [DECIDED.md](DECIDED.md), numbers stay
as they were. What is left here still waits for the decision.

## A. How the library should work

## B. Testability

### 14. Missing demos / test cases

Add to the list in PLAN.md section 5:

4. `<a href>` with a shortcut - `click()` navigates (use `#hash`, assert the hash)
6. bulk: add 1000 buttons at once, remove at once - count in the log matches

## C. Tooling and CI

### 15. `xx e2e` headed can't run in CI

Problem: CI has no display, headed Playwright fails there.

Solution: `xx e2e` = `playwright test --headed` (local). CI runs `pnpm e2e` (headless), same config.
Add `xx test` = everything CI runs, in the same order.

### 16. Project layout: two package.json, two lockfiles

Problem: root has `package.json` + `pnpm-lock.yaml`, `keys/` has vite scaffold with `package-lock.json`.
Plan wants `keys.ts` in the root and vite serving the root.

Solution: one package in the root, like queryParams: move vite / tsconfig / eslint config from `keys/` to
the root, delete the scaffold (`App.tsx`, assets, `package-lock.json`), pnpm only. Then `keys/` is free to
hold the future skill (`keys/SKILL.md` + copy of the library).

### 17. `.nvmrc` and `.tool-versions` don't exist

Problem: both missing (required by AGENTS.md), node version for native type stripping not pinned, CI has
nothing to read.

Solution: create both with the same version (node 24), `engines.node` in `package.json`, CI uses
`node-version-file: .nvmrc`.

### 18. What is `keys.js`: committed or generated?

Problem: vanilla demos and users import `keys.js`. Plan doesn't say if it's in git.

Solution: commit `keys.js` + `keys.d.ts` (usable straight from GitHub / CDN, no build). CI step
`transpile --check` fails when they are stale. `xx dev` runs transpile in watch mode next to vite.

### 19. `clean.sh` treats a symptom

Problem: removing `node_modules` before the upload means the whole repository is the artifact - sources,
configs, tests get published too.

Solution: build to `dist/` and upload only `dist/` (vite output + copied `keys.js`, `demo/vanilla`, css).
Keep `.github/clean.sh` as asked, as a guard: it fails the job when `dist/` contains `node_modules` or
`__linked`.
