# FABLE - setup of this clone

This clone of the repository is worked on by the model **Fable**. Another clone of the same repository is
worked on at the same time by another model (OPUS.md), on the same machine. They must not collide.

Task: implement [PLAN.md](PLAN.md) (decisions behind it: [DECIDED.md](DECIDED.md)). The environment (build,
transpilation, tests, CI, GitHub Pages) is ready and verified: PLAN.md sections 7 and 8.

## 1. First thing to do: ports

Set these in `.env` (the only place where ports live), before anything else:

```
DEV_PORT=4470
E2E_PORT=4471
```

- `DEV_PORT` - vite dev server (`xx dev`, `xx all`)
- `E2E_PORT` - static server of the built site, started and stopped by Playwright itself

This clone lives on its own, the changed `.env` stays changed in it.

## 2. Processes the human runs for you

You don't start long running processes yourself. Present this command to the human and wait until they
confirm it runs:

```
xx all
```

One terminal, three supervised processes (restarted when they die, also after a crash caused by broken
code), each with live output in a file you can read at any time:

| process                         | log                     | alone             |
| ------------------------------- | ----------------------- | ----------------- |
| vite dev server on `DEV_PORT`   | `var/log/dev.log`       | `xx dev`          |
| transpile watch `*.ts` → `*.js` | `var/log/transpile.log` | `xx transpile`    |
| typecheck watch, whole project  | `var/log/type.log`      | `xx "type watch"` |

After every change of the code read `var/log/type.log` and `var/log/transpile.log` (end of the file):
`Found 0 errors` is what you want. Logs are emptied when the human starts the command again.

## 3. Commands you run yourself

```
pnpm run build     transpile + typecheck + vite build to dist/
pnpm run unit      unit tests (node --test)
pnpm run e2e       Playwright, HEADLESS, against the built site - run pnpm run build first
pnpm run ci        all three in the order of CI
```

- e2e always headless: `pnpm run e2e`. Never `--headed`, never `xx e2e` (that one is for the human)
- e2e doesn't need the dev server: Playwright starts its own server on `E2E_PORT`
- arguments go to Playwright: `pnpm run e2e smoke.e2e.ts -g "react"`
- node version: `.tool-versions` (asdf). If `node -v` differs from `.nvmrc`, ask the human to run `asdf install`

## 4. Placeholders to replace

`keys/keys.ts`, `tests/keys.test.ts`, `e2e/smoke.e2e.ts`, `index.html`, `demo/vanilla/smoke.*`,
`demo/react/smoke.*` only prove the pipeline works. Replace them with the real thing, keep the pipeline green.
