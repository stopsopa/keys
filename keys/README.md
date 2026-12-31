# keys

Keyboard shortcuts declared in the DOM. An element says which shortcut triggers it, the library watches the
page and clicks the element when the shortcut is pressed.

```html
<button data-keybinding="save::mod+s|alt+5">Save</button>

<script type="module">
  import { activate } from "./keys.js";

  const deactivate = activate();
</script>
```

- one file, native ESM: `keys.ts` → `keys.js` next to this file (`pnpm run build`)
- importing does nothing, the library works only after `activate()`
- format of the attribute, API and all decisions: [PLAN.md](../PLAN.md)
- demo site (every demo in React and in native JS, format, generator of the attribute): `../index.html`,
  published at https://stopsopa.github.io/keys/fable/
- the repository, its two versions and how they are published: [../README.md](../README.md)

## API

```ts
import { activate, formatShortcut } from "./keys.js";

const deactivate = activate({
  onDetect: (el, prefix, attrValue, ctx) => "click", // or "focus", or null: do nothing
  onCreated: (el, prefix, attrValue, ctx) => {},
  onRemoved: (el, prefix, attrValue, ctx) => {},
  roots: [], // shadow roots to track, see below
  autoBindShadowDom: true, // default: open shadow roots are found by the library, see below
  modalSelector: "dialog:modal, popover-modal:popover-open",
});

formatShortcut(element); // "⌘ S" on macOS, "Ctrl+S" on Windows / Linux, for your tooltip
```

React: `useEffect(() => activate(), [])` - the returned function is the cleanup.

What is triggered: an element which is not disabled (`disabled`, `<fieldset disabled>`, `aria-disabled="true"`),
not inside `[inert]` and visible (`display`, `visibility`, closed `<details>` / dialog) at the moment of the
press. With a modal open (`modalSelector`) only elements inside of the topmost one. All of it works the same
for elements in shadow roots.

## Web components and shadow DOM

**Open shadow roots are tracked automatically** (`autoBindShadowDom`, default `true`). Shortcut inside your
web component doesn't work? Its shadow root is closed, or the option is switched off: look at `roots`.

A `MutationObserver` on the document doesn't see inside shadow roots, so the library finds the open ones
itself and observes each of them. With `autoBindShadowDom: false`:

| where the element with `data-keybinding` lives                      | tracked                                       |
| ------------------------------------------------------------------- | --------------------------------------------- |
| light DOM, also slotted into a web component (`<my-modal><button>`) | yes, nothing to do                            |
| inside a shadow root of a web component                             | only with `activate({ roots: [shadowRoot] })` |

```ts
activate({ roots: [document.querySelector("my-component").shadowRoot] });
```

- each root gets the same treatment as the document: initial scan + observer, one shared registry
- works only with open shadow roots (`mode: "open"`) or when the component hands its root over
- shadow root created after `activate()`: `deactivate()` + `activate({ roots })` again

What the default (`autoBindShadowDom: true`) covers:

- open shadow roots present at activation, of elements added later (nested too) and of custom elements
  defined later are tracked, dropped again when their host leaves the page
- not seen: closed shadow roots (hand them over in `roots`, both options work together) and a shadow root
  attached to a plain element which is already on the page (nothing reports that)

## Development

Commands, ports and the pipeline: [PLAN.md](../PLAN.md) sections 7 and 8.

```
pnpm run build     transpile + typecheck + vite build to dist/
pnpm run unit      unit tests of the pure functions (node --test)
pnpm run e2e       Playwright against the built site, headless
pnpm run ci        all three in the order of CI
```
