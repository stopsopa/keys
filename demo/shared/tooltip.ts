/**
 * Black label with the CURRENT shortcut of an element, always visible right under it. Used by both
 * flavours of the demos, called from onCreated / onRemoved of the library (demos.ts): the label
 * appears when the library starts to track the element, changes when data-keybinding changes and
 * disappears when the element is not tracked any more - what you see is what the library knows.
 *
 * The text comes from formatShortcut() of the library ("⌥ S" on macOS, "Alt+S" elsewhere), it is never
 * typed by hand. The library ends there: displaying is done here, with one attribute on the element
 * (data-shortcut-label) and css (demo.css: [data-shortcut-label]::after). Nothing is added inside of
 * the element, so React and the live html of the page are not disturbed.
 */
import { formatShortcut } from "../../keys/keys.ts";

const LABEL = "data-shortcut-label";

/** elements inside [data-no-tooltip] (the 1000 buttons of the bulk demo) are skipped */
export function addTooltip(el: Element): void {
  if (el.closest("[data-no-tooltip]") !== null) {
    return;
  }

  const text = formatShortcut(el);

  if (text !== null) {
    el.setAttribute(LABEL, text);
  }
}

export function removeTooltip(el: Element): void {
  el.removeAttribute(LABEL);
}
