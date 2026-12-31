# keys

Keyboard shortcuts declared in the DOM. Demos, format of the attribute and its generator:
https://stopsopa.github.io/keys/

```html
<button data-keybinding="save::mod+s|alt+5">Save</button>

<script type="module">
  import { activate, formatShortcut } from "./keys.js";

  const deactivate = activate(); // pressed shortcut clicks its element
</script>
```

One file without dependencies: `keys/keys.ts`, built to `keys/keys.js` by `pnpm run build`.

- `activate({ onDetect, onCreated, onRemoved, roots, autoBindShadowDom, modalSelector })` returns `deactivate()`. Second `activate()`
  without `deactivate()` throws
- `onDetect(el, prefix, attrValue, ctx)` returns `"click"`, `"focus"` or anything which is not a string = do nothing
- `formatShortcut(element)` returns text for a tooltip: `⌘ S` on macOS, `Ctrl+S` elsewhere
- React: `useEffect(() => activate(), [])`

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
the page adds a lot of elements all the time, every added part of it is searched for shadow roots.

## Development

`xx help`. Design: [PLAN.md](PLAN.md), decisions: [DECIDED.md](DECIDED.md).
