# keys - PLAN

Small ESM library: keyboard shortcuts declared in the DOM. An element says which shortcut triggers it
(`data-keybinding="..."`), the library watches the page and "clicks" the element when the shortcut is pressed.

Open questions and proposed improvements of this plan: [SUGGESTED_CHANGES.md](SUGGESTED_CHANGES.md).

## 1. Goals

1. One file library `keys.ts` (root of the project), built to `keys.js` (native ESM, no bundler needed to use it).
2. Importing does nothing. The library works only after `activate()`.
3. Reliable tracking of elements with `data-keybinding`: existing at activation, created later, removed later.
4. Works the same in plain JS pages and in React.
5. Demo site (vanilla + React twin of every demo) usable for manual clicking and for Playwright.
6. Unit tests + e2e tests in CI, demo site deployed to GitHub Pages.

## 2. Declaring a shortcut

```html
<button data-keybinding="meta+h">Help</button>
<button data-keybinding="save-in-modal::meta+s">Save</button>
```

- value = shortcut, e.g. `meta+h`
- optional prefix: everything before the first `::` is ignored by the matcher. It only makes the value
  distinguishable (two elements with the same shortcut, readable logs, selectors in tests)
- element with `disabled` attribute is never triggered

## 3. API

```ts
import { activate } from "./keys.js";

activate(); // defaults: every detected shortcut clicks its element

activate({
  // shortcut pressed and element found. Decides what happens
  onDetect: function (el, attrValue) {
    return "click"; // default. Other actions possible later
    // return null | undefined (anything not a string): do nothing, even though the shortcut was detected
  },
  // element with data-keybinding appeared in the DOM
  onCreated: function (el, attrValue) {},
  // element with data-keybinding left the DOM
  onRemoved: function (el, attrValue) {},
});
```

- all three callbacks optional
- `onDetect` is always called when present: it can allow the default, pick another action or cancel
- default action `click`. Design leaves room for other actions / other ways to simulate the press
- typical use of the pair `onCreated` + `onDetect`: focus a button in `onCreated`, return `null` for it in
  `onDetect` - the library does nothing, user presses Enter and the browser triggers the natural click

## 4. How it works

1. `activate()` scans the document for `[data-keybinding]` and registers every element found (`onCreated` each).
2. One `MutationObserver` on the document (`childList` + `subtree`) keeps the registry up to date:
   added node (and its descendants) with the attribute → register + `onCreated`,
   removed node (and its descendants) → unregister + `onRemoved`.
3. One `keydown` listener on the document: builds the shortcut from the event, finds the registered element
   with this shortcut, skips disabled ones.
4. Element found → `onDetect(el, attrValue)` (or the default `"click"`) → action executed.

The registry (what is on the page right now) is the single source of truth for step 3 - no DOM query on keydown.

## 5. Demo site

Structure copied from the linked projects (`__linked/STOPSOPA__queryParams/index.html`,
`__linked/STOPSOPA__popover/popover/index.html`):

- `index.html` - homepage: tabs (`vanilla-tabs`), table "demo | React | Native JS" with links to both flavours
- `demo/vanilla/<demo>.html` - native ESM, imports `keys.js`, not processed by vite build
- `demo/react/<demo>.html` + `.tsx` - the same demo in React, built by vite (multi page)
- every demo page: link to its twin in the other flavour + navigation to the other demos
- styling `gcp-css`, messages `alert-webcomponent`, tabs `vanilla-tabs`, modals `popover-*-modal-dialog`,
  shortcut hint on hover `popover-*-tooltip` (never `title`)
- every interactive element has unique `data-testid`

Every demo page has the **event log**: `<pre>` fed by `onCreated` / `onRemoved`, one line per event:
event name, tag name, value of `data-keybinding`. `onCreated` green, `onRemoved` red.

Demos:

| #   | demo            | what it shows                                                                                 |
| --- | --------------- | --------------------------------------------------------------------------------------------- |
| 1   | static          | buttons and links present in the html from the start, shortcut clicks them                    |
| 2   | dynamic         | buttons / links created and destroyed in different ways, the log follows every change         |
| 3   | disabled        | toggle `disabled` on a button, shortcut ignored while disabled                                |
| 4   | onDetect        | focus in `onCreated` + `null` from `onDetect`, cancel, default                                |
| 5   | modal           | page button with a shortcut + modal with a button using the same shortcut, opens and closes   |
| 6   | web components  | buttons rendered by web components from the skills (alert, modal) - does the observer see them |

Ways of creating / destroying used in demo 2: `appendChild` / `remove`, `innerHTML`, wrapper with the button
inside added at once, `replaceWith`, moving the element to another parent. React: conditional rendering, list
with keys, unmounting whole component.

Every demo shows which element was triggered (counter / last pressed label next to each button) - needed
mostly in demo 5: we have to be able to tell which of the two buttons got the press.

## 6. Tests

- unit: `node:test` + `node:assert`, `*.test.ts` run directly by node (strip types). Covers logic which
  doesn't need a browser
- e2e: Playwright, one spec per demo, run for both flavours (vanilla and React) with shared helpers.
  Elements found only by `data-testid`. Assertions: counters of the buttons + lines of the event log
- e2e runs against the built site (`dist/` served like GitHub Pages), so vanilla pages are tested as shipped

## 7. xx commands

| command    | what it does                                                                             |
| ---------- | ---------------------------------------------------------------------------------------- |
| `xx build` | transpile all ts (especially `keys.ts` → `keys.js`) + vite build of the site to `dist/`  |
| `xx dev`   | vite dev mode, static files served from the root of the project                          |
| `xx unit`  | all node.js unit tests                                                                   |
| `xx e2e`   | all Playwright tests, headed                                                             |

## 8. CI/CD (GitHub Actions)

1. `tests.yml` - on push / PR: install, build, unit tests, e2e tests.
2. `pages.yml` - on push to `main`: install, build, tests, `.github/clean.sh`, upload artifact, deploy to
   GitHub Pages.
3. `.github/clean.sh` - removes `node_modules` (and other build leftovers) after the build, before the
   artifact for GitHub Pages is assembled.

## 9. Implementation order

1. Tooling: project layout, `.nvmrc` + `.tool-versions`, vite, transpile script, xx commands.
2. `keys.ts` part 1: registry + MutationObserver + `onCreated` / `onRemoved`. Demo 2 with the event log.
3. `keys.ts` part 2: shortcut parsing, `keydown`, `onDetect`, `click`, `disabled`. Demos 1, 3, 4.
4. Demos 5 and 6 (modal, web components).
5. React twins of all demos, homepage with tabs and the table.
6. Unit tests, Playwright tests.
7. GitHub Actions: tests + Pages, `clean.sh`.
