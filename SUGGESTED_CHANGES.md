# Suggested changes to PLAN.md

Ordered by impact. Each point: problem → solution.

Reviewed points (accepted, changed, parked) are moved from here to [DECIDED.md](DECIDED.md), numbers stay
as they were. What is left here still waits for the decision.

## A. How the library should work

## C. Tooling and CI

### 19. `clean.sh` treats a symptom

Problem: removing `node_modules` before the upload means the whole repository is the artifact - sources,
configs, tests get published too.

Solution: build to `dist/` and upload only `dist/` (vite output + copied `keys.js`, `demo/vanilla`, css).
Keep `.github/clean.sh` as asked, as a guard: it fails the job when `dist/` contains `node_modules` or
`__linked`.
