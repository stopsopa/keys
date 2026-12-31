---
name: keys-opus.5.6
description: Keyboard shortcuts declared in html with the `keys` library (opus version, https://stopsopa.github.io/keys/opus/) - `<button data-keybinding="save::mod+s">` gets clicked when the shortcut is pressed. Use when the user asks for keyboard shortcuts / hotkeys / key bindings on buttons or links, in plain JavaScript or React, wants to show the shortcut of an element in a tooltip or label, or when the project already contains `data-keybinding` or `keys.js` / `keys.ts` of this version. Covers download, format of the attribute, `activate()`, modals, shadow DOM (`autoBindShadowDom`, `roots`), `formatShortcut()` and differences in React.
license: GPL-2.0-only
metadata:
  author: stopsopa
  version: "1.0.0"
  website: https://github.com/stopsopa/keys
  created: "2026-12-31 07:51:31"
---

# keys (opus version)

One file, no dependencies. An element says which shortcut triggers it, `activate()` is called once per page, and the
library **clicks** the element when the shortcut is pressed. Elements added, changed or removed later are followed
automatically. Never add your own `keydown` listeners for this.

Demos with source, native JS and React: https://stopsopa.github.io/keys/opus/

## 1. Download

Search the project for `keys.ts` / `keys.js` first: already there = use that copy. Otherwise copy the file into the
project, don't link to the remote url:

```sh
mkdir -p src/keys

# TypeScript or a bundler which handles .ts
curl -fsSL https://stopsopa.github.io/keys/opus/keys/keys.ts -o src/keys/keys.ts

# plain html page or JavaScript project: native ES module, no build step (+ types for the editor, optional)
curl -fsSL https://stopsopa.github.io/keys/opus/keys/keys.js -o src/keys/keys.js
curl -fsSL https://stopsopa.github.io/keys/opus/keys/keys.d.ts -o src/keys/keys.d.ts
```

Take one of them, `.ts` or `.js`, never both. Don't edit the copy. `import ... from "./keys.ts"` needs
`allowImportingTsExtensions` in `tsconfig.json` (default in Vite), otherwise import `"./keys"`.

## 2. Buttons and links

```html
<button id="save" data-keybinding="save::mod+s">Save</button>
<a href="/help" data-keybinding="help::alt+h">Help</a>

<script type="module">
  import { activate } from "./keys/keys.js";

  document.querySelector("#save").addEventListener("click", save); // ordinary click handler, nothing about keys

  const deactivate = activate();
</script>
```

- button: its `click` handlers run. Link: it is followed, like after a click
- `activate()` once per page, for all elements. Second call without `deactivate()` throws
- changing the shortcut = changing the attribute, switching it off = removing the attribute

## 3. Format of `data-keybinding`

```
[<prefix>::]<shortcut>[|<shortcut>...]        save::mod+s|alt+5
```

- prefix: free text before the first `::`, your label for logs and `onDetect`. `|` = alternatives
- shortcut: zero or more modifiers + exactly one key, joined with `+`. Case, spaces and order of modifiers don't matter
- **modifiers**: `ctrl` `alt` `shift` `meta` (⌘ / Windows key) `mod` (⌘ on macOS, Ctrl elsewhere: use it for `mod+s`,
  never together with `ctrl` or `meta`)
- **keys**, nothing else is allowed: `a`-`z` `0`-`9` `f1`-`f12` `up` `down` `left` `right` `home` `end` `pageup`
  `pagedown` `enter` `escape` `tab` `space` `backspace` `delete` `insert` `minus` `equal` `comma` `period` `slash`
  `backslash` `semicolon` `quote` `backquote` `bracketleft` `bracketright`
- matched by position of the key (`event.code`), not by the typed character
- invalid value **throws** with the element and the list of symbols in the message: from `activate()`, or as an
  uncaught error in the console for elements added later

Choosing: safe are `alt+<key>`, `mod+shift+<key>`, `ctrl+shift+<key>`, single letters on pages without text fields.
Browsers don't give up `mod+w` `mod+t` `mod+n` `mod+shift+t` `mod+shift+n` `ctrl+tab`, the system takes `meta+h`
`meta+q` `meta+tab` on macOS and every `meta+...` on Windows. On macOS `alt+<letter>` types a character (`ą`), so it is
taken away in text fields. Not sure: tabs Format and Generator of the demo page.

## 4. When the press is ignored

- the element is `disabled` (also by `<fieldset>`), `aria-disabled="true"`, inside of `[inert]`, or not visible
  (`display: none`, `visibility: hidden`). It stays tracked and works again when unblocked
- the user is typing (text input, textarea, select, contenteditable) and the shortcut has no `ctrl` / `meta` / `alt`
- a modal is open: only elements inside of the topmost one work. Modal = `modalSelector`, default
  `dialog:modal, popover-modal:popover-open`. A modal built from a `<div>` needs its own selector which matches it
  **only while it is open**: `activate({ modalSelector: "dialog:modal, .modal.is-open" })`
- key held down, IME composition, or `keydown` stopped with `stopPropagation()`

Two elements with the same shortcut: the one registered last gets it, with a `console.warn`.

## 5. API

```ts
const deactivate = activate({
  // shortcut pressed, element found. Without it: "click"
  onDetect(el, prefix, attrValue, { event, shortcut, candidates }) {
    if (prefix === "search") return "focus"; // el.focus()
    if (prefix === "danger" && !confirm("Sure?")) return null; // nothing, the browser handles the key as usual
    return "click"; // required for the rest: undefined does nothing too
  },
  onCreated(el, prefix, attrValue, { shortcuts }) {}, // tracked: found at start, added, or got the attribute
  onRemoved(el, prefix, attrValue, { shortcuts }) {}, // left the page or lost the attribute
  autoBindShadowDom: true, // default, section 6
  roots: [], // section 6
  modalSelector: "dialog:modal, popover-modal:popover-open", // default, section 4
});

deactivate(); // stops everything, doesn't call onRemoved
```

- all options are optional. `prefix` is `null` when there is no `::`
- `onDetect` returns `"click"`, `"focus"` or anything which is not a string = do nothing. Any other string throws.
  It has to answer at once: a promise means do nothing
- value of the attribute changed: `onRemoved` with the old one, then `onCreated`. Element moved: no calls
- other exports, pure functions for tools: `parseAttr`, `normaliseShortcut`, `eventToShortcut`, `shortcutWithMod`,
  `formatShortcutValue`, `detectPlatform`, `SYMBOLS`, `ATTRIBUTE`

### `formatShortcut(element)`: show the shortcut to the user

Returns the current shortcut as text in the convention of the platform: `⌘ S` on macOS, `Ctrl+S` elsewhere,
alternatives joined with `/`, `null` without the attribute. For tooltips, labels, menus: never type the shortcut
there by hand, it would be wrong on the other platform and after a change. The library doesn't display anything
itself. Works without `activate()`.

```js
import { activate, formatShortcut } from "./keys/keys.js";

activate({
  onCreated: (el) => el.setAttribute("data-shortcut-label", formatShortcut(el)), // css: content: attr(data-shortcut-label)
  onRemoved: (el) => el.removeAttribute("data-shortcut-label"),
});
```

Only have the value, not the element: `formatShortcutValue("save::mod+s", detectPlatform())`.

## 6. Shadow DOM (web components)

Elements of the page put into a slot always work. Inside of shadow roots `autoBindShadowDom` (default `true`) finds
**open** roots by itself: existing, added later, nested, of components defined later. Nothing to do.

It can't find, because browsers don't report it:

1. closed shadow root (`attachShadow({ mode: "closed" })`)
2. `attachShadow()` called on an element which is **already on the page**, for example after `await` in
   `connectedCallback`. In the constructor, or at once in `connectedCallback`, is fine

Then hand the root over in `roots`. For a closed one the component has to give its root out. Roots are read only by
`activate()`, so for a root created later start again:

```js
let deactivate = activate({ roots: [card.shadowRoot] });

// a root which appeared later
deactivate();
deactivate = activate({ roots: [card.shadowRoot, other.shadowRoot] }); // onCreated is called again for everything
```

`autoBindShadowDom: false`: only the document and `roots` are tracked. For pages which add a lot of elements all the
time, where searching for shadow roots costs too much.

Typing in a field inside of a **closed** root can't be recognised: with such components on the page use only shortcuts
with ctrl, meta or alt.

## 7. React

The attribute and `onClick` are written as usual. `activate()` goes once, in an effect of the root component:

```tsx
import { useEffect } from "react";

import { activate } from "./keys/keys.ts";

export function App() {
  useEffect(() => activate(), []); // returned deactivate is the cleanup, StrictMode is fine

  return (
    <button data-keybinding="save::mod+s" onClick={save}>
      Save
    </button>
  );
}
```

What is different from plain JS:

- never call `activate()` in every component with a shortcut: the second one throws. Components only render
  the attribute, mounting and unmounting is followed automatically
- shortcut depending on state: `data-keybinding={canSave ? "save::mod+s" : undefined}`
- callbacks are read once. Current state or props in them = through a ref, not by adding dependencies to the effect
  (that would restart the library and call `onCreated` for everything again):

  ```tsx
  const isLocked = useRef(false);

  useEffect(() => {
    isLocked.current = locked;
  }, [locked]);

  useEffect(() => activate({ onDetect: () => (isLocked.current ? null : "click") }), []);
  ```

- `formatShortcut(element)` needs an element, which doesn't exist during render. In JSX use the value:

  ```tsx
  const shortcut = "save::mod+s";

  <button data-keybinding={shortcut} onClick={save}>
    Save <kbd>{formatShortcutValue(shortcut, detectPlatform())}</kbd>
  </button>;
  ```

- server rendering (Next.js): the file with the effect starts with `"use client"`. The server doesn't know the platform
  (`detectPlatform()` in Node.js describes the server), so set texts with shortcuts in an effect, after hydration
- a root of a web component for `roots`: `ref.current.shadowRoot`, inside of the effect
