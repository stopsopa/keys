# keys - PLAN

Small ESM library: keyboard shortcuts declared in the DOM. An element says which shortcut triggers it
(`data-keybinding="..."`), the library watches the page and "clicks" the element when the shortcut is pressed.

Open questions and proposed improvements of this plan: [SUGGESTED_CHANGES.md](SUGGESTED_CHANGES.md).

## 1. Goals

1. One file library `keys/keys.ts`, built to `keys/keys.js` (native ESM, no bundler needed to use it).
2. Importing does nothing. The library works only after `activate()`.
3. Reliable tracking of elements with `data-keybinding`: existing at activation, created later, removed later.
4. Works the same in plain JS pages and in React.
5. Demo site (vanilla + React twin of every demo) usable for manual clicking and for Playwright.
6. Unit tests + e2e tests in CI, demo site deployed to GitHub Pages.

## 2. Declaring a shortcut

```html
<button data-keybinding="meta+h">Help</button> <button data-keybinding="save-in-modal::meta+s">Save</button>
```

- element which is disabled or not visible is never triggered (section 4.4)

### 2.1 Format

```
[<prefix>::]<shortcut>[|<shortcut>...]
```

```html
data-keybinding="anything we want ::mod+h|alt+5" data-keybinding="mod+h|alt+5" data-keybinding="alt+5"
data-keybinding="space"
```

1. prefix: everything before the first `::`, ignored by the matcher. Free text: label for logs, tests and
   decisions in `onDetect`
2. `|` separates alternative shortcuts of the same element, any of them triggers it
3. `+` joins symbols of one shortcut: zero or more modifiers + exactly one key
4. case, order of modifiers and whitespace around symbols don't matter (normalised at registration)

### 2.2 Accepted symbols (full list, nothing else is allowed)

Modifiers:

| symbol  | macOS     | Windows / Linux | purpose                               |
| ------- | --------- | --------------- | ------------------------------------- |
| `meta`  | ⌘ Command | ⊞ Windows       | operating system modifier             |
| `ctrl`  | ⌃ Control | Ctrl            | control modifier                      |
| `alt`   | ⌥ Option  | Alt             | alternative modifier                  |
| `shift` | ⇧ Shift   | Shift           | shift modifier                        |
| `mod`   | ⌘ Command | Ctrl            | platform independent primary modifier |

`mod+s` = `meta+s` on macOS, `ctrl+s` on Windows and Linux. Replaces writing `meta+s|ctrl+s`.

Keys:

| group       | symbols                                                                                                           |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| letters     | `a` - `z`                                                                                                         |
| digits      | `0` - `9`                                                                                                         |
| function    | `f1` - `f12`                                                                                                      |
| arrows      | `up` `down` `left` `right`                                                                                        |
| navigation  | `home` `end` `pageup` `pagedown`                                                                                  |
| editing     | `enter` `escape` `tab` `space` `backspace` `delete` `insert`                                                      |
| punctuation | `minus` `equal` `comma` `period` `slash` `backslash` `semicolon` `quote` `backquote` `bracketleft` `bracketright` |

Punctuation has names because `+`, `|` and `:` are separators of the format. Keys are matched by physical
position (`event.code`), so `alt+5` works also where Option+5 types another character.

### 2.3 Problematic shortcuts

Valid for the library (no throw), but they don't work or do harm. Shown as a table on the homepage
(tab Format) next to the list of symbols, each with the explanation. The generator shows the warning when
the captured shortcut is on this list.

| level         | shortcuts                                                                                                      | problem                                                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| never arrives | macOS: `meta+h` `meta+q` `meta+tab` `meta+space` `meta+backquote` `ctrl+up/down/left/right` `meta+shift+3/4/5` | handled by the operating system (hide, quit, app switcher, Spotlight, Mission Control, screenshot), the page gets no `keydown` |
| never arrives | Windows: `meta+<anything>` `alt+tab` `alt+f4` `alt+space`                                                      | Windows key combinations and window management belong to the system                                                            |
| can't cancel  | `mod+w` `mod+t` `mod+n` `mod+shift+t` `mod+shift+n` `ctrl+tab` `ctrl+shift+tab`                                | reserved by the browser: `keydown` may arrive, `preventDefault()` is ignored - tab / window closes or opens anyway             |
| risky         | `f11` `f12` `mod+l` `mod+shift+i` `alt+left` `alt+right` (mac: `meta+left` `meta+right`)                       | fullscreen, devtools, address bar, history back / forward - depends on the browser if it can be cancelled                      |
| steals        | `mod+s` `mod+p` `mod+f` `mod+r` `f5` `mod+a` `mod+c` `mod+v` `mod+x` `mod+z`                                   | works, but takes away what the user expects (save, print, find, reload, clipboard, undo)                                       |
| steals        | `tab` `enter` `space` `escape` arrows `backspace` `home` `end` `pageup` `pagedown` without modifier            | works, but breaks keyboard navigation, scrolling, activating the focused element, closing of dialogs                           |
| layout        | `alt+<letter>` `alt+<digit>`                                                                                   | macOS: types a character (`alt+h` → `˙`) - fine outside inputs. Windows: collides with browser menu / `accesskey`              |

