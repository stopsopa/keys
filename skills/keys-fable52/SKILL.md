---
name: keys-fable52
description: keys-fable52
license: GPL-2.0-only
metadata:
  author: stopsopa
  version: "1.0.0"
  website: https://github.com/stopsopa/keys
  created: "2026-12-31 07:51:49"
---

# keys (fable version)

One file, no dependencies. You write the shortcut on the element, call `activate()` once, and the library
does the rest: it finds such elements (also the ones added later), listens to `keydown` on the document and
**clicks** the element whose shortcut was pressed. No listener is bound to your elements.

Live demos, each in native JS and in React: https://stopsopa.github.io/keys/fable/

## 1. Files

Download into the project (copy, do not link to the remote url). Before downloading search the project for
`keys.js` / `keys.ts`: already there = use that copy.

| Project                        | Download                            | Import from      |
| ------------------------------ | ----------------------------------- | ---------------- |
| plain html page, no build step | `keys.js` (+ `keys.d.ts` for types) | `./keys/keys.js` |
| TypeScript with a bundler      | `keys.ts`                           | `./keys/keys.ts` |

```sh
mkdir -p keys

curl -fsSL -o keys/keys.js https://stopsopa.github.io/keys/fable/keys/keys.js
curl -fsSL -o keys/keys.d.ts https://stopsopa.github.io/keys/fable/keys/keys.d.ts

# or, TypeScript + bundler
curl -fsSL -o keys/keys.ts https://stopsopa.github.io/keys/fable/keys/keys.ts
```

- ES module, named exports only. `keys.js` and `keys.d.ts` are generated from `keys.ts`: never edit them.
- Importing does nothing. Nothing works until `activate()`.
- Browser only (`activate`, `formatShortcut`). Needs a current browser: Chrome 121+, Safari 17.4+, Firefox 125+.

## 2. Quick start (plain JavaScript)

```html
<button data-keybinding="save::mod+s">Save</button>
<a href="/settings" data-keybinding="alt+comma">Settings</a>

<script type="module">
  import { activate } from "./keys/keys.js";

  activate(); // once per page
</script>
```

- **Button**: the shortcut calls `button.click()`: its `click` listeners run, a submit button submits its form.
- **Link**: the shortcut calls `a.click()`: the browser follows `href` (and `click` listeners run first, they
  can `preventDefault()`).
- Any element can carry the attribute. What happens is exactly what a click on it does.
- Write your `click` handlers as usual. Do not write `keydown` handlers for these shortcuts.

## 3. The attribute

```
data-keybinding="[<prefix>::]<shortcut>[|<shortcut>...]"
```

```html
<button data-keybinding="alt+5">one shortcut</button>
<button data-keybinding="mod+k|alt+k">two alternatives, any of them works</button>
<button data-keybinding="save::mod+s">with a prefix</button>
```

- **shortcut** = zero or more modifiers + exactly one key, joined with `+`. Case, order and spaces don't matter.
- **`|`** separates alternatives.
- **prefix** = any text before the first `::`. Ignored by the matching, handed to your callbacks: use it as
  the name of the action (`save`, `delete-row`).

Modifiers:

| symbol  | macOS     | Windows / Linux |
| ------- | --------- | --------------- |
| `mod`   | ⌘ Command | Ctrl            |
| `ctrl`  | ⌃ Control | Ctrl            |
| `alt`   | ⌥ Option  | Alt             |
| `shift` | ⇧ Shift   | Shift           |
| `meta`  | ⌘ Command | ⊞ Windows       |

Use **`mod`** for the usual "Cmd on Mac, Ctrl elsewhere": `mod+s`, not `meta+s|ctrl+s`.

Keys (the full list, nothing else exists): `a`-`z`, `0`-`9`, `f1`-`f12`, `up` `down` `left` `right`, `home`
`end` `pageup` `pagedown`, `enter` `escape` `tab` `space` `backspace` `delete` `insert`, `minus` `equal`
`comma` `period` `slash` `backslash` `semicolon` `quote` `backquote` `bracketleft` `bracketright`.

