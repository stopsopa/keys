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

- element with `disabled` attribute is never triggered

### 2.1 Format

```
[<prefix>::]<shortcut>[|<shortcut>...]
```

```html
data-keybinding="anything we want ::mod+h|alt+5"
data-keybinding="mod+h|alt+5"
data-keybinding="alt+5"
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

| group       | symbols                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------- |
| letters     | `a` - `z`                                                                                     |
| digits      | `0` - `9`                                                                                     |
| function    | `f1` - `f12`                                                                                  |
| arrows      | `up` `down` `left` `right`                                                                    |
| navigation  | `home` `end` `pageup` `pagedown`                                                              |
| editing     | `enter` `escape` `tab` `space` `backspace` `delete` `insert`                                  |
| punctuation | `minus` `equal` `comma` `period` `slash` `backslash` `semicolon` `quote` `backquote` `bracketleft` `bracketright` |

Punctuation has names because `+`, `|` and `:` are separators of the format. Keys are matched by physical
position (`event.code`), so `alt+5` works also where Option+5 types another character.

### 2.3 Problematic shortcuts

Valid for the library (no throw), but they don't work or do harm. Shown as a table on the homepage
(tab Format) next to the list of symbols, each with the explanation. The generator shows the warning when
the captured shortcut is on this list.

| level         | shortcuts                                                                              | problem                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| never arrives | macOS: `meta+h` `meta+q` `meta+tab` `meta+space` `meta+backquote` `ctrl+up/down/left/right` `meta+shift+3/4/5` | handled by the operating system (hide, quit, app switcher, Spotlight, Mission Control, screenshot), the page gets no `keydown` |
| never arrives | Windows: `meta+<anything>` `alt+tab` `alt+f4` `alt+space`                                | Windows key combinations and window management belong to the system                                      |
| can't cancel  | `mod+w` `mod+t` `mod+n` `mod+shift+t` `mod+shift+n` `ctrl+tab` `ctrl+shift+tab`          | reserved by the browser: `keydown` may arrive, `preventDefault()` is ignored - tab / window closes or opens anyway |
| risky         | `f11` `f12` `mod+l` `mod+shift+i` `alt+left` `alt+right` (mac: `meta+left` `meta+right`) | fullscreen, devtools, address bar, history back / forward - depends on the browser if it can be cancelled |
| steals        | `mod+s` `mod+p` `mod+f` `mod+r` `f5` `mod+a` `mod+c` `mod+v` `mod+x` `mod+z`             | works, but takes away what the user expects (save, print, find, reload, clipboard, undo)                 |
| steals        | `tab` `enter` `space` `escape` arrows `backspace` `home` `end` `pageup` `pagedown` without modifier | works, but breaks keyboard navigation, scrolling, activating the focused element, closing of dialogs    |
| layout        | `alt+<letter>` `alt+<digit>`                                                             | macOS: types a character (`alt+h` → `˙`) - fine outside inputs. Windows: collides with browser menu / `accesskey` |

Safe choice: `alt+<key>` and `ctrl+shift+<key>` / `mod+shift+<key>` outside of the rows above, plain letters
on pages without text inputs. Demos and e2e tests use only those.

The levels "can't cancel" and "risky" are verified by hand in Chrome, Firefox and Safari while building the
Format tab, table corrected to what was observed.

`event.preventDefault()` is called only when an action was executed - not when nothing matched and not when
`onDetect` returned `null`.

### 2.4 Validation

Symbol not from the list, shortcut without a key (`mod+shift`), two keys (`a+b`), repeated modifier, empty
shortcut (`a||b`, trailing `|`): the library throws immediately, message names the symbol, the whole
attribute value and the element:

```
keys: unknown symbol "cmd" in data-keybinding="save::cmd+s" on <button id="save">. Allowed: ctrl, alt, ...
```

- elements present at activation: `activate()` throws
- elements created later: thrown from the observer callback (lands in the console as uncaught error,
  nothing can catch it there), the element is not registered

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