Safe choice: `alt+<key>` and `ctrl+shift+<key>` / `mod+shift+<key>` outside of the rows above, plain letters
on pages without text inputs. Demos and e2e tests use only those.

The levels "can't cancel" and "risky" are verified by hand in Chrome, Firefox and Safari while building the
Format tab, table corrected to what was observed.

`event.preventDefault()` is called only when an action was executed - not when nothing matched and not when
`onDetect` returned `null`.

### 2.4 Validation

Symbol not from the list, shortcut without a key (`mod+shift`), two keys (`a+b`), repeated modifier, `mod`
together with `ctrl` or `meta` (on every platform: `mod` is one of them, the value would mean two different
shortcuts depending on the machine), empty shortcut (`a||b`, trailing `|`), empty symbol (`alt+`): the
library throws immediately, message names the symbol, the whole attribute value and the element:

```
keys: unknown symbol "cmd" in data-keybinding="save::cmd+s" on <button id="save">. Allowed: ctrl, alt, ...
```

- elements present at activation: `activate()` throws
- elements created later: thrown from the observer callback (lands in the console as uncaught error,
  nothing can catch it there), the element is not registered

## 3. API

```ts
import { activate } from "./keys.js";

const deactivate = activate(); // defaults: every detected shortcut clicks its element
deactivate(); // stops everything (section 4.5)

activate({
  // shortcut pressed and element found. Decides what happens
  onDetect: function (el, prefix, attrValue, ctx) {
    return "click"; // default. Or "focus". Any other string throws
    // return null | undefined (anything not a string): do nothing, even though the shortcut was detected
  },
  // element with data-keybinding appeared in the DOM
  onCreated: function (el, prefix, attrValue, ctx) {},
  // element with data-keybinding left the DOM
  onRemoved: function (el, prefix, attrValue, ctx) {},
  // extra roots to track next to the document: shadow roots of web components (section 4.3)
  roots: [shadowRoot],
});
```

Arguments of all three callbacks:

| argument    | value                                                                                                                                                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `el`        | the element                                                                                                                                                                                                                                    |
| `prefix`    | text before the first `::`, trimmed. `null` when the attribute has no `::`                                                                                                                                                                     |
| `attrValue` | whole value of `data-keybinding`, as written                                                                                                                                                                                                   |
| `ctx`       | `onDetect`: `{ event, shortcut, candidates }` - keyboard event, the shortcut which matched (normalised), all elements left after the modal filter (4.1). `onCreated` / `onRemoved`: `{ shortcuts }` - all shortcuts of the element, normalised |

Purpose of the prefix: label / id of the element for logs, tests and decisions in `onDetect`.

Actions (return value of `onDetect`), closed list for v1: `"click"` (`el.click()`), `"focus"` (`el.focus()`),
anything which is not a string = do nothing. Unknown string throws.

- all three callbacks optional
- `onDetect` is always called when present: it can allow the default, pick another action or cancel
- default action `click`. Design leaves room for other actions / other ways to simulate the press
- typical use of the pair `onCreated` + `onDetect`: focus a button in `onCreated`, return `null` for it in
  `onDetect` - the library does nothing, user presses Enter and the browser triggers the natural click

### 3.1 `formatShortcut(element)`

```ts
import { formatShortcut } from "./keys.js";

const tooltipMsg = formatShortcut(element); // "⌘ S" on macOS, "Ctrl+S" on Windows / Linux
```

- reads `data-keybinding` of the element, returns text for humans in the convention of the current
  platform, `mod` resolved. Alternatives (`|`) joined with `|`. Prefix not included