Punctuation is written by name (`mod+slash`, not `mod+/`). Keys are matched by their physical position
(`event.code`), independent of the keyboard layout.

**Invalid value throws**, with a message naming the symbol, the value and the element: unknown symbol
(`cmd+s`), no key (`mod+shift`), two keys (`a+b`), repeated modifier, `mod` together with `ctrl` or `meta`,
empty alternative (`a||b`). For elements present at `activate()` it is thrown by `activate()`, for elements
added later it lands in the console and that element is not registered.

Choosing a shortcut:

- safe: `alt+<key>`, `mod+shift+<key>`, `ctrl+shift+<key>`
- the browser keeps some for itself and the page can't take them: `mod+w` `mod+t` `mod+n` `mod+shift+t`
  `mod+shift+n` `ctrl+tab`. The system keeps others (`meta+h` `meta+q` `meta+space` on macOS, `meta+…` and
  `alt+tab` `alt+f4` on Windows)
- these work but take away what the user expects, use only when that is the point: `mod+s` `mod+p` `mod+f`
  `mod+r` `mod+a` `mod+c` `mod+v` `mod+x` `mod+z`, and `tab` `enter` `space` `escape` arrows without a modifier
- plain letters (`h`) only on pages without text fields

## 4. `activate(options)`

```js
import { activate } from "./keys/keys.js";

const deactivate = activate({
  // shortcut pressed and its element found: decide what happens
  onDetect: (el, prefix, attrValue, ctx) => {
    // ctx: { event, shortcut, candidates }
    return "click"; // or "focus", or null / undefined = do nothing
  },
  // element with data-keybinding appeared (also the ones found at activation)
  onCreated: (el, prefix, attrValue, ctx) => {}, // ctx: { shortcuts }
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {}, // ctx: { shortcuts }
  autoBindShadowDom: true, // section 6
  roots: [], // section 6
  modalSelector: "dialog:modal, popover-modal:popover-open", // section 5
});

deactivate(); // stops everything, removes the listeners
```

All options are optional. Without `onDetect` every detected shortcut clicks its element.

| argument    | value                                                                                                                                                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `el`        | the element                                                                                                                                                                                                                                       |
| `prefix`    | text before `::`, trimmed. `null` when the attribute has no `::`                                                                                                                                                                                  |
| `attrValue` | whole value of `data-keybinding`, as written                                                                                                                                                                                                      |
| `ctx`       | `onDetect`: `event` (the KeyboardEvent), `shortcut` (what matched, normalised: `ctrl+shift+k`), `candidates` (all elements which could get this press, `el` is the last). `onCreated` / `onRemoved`: `shortcuts` (all of the element, normalised) |

Rules to rely on:

- **One `activate()` per page.** Call it once, at the start. A second call without `deactivate()` is
  ignored: nothing is started, the first activation keeps working, the console gets a `console.log` about it.
  The options of the ignored call (callbacks, `roots`) are **not used** and the function it returns does
  nothing - so never write `deactivate = activate()` a second time, it would replace the real one.
  `isActive()` (also exported) tells if the library is running.
- **`onDetect` returns the action**: `"click"` → `el.click()`, `"focus"` → `el.focus()`, anything which is not
  a string → nothing happens. Any other string throws. Decide by `prefix`:

  ```js
  onDetect: (el, prefix) => (prefix === "search" ? "focus" : "click"),
  ```

- **`event.preventDefault()` is called only when an action was executed.** Returning `null` leaves the key to
  the browser.
- **Elements added, removed, moved or changed later are followed automatically** (MutationObserver): no call
  is needed after rendering new html or changing the attribute. Changed value = `onRemoved` (old) +
  `onCreated` (new). Moved element = no events.
