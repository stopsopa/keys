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

## Working with the branches

Three branches, three roles:

| branch  | what it is                                                       | who changes it                          |
| ------- | ---------------------------------------------------------------- | --------------------------------------- |
| `main`  | common ground of both versions: tooling, publishing, this README | only things both versions have to share |
| `fable` | version built by Claude Fable 5.2                                | work on that version                    |
| `opus`  | version built by Claude Opus 5.6                                 | work on that version                    |

### Rules

1. `main` flows into the versions, never the other way: `main` → `fable`, `main` → `opus`.
2. `fable` and `opus` are never merged into each other and never into `main`. They are two answers to the
   same question, a merge would end the comparison.
3. Something both versions need (workflow, root page of the site, this README, a fix of the tooling): change
   it on `main`, then merge `main` into both.
4. Everything else is work on a version: commit it in its branch.

### One directory per version

Keep each version in its own clone, next to each other, and don't switch branches inside of a clone:

```sh
git clone -b fable git@github.com:stopsopa/keys.git fable
git clone -b opus git@github.com:stopsopa/keys.git opus
```

- both can run at the same time: ports of a clone are in its `.env` (`DEV_PORT`, `E2E_PORT`), different in
  each version, see `FABLE.md` / `OPUS.md`
- each has its own `node_modules`, `dist/` and transpiled files
- in each: `pnpm install`, then `xx all` (dev server + watchers) and `pnpm run ci` (everything CI runs)

Switching branches in one directory works, but leaves the generated files of the previous branch behind:
`*.js` / `*.d.ts` transpiled next to their `*.ts` are not in git, so git doesn't remove them, and a branch
which doesn't ignore that path shows them as new files. Never commit them. After a switch:
`pnpm install && pnpm run build`.

### A change of the common ground

```sh
git switch main
# change, commit, push

git switch fable # or: cd ../fable
git merge main
git push

git switch opus # or: cd ../opus
git merge main
git push
```

A push to `main` alone publishes nothing: the site changes after the next green `tests` of `fable` or
`opus` (the push of the merge above), or after running the workflow `pages` by hand.

### When the merge of `main` conflicts

| file                                    | take                                                                                                |
| --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `README.md`                             | the one of `main`, whole. Documentation of the library of a version lives in `keys/README.md`       |
| `.github/workflows/*`, `.github/pages/` | the one of `main`, whole: these must be identical in every branch                                   |
| `PLAN.md`                               | both: the text of `main` for what `main` changed, state of the version (`**DONE**`) from the branch |
| anything else                           | it should not be changed on `main` at all, see rule 3                                               |

### Working on a version

```sh
cd fable # or opus
xx all           # dev server + transpile + typecheck, logs in var/log/
pnpm run ci      # build, unit tests, Playwright headless
git push         # tests on GitHub, then both versions are published
```

### Comparing the versions

```sh
git fetch origin
git diff origin/fable origin/opus -- keys/keys.ts
git diff --stat origin/fable origin/opus
```

`AUDIT.md` in the branch `opus`: comparison of the two `keys/keys.ts` written by Fable, with findings and
what each version took from it.
