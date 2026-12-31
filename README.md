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

**Shortcut inside of your web component doesn't work? Elements in a shadow root are not tracked by default.**

| where the element with `data-keybinding` lives | tracked                                       |
| ---------------------------------------------- | --------------------------------------------- |
| light DOM, also slotted into a web component   | yes                                           |
| inside of a shadow root                        | only with `activate({ roots: [shadowRoot] })` |

```js
activate({ roots: [document.querySelector("my-component").shadowRoot] });
```

Or let the library find them, also in components added or defined later and nested ones:

```js
activate({ autoBindShadowDom: true });
```

Off by default: every added part of the page has to be searched. It doesn't find closed shadow roots, nor
`attachShadow()` called on an element which is already on the page (browsers don't report it). Use `roots` for them.

`roots` works with open shadow roots, or when the component hands its root over. Shadow root created after `activate()`:
call `deactivate()` and `activate({ roots })` again.

## Development

`xx help`. Design: [PLAN.md](PLAN.md), decisions: [DECIDED.md](DECIDED.md).