- **An element is skipped (as if it had no shortcut) when at the moment of the press it is**: disabled
  (`disabled`, inside `<fieldset disabled>`), `aria-disabled="true"`, inside `[inert]`, or not visible
  (`display: none` on it or a parent, `visibility: hidden`, closed `<details>`, closed dialog / popover). To
  switch a shortcut off, disable or hide the element: do not remove the attribute.
- **Typing is not a shortcut.** With focus in a text `<input>`, `<textarea>`, `<select>` or `contenteditable`,
  shortcuts without `ctrl` / `meta` / `alt` are ignored. Shortcuts with one of them work everywhere.
- **Two elements with the same shortcut**: the one registered last gets the press and the console warns.
  Avoid it, except page + modal (section 5).
- A key held down fires once.

## 5. Modals

While a modal is open, only elements **inside of the topmost open modal** get the press: shortcuts of the page
behind are blocked, and the same shortcut can be used on the page and in the modal.

A modal is what matches `modalSelector`. The default covers `<dialog>` opened with `showModal()` and
`<popover-modal>`. A modal built another way: give its selector **for the open state**:

```js
activate({ modalSelector: "dialog:modal, .my-modal.is-open" });
```

## 6. Shadow DOM (web components)

- Element with `data-keybinding` in the light DOM, also slotted into a component: always tracked.
- Element **inside of a shadow root**: tracked automatically when the root is **open**. That is
  `autoBindShadowDom`, on by default: the library finds open shadow roots present at activation, of
  components added later (nested ones too) and of custom elements defined later.

It can't find, and the shortcut inside silently does nothing:

1. **closed** shadow roots (`attachShadow({ mode: "closed" })`)
2. a shadow root attached to an element which is **already on the page** and is not a custom element being
   defined (`div.attachShadow()` some time after the div was inserted)

Then hand the root over yourself, it is tracked like the document:

```js
// closed root: the component has to expose it (here as a property, whatever the component offers)
activate({ roots: [myComponent.root] });

// several, together with the automatic search
activate({ roots: [rootA, rootB] });
```

`roots` is read once, at `activate()`. A root which appears later: `deactivate()`, then `activate({ roots })`
again with the full list.

`activate({ autoBindShadowDom: false })` switches the search off: only the document and `roots` are tracked.
Use it when shortcuts inside of components are not wanted, or the page is heavy with components and nothing
inside of them has a shortcut (with the search on, every open shadow root is observed).

## 7. `formatShortcut(element)`: the shortcut as text for the user

Returns the shortcut of an element the way the user of **this** platform reads it, to show it in a tooltip,
a label or a menu. Never type that text by hand: it differs per platform and it would drift from the attribute.

```js
import { formatShortcut } from "./keys/keys.js";

formatShortcut(button); // data-keybinding="save::mod+s|alt+5"  ->  "⌘ S | ⌥ 5" on macOS, "Ctrl+S | Alt+5" elsewhere
formatShortcut(div); //    no data-keybinding  ->  null
```

- `mod` is resolved, alternatives are joined with `|` (` | `), the prefix is not included
- works without `activate()`. Invalid value throws
- the library only returns the text, displaying is yours

Complete example: every element with a shortcut shows it in a small black tooltip **on hover and on keyboard
focus**. `onCreated` / `onRemoved` keep the text up to date, also for elements added later and when the
attribute changes. No html is added: one attribute + css.

```js
import { activate, formatShortcut } from "./keys/keys.js";

activate({
  onCreated: (el) => el.setAttribute("data-shortcut-label", formatShortcut(el)),
  onRemoved: (el) => el.removeAttribute("data-shortcut-label"),
});
```

```css
[data-shortcut-label] {
  position: relative;
}

[data-shortcut-label]:is(:hover, :focus-visible)::after {
  content: attr(data-shortcut-label);
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  z-index: 1;
  transform: translateX(-50%);
  padding: 2px 6px;
  border-radius: 4px;
  background: #000;
  color: #fff;
  font:
    11px/1.3 system-ui,
    sans-serif;
  white-space: nowrap;
  pointer-events: none;
}
```

