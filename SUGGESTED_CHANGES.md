# Suggested changes to PLAN.md

Ordered by impact. Each point: problem → solution.

## A. How the library should work

### 1. Two buttons, one shortcut - no rule who wins (blocks demo 5)

Problem: the modal demo has the same shortcut on the page and in the modal. The plan doesn't say which
element gets the press. "Last created" is not enough: many modals keep their content in the DOM and only
hide it, so the modal button exists from the start.

Solution - fixed order of filters on keydown:

1. take all registered elements with this shortcut
2. drop disabled and not visible ones (`el.checkVisibility()`)
3. if a modal `<dialog>` / popover is open: keep only elements inside the topmost one
4. from the rest take the one registered last
5. pass it to `onDetect`

### 2. Shortcut syntax is not defined

Problem: `meta+h` is the only example. Unknown: allowed modifiers, their order, letter case, named keys
(`enter`, `escape`, `f2`), mac vs windows.

Solution:

1. modifiers `ctrl`, `alt`, `shift`, `meta` + `mod` (= `meta` on mac, `ctrl` elsewhere)
2. case and order don't matter: value is normalised once, at registration
3. match letters and digits by `event.code` (`KeyH`), not `event.key` - on mac `alt+h` gives `event.key = "˙"`,
   `shift+1` gives `"!"`
4. invalid value: `console.warn` once, element not registered
5. several shortcuts on one element: `meta+s|ctrl+s`

### 3. Some shortcuts can't be intercepted, `meta+h` among them

Problem: macOS handles `meta+h` (hide app) before the browser sees it. Same for `meta+w`, `meta+t`,
`meta+n`, `meta+q`. Demos and tests built on them will never work.

Solution: use `alt+…`, `ctrl+shift+…` or plain keys in demos. List the reserved ones in the README.
Call `event.preventDefault()` only when an action was executed (not when `onDetect` returned `null`).

### 4. Typing in inputs triggers shortcuts

Problem: shortcut `h` or `shift+a` fires while the user writes in `<input>`, `<textarea>`, `contenteditable`.

Solution: when focus is in an editable element, ignore shortcuts without `ctrl` / `meta` / `alt`.
Also ignore `event.repeat` (key held down) and `event.isComposing` (IME).

### 5. Observer misses three real cases

Problem: `childList` + `subtree` alone doesn't see:

1. attribute added / changed / removed on an existing element (React does this on re-render)
2. element moved to another parent - reported as removed + added, gives a false `onRemoved` / `onCreated` pair
3. anything inside shadow DOM (demo 6: web components)

Solution:

1. add `attributes: true, attributeFilter: ["data-keybinding"]`. Changed value = `onRemoved(old)` + `onCreated(new)`
2. process one batch of mutations as a whole, then compare with the registry using `el.isConnected`:
   element still connected and already registered → no events
3. shadow DOM: document as not tracked by default + `activate({ roots: [shadowRoot] })` for opt-in.
   Demo 6 shows both: slotted button (works), button in shadow root (needs `roots`)

### 6. `disabled` attribute is too narrow

Problem: button inside `<fieldset disabled>`, `aria-disabled="true"` on a link, `inert` subtree, hidden
element - all should be skipped, none has the `disabled` attribute.

Solution: one function `isActionable(el)`: not `el.matches(":disabled")`, not `aria-disabled="true"`,
not inside `[inert]`, `el.checkVisibility()` true. Checked at keydown, not at registration.

### 7. Lifecycle of `activate()` is not defined

Problem: no way to stop. React StrictMode runs effects twice → two observers, double clicks.

Solution:

1. `activate()` returns `deactivate()`
2. second `activate()` without `deactivate()` throws (clear error instead of double handling)
3. `onCreated` fires for elements found by the initial scan, `onRemoved` does not fire on `deactivate()`
4. nothing touches `document` at import time (safe for SSR and node unit tests)

### 8. Callbacks get too little

Problem: `(el, attrValue)` - no access to the keyboard event, prefix has to be parsed by hand, action list
is open ended ("other methods").

Solution:

1. third argument: `onDetect(el, attrValue, ctx)`, `ctx = { event, prefix, shortcut }` (same `ctx` without
   `event` for `onCreated` / `onRemoved`). Backward compatible with the planned signature
2. closed list of actions for v1: `"click"`, `"focus"`, `null`. Unknown string throws
3. state the purpose of the prefix: label / id for logs, tests and `onDetect` decisions

### 9. Tooltip repeats the shortcut by hand

Problem: shortcut written twice: in `data-keybinding` and in the tooltip text. They will drift apart.

Solution: export `formatShortcut(attrValue)` → `"⌘ H"` on mac, `"Ctrl+H"` elsewhere. Demos build the tooltip
from the attribute. One source of truth.

## B. Testability

### 10. Split `keys.ts` into pure functions + DOM glue

Problem: plan says unit tests cover "logic which doesn't need a browser" but doesn't name it. Without the
split nothing is testable in node.

Solution - export from `keys.ts`:

1. `parseAttr(value)` → `{ prefix, shortcuts }`
2. `normaliseShortcut(text, platform)`
3. `eventToShortcut(event)` (takes plain object `{ code, ctrlKey, … }`)
4. `pickTarget(candidates)` (rule from point 1, visibility injected)
5. `formatShortcut(value, platform)`

Unit tests cover these five. Observer and keydown wiring: covered by Playwright only (no jsdom).

### 11. Event log must be machine readable

Problem: `<pre>` with coloured text is good for eyes, fragile for Playwright.

Solution:

1. each line is an element: `<div data-testid="log-line" data-event="created" data-tag="BUTTON" data-value="…">`
2. `<pre data-testid="log">` + button `data-testid="log-clear"`
3. each demo button has counter `data-testid="<id>-count"`, page has `data-testid="last-triggered"`
4. `onDetect` calls go to the log too (third colour) - otherwise cancelled presses are invisible

### 12. Observer is asynchronous - tests will be flaky

Problem: `MutationObserver` callback runs in a microtask. Test clicks "add button" and presses the shortcut
immediately.

Solution: tests never sleep. They wait for the log line (`expect(log line).toBeVisible()`), then press.
Playwright auto-waiting makes it deterministic.

### 13. One spec, two flavours

Problem: vanilla and React twins tested by separate specs = double maintenance, twins drift.

Solution: twins share identical `data-testid`s. Each spec loops `for (const flavour of ["vanilla", "react"])`
and opens `demo/${flavour}/<demo>.html`. A difference between the twins fails the test.

### 14. Missing demos / test cases

Add to the list in PLAN.md section 5:

1. attribute added / changed / removed on an existing button (point 5.1)
2. move element between parents - log must stay empty (point 5.2)
3. input field on the page - typing doesn't trigger (point 4)
4. `<a href>` with a shortcut - `click()` navigates (use `#hash`, assert the hash)
5. activate / deactivate buttons (point 7)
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
