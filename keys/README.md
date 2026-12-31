# keys

Keyboard shortcuts declared in the DOM. Demos, format of the attribute and its generator:
https://stopsopa.github.io/keys/opus/

```html
<button data-keybinding="save::mod+s|alt+5">Save</button>

<script type="module">
  import { activate, formatShortcut } from "./keys.js";

  const deactivate = activate(); // pressed shortcut clicks its element
</script>
```

One file without dependencies: `keys.ts` next to this file, built to `keys.js` by `pnpm run build`.

- `activate({ onDetect, onCreated, onRemoved, roots, autoBindShadowDom, modalSelector })` returns `deactivate()`. Second `activate()`
  without `deactivate()` throws
- `onDetect(el, prefix, attrValue, ctx)` returns `"click"`, `"focus"` or anything which is not a string = do nothing
- `formatShortcut(element)` returns text for a tooltip: `⌘ S` on macOS, `Ctrl+S` elsewhere
- React: `useEffect(() => activate(), [])`

## When a shortcut is ignored

- while typing: in text fields shortcuts without ctrl, meta or alt, and everything typed with AltGr
- element is disabled, `aria-disabled="true"`, inside of `[inert]`, or not visible (`display: none`, `visibility: hidden`)
- a modal is open and the element is not inside of the topmost one
- `keydown` stopped by the page with `stopPropagation()` before it reaches the document

Typing in a field inside of a **closed** shadow root can't be recognised: the page sees only the component. Pages with
such components should use shortcuts with ctrl, meta or alt. On macOS Option + key types characters (`ą`, `@`), a
shortcut like `alt+a` takes them away also in text fields.

## Web components and shadow DOM

Open shadow roots are found automatically, also nested ones and those of components added or defined later.

**Shortcut inside of your web component doesn't work?** Two kinds of shadow roots can't be found, give them in `roots`:

- closed ones (`mode: "closed"`), when the component hands its root over
- created by `attachShadow()` called on an element which is already on the page: browsers don't report it

```js
activate({ roots: [shadowRoot] });
```

Shadow root created after `activate()`: call `deactivate()` and `activate({ roots })` again.

`activate({ autoBindShadowDom: false })` turns the search off: only the document and `roots` are tracked. Useful when
the page adds a lot of elements all the time: every added part of it is searched, and changes inside of all found
shadow roots are observed, also of components which have nothing to do with shortcuts.

## Development

`xx help`. Design: [PLAN.md](../PLAN.md), decisions: [DECIDED.md](../DECIDED.md).

The repository, its two versions and how they are published: [../README.md](../README.md).