- Visible all the time (a cheat sheet, a demo page): drop `:is(:hover, :focus-visible)` from the selector.
- The project has its own tooltip component: use it in place of the css, create / update / remove it in the
  same two callbacks, with `formatShortcut(el)` as its text.
- Limits of the css version: the element must not use `::after` for something else, and a parent with
  `overflow: hidden` cuts the tooltip off.

Without an element: `formatShortcutValue(value, platform)` with `detectPlatform()` (`"mac"` | `"other"`):

```js
import { detectPlatform, formatShortcutValue } from "./keys/keys.js";

formatShortcutValue("save::mod+s", detectPlatform()); // "⌘ S" or "Ctrl+S"
```

## 8. React

The library is the same, three things differ.

**1. `activate()` in one effect, in the top component.** The returned `deactivate` is the cleanup (StrictMode
runs the effect twice: activate, deactivate, activate - that is fine).

```tsx
import { useEffect } from "react";

import { activate } from "./keys/keys.ts";

export default function App() {
  useEffect(() => activate(), []);

  return (
    <>
      <button data-keybinding="save::mod+s" onClick={save}>
        Save
      </button>
      <a href="/settings" data-keybinding="alt+comma">
        Settings
      </a>
      {open && (
        <button data-keybinding="alt+x" onClick={close}>
          Close
        </button>
      )}
    </>
  );
}
```

- Once for the whole application, **never in a component rendered many times**: only the first call counts,
  the others are ignored with a `console.log`, and when the component which made the first call unmounts the
  shortcuts stop for everybody.
- `data-keybinding` is a plain prop. `onClick` runs as usual: the library makes a real click.
- Conditional rendering, lists, changed prop value: followed automatically, nothing to call.
- Disable with the `disabled` prop (or `aria-disabled`, `inert`, not rendering): do not toggle the attribute
  just to switch the shortcut off.

**2. Callbacks are read once, at `activate()`.** They don't see later state. Keep the effect's dependencies
empty and read fresh values through a ref:

```tsx
const latest = useRef({ canSave });
latest.current = { canSave };

useEffect(() => {
  return activate({
    onDetect: (el, prefix) => (prefix === "save" && !latest.current.canSave ? null : "click"),
  });
}, []);
```

**3. Text of the shortcut.** `formatShortcut` needs the DOM element, and the platform is known only in the
browser: compute it in an effect, not during render (server rendering would give another text).

```tsx
function Shortcut({ value }: { value: string }) {
  const [text, setText] = useState("");

  useEffect(() => setText(formatShortcutValue(value, detectPlatform())), [value]);

  return <kbd>{text}</kbd>;
}

<button data-keybinding="save::mod+s">
  Save <Shortcut value="save::mod+s" />
</button>;
```

Shadow roots in React: nothing special, section 6 applies. For a closed root take it from a ref inside of the
effect: `activate({ roots: [ref.current.root] })`.

## 9. Do not

- Do not call `activate()` more than once without `deactivate()`, and not per component: the extra calls are
  ignored (see the console), their options are lost.
- Do not add your own `keydown` listeners for shortcuts declared with `data-keybinding`.
- Do not write `cmd`, `command`, `option`, `control`, `win`, `esc`, `return`, `del`, `/`, `+`, `,` in a
  shortcut: only the symbols of section 3 (`meta`, `alt`, `ctrl`, `escape`, `enter`, `delete`, `slash`...).
- Do not combine `mod` with `ctrl` or `meta` in one shortcut.
- Do not put the same shortcut on two elements which can be visible together (outside of the page + modal case).
- Do not remove `data-keybinding` to switch a shortcut off temporarily: disable or hide the element.
- Do not type the text of a shortcut for the user by hand: `formatShortcut()` / `formatShortcutValue()`.
- Do not edit `keys.js` / `keys.d.ts`.
