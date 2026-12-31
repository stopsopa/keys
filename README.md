# keys

Keyboard shortcuts declared in the DOM. An element says which shortcut triggers it
(`<button data-keybinding="save::mod+s">`), the library watches the page and clicks the element when the
shortcut is pressed.

## Two versions

The same plan ([PLAN.md](PLAN.md)) was implemented twice, independently, by two AI models. Each
implementation lives in its own branch and is published to its own directory of the same GitHub Pages site:

| branch                                                 | built by         | demo site                              |
| ------------------------------------------------------ | ---------------- | -------------------------------------- |
| [`fable`](https://github.com/stopsopa/keys/tree/fable) | Claude Fable 5.2 | https://stopsopa.github.io/keys/fable/ |
| [`opus`](https://github.com/stopsopa/keys/tree/opus)   | Claude Opus 5.6  | https://stopsopa.github.io/keys/opus/  |

https://stopsopa.github.io/keys/ is a page with links to both.

**`main` is not a version and is never published.** It holds the common starting point (tooling, the plan,
placeholders) and the workflow which publishes the two branches. Work happens in `fable` and `opus`.

Documentation of the library of a version: `keys/README.md` in its branch.

## How publishing works

GitHub Pages is one site per repository and every deployment replaces all of it, so the two branches can't
deploy on their own: one would overwrite the other. One workflow builds both and deploys them together:
[.github/workflows/pages.yml](.github/workflows/pages.yml) of `main`.

1. push to `fable` or `opus` runs the workflow `tests` of that branch (`.github/workflows/tests.yml`: build,
   unit tests, Playwright)
2. when it is green, `pages` starts (`workflow_run`). It always runs from `main`, whatever branch was
   pushed, so the branches need no deployment workflow and the `github-pages` environment needs no change
3. it builds **both** branches (each with its own versions of node and pnpm) and puts them side by side:
   `site/fable`, `site/opus`, plus [.github/pages/index.html](.github/pages/index.html) as the root page
4. the whole `site/` is deployed

- red tests = nothing is deployed, the site stays as it was
- a push to `main` deploys nothing. To publish by hand: Actions → pages → Run workflow (branch `main`)
- the workflow `tests` must keep its name in both branches: `pages` is started by that name
- both versions use only relative urls, that is why they work from a subdirectory

One time setup: repository Settings → Pages → Source: "GitHub Actions".