- element without the attribute → `null`. Invalid value throws like `activate()` (section 2.4)
- works without `activate()`
- the library ends here: how the text gets displayed (`title`, tooltip component, label inside the button)
  is up to the developer
- demos: black label with the current shortcut always visible under every tracked element, built from it
  (`demo/shared/tooltip.ts`), never typed by hand

## 4. How it works

1. `activate()` scans the document for `[data-keybinding]` and registers every element found (`onCreated` each).
2. One `MutationObserver` on the document (`childList` + `subtree`) keeps the registry up to date:
   added node (and its descendants) with the attribute → register + `onCreated`,
   removed node (and its descendants) → unregister + `onRemoved`.
3. One `keydown` listener on the document: builds the shortcut from the event, finds the registered element
   with this shortcut, skips disabled ones.
4. Element found → `onDetect(el, prefix, attrValue, ctx)` (or the default `"click"`) → action executed.

The registry (what is on the page right now) is the single source of truth for step 3 - no DOM query on keydown.

### 4.1 Which element gets the press

More than one element can have the same shortcut (page button + button in a modal). Fixed order of filters
on keydown:

1. take all registered elements with this shortcut
2. drop not actionable ones (`isActionable(el)`, section 4.4)
3. modal open: keep only elements inside the topmost one. Modal = element matching option `modalSelector`,
   default `dialog:modal, popover-modal:popover-open` (the modal of our skills is `<popover-modal>` built on
   `popover="manual"`, not on `showModal()`; other popovers don't count - a tooltip would block the page).
   Order of opening known from `toggle` events (capture listener on the document). That event is
   asynchronous and doesn't leave shadow roots, so an open modal which is not on the stack yet is the
   newest one: it goes on top. Modals open at activation are on the stack from the start.
   "Inside" is checked through hosts of shadow roots: a button in the shadow root of a component placed in
   the modal is inside of the modal
4. from the rest take the one registered last, `console.warn` when more than one was left
5. pass it to `onDetect` with `ctx.candidates` (escape hatch for modals not built on `<dialog>`)

### 4.2 Typing is not a shortcut

1. focus in editable element (`<input>`, `<textarea>`, `<select>`, `contenteditable`): shortcuts without
   `ctrl` / `meta` / `alt` are ignored (`h`, `shift+a`, `space` are just typing there). Shortcuts with one of
   those modifiers work everywhere
2. `event.repeat` (key held down) and `event.isComposing` (IME) are ignored always

### 4.3 What the observer tracks

Observer options: `childList`, `subtree`, `attributes` with `attributeFilter: ["data-keybinding"]`.

1. element added / removed (with descendants) → `onCreated` / `onRemoved`
2. attribute added to existing element → `onCreated`. Removed → `onRemoved`. Value changed →
   `onRemoved(old value)` + `onCreated(new value)`
3. element moved to another parent: the browser reports removed + added. All mutations of one batch are
   processed together and the result compared with the registry by `el.isConnected`: element registered
   before and still connected → no events

**Open shadow roots are tracked automatically** (`autoBindShadowDom`, default `true`, changed from the
original decision "not tracked by default"). A `MutationObserver` on the document doesn't see inside shadow
roots, so the library finds them itself. With `autoBindShadowDom: false` (and always for closed roots):

| where the element with `data-keybinding` lives                      | tracked                                       |
| ------------------------------------------------------------------- | --------------------------------------------- |
| light DOM, also slotted into a web component (`<my-modal><button>`) | yes, nothing to do                            |
| inside a shadow root of a web component                             | only with `activate({ roots: [shadowRoot] })` |

```ts
activate({ roots: [document.querySelector("my-component").shadowRoot] });
```

- default `autoBindShadowDom: true`: the library finds open shadow roots itself -
  present at activation, of elements added later (the observer reports the host, its `shadowRoot` is read),
  nested ones, and of custom elements defined later (`customElements.whenDefined`). Root is dropped
  (`onRemoved` for its elements) when its host leaves the page. Not seen: closed roots (still `roots`) and
  a root attached to a plain element already on the page. Demo 7
- each root gets the same treatment as the document: initial scan + own observer, one shared registry
- works only with open shadow roots (`mode: "open"`) or when the component hands its root over
- this has to be loud in the documentation: `keys/README.md` section "Web components and shadow DOM", the same
  section on the homepage (tab Format), and an alert on the page of demo 6: "shortcut inside your web
  component doesn't work? Look at `roots`"

### 4.4 Which element can be triggered

One function `isActionable(el)`, checked at keydown (not at registration - state changes without mutations
of the element itself). All have to be true:

1. not `el.matches(":disabled")` - own `disabled` and `<fieldset disabled>` around
2. not `aria-disabled="true"` - links and custom buttons have no `disabled`
3. not inside `[inert]` - also when the `[inert]` element is outside of the shadow root the element lives in
4. `el.checkVisibility({ visibilityProperty: true })` - `display: none` on it or on any ancestor, closed
   `<details>`, closed dialog, `visibility: hidden`. `opacity: 0` is a look, not visibility: still triggered

Any element can carry `data-keybinding`: one without `click()` (svg) gets a dispatched `click` event.

Not actionable elements stay registered (`onCreated` / `onRemoved` don't depend on it), they are only
skipped when the shortcut is pressed.

### 4.5 Lifecycle and where the events are bound

**No listener is ever bound to a tracked element.** All listeners are global, on the document: one `keydown`,
one `toggle` (capture, order of modals). Tracking of elements (registry) serves only two things: `onCreated`
/ `onRemoved` and deciding who has priority (4.1). What counts is the state at the moment of the event: the
element has to exist and be actionable right then. Nothing to clean up on elements, nothing leaks when
they are removed.

1. `activate()` returns `deactivate()`: disconnects the observers, removes the global listeners, empties
   the registry
2. second `activate()` without `deactivate()` is ignored (changed from "throws"): nothing is started, no
   double handling, the first activation keeps working. The library says it with `console.log`, the options
   of that call are not used and the function it returns does nothing. `isActive()` tells before calling.
   (React StrictMode: `useEffect(() => activate(), [])`, the returned function is the cleanup)
3. `onCreated` fires for elements found by the initial scan. `onRemoved` does not fire on `deactivate()`
4. nothing touches `document` at import time (safe for SSR and node unit tests)
5. shadow root created after `activate()`: `deactivate()` + `activate({ roots })` again

## 5. Demo site

Structure copied from the linked projects (`__linked/STOPSOPA__queryParams/index.html`,
`__linked/STOPSOPA__popover/popover/index.html`):

- `index.html` - homepage: tabs (`vanilla-tabs`), table "demo | React | Native JS" with links to both flavours
- `demo/vanilla/<demo>.html` - native ESM, imports `keys.js`, not processed by vite build
- `demo/react/<demo>.html` + `.tsx` - the same demo in React, built by vite (multi page)
- every demo page: link to its twin in the other flavour + navigation to the other demos
- styling `gcp-css`, messages `alert-webcomponent`, tabs `vanilla-tabs`, modals `popover-*-modal-dialog`,
  snippets of code `ace-editor-web-component`, shortcut of every element in a black label under it (never `title`)
- whole width of the screen is used, sections in columns. Demo page: controls | elements | code | event log.
  Code = live html of the elements (printed again after every change, `demo/shared/source.ts`) + how the
  library is called, both in `<ace-editor>`
- every interactive element has unique `data-testid`

Homepage tabs:

1. **Demos** - the table with links
2. **Format** - explanation from section 2: format of the attribute, why macOS and Windows differ
   (`Cmd+S` vs `Ctrl+S`), table of modifiers (symbol / macOS / Windows / purpose), "what does `mod` solve"
   with the two html examples (`meta+s|ctrl+s` vs `mod+s`) and the table platform → what `mod+s` becomes,
   full table of keys, validation rules
3. **Generator** - tool producing ready attribute:
   1. input "press shortcut here": captures the key combination (keydown, `preventDefault`), shows it in
      the format of the library, using the same function the library uses to read the event
   2. input "prefix": part before `::`. Not empty → output `prefix::shortcut`, empty → just `shortcut`
   3. checkbox "use `mod`": primary modifier of the current platform written as `mod`
   4. button "add alternative": next captured shortcut appended after `|`
   5. output `data-keybinding="..."` + copy button

Every demo page has the **event log**: one `<pre data-testid="log">` with raw text, nothing more. One line
per event, appended as plain text in fixed format:

```
+ created BUTTON save::alt+s
- removed BUTTON save::alt+s
> detect  BUTTON save::alt+s -> click
> detect  BUTTON save::alt+s -> null
```

Marker, event name, tag name, value of `data-keybinding`, for detect also what `onDetect` returned (so
cancelled presses are visible). Next to it button `data-testid="log-clear"`. Playwright asserts on the text
of the `<pre>`.

Demos:

| #   | demo            | what it shows                                                                                                                              |
| --- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | static          | buttons and links present in the html from the start, shortcut clicks them                                                                 |
| 2   | dynamic         | buttons / links created and destroyed in different ways, the log follows every change                                                      |
| 3   | disabled        | every way of blocking a button, each with a toggle: `disabled`, `<fieldset disabled>`, `aria-disabled` on a link, `inert`, `display: none` |
| 4   | onDetect        | focus in `onCreated` + `null` from `onDetect`, cancel, default                                                                             |
| 5   | modal           | page button with a shortcut + modal with a button using the same shortcut, opens and closes                                                |
| 6   | web components  | slotted button (tracked) and button in a shadow root: ignored without `roots`, tracked with it                                             |
| 7   | shadow DOM auto | `autoBindShadowDom`: shadow root present from the start, of a component added later, of a custom element defined later                     |
| 8   | inputs          | shortcuts while typing: where the press is registered and where (input, textarea) it is not                                                |
| 9   | lifecycle       | buttons activate / deactivate, second activate is ignored, shortcuts dead while deactivated                                                |

Demo 8 (inputs): alert (`alert-webcomponent`) on top explains what the page shows. Two buttons: plain `h`
and `alt+k`, each with counter. Below: `<input>`, `<textarea>`, `contenteditable` and plain focusable `<div>`.
Next to every field a live status fed by the demo: "`h` pressed here → **registered**" (green, focus on the
div / page) or "`h` pressed here → **ignored, you are typing**" (grey, focus in a field). `alt+k` shows
registered in all of them.

Ways of creating / destroying used in demo 2: attribute `data-keybinding` added / changed / removed on an
existing button, moving the element to another parent (log has to stay empty), `appendChild` / `remove`, `innerHTML`, wrapper with the button
inside added at once, `replaceWith`, moving the element to another parent. React: conditional rendering, list
with keys, unmounting whole component.

Links in demos never leave the page (the log would be gone): `<a href="#pressed" data-keybinding="...">` in
demo 1, shortcut changes the hash, e2e asserts the hash. Demo 3 has a link with `aria-disabled="true"`: hash
must not change.

Demo 2 bulk: buttons "add 1000 in a wrapper" (one `innerHTML`, buttons nested in a wrapper) and "remove
wrapper". The observer gets only the top node reported, the library has to find the buttons inside, also in
the already detached subtree on removal. Log must have exactly 1000 `+ created`, then exactly 1000
`- removed`. e2e asserts both counts.

Every demo shows which element was triggered (counter / last pressed label next to each button) - needed
mostly in demo 5: we have to be able to tell which of the two buttons got the press.

## 6. Tests

- unit: `node:test` + `node:assert`, `*.test.ts` run directly by node (strip types). Covers the pure
  functions of section 6.1
- e2e: Playwright, one spec per demo, run for both flavours (vanilla and React) with shared helpers.
  Elements found only by `data-testid`. Assertions: counters of the buttons + lines of the event log
- e2e runs against the built site served like GitHub Pages (`scripts/serve.ts`, section 8), so vanilla pages
  are tested as shipped

- one spec, two flavours: twins have identical `data-testid`s and identical text of the log. Each spec loops
  `for (const flavour of ["vanilla", "react"])` and opens `demo/${flavour}/<demo>.html`. A difference between
  the twins fails the test
- no sleeps in e2e: the observer is asynchronous (microtask), so after every change of the DOM the test
  first waits for its line in the log (`await expect(log).toContainText("+ created BUTTON save::alt+s")`),
  only then presses the shortcut

### 6.1 Pure functions of `keys.ts`

`keys.ts` = pure functions (no DOM, exported, unit tested) + thin DOM glue (observer, global listeners)
calling them.

| function                               | does                                                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `parseAttr(value)`                     | → `{ prefix, shortcuts }`, throws on invalid value (2.4). Independent of the platform: `mod` stays `mod`      |
| `resolveMod(shortcut, platform)`       | normalised shortcut with `mod` → normalised shortcut of the platform                                          |
| `normaliseShortcut(text, platform)`    | case, order of modifiers, whitespace, `mod` resolved for the platform                                         |
| `eventToShortcut(event)`               | plain object `{ code, ctrlKey, altKey, shiftKey, metaKey }` → normalised shortcut. Used also by the generator |
| `pickTarget(candidates, deps)`         | rule 4.1. `isActionable` and the stack of modals injected through `deps`                                      |
| `formatShortcutValue(value, platform)` | text for humans. `formatShortcut(element)` (3.1) = reads the attribute + platform, calls this                 |

Observer and keydown wiring: covered by Playwright only, no jsdom. Next to the specs of the demos there is
`e2e/glue.e2e.ts`: the library alone in an empty page (`e2e/fixtures/glue.html`), one case per edge - elements
in shadow roots meeting modals / `[inert]` / removal, order of modals, callbacks which throw or stop the
library, failed activation, svg, visibility. Batches of the observer are robust: every step is guarded on its
own (error reported with `reportError()`, the rest goes on), nothing runs after `deactivate()`.

## 7. xx commands

| command           | what it does                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| `xx build`        | transpile all ts (especially `keys.ts` → `keys.js`) + vite build of the site to `dist/`                |
| `xx dev`          | vite dev mode on `DEV_PORT`, static files served from the root of the project                          |
| `xx transpile`    | watch: `keys/*.ts`, `demo/vanilla/**/*.ts` → `*.js` next to them                                       |
| `xx "type watch"` | watch: typecheck of the whole project                                                                  |
| `xx all`          | the three above in one terminal                                                                        |
| `xx unit`         | all node.js unit tests                                                                                 |
| `xx e2e`          | all Playwright tests, headed - for a human watching locally                                            |
| `xx test`         | everything CI runs, in the same order (unit, build, e2e headless)                                      |
| `xx type`         | typecheck of the whole project: library, demos (vite / React), scripts, tests, e2e, configs (`tsc -b`) |

Transpiled files (`keys/keys.js`, `keys/keys.d.ts`, `.js` of vanilla demos) are generated, gitignored, never
committed. Build goes first everywhere: locally `xx build` before `xx unit` / `xx e2e` (`xx test` does it by
itself), in CI before the tests and before the artifact for GitHub Pages - Pages get the `.js` files from
the CI build.

Transpilation = `tsc -p tsconfig.build.json` (no bundling, `./x.ts` imports rewritten to `./x.js`).
Typecheck = `tsc -b` (`tsconfig.app.json`: browser code, `tsconfig.node.json`: node code), both `noEmit`.

The three watchers (`dev`, `transpile`, `type watch`) run under `bash/keep.sh`: restarted when they die
(also after a crash on broken code), output in the terminal and live in `var/log/dev.log`,
`var/log/transpile.log`, `var/log/type.log` (gitignored) - so an AI agent can read it.

Ports live only in `.env` (committed): `DEV_PORT` (vite), `E2E_PORT` (`scripts/serve.ts` for Playwright).
Node scripts get them through `node --env-file=.env`. Two clones worked on in parallel use different ports:
`FABLE.md`, `OPUS.md`.

Every xx command has its `pnpm run` twin for CI and AI agents: `build`, `type`, `unit`, `e2e`, `ci` (= `xx test`).

Headed and headless run the same thing: same specs, same `playwright.config.ts`, same built site
served the same way (`scripts/serve.ts`, section 8). The only difference is the flag:

| who                                     | command        | mode             |
| --------------------------------------- | -------------- | ---------------- |
| human, locally                          | `xx e2e`       | headed           |
| CI                                      | `pnpm run e2e` | headless         |
| AI agent working on the project locally | `pnpm run e2e` | headless, always |

### 7.1 Layout

One pnpm package in the root (like queryParams). The vite scaffold in `keys/` (`App.tsx`, assets, own
`package.json`, `package-lock.json`) is deleted, its vite / tsconfig configs moved to the root (eslint of the
scaffold dropped, not part of the pipeline).

```
keys/keys.ts          the library (+ generated, gitignored keys.js, keys.d.ts next to it)
keys/README.md        documentation of the library (README.md of the root comes from main: the two versions)
demo/vanilla/         native ESM demos
demo/react/           React twins
demo/shared/          what both flavours share: list of demos, format of the log, tooltip, <demo-card>
demo/home.ts          script of the homepage (table of demos, generator)
libs/                 files copied from skills (gcp-css, popover, modal, tabs, alert-box), see ai.md
tests/                unit tests (*.test.ts)
e2e/                  Playwright specs (*.e2e.ts)
scripts/serve.ts      static server of the built site for e2e (section 8)
bash/keep.sh          supervisor of the watchers
.env                  ports
var/                  logs and pid files of the watchers (gitignored)
index.html            homepage
.github/              workflows, clean.sh
```

The library lives alone in its directory, so the directory can be hardlinked into a skill later. The
skill itself is not part of this plan.

### 7.2 Node version

Locked to the current LTS, the same version locally and in the pipeline:

- `.tool-versions` (`nodejs 26.15.1`, `pnpm 10.33.0`) - asdf locally
- `.nvmrc` (`v26.15.1`) - has to match `.tool-versions`, mismatch is an error
- CI: `actions/setup-node` with `node-version-file: .tool-versions`
- `engines.node` in `package.json`: `>=26`
- current LTS: `curl -s https://nodejs.org/dist/index.json | jq -r '.[] | select(.lts != false) | .version' | head -1`

## 8. CI/CD (GitHub Actions)

The project exists in two versions, each in its own branch (`fable`, `opus`), `main` is the common ground
of both and is never published. Both versions go to ONE GitHub Pages site, each to its own directory:

| branch  | url                                    |
| ------- | -------------------------------------- |
| `fable` | https://stopsopa.github.io/keys/fable/ |
| `opus`  | https://stopsopa.github.io/keys/opus/  |

https://stopsopa.github.io/keys/ = `.github/pages/index.html` of `main`: page with links to both.

The published site of a version = its branch after the build, cleaned.

1. `tests.yml` - on push (not `main`) / PR: install, build (transpile + typecheck + vite), unit tests, e2e
   (headless). The same file in every branch, its name `tests` must stay: `pages.yml` is started by it.
2. `pages.yml` - one for the whole repository, the file of `main` is the one which runs. Pages are one site
   per repository and every deployment replaces all of it, so the branches can't deploy on their own. Started
   by `workflow_run` after `tests` finished green on `fable` or `opus` (such a run always uses the workflow
   and the permissions of the default branch, so the environment `github-pages` needs no change), or by hand
   (Actions → pages → Run workflow, branch `main`). A push to `main` deploys nothing. Steps:
   1. once per branch: checkout of the branch, install, build
   2. `cp -R dist/. .` - vite output (built homepage + React demos) laid over the sources, so every page has
      the same url as in `xx dev`
   3. `.github/clean.sh`, the directory is the artifact of that version
   4. both artifacts side by side (`site/fable`, `site/opus`) + the page with links, deployed together
3. `.github/clean.sh` - removes what must not be published or only adds weight: `node_modules`, `dist`,
   `__linked`, `var`, reports of Playwright. Runs after the build, right before the upload.
   `.git` and other dot files stay: the upload of the artifact skips them. Refuses to run outside of CI
   (without `--force`).
4. One time setup: repository Settings → Pages → Source: "GitHub Actions".

Every page uses only relative urls (vite `base: "./"`): a version works from any directory.

Same environment for e2e locally and in CI: `scripts/serve.ts`, static server answering from `dist/` first
and from the root of the project when the file is not there - exactly the result of step 2.2, without
touching the sources. Playwright starts it (`webServer`) in both places.

## 9. Implementation order

1. **DONE** Tooling: project layout, `.nvmrc` + `.tool-versions`, vite, transpilation, xx commands, GitHub
   Actions (tests + Pages), `clean.sh`. Pipeline proven by placeholders: `keys/keys.ts`,
   `tests/keys.test.ts`, `e2e/smoke.e2e.ts`, `index.html`, `demo/*/smoke.*` - to be replaced.
2. **DONE** `keys.ts` part 1: registry + MutationObserver + `onCreated` / `onRemoved`. Demo 2 with the event log.
3. **DONE** `keys.ts` part 2: shortcut parsing, `keydown`, `onDetect`, `click`, `disabled`. Demos 1, 3, 4.
4. **DONE** Demos 5 and 6 (modal, web components).
5. **DONE** React twins of all demos, homepage with tabs and the table.
6. **DONE** Unit tests, Playwright tests.
7. First push to the branch of the version (`fable` / `opus`): check the run of `tests.yml`, then of
   `pages.yml` and the published site.
