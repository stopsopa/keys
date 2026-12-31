/**
 * Dark label with the current shortcut, always visible under the element. Used by both flavours.
 *
 * Demos call it from onCreated / onRemoved of the library, so the label is there exactly as long as the library
 * tracks the element: it comes with the element or its attribute, follows a changed value, and goes away together
 * with them. No label = the library doesn't know the element.
 *
 * The text is always from formatShortcut(), never typed by hand. It is only an attribute and css (::after): nothing
 * is added inside of the element. Idea: demos of the other implementation of this library (fable).
 */
import { formatShortcut } from "../../keys/keys.ts";

const LABEL = "data-shortcut-label";

const CSS = `
  [${LABEL}] {
    position: relative;
  }

  [${LABEL}]::after {
    /* the second one: the same, but not read by screen readers as a part of the name of the button */
    content: attr(${LABEL});
    content: attr(${LABEL}) / "";
    position: absolute;
    z-index: 1;
    top: calc(100% + 4px);
    left: 50%;
    transform: translateX(-50%);
    border-radius: 4px;
    padding: 2px 6px;
    background: #000;
    color: #fff;
    font: 11px/14px system-ui, sans-serif;
    white-space: nowrap;
    pointer-events: none;
  }
`;

let sheet: CSSStyleSheet | null = null;

const labelled = new Set<Element>();

/** input can't have ::after, its label is on the parent */
function carrierOf(el: Element): Element {
  return el.matches("input, textarea, select") && el.parentElement ? el.parentElement : el;
}

/** css of the page doesn't reach inside of a shadow root: every root with a label gets the same stylesheet */
function addStyles(root: Node) {
  if (!(root instanceof Document || root instanceof ShadowRoot)) {
    return;
  }

  if (sheet === null) {
    sheet = new CSSStyleSheet();

    sheet.replaceSync(CSS);
  }

  if (!root.adoptedStyleSheets.includes(sheet)) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  }
}

/** elements in [data-no-label] are skipped: 1000 buttons of the bulk example */
export function showLabel(el: Element) {
  const text = formatShortcut(el);

  if (text === null || el.closest("[data-no-label]")) {
    return;
  }

  addStyles(el.getRootNode());

  const carrier = carrierOf(el);

  carrier.setAttribute(LABEL, text);

  labelled.add(carrier);
}

export function hideLabel(el: Element) {
  const carrier = carrierOf(el);

  carrier.removeAttribute(LABEL);

  labelled.delete(carrier);
}

/** after deactivate(): the library calls no onRemoved then */
export function hideAllLabels() {
  for (const carrier of labelled) {
    carrier.removeAttribute(LABEL);
  }

  labelled.clear();
}
